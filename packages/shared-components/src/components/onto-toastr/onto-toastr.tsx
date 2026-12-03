import {Component, h, Listen, State} from '@stencil/core';
import {
  ToastMessage,
  ToastType,
  ToastrConfig,
  WindowService,
  navigate
} from '@ontotext/workbench-api';
import {ToastGroup} from './models/toast-group';

const toastTypeToIconMap = {
  [ToastType.INFO]: 'ri-information-2-line',
  [ToastType.SUCCESS]: 'ri-checkbox-circle-line',
  [ToastType.WARNING]: 'ri-alert-line',
  [ToastType.ERROR]: 'ri-close-circle-line',
};

/** The highest count the badge shows. */
const MAX_BADGE_COUNT = 99;

const formatBadgeCount = (count: number) => count > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : `${count}`;

/**
 * Displays toasts. Open toasts of one severity form a toast group: the newest toast is in front, and a badge counts
 * the open toasts. Clicking the badge expands the group.
 */
@Component({
  tag: 'onto-toastr',
  styleUrl: 'onto-toastr.scss'
})
export class OntoToastr {
  /** The toast groups by severity, in the order they last received a toast. */
  @State() private groups = new Map<ToastType, ToastGroup>();

  private readonly toastToTimeout = new Map<ToastMessage, number>();

  /** Configuration options, such as toast timeout */
  private readonly config = ToastrConfig.getDefaultConfig();

  disconnectedCallback() {
    this.toastToTimeout.forEach((timeout) => clearTimeout(timeout));
  }

  /**
   * Shows a toast for each `create-toast-event`. Stencil queues the events that arrive before the component loads.
   */
  @Listen('create-toast-event', {target: 'body'})
  onToastCreate(event: CustomEvent<ToastMessage>) {
    this.addToast(event.detail);
  }

  render() {
    // The page keeps the groups in a fixed order, because moving an element replays its animations. The order class
    // puts the group that received a toast last at the top.
    const groups = [...this.groups.values()].sort((a, b) => a.type.localeCompare(b.type));
    const byRecency = [...this.groups.keys()].reverse();
    return (
      <section style={{display: groups.length ? 'flex' : 'none'}}
        class={`onto-toastr-container ${this.config.position}`}>
        {groups.map((group) => (
          <div class={`toast-group toast-group-order-${byRecency.indexOf(group.type)}`} key={group.type}
            data-test={`toast-group-${group.type}`}
            onMouseEnter={this.onGroupMouseEnter(group.type)}
            onMouseLeave={this.onGroupMouseLeave(group.type)}>
            {group.isExpanded ? this.renderList(group) : this.renderFront(group)}
          </div>
        ))}
      </section>
    );
  }

  private renderFront(group: ToastGroup) {
    const {front, behind, badgeCount} = group;
    const isJoining = group.isJoining();
    return [
      // Keeps the space above the group free while the joining toast holds there.
      isJoining ?
        <div class="toast-slot" key={`slot-${front.id}`} aria-hidden="true">
          <div>{this.renderCopy(front)}</div>
        </div> : null,
      <div class="toast-front" key="front">
        {isJoining ?
          <div class="toast-behind" key={`behind-${front.id}`} aria-hidden="true" data-test="toast-behind">
            {this.renderCopy(behind)}
          </div> : ''}
        {/* Keyed by the toast, so the joining animation plays once for each toast that joins. */}
        <div class={{'toast-in-front': true, 'toast-joining': isJoining}} key={`front-${front.id}`}
          data-test="toast-in-front" onAnimationEnd={this.onJoinAnimationEnd(group.type)}>
          {this.renderToast(front)}
        </div>
        {badgeCount > 1 ?
          <button type="button" class="toast-group-badge" data-test="toast-group-badge"
            onClick={this.onBadgeClick(group.type)}>
            {/* Keyed by the toast that landed last, so the bump replays when a toast lands and not when one closes. */}
            <span key={`count-${group.lastLanded?.id}`} aria-hidden="true" data-test="toast-group-badge-count"
              class={{'toast-group-badge-count': true, 'toast-appearing': group.isBadgeNew}}>
              {formatBadgeCount(badgeCount)}
            </span>
            {/* Keyed by the count, because translate-label translates its parameters only when it connects. */}
            <translate-label key={`name-${badgeCount}`} class="screen-reader-only" data-test="toast-group-badge-name"
              labelKey={`toastr.show_all.${group.type}`}
              translationParameters={[{key: 'count', value: `${badgeCount}`}]}>
            </translate-label>
          </button> : ''}
      </div>
    ];
  }

  private renderList(group: ToastGroup) {
    return (
      <div class="toast-list" data-test="toast-list">
        {group.toasts.map((toast) => this.renderToast(toast))}
      </div>
    );
  }

  private renderToast(toast: ToastMessage) {
    return (
      <div class={`onto-toast toast ${toast.type}${toast.config?.link ? ' toast-link' : ''}`} key={toast.id}
        data-test={`toast-${toast.type}`}
        onMouseEnter={this.onToastMouseEnter(toast)}
        onMouseLeave={this.onToastMouseLeave(toast)}
        onClick={this.handleToastClick(toast)}
        onKeyUp={this.handleKeyUp(toast)}>
        <i class={`${toastTypeToIconMap[toast.type]}`}></i>
        <span>
          <div class="toast-message" data-test="toast-message" innerHTML={toast.message}></div>
          {toast.config?.details ? <div class="toast-details" data-test="toast-details">{toast.config.details}</div> : ''}
        </span>
      </div>
    );
  }

