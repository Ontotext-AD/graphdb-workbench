import Shepherd from 'shepherd.js';
import type Step from 'shepherd.js/src/types/step';
import type Tour from 'shepherd.js/src/types/tour';
import {Service} from '../../../providers/service/service';
import {service} from '../../../providers';
import {LoggerProvider} from '../../logging/logger-provider';
import {GuideApi} from './guide-api';
import {GuideStorageService} from './guide-storage.service';
import {DialogService} from '../../ui/dialog/dialog.service';
import {CancelDialogAction} from '../../../models/dialog/cancel-dialog-action';
import {GuideStep} from '../../../models/interactive-guide/guide-step';
import {navigate, getPathName} from '../../utils';
import {StepOptions} from '../../../models/interactive-guide/step-options';
import {ActiveTour} from '../../../models/interactive-guide/active-tour';
import {ApplicationLifecycleContextService} from '../../app-lifecycle';
import {notify} from '../../notification';
import {GuidesCodes, Notification} from '../../../models/notification';

const SMOOTH = 'smooth' as const;
const NEAREST = 'nearest' as const;

export type GuideEndListener = () => void;
export type UnsubscribeFunction = () => void;

/**
 * Service wrapper around the <a href="https://shepherdjs.dev/docs/">Shepherd.js</a> tour library.
 *
 * Manages the lifecycle of an interactive guide: creating, starting, pausing, resuming, navigating
 * between steps, and persisting state via {@link GuideStorageService}.
 *
 * <h3>Micro-frontend synchronisation</h3>
 * The workbench runs multiple micro-frontends (AngularJS legacy, Angular) under single-spa.
 * Each frontend owns its own service implementations (toastr, i18n, etc.) and must inject
 * them into {@link GuideApi} when it mounts. The following protocol keeps guide steps in sync:
 * <ol>
 *   <li>{@code single-spa:before-app-change} fires → root-config calls
 *       {@link ApplicationLifecycleContextService#updateApplicationsStateBeforeChange}, which sets
 *       {@link waitForApplicationMount} to {@code true}.</li>
 *   <li>The active micro-frontend also observes {@code onApplicationsStateBeforeChange}; if it is
 *       the one being loaded it refreshes its services in {@link GuideApi}.</li>
 *   <li>{@link getBeforeShowPromise} yields one event-loop tick and, if a swap is in progress,
 *       parks the step resolver in {@link beforeShowResolver} instead of resolving immediately.</li>
 *   <li>{@code single-spa:app-change} fires → root-config calls
 *       {@link ApplicationLifecycleContextService#updateApplicationsState}, which sets
 *       {@link waitForApplicationMount} to {@code false} and calls
 *       {@link resolveBeforeShowPromise}, unblocking the pending step.</li>
 * </ol>
 */
export class ShepherdService implements Service {
  private readonly logger = LoggerProvider.logger;
  private readonly guideApi = service(GuideApi);
  private readonly guideStorage = service(GuideStorageService);

  private guideCancelSubscription: unknown;
  private guideCompleteSubscription: unknown;
  private guideAutostarted: boolean | null = null;
  // True while a single-spa frontend swap is in progress (between before-app-change and app-change).
  private waitForApplicationMount = false;
  // Parked resolve callback from getBeforeShowPromise(); called once the new frontend has mounted.
  private beforeShowResolver?: () => void = undefined;

  constructor() {
    // These subscriptions implement the micro-frontend sync protocol described in the class JSDoc.
    // They live for the lifetime of the service singleton so no teardown is needed.
    service(ApplicationLifecycleContextService).onApplicationsStateChanged(() => {
      this.waitForApplicationMount = false;
      this.resolveBeforeShowPromise();
    });

    service(ApplicationLifecycleContextService).onApplicationsStateBeforeChange(() => {
      this.waitForApplicationMount = true;
    });
  }

