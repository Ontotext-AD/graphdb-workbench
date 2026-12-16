import {Component, computed, inject, OnDestroy, OnInit, signal} from '@angular/core';
import {ActivatedRoute, Params, Router} from '@angular/router';
import {saveAs} from 'file-saver';
import {
  AuthorizationService,
  EventName,
  EventService,
  GraphExploreLink,
  GraphExploreService,
  GraphNavigatorContextService,
  GraphNavigatorService,
  GraphNavigatorSettings,
  GraphNavigatorSettingsError,
  GraphNavigatorSettingsUploadError,
  GraphNavigatorStorageService,
  getRepositoryIdWithLocation,
  isSamePage,
  isSameRepository,
  LanguageContextService,
  NavigationStartPayload,
  OntoToastrService,
  Repository,
  RepositoryContextService,
  RepositoryReference,
  RuntimeConfigurationContextService,
  SecurityContextService,
  service,
  SubscriptionList,
  WindowService,
  ThemeMode
} from '@ontotext/workbench-api';
import {translate} from '@jsverse/transloco';
import {CLEAR_DIAGRAM_STORAGE_EVENT} from 'graphwise-reactodia';
import {
  GraphwiseReactodiaFacadeComponent
} from '../../components/graphwise-reactodia-facade/graphwise-reactodia-facade.component';
import {PageLayoutComponent} from '../../components/page-layout/page-layout.component';
import {LoggerProvider} from '../../services/logger/logger-provider';
import {GraphNavigatorSettingsComponent} from './graph-navigator-settings/graph-navigator-settings.component';
import {RestrictAccessDirective, ViewPermissions} from '../../directives/restrict-access.directive';
import {GraphNavigatorQueryParams} from '../../models/graph-navigator/graph-navigator-query-params';
import {ConfirmationProviderService} from '../../services/dialog/confirmation-provider.service';
import {ConfirmationConfig} from '../../services/dialog/model/confirmation-config';

/**
 * The query params that seed the canvas, instead of the persisted diagram. They are removed from the URL when the
 * repository is switched and the diagram is cleared. All others are kept.
 */
const SEED_PARAMS: string[] = [GraphNavigatorQueryParams.URI, GraphNavigatorQueryParams.QUERY];

/**
 * Page that hosts the Graph Navigator. It owns the context subscriptions (repository, language and
 * theme), gates between the "repository required" banner and the {@link GraphwiseReactodiaFacadeComponent}
 * (which owns the `graphwise-reactodia` web component and its wiring) based on the active
 * repository, and feeds the current repository/language/theme down to the facade.
 *
 * It also owns the repository's graph-navigator settings: the facade is rendered only once they are
 * loaded, so the diagram is always built with the settings of the active repository.
 */
@Component({
  selector: 'app-graph-navigator-page',
  standalone: true,
  templateUrl: './graph-navigator-page.component.html',
  imports: [
    GraphwiseReactodiaFacadeComponent,
    PageLayoutComponent,
    GraphNavigatorSettingsComponent,
    RestrictAccessDirective,
  ],
  styleUrl: './graph-navigator-page.component.scss'
})
export class GraphNavigatorPageComponent implements OnInit, OnDestroy {
  private readonly repositoryContextService = service(RepositoryContextService);
  private readonly languageContextService = service(LanguageContextService);
  private readonly graphExploreService = service(GraphExploreService);
  private readonly graphNavigatorService = service(GraphNavigatorService);
  private readonly graphNavigatorContextService = service(GraphNavigatorContextService);
  private readonly graphNavigatorStorageService = service(GraphNavigatorStorageService);
  private readonly toastrService = service(OntoToastrService);
  private readonly runtimeConfigurationContextService = service(RuntimeConfigurationContextService);
  private readonly securityContextService = service(SecurityContextService);
  private readonly authorizationService = service(AuthorizationService);
  private readonly eventService = service(EventService);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly confirmationProviderService = inject(ConfirmationProviderService);
  private readonly router = inject(Router);
  private readonly logger = LoggerProvider.logger;