  /**
   * Renders an inert copy of a toast, without handlers and test ids.
   *
   * @param toast - The toast to copy.
   */
  private renderCopy(toast: ToastMessage) {
    return (
      <div class={`onto-toast toast ${toast.type}${toast.config?.link ? ' toast-link' : ''}`}>
        <i class={`${toastTypeToIconMap[toast.type]}`}></i>
        <span>
          <div class="toast-message" innerHTML={toast.message}></div>
          {toast.config?.details ? <div class="toast-details">{toast.config.details}</div> : ''}
        </span>
      </div>
    );
  }

  /**
   * Adds a toast to the group of its severity and moves the group to the top.
   *
   * @param toast - The toast to add.
   */
  private addToast(toast: ToastMessage): void {
    const group = this.groups.get(toast.type) ?? new ToastGroup(toast.type);
    group.add(toast);
    const groups = new Map(this.groups);
    groups.delete(group.type);
    groups.set(group.type, group);
    this.groups = groups;
    if (!group.isPaused) {
      this.setTimeoutForToast(toast);
    }
  }

  /**
   * Removes a toast from its group, and the group when no toast is left.
   *
   * @param toast - The toast to remove.
   */
  private removeToast(toast: ToastMessage): void {
    this.clearToastTimeout(toast);
    const group = this.groups.get(toast.type);
    if (!group) {
      return;
    }
    group.remove(toast);
    const groups = new Map(this.groups);
    if (group.isEmpty()) {
      groups.delete(group.type);
    }
    this.groups = groups;
  }

  private onGroupMouseEnter(type: ToastType): EventListener {
    return () => {
      const group = this.groups.get(type);
      // An expanded group pauses toast by toast.
      if (group && !group.isExpanded) {
        group.pauseTimer();
        group.toasts.forEach((toast) => this.clearToastTimeout(toast));
      }
    };
  }

  private onGroupMouseLeave(type: ToastType): EventListener {
    return () => {
      const group = this.groups.get(type);
      group?.resumeTimer();
      // Also restarts a hovered toast that got no mouse leave, which happens when the page moves it under the pointer.
      group?.toasts
        .filter((toast) => !this.toastToTimeout.has(toast))
        .forEach((toast) => this.setTimeoutForToast(toast));
    };
  }

  private onToastMouseEnter(toast: ToastMessage): EventListener {
    return () => {
      if (this.isPausedPerToast(toast)) {
        this.clearToastTimeout(toast);
      }
    };
  }

  private onToastMouseLeave(toast: ToastMessage): EventListener {
    return () => {
      if (this.isPausedPerToast(toast)) {
        this.setTimeoutForToast(toast);
      }
    };
  }

  private isPausedPerToast(toast: ToastMessage): boolean {
    return !!this.groups.get(toast.type)?.isPausedPerToast();
  }

  private onJoinAnimationEnd(type: ToastType) {
    return (event: AnimationEvent) => {
      // Ignores the animations of the elements inside.
      if (event.target === event.currentTarget) {
        this.groups.get(type)?.land();
        this.groups = new Map(this.groups);
      }
    };
  }

  private onBadgeClick(type: ToastType): EventListener {
    return () => {
      this.groups.get(type)?.expand();
      this.groups = new Map(this.groups);
    };
  }

  /**
   * Sets a timeout for automatic removal of a toast message.
   * The value of the timeout is determined by the toast's configuration, or the default timeout, if
   * the toast hasn't provided a value
   *
   * @param toast - The toast message to set timeout for
   */
  private setTimeoutForToast(toast: ToastMessage): void {
    this.clearToastTimeout(toast);
    const timeout = WindowService.getWindow().setTimeout(() => this.removeToast(toast),
      toast.config?.timeout || this.config.timeout);
    this.toastToTimeout.set(toast, timeout);
  }

  private clearToastTimeout(toast: ToastMessage) {
    clearTimeout(this.toastToTimeout.get(toast));
    this.toastToTimeout.delete(toast);
  }

  /**
   * Handle click events on toast messages.
   * Executes the configured onClick callback for the toast message, if provided.
   * Removes the toast message, if the removeOnClick configuration is enabled.
   *
   * @param toast - The clicked toast message
   * @returns An event handler function that processes click events on the toast
   */
  private handleToastClick(toast: ToastMessage) {
    return (event: Event) => {
      if (toast.config?.onClick) {
        toast.config.onClick(event);
      }

      if (toast.config?.link) {
        navigate(toast.config.link);
      }

      if (toast.config?.removeOnClick || toast.config?.link) {
        this.removeToast(toast);
      }
    };
  }

  private handleKeyUp(toast: ToastMessage) {
    return (event: KeyboardEvent) => {
      if (event.key === 'Enter') {
        this.handleToastClick(toast);
      }
    };
  }
}