  private resolveBeforeShowPromise(): void {
    if (this.beforeShowResolver) {
      this.beforeShowResolver();
      delete this.beforeShowResolver;
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  onPause: () => void = () => {
  };

  private endSubscribers: GuideEndListener[] = [];

  /**
   * Creates and starts a guide.
   *
   * @param guideId - Unique ID that identifies the guide.
   * @param stepsDescriptions - Array with core step descriptions.
   * @param startStepId - Step ID to start from. If absent the guide starts from the beginning.
   * @param isAutoStarted - Whether the guide was automatically started.
   * @param clearHistory - If true, clears the step history before starting.
   */
  startGuide(
    guideId: string,
    stepsDescriptions: GuideStep[] | undefined,
    startStepId?: string,
    isAutoStarted = false,
    clearHistory = true,
  ): void {
    if (isAutoStarted && this.guideStorage.isAutostartDisabled(guideId)) {
      return;
    }
    this.guideAutostarted = isAutoStarted;

    if (clearHistory) {
      this.guideStorage.clearHistory();
    }

    if (!stepsDescriptions) {
      return;
    }

    const guide = this.createGuide(guideId) as ActiveTour;
    this.addGuideSteps(guide, stepsDescriptions);
    this.doStartGuide(guide, startStepId);
  }

  /**
   * Resumes a guide from the step where it was paused.
   */
  resumeGuide(guideId: string, stepsDescriptions: GuideStep[], startStepId?: string): void {
    this.guideStorage.clearPaused();
    this.startGuide(guideId, stepsDescriptions, startStepId, false, false);
  }

  /**
   * Returns whether a guide is currently active (started and not paused).
   */
  isActive(): boolean {
    return !!Shepherd.activeTour && !this.isPaused();
  }

  /**
   * Returns whether the guide is currently paused.
   */
  isPaused(): boolean {
    return this.guideStorage.isPaused();
  }

  /**
   * Returns the ID of the currently active guide, or `null` if no guide is active.
   */
  getGuideId(): string | null {
    return this.guideStorage.getGuideId();
  }

  /**
   * Returns the ID of the current step in the active guide, or `null` if unavailable.
   */
  getCurrentStepId(): string | null {
    return this.guideStorage.getCurrentStepId();
  }

  /**
   * Returns whether scrolling is allowed. Scrolling is allowed when no guide is active
   * or when the current step explicitly permits it via the `allowScroll` option.
   */
  isScrollingAllowed(): boolean {
    const allowScroll = (Shepherd.activeTour?.getCurrentStep()?.options as StepOptions)?.allowScroll;
    return !this.isActive() || !!allowScroll;
  }

  /**
   * Registers a callback to be invoked when the active guide ends, regardless of whether it is completed, cancelled, or terminated unexpectedly.
   *
   * @param subscriber - The callback to invoke when cancellation is requested.
   * @returns A function that unregisters the subscriber. Calling the returned function multiple times has no effect.
   */
  subscribeOnGuideEnd(subscriber: GuideEndListener): UnsubscribeFunction {
    this.endSubscribers.push(subscriber);

    return () => {
      const index = this.endSubscribers.indexOf(subscriber);
      if (index !== -1) {
        this.endSubscribers.splice(index, 1);
      }
    };
  }

  /**
   * Registers a callback to be invoked when the active guide is paused.
   *
   * @param onPause - Callback function to call on guide pause.
   */
  subscribeToGuidePause(onPause: () => void): void {
    if (typeof onPause === 'function') {
      this.onPause = onPause;
    }
  }

  /**
   * Returns the Shepherd {@link Step} that precedes the given step ID in the navigation history,
   * or `undefined` if there is no previous step.
   *
   * @param stepId - The ID of the step whose predecessor should be retrieved.
   */
  getPreviousStepFromHistory(stepId: string): Step | undefined {
    const previousStepId = this.guideStorage.getPreviousStepIdFromHistory(stepId);
    return Shepherd.activeTour?.steps.find((step: Step) => step.id === previousStepId);
  }

  /**
   * Cancels the guide because of an unexpected error in a step and raises an error notification.
   *
   * @param guide - The running guide.
   */
  abortGuide(guide: ActiveTour): void {
    notify(Notification.error(GuidesCodes.STEP_FAILED));
    guide.options.confirmCancel = false;
    guide.cancel();
  }

  /**
   * Completes a guide that could not be started and raises an error notification.
   *
   * @param guide - The guide that failed to start.
   * @param error - The cause, passed as a detail.
   */
  abortGuideStart(guide: Tour, error: unknown): void {
    notify(Notification.error(GuidesCodes.START_FAILED).withDetails({error: String(error)}));
    guide.complete();
  }

  private createGuide(guideId: string): Tour {
    this.subscribeToGuideCanceled();
    return new Shepherd.Tour({
      tourName: guideId,
      useModalOverlay: true,
      confirmCancel: () => this.confirmGuideCancel(),
      defaultStepOptions: {
        classes: 'shadow-md bg-purple-dark',
        scrollTo: {
          behavior: SMOOTH,
          block: NEAREST,
          inline: NEAREST,
        },
      },
    });
  }

  private addGuideSteps(guide: ActiveTour, stepsDescriptions: GuideStep[]): void {
    if (stepsDescriptions.length > 0) {
      guide.addStep(this.getFirstStep(guide, stepsDescriptions));
    }

    if (stepsDescriptions.length > 2) {
      for (let index = 1; index < stepsDescriptions.length - 1; index++) {
        guide.addStep(this.getMiddleStep(guide, stepsDescriptions, index));
      }
    }

    if (stepsDescriptions.length > 1) {
      guide.addStep(this.getLastStep(guide, stepsDescriptions.at(-1)!));
    }
  }

  private doStartGuide(guide: Tour, startStepId?: string): void {
    this.guideStorage.clearPaused();

    let stepIndex = guide.steps.findIndex((value: Step) => value.options.id === startStepId);
    if (stepIndex < 0) {
      stepIndex = 0;
    }

    const step = guide.steps[stepIndex];
    const stepOptions = step.options as StepOptions;
    const url = stepOptions.url as string | undefined;
    if (url && url !== getPathName()) {
      navigate(url);
    }
    const attachTo = stepOptions.attachTo;
    if (attachTo?.element) {
      const maxWaitTime = stepOptions.maxWaitTime as number | undefined;
      this.guideApi.getOrWaitFor(attachTo.element as string, maxWaitTime)
        .then(() => guide.show(stepIndex))
        .catch((error) => {
          this.logger.error(String(error));
          this.abortGuideStart(guide, error);
        });
    } else {
      guide.show(stepIndex);
    }
  }

  private subscribeToGuideCanceled(): void {
    const guideEndHandler = ({tour}: { tour: Tour }) => {
      this.guideStorage.clearAll();
      const currentStep = tour.getCurrentStep();
      if (currentStep && typeof currentStep.hide === 'function') {
        currentStep.hide();
      }
      this.guideAutostarted = null;
      this.endSubscribers.forEach((subscribe) => subscribe());
    };

    if (!this.guideCancelSubscription) {
      this.guideCancelSubscription = (Shepherd as unknown as Tour).on('cancel', guideEndHandler);
    }
    if (!this.guideCompleteSubscription) {
      this.guideCompleteSubscription = (Shepherd as unknown as Tour).on('complete', guideEndHandler);
    }
  }

  private getFirstStep(guide: ActiveTour, stepsDescriptions: GuideStep[]): Step.StepOptions {
    const nextGuideStep = stepsDescriptions.length > 1 ? stepsDescriptions[1] : undefined;
    return this.toGuideStep(guide, undefined, stepsDescriptions[0], nextGuideStep);
  }

  private getMiddleStep(guide: ActiveTour, stepsDescriptions: GuideStep[], indexOfProcessedStep: number): Step.StepOptions {
    const currentStep = stepsDescriptions[indexOfProcessedStep];
    if (currentStep.lastStep) {
      return this.getLastStep(guide, currentStep);
    }
    return this.toGuideStep(guide, stepsDescriptions[indexOfProcessedStep - 1], currentStep, stepsDescriptions[indexOfProcessedStep + 1]);
  }

  private getLastStep(guide: ActiveTour, lastGuideStep: GuideStep): Step.StepOptions {
    const step = this.toGuideStep(guide, undefined, lastGuideStep);
    const buttons = step.buttons as Step.StepOptionsButton[];
    buttons.push(this.getBackToGuidesButton(guide), this.getCancelButton(guide));
    return step;
  }

  private toGuideStep(
    guide: ActiveTour,
    previousGuideStep: GuideStep | undefined,
    currentGuideStep: GuideStep,
    nextGuideStep?: GuideStep,
  ): Step.StepOptions {
    const step = this.toBaseGuideStep(guide, currentGuideStep, () => this.updateLocalStorage());
    const buttons: Step.StepOptionsButton[] = [];

    if (currentGuideStep.skipPoint) {
      buttons.push(this.getSkipButton(guide, currentGuideStep.skipButtonLabel));
    }

    if (!this.isDisablePreviousFlow(currentGuideStep) && previousGuideStep) {
      buttons.push(this.getPreviousButton(guide));
    }

    if (!this.isDisableNextFlow(currentGuideStep) && nextGuideStep) {
      buttons.push(this.getNextButton(guide, currentGuideStep, nextGuideStep));
    }

    step.buttons = buttons;
    return step;
  }

  private toBaseGuideStep(
    guide: Tour,
    guideStep: GuideStep,
    onShow: () => void,
  ): Step.StepOptions {
    let attachTo: Step.StepOptionsAttachTo | undefined;
    if (guideStep.elementSelector) {
      attachTo = {
        element: guideStep.elementSelector as string,
        on: guideStep.placement as Step.PopperPlacement,
      };
    }

    const title = this.getTranslatedString(guideStep.title ?? '');

    // Adds " — n/N" to titles if the step is part of a multistep process
    let extraTitle = '';
    if (guideStep.stepsTotalN && guideStep.stepsTotalN > 1) {
      const progress = document.createElement('span');
      progress.setAttribute('gdb-tooltip', this.guideApi.translate(undefined, 'guide.block.progress.tooltip', guideStep as unknown as Record<string, string>));
      progress.setAttribute('tooltip-placement', 'bottom');
      progress.innerText = this.guideApi.translate(undefined, 'guide.block.progress', {
        n: String((guideStep.stepN || 0) + 1),
        nn: String(guideStep.stepsTotalN),
      });
      extraTitle = '&nbsp;&mdash;&nbsp;' + progress.outerHTML;
    }

    const text = (): string => {
      const content = this.toParagraph(this.getTranslatedString(guideStep.content ?? ''));

      let extraContent = '';
      if (guideStep.extraContent) {
        const extraContentString = this.getTranslatedString(guideStep.extraContent, guideStep as unknown as Record<string, string>);
        extraContent = this.toParagraph(extraContentString, guideStep.extraContentClass,);
      }
      return content + extraContent;
    };

    const clickable = guideStep.type !== 'readonly';
    const extraPadding = guideStep.extraPadding || 0;

    const step: StepOptions = {
      id: String(guideStep.id),
      title: title + extraTitle,
      text,
      url: guideStep.url,
      maxWaitTime: guideStep.maxWaitTime,
      cancelIcon: {enabled: true},
      attachTo,
      modalOverlayOpeningPadding: extraPadding,
      modalOverlayOpeningRadius: 0,
      canBePaused: guideStep.canBePaused,
      advanceOn: guideStep.advanceOn,
      showOn: guideStep.showOn,
      scrollToHandler: guideStep.scrollToHandler,
      classes: `guide-dialog ${guideStep.class || ''}-guide-dialog`,
      beforeShowPromise: this.getBeforeShowPromise(guide, guideStep),
      canClickTarget: clickable,
      keyboardNavigation: false,
      skipPoint: guideStep.skipPoint,
      skipButtonLabel: guideStep.skipButtonLabel,
      skipFromHistory: guideStep.skipFromHistory,
      onPreviousClick: guideStep.onPreviousClick,
      initPreviousStep: guideStep.initPreviousStep,
      forceReload: guideStep.forceReload,
      isLastStep: !!guideStep.lastStep,
      allowScroll: guideStep.allowScroll,
      when: {
        show: this.getShowFunction(guide, guideStep, onShow),
      },
    };

    if (typeof guideStep.hide === 'function' && step.when) {
      step.when.hide = guideStep.hide(guide, guideStep);
    }

    return step;
  }

  /**
   * Returns a promise factory that gates each guide step on the active micro-frontend being fully
   * mounted, so that {@link GuideApi} always holds valid service references before the step is shown.
   *
   * The promise defers via {@code setTimeout} (one event-loop tick) to let any synchronous
   * lifecycle state changes settle before inspecting {@link waitForApplicationMount}:
   * <ul>
   *   <li>If a frontend swap is in progress ({@link waitForApplicationMount} is {@code true}),
   *       the resolver is parked in {@link beforeShowResolver} and the promise remains pending
   *       until {@link resolveBeforeShowPromise} is called after the new frontend has mounted.</li>
   *   <li>If no swap is in progress, the promise resolves immediately in the same tick.</li>
   * </ul>
   *
   * If the step defines its own {@link GuideStep.beforeShowPromise}, it is executed afterwards.
   */
  private getBeforeShowPromise(
    guide: Tour,
    guideStep: GuideStep,
  ): (() => Promise<unknown>) | undefined {
    return async () => {
      try {
        await new Promise<void>((resolve) => {
          setTimeout(() => {
            if (this.waitForApplicationMount && !this.beforeShowResolver) {
              this.beforeShowResolver = resolve;
            } else if (!this.waitForApplicationMount) {
              resolve();
            }
          });
        });
      } catch (err) {
        guide.complete();
        throw err;
      }

      if (typeof guideStep.beforeShowPromise === 'function') {
        try {
          return await guideStep.beforeShowPromise(guide, guideStep);
        } catch (err) {
          guide.complete();
          throw err;
        }
      }
      return undefined;
    };
  }

  private getShowFunction(
    guide: Tour,
    guideStep: GuideStep,
    onShow: () => void,
  ): () => void {
    if (typeof guideStep.show === 'function') {
      return () => {
        guideStep.show!(guide, guideStep)();
        onShow();
        this.whenStepShow(guideStep);
      };
    }

    return () => {
      onShow();
      this.whenStepShow(guideStep);
    };
  }

  private whenStepShow(guideStep: GuideStep): void {
    const currentStep = Shepherd.activeTour?.getCurrentStep();
    if (!currentStep) {
      return;
    }
    const currentStepElement = currentStep.getElement();
    if (!currentStepElement) {
      return;
    }

    this.addTotalProgress(currentStep, currentStepElement);
    this.addTypeIcon(currentStepElement, guideStep);
  }

  private getBackToGuidesButton(guide: Tour): Step.StepOptionsButton {
    return this.getButton(this.guideApi.translate(undefined, 'guide.back.to.guides.btn'), () => this.backToGuides(guide), true);
  }

  private getCancelButton(guide: Tour): Step.StepOptionsButton {
    const cancelButton = this.getButton(this.guideApi.translate(undefined, 'guide.common.close'), () => this.completeGuide(guide), true);
    cancelButton.classes += ' shepherd-cancel-button';
    return cancelButton;
  }

  private getSkipButton(guide: Tour, message?: string | Record<string, string>): Step.StepOptionsButton {
    const skipBtnLabel = this.getTranslatedString(message ?? '');
    return this.getButton(skipBtnLabel, () => this.skipSteps(guide), true);
  }

  private getPreviousButton(guide: ActiveTour): Step.StepOptionsButton {
    const text = this.guideApi.translate(undefined, 'guide.previous.btn');
    const action = this.getPreviousButtonAction(guide);
    const prevButton = this.getButton(text, action);
    prevButton.classes += ' shepherd-prev-button';
    return prevButton;
  }

  private getNextButton(
    guide: ActiveTour,
    currentGuideStep: GuideStep,
    nextGuideStep: GuideStep,
  ): Step.StepOptionsButton {
    const text = this.guideApi.translate(undefined, 'guide.next.btn');
    const action = this.getNextButtonAction(guide, currentGuideStep, nextGuideStep);
    const nextButton = this.getButton(text, action);
    nextButton.classes += ' shepherd-next-button';
    return nextButton;
  }

  private getButton(
    text: string,
    action: () => void,
    isSecondary = false,
  ): Step.StepOptionsButton {
    return {
      text,
      classes: isSecondary ? 'onto-btn onto-btn-secondary' : 'onto-btn onto-btn-primary',
      action: () => {
        action();
      },
    };
  }

  private getPreviousButtonAction(guide: ActiveTour): () => void {
    return () => {
      const nextStepId = this.guideStorage.getPreviousStepIdFromHistory();
      let nextStep: Step | undefined;

      if (nextStepId) {
        nextStep = guide.steps.find((step: Step) => step.options.id === nextStepId);
      } else {
        nextStep = guide.steps[0];
      }

      const currentStep = guide.getCurrentStep();
      if (!currentStep || !nextStep) {
        return;
      }

      currentStep.hide();

      const initPreviousStep = (currentStep.options as StepOptions).initPreviousStep as
        ((services: unknown, stepId: unknown) => Promise<void>) | undefined;

      const initPromise = typeof initPreviousStep === 'function'
        ? initPreviousStep({GuideUtils: this.guideApi, ShepherdService: this}, currentStep.options.id)
        : Promise.resolve();

      initPromise
        .then(() => {
          const onPreviousClick = (currentStep.options as StepOptions).onPreviousClick as
            ((guide: Tour) => Promise<boolean | null | undefined>) | undefined;

          if (typeof onPreviousClick === 'function') {
            onPreviousClick(guide)
              .then((stopStepNavigation) => {
                if (!stopStepNavigation) {
                  currentStep.hide();
                  guide.show(nextStep.id);
                }
              })
              .catch((error) => {
                this.logger.error(String(error));
                this.abortGuide(guide);
              });
            return;
          }

          const nextStepOptions = nextStep.options as StepOptions;
          if (nextStepOptions.forceReload || (nextStepOptions.url && nextStepOptions.url !== (currentStep.options as StepOptions).url)) {
            const nextUrl = nextStepOptions.url as string | undefined;
            if (nextUrl && getPathName() !== nextUrl) {
              navigate(nextUrl);
            }
          }

          currentStep.hide();
          guide.show(nextStep.id);
        })
        .catch((error) => {
          this.logger.error(String(error));
          this.abortGuide(guide);
        });
    };
  }

  private getNextButtonAction(
    guide: ActiveTour,
    currentGuideStep: GuideStep,
    nextGuideStep: GuideStep,
  ): () => void {
    return () => {
      if (!currentGuideStep.onNextValidate) {
        return;
      }
      currentGuideStep.onNextValidate(currentGuideStep)
        .then((valid) => {
          if (valid) {
            if (typeof currentGuideStep.onNextClick === 'function') {
              const onNextResult = currentGuideStep.onNextClick(guide, currentGuideStep);
              if (onNextResult instanceof Promise) {
                onNextResult.catch(() => this.abortGuide(guide));
              }
            } else {
              if (nextGuideStep.url && (nextGuideStep.forceReload || nextGuideStep.url !== currentGuideStep.url)) {
                navigate(nextGuideStep.url);
              }
              guide.next();
            }
          }
        });
    };
  }

  private backToGuides(guide: Tour): void {
    navigate('guides');
    this.completeGuide(guide);
  }

  private async confirmGuideCancel(): Promise<boolean> {
    const activeTour = Shepherd.activeTour as Tour;
    const lastStep = activeTour.steps.at(-1);
    const currentStep = activeTour.getCurrentStep();

    if (lastStep && lastStep.id === currentStep?.id) {
      this.completeGuide(activeTour);
      return true;
    }
    activeTour.hide();

    const action = await service(DialogService).confirmCancel(this.guideAutostarted ?? false);
    if (action === CancelDialogAction.CANCEL) {
      if (currentStep) {
        activeTour.show(currentStep.id);
      }
      return false;
    }
    if (action === CancelDialogAction.DONT_SHOW_AGAIN) {
      const guideName = (activeTour as unknown as { options: { tourName?: string } }).options.tourName;
      if (guideName) {
        this.guideStorage.disableAutostart(guideName);
      }
    }
    return true;
  }

  private completeGuide(guide: Tour): void {
    if (this.guideAutostarted) {
      const guideName = (guide as unknown as { options: { tourName?: string } }).options.tourName;
      if (guideName) {
        this.guideStorage.disableAutostart(guideName);
      }
    }
    guide.complete();
  }

  private pauseGuide(guide: ActiveTour): void {
    guide.hide();
    const currentStep = guide.getCurrentStep();
    if (!currentStep) {
      return;
    }
    const step = this.getStepWhichCanBePaused(guide.steps, currentStep.id);
    if (step) {
      const tourName = guide?.options?.tourName;
      if (tourName) {
        this.guideStorage.saveStep(tourName, step.options.id as string);
      }
    }
    this.guideStorage.setPaused();

    // Remove steps from history that come after the step where the guide will be paused
    if (step) {
      let stepHistoryCleaned = false;
      while (!stepHistoryCleaned) {
        const history = this.guideStorage.getHistory();
        if (history.length > 0 && history.at(-1) !== step.options.id) {
          this.guideStorage.removeLastStepFromHistory();
          continue;
        }
        stepHistoryCleaned = true;
      }
    }

    this.onPause();
  }

  private skipSteps(guide: Tour): void {
    const currentStep = guide.getCurrentStep();
    if (!currentStep) {
      return;
    }
    const currentStepIndex = guide.steps.findIndex((step: Step) => currentStep.id === step.id);
    this.doStartGuide(guide, this.getNextSkipPointId(guide.steps, currentStepIndex));
  }

  private getNextSkipPointId(steps: Step[], currentStepIndex: number): string | undefined {
    for (let index = currentStepIndex + 1; index < steps.length; index++) {
      const step = steps[index];
      if ((step.options as StepOptions).skipPoint) {
        return step.id;
      }
    }
    return steps.at(-1)?.id;
  }

  private getStepWhichCanBePaused(steps: Step[], stepId: string): Step | undefined {
    const index = steps.findIndex((step: Step) => step.id === stepId);
    const step = steps[index];
    if ((step.options as StepOptions).canBePaused) {
      return step;
    }
    if (index > 0) {
      return this.getStepWhichCanBePaused(steps, steps[index - 1].id);
    }
    return undefined;
  }

  private updateLocalStorage(): void {
    const activeTour = Shepherd.activeTour;
    if (!activeTour) {
      return;
    }
    const currentStep = activeTour.getCurrentStep();
    if (!currentStep) {
      return;
    }

    if ((currentStep.options as StepOptions).skipFromHistory) {
      this.logger.info('Current step skipped from history', currentStep.options.id);
      return;
    }

    const currentStepIndex = activeTour.steps.findIndex((step: Step) => step.id === currentStep.id);
    const lastSavedStepId = this.getCurrentStepId();
    const lastSavedStepIndex = activeTour.steps.findIndex((step: Step) => step.id === lastSavedStepId);

    if (currentStepIndex > lastSavedStepIndex) {
      this.guideStorage.addStepToHistory(currentStep.options.id as string);
    } else if (lastSavedStepIndex > currentStepIndex) {
      this.guideStorage.removeLastStepFromHistory();
    }

    const tourName = (activeTour as unknown as { options: { tourName?: string } }).options.tourName || '';
    this.guideStorage.saveStep(tourName, currentStep.options.id as string);
  }

  private toParagraph(text: string, textClass?: string): string {
    if (text) {
      const p = document.createElement('p');
      if (textClass) {
        p.className = textClass;
      }
      p.innerHTML = text;
      return p.outerHTML;
    }
    return '';
  }

  private addTotalProgress(currentStep: Step, currentStepElement: HTMLElement): void {
    const steps = Shepherd.activeTour?.steps;
    if (!steps) {
      return;
    }
    const content = currentStepElement.querySelector('.shepherd-content');
    if (!content) {
      return;
    }

    const progress = document.createElement('div');
    progress.className = 'shepherd-progress';
    const progressText = document.createElement('span');
    progressText.className = 'text-muted';
    progressText.innerText = this.guideApi.translate(undefined, 'guide.total.progress',
      {
        n: String(steps.indexOf(currentStep) + 1),
        nn: String(steps.length),
      },
    );
    progressText.setAttribute('gdb-tooltip', this.guideApi.translate(undefined, 'guide.total.progress.tooltip'));
    progressText.setAttribute('tooltip-placement', 'left');
    progress.appendChild(progressText);
    content.appendChild(progress);
  }

  private addTypeIcon(currentStepElement: HTMLElement, guideStep: GuideStep): void {
    let iconName: string;
    let iconTooltip: string;

    switch (guideStep.type) {
    case 'clickable':
      iconName = 'focus';
      iconTooltip = 'mouse';
      break;
    case 'input':
      iconName = 'edit';
      iconTooltip = 'input';
      break;
    default:
      iconName = 'info';
      iconTooltip = 'info';
      break;
    }

    const typeIcon = document.createElement('span');
    typeIcon.className = 'shepherd-step-type icon-' + iconName + ' icon-1-25x';
    typeIcon.setAttribute('gdb-tooltip', this.guideApi.translate(undefined, 'guide.step-type.' + iconTooltip));
    typeIcon.setAttribute('tooltip-placement', 'bottom-right');

    const header = currentStepElement.querySelector('.shepherd-header');
    if (header) {
      header.insertBefore(typeIcon, header.firstChild);
    }
  }

  private isDisablePreviousFlow(guideStep: GuideStep): boolean {
    return guideStep.disablePreviousFlow ?? false;
  }

  private isDisableNextFlow(guideStep: GuideStep): boolean {
    return guideStep.disableNextFlow ?? false;
  }

  private getTranslatedString(message: string | Record<string, string>, parameters?: Record<string, string>): string {
    if (typeof message === 'object') {
      return this.guideApi.translate(undefined, message, parameters);
    }
    return message ?? '';
  }
}