  private readonly subscriptions = new SubscriptionList();

  /** The repository of the diagram: its ID and location, since repositories at different locations may share an ID. */
  private readonly currentRepositoryReference = signal<RepositoryReference | undefined>(undefined);
  readonly currentRepository = computed(() => this.currentRepositoryReference()?.id);
  readonly language = signal(this.languageContextService.getSelectedLanguage());
  readonly theme = signal<ThemeMode | undefined>(undefined);
  readonly seedIris = signal<string[]>([]);
  readonly seedGraph = signal<GraphExploreLink[]>([]);
  readonly loading = signal(false);
  readonly settings = signal<GraphNavigatorSettings | undefined>(undefined);
  readonly uploadErrors = signal<GraphNavigatorSettingsError[]>([]);
  /**
   * Whether it is decided what to do with the persisted diagram of the selected repository. The diagram is rendered
   * only then, since it restores the persisted diagram on mount.
   */
  readonly isDiagramReady = signal(false);
  protected readonly ViewPermissions = ViewPermissions;

  ngOnInit(): void {
    this.initSubscriptions();
    this.initSeedFromQueryParams();
  }

  private initSubscriptions() {
    this.subscriptions.addAll([
      this.subscribeToRepositoryChanged(),
      this.subscribeToAuthenticatedUserChanged(),
      this.subscribeToLanguageChanged(),
      this.subscribeToThemeChanged(),
      this.subscribeToLogout(),
      this.subscribeToNavigationStart()
    ]);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribeAll();
  }

  private subscribeToLanguageChanged() {
    return this.languageContextService.onSelectedLanguageChanged((language) => {
      if (language) {
        this.language.set(language);
      }
    });
  }

  private subscribeToThemeChanged() {
    return this.runtimeConfigurationContextService.onThemeModeChanged((themeMode) => {
      if (themeMode) {
        this.theme.set(themeMode);
      }
    });
  }

  private subscribeToLogout() {
    return this.eventService.addCancellationHandler(EventName.LOGOUT, () => this.shouldCancelLogout());
  }

  private subscribeToNavigationStart() {
    return this.eventService.addCancellationHandler<NavigationStartPayload>(EventName.NAVIGATION_START,
      (navigation) => this.shouldCancelLogin(navigation.newUrl));
  }

  private subscribeToRepositoryChanged() {
    return this.repositoryContextService.onSelectedRepositoryChanged(
      (repository) => this.updateDiagramContext(repository),
      () => this.repositoryBeforeChangeHandler()
    );
  }

  /**
   * Updates the diagram context for the new user, whose rights decide whether the selected repository is shown.
   *
   * @returns A function to unsubscribe.
   */
  private subscribeToAuthenticatedUserChanged(): () => void {
    return this.securityContextService.onAuthenticatedUserChanged(
      () => this.updateDiagramContext(this.repositoryContextService.getSelectedRepository())
    );
  }

  /**
   * Shows the selected repository in the diagram when the user can read it, and loads the graph of the `query` param
   * and the repository's settings and persisted diagram.
   *
   * @param repository The selected repository. None when no repository is selected, then the diagram is cleared.
   */
  private updateDiagramContext(repository?: Repository): void {
    // nothing is shown, and nothing is requested, for a repository the user cannot read, e.g. with only GraphQL rights
    if (!repository || !this.authorizationService.canReadRepo(repository)) {
      this.setDiagramContext();
      return;
    }
    const repositoryReference = repository.toRepositoryReference();
    if (this.isDiagramContextUnchanged(repositoryReference)) {
      return;
    }
    this.setDiagramContext(repositoryReference);
    this.loadSeedGraphFromQueryParams();
    this.loadSettings(repositoryReference);
    this.resolveStoredDiagram(repositoryReference);
  }

  /**
   * Sets the repository the diagram is shown for, and clears the diagram and the settings of the previous one.
   *
   * @param repositoryReference The repository the diagram is shown for. None when no diagram is shown.
   */
  private setDiagramContext(repositoryReference?: RepositoryReference): void {
    if (this.currentRepository()) {
      this.clearDiagram();
    }
    // Clear the settings together with the context, so the facade is removed and mounted again
    // once, with the new repository and its settings together.
    this.settings.set(undefined);
    this.graphNavigatorContextService.updateSettings(undefined);
    this.graphNavigatorContextService.updateAutocompleteWarned(false);
    this.uploadErrors.set([]);
    this.isDiagramReady.set(false);
    this.currentRepositoryReference.set(repositoryReference);
  }

  /**
   * Whether the repository of the diagram is selected again for the user who drew it, e.g. when the repositories are
   * loaded again after a sign in. Nothing changes for the diagram then.
   *
   * @param repositoryReference The selected repository.
   * @returns `true` when the repository (the same ID and location) and the user of the diagram stay the same.
   */
  private isDiagramContextUnchanged(repositoryReference: RepositoryReference): boolean {
    return isSameRepository(repositoryReference, this.currentRepositoryReference()) && !this.isDiagramOfAnotherUser();
  }

  /**
   * Asks the user to confirm the repository switch, because it clears the diagram. It is not called when the same
   * repository is selected again, see {@link RepositoryContextService.updateSelectedRepository}.
   *
   * @returns A Promise that resolves to `true` if the user confirmed, or `false` to cancel the switch.
   */
  private repositoryBeforeChangeHandler(): Promise<boolean> {
    // no diagram is shown, e.g. for a repository the user cannot read: the seed was for that repository, so it is removed
    if (!this.currentRepository() && this.repositoryContextService.getSelectedRepository()) {
      return this.clearSeed().then(() => true);
    }
    // the repository selected again after a sign out with free access: the diagram is of the signed out user, so it is cleared
    if (!this.currentRepository() || this.isDiagramOfAnotherUser()) {
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      this.confirmationProviderService.confirm({
        header: translate('graph_navigator.confirmation.on_repository_change.title'),
        message: translate('graph_navigator.confirmation.on_repository_change.message'),
        acceptHandler: () => resolve(this.clearSeedQueryParams().then(() => true)),
        rejectHandler: () => resolve(false)
      });
    });
  }

  /**
   * Asks to confirm the sign out when free access is on and a diagram is drawn. The page then stays open for the free
   * access user, so the diagram is cleared. Without free access the page is left, and the diagram is restored when the
   * same user signs in again.
   *
   * @returns A Promise that resolves to `true` to cancel the sign out, or `false` to let it proceed.
   */
  private shouldCancelLogout(): Promise<boolean> {
    if (!this.authorizationService.hasFreeAccess() || !this.graphNavigatorStorageService.hasDiagram()) {
      return Promise.resolve(false);
    }
    return this.confirmClearDiagram('graph_navigator.confirmation.on_logout');
  }

  /**
   * Asks to confirm opening the login page when the free access user has drawn a diagram. The diagram is removed when
   * another user signs in, so it is cleared first.
   *
   * @param newUrl The URL that is opened.
   * @returns A Promise that resolves to `true` to stay on the page, or `false` to open the URL.
   */
  private shouldCancelLogin(newUrl?: string): Promise<boolean> {
    if (!newUrl || !isSamePage(newUrl, 'login') || !this.isFreeAccessUser() || !this.graphNavigatorStorageService.hasDiagram()) {
      return Promise.resolve(false);
    }
    return this.confirmClearDiagram('graph_navigator.confirmation.on_login', {
      label: translate('graph_navigator.confirmation.on_login.accept'),
      type: 'danger'
    });
  }

  /**
   * Asks to confirm an action that clears the diagram, and clears it when the user confirms.
   *
   * @param translationKey The key of the dialog texts: its `title` and `message`.
   * @param acceptButton The accept button, when it differs from the default one.
   * @returns A Promise that resolves to `true` when the user cancels, or `false` when the user confirms.
   */
  private confirmClearDiagram(translationKey: string, acceptButton?: ConfirmationConfig['acceptButton']): Promise<boolean> {
    // dismissing the dialog (Esc or the close button) rejects it, which cancels the action, so the diagram is not lost by accident
    return new Promise((resolve) => {
      this.confirmationProviderService.confirm({
        header: translate(`${translationKey}.title`),
        message: translate(`${translationKey}.message`),
        acceptButton,
        acceptHandler: () => {
          this.clearDiagram();
          resolve(false);
        },
        rejectHandler: () => resolve(true)
      });
    });
  }

  /**
   * Removes the query params in {@link SEED_PARAMS} from the URL before the repository is switched, while
   * the URL still holds the current repository.
   *
   * @returns The Promise of the navigation. It resolves to `false` when there is nothing to remove, because
   * a navigation to the same URL is skipped.
   */
  private clearSeedQueryParams(): Promise<boolean> {
    const queryParams: Params = {...this.activatedRoute.snapshot.queryParams};
    SEED_PARAMS.forEach((param) => delete queryParams[param]);
    return this.router.navigate([], {relativeTo: this.activatedRoute, queryParams, replaceUrl: true});
  }

  /**
   * Removes the seed, from the URL too, so it is not applied to the next repository.
   *
   * @returns The Promise of the navigation that removes the seed query params.
   */
  private clearSeed(): Promise<boolean> {
    this.seedIris.set([]);
    this.seedGraph.set([]);
    return this.clearSeedQueryParams();
  }

  /**
   * Clears everything the diagram was started with (the seed and the persisted diagram state), so the next
   * repository opens with an empty canvas.
   */
  private clearDiagram(): void {
    this.seedIris.set([]);
    this.seedGraph.set([]);
    // the event drops the pending saves of a mounted diagram; the direct removal also covers an unmounted one
    this.dispatchClearDiagramEvent();
    this.graphNavigatorStorageService.removeDiagram();
  }

  /**
   * Uploads the settings file chosen in the settings controls and applies the settings the backend returns.
   */
  onUploadSettings(file: File, repositoryId: string): void {
    this.runSettingsRequest(
      this.graphNavigatorService.uploadSettings(repositoryId, file)
        .catch((error) => {
          if (error instanceof GraphNavigatorSettingsUploadError) {
            this.uploadErrors.set(error.errors);
          }
          throw error;
        }),
      'graph_navigator.settings.messages.upload_success',
      'graph_navigator.settings.messages.upload_failed'
    );
  }

  /**
   * Removes the repository's settings and applies the defaults the backend falls back to.
   */
  onResetSettings(repositoryId: string): void {
    this.runSettingsRequest(
      this.graphNavigatorService.deleteSettings(repositoryId).then(() => this.graphNavigatorService.getSettings(repositoryId)),
      'graph_navigator.settings.messages.reset_success',
      'graph_navigator.settings.messages.reset_failed'
    );
  }

  /**
   * Downloads the current settings as a Turtle file named after the repository, so they can be edited and
   * uploaded again.
   */
  onExportSettings(repositoryId: string): void {
    this.graphNavigatorService.exportSettings(repositoryId)
      .then((turtle) => saveAs(new Blob([turtle], {type: 'text/turtle'}), `graph-navigator-settings-${repositoryId}.ttl`))
      .catch((error) => {
        const message = translate('graph_navigator.settings.messages.export_failed');
        this.logger.error(message, error);
        this.toastrService.error(message);
      });
  }

  private runSettingsRequest(request: Promise<GraphNavigatorSettings>, successKey: string, failureKey: string): void {
    this.uploadErrors.set([]);
    this.loading.set(true);
    request
      .then((settings) => {
        this.settings.set(settings);
        this.toastrService.success(translate(successKey));
      })
      .catch((error) => this.logAndToast(failureKey, error))
      .finally(() => this.loading.set(false));
  }

  /**
   * Shows and logs the translated message of a failed settings request.
   */
  private logAndToast(messageKey: string, error: unknown): void {
    const message = translate(messageKey);
    this.logger.error(message, error);
    this.toastrService.error(message);
  }

  /**
   * Asks the user whether to discard a persisted diagram of another repository, or keep it and show it with the data
   * of the selected repository. A repository at another location with the same ID is another repository. A seed
   * replaces the diagram, so the diagram is removed then, without a question: it must not be restored when the seed
   * turns out empty, or before the seed is saved. A diagram of another user is removed without a question too, so one
   * user never sees the diagram of another.
   *
   * @param repositoryReference The selected repository.
   */
  private resolveStoredDiagram(repositoryReference: RepositoryReference): void {
    if (this.hasSeedParams() || this.isDiagramOfAnotherUser()) {
      this.graphNavigatorStorageService.removeDiagram();
      this.renderDiagram(repositoryReference);
      return;
    }
    const storedRepository = this.graphNavigatorStorageService.getDiagramRepository();
    if (!this.graphNavigatorStorageService.hasDiagram() || !storedRepository?.id || isSameRepository(storedRepository, repositoryReference)) {
      this.renderDiagram(repositoryReference);
      return;
    }
    // dismissing the dialog (Esc or the close button) rejects it, which keeps the diagram, so it is not lost by accident
    this.confirmationProviderService.confirm({
      header: translate('graph_navigator.confirmation.diagram_of_another_repository.title'),
      message: translate('graph_navigator.confirmation.diagram_of_another_repository.message', {
        repositoryId: getRepositoryIdWithLocation(storedRepository)
      }),
      acceptButton: {label: translate('graph_navigator.confirmation.diagram_of_another_repository.discard'), type: 'danger'},
      rejectButton: {label: translate('graph_navigator.confirmation.diagram_of_another_repository.keep')},
      acceptHandler: () => this.discardStoredDiagram(repositoryReference),
      rejectHandler: () => this.keepStoredDiagram(repositoryReference)
    });
  }

  /**
   * Removes the persisted diagram and renders an empty diagram, unless the repository has changed since the question
   * was asked.
   *
   * @param repositoryReference The repository the question was asked for.
   */
  private discardStoredDiagram(repositoryReference: RepositoryReference): void {
    if (this.isCurrentRepository(repositoryReference)) {
      this.graphNavigatorStorageService.removeDiagram();
      this.renderDiagram(repositoryReference);
    }
  }

  /**
   * Renders the persisted diagram for the selected repository, unless the repository has changed since the question
   * was asked.
   *
   * @param repositoryReference The repository the question was asked for.
   */
  private keepStoredDiagram(repositoryReference: RepositoryReference): void {
    if (this.isCurrentRepository(repositoryReference)) {
      this.renderDiagram(repositoryReference);
    }
  }

  /**
   * Whether the repository is the selected one for the diagram, with the same ID and location.
   *
   * @param repositoryReference The repository to check.
   * @returns `true` when the repository is the one the diagram is shown for.
   */
  private isCurrentRepository(repositoryReference: RepositoryReference): boolean {
    return isSameRepository(repositoryReference, this.currentRepositoryReference());
  }

  /**
   * Renders the diagram for the repository. From then on the web component saves the diagram of this repository and
   * user, so both are recorded with it.
   *
   * @param repositoryReference The selected repository.
   */
  private renderDiagram(repositoryReference: RepositoryReference): void {
    this.graphNavigatorStorageService.setDiagramRepository(repositoryReference);
    this.graphNavigatorStorageService.setDiagramUsername(this.getUsername());
    this.isDiagramReady.set(true);
  }

  /**
   * Whether the persisted diagram was drawn by another user than the signed in one.
   *
   * @returns `true` when another user drew the diagram.
   */
  private isDiagramOfAnotherUser(): boolean {
    const storedUsername = this.graphNavigatorStorageService.getDiagramUsername();
    return storedUsername !== null && storedUsername !== this.getUsername();
  }

  /**
   * Whether the free access user works with the page: free access is on and nobody is signed in.
   *
   * @returns `true` for the free access user.
   */
  private isFreeAccessUser(): boolean {
    return this.authorizationService.hasFreeAccess() && !this.getUsername();
  }

  /**
   * @returns The username of the signed in user, or an empty string when nobody is signed in.
   */
  private getUsername(): string {
    return this.securityContextService.getAuthenticatedUser()?.username ?? '';
  }

  private hasSeedParams(): boolean {
    const queryParams = this.activatedRoute.snapshot.queryParams;
    return SEED_PARAMS.some((param) => !!queryParams[param]);
  }

  private loadSettings(repositoryReference: RepositoryReference): void {
    this.graphNavigatorService.getSettings(repositoryReference.id)
      .then((settings) => {
        // Drop a late response for a repository that is no longer selected.
        if (this.isCurrentRepository(repositoryReference)) {
          this.settings.set(settings);
        }
      })
      .catch((error) => {
        if (!this.isCurrentRepository(repositoryReference)) {
          return;
        }
        this.logger.error('Failed to load the graph-navigator settings', error);
        this.toastrService.error(translate('graph_navigator.settings.messages.load_failed'));
      });
  }

  /**
   * Reads the `uri` (start resource) query param and forwards it as the seed for the diagram. When
   * no `uri` is provided (e.g. the page is opened directly), the diagram starts empty.
   */
  private initSeedFromQueryParams(): void {
    const uri = this.activatedRoute.snapshot.queryParams[GraphNavigatorQueryParams.URI];
    this.seedIris.set(uri ? [uri] : []);
  }

  /**
   * Reads the `query` param (a SPARQL query, e.g. a CONSTRUCT sent from the SPARQL editor) together
   * with the `sameAs`/`inference` flags, computes its graph and forwards the resulting edges as the
   * `seedGraph` for the diagram. When no `query` is provided, the diagram is not seeded this way.
   * A graph that arrives after the diagram context changed is ignored, since a new one is loaded for that context.
   */
  private loadSeedGraphFromQueryParams(): void {
    this.loading.set(true);
    const queryParams = this.activatedRoute.snapshot.queryParams;
    const query = queryParams[GraphNavigatorQueryParams.QUERY];
    if (!query) {
      this.loading.set(false);
      return;
    }
    const inference = this.toOptionalBoolean(queryParams[GraphNavigatorQueryParams.INFERENCE]);
    const sameAs = this.toOptionalBoolean(queryParams[GraphNavigatorQueryParams.SAME_AS]);
    // every change of the diagram context sets a new reference, so the same one means the context is unchanged
    const diagramContext = this.currentRepositoryReference();
    const isContextUnchanged = () => this.currentRepositoryReference() === diagramContext;
    this.graphExploreService.loadGraphForQuery(query, inference, sameAs)
      .then((links) => {
        if (isContextUnchanged()) {
          this.seedGraph.set(links);
        }
      })
      .catch((error) => {
        if (isContextUnchanged()) {
          this.logger.error('Failed to load graph for query', error);
          this.toastrService.error(translate('graph_navigator.errors.graph_load_failed'));
        }
      })
      .finally(() => {
        if (isContextUnchanged()) {
          this.loading.set(false);
        }
      });
  }

  /**
   * Parses a query-param flag. Query params arrive as strings, so a value is `true` only when it is
   * exactly `'true'`. A missing or empty value resolves to `undefined` so the caller can fall back to
   * its default rather than forcing the flag off.
   *
   * @param value - The raw query-param value.
   * @returns `true`/`false` for an explicit value, or `undefined` when the param is absent or empty.
   */
  private toOptionalBoolean(value?: string): boolean | undefined {
    return value ? value === 'true' : undefined;
  }

  private dispatchClearDiagramEvent() {
    WindowService.getWindow().dispatchEvent(new CustomEvent(CLEAR_DIAGRAM_STORAGE_EVENT));
  }
}
