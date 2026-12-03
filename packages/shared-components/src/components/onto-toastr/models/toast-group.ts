import {ToastMessage, ToastType} from '@ontotext/workbench-api';

/**
 * The toast group of one severity.
 */
export class ToastGroup {
  private _lastToast?: ToastMessage;
  private readonly _toasts: ToastMessage[] = [];
  private _isExpanded = false;
  private _isPaused = false;
  private _isBadgeNew = false;
  private _lastLanded?: ToastMessage;

  constructor(private readonly _type: ToastType) {
  }

  /**
   * The severity of the toasts in the group.
   */
  get type(): ToastType {
    return this._type;
  }

  /**
   * The toasts in the group, newest first.
   */
  get toasts(): readonly ToastMessage[] {
    return this._toasts;
  }

  /**
   * The newest toast, shown in front of the collapsed group.
   */
  get front(): ToastMessage {
    return this._toasts[0];
  }

  /**
   * The toast right behind the one in front, if any.
   */
  get behind(): ToastMessage | undefined {
    return this._toasts[1];
  }

  /**
   * Whether the badge appeared with the toast that landed last, which made the group two toasts.
   */
  get isBadgeNew(): boolean {
    return this._isBadgeNew;
  }

  /**
   * The toast that landed in front last. It changes when a toast lands, not when one closes.
   */
  get lastLanded(): ToastMessage | undefined {
    return this._lastLanded;
  }

  /**
   * The count on the badge: the open toasts, without one still joining.
   */
  get badgeCount(): number {
    return this.isJoining() ? this._toasts.length - 1 : this._toasts.length;
  }

  /**
   * Whether the group lists all its toasts.
   */
  get isExpanded(): boolean {
    return this._isExpanded;
  }

  /**
   * Whether the timers of all toasts in the group are paused, from hovering it collapsed until the pointer leaves.
   */
  get isPaused(): boolean {
    return this._isPaused;
  }

  /**
   * Adds a toast in front.
   *
   * @param toast - The toast to add.
   */
  add(toast: ToastMessage): void {
    // A toast still joining lands, so the badge counts it, when another toast takes its place.
    this.land();
    this._lastToast = toast;
    this._toasts.unshift(toast);
  }

  /**
   * Lands the joining toast in front, if any.
   */
  land(): void {
    if (!this.isJoining()) {
      return;
    }
    this._lastLanded = this._lastToast;
    this._isBadgeNew = this._toasts.length === 2;
  }

  /**
   * Removes a toast from the group.
   *
   * @param toast - The toast to remove. A toast not in the group is ignored.
   */
  remove(toast: ToastMessage): void {
    const index = this._toasts.indexOf(toast);
    if (index !== -1) {
      this._toasts.splice(index, 1);
    }
  }

  /**
   * Lists all toasts of the group. A group doesn't collapse again.
   */
  expand(): void {
    this._isExpanded = true;
  }

  /**
   * Pauses the timers of all toasts in the group.
   */
  pauseTimer(): void {
    this._isPaused = true;
  }

  /**
   * Runs the timers of the toasts in the group again.
   */
  resumeTimer(): void {
    this._isPaused = false;
  }

  /**
   * Whether hovering a toast pauses only that toast.
   *
   * @returns true in an expanded group once the pointer has left it since it expanded. Until then the whole group
   * stays paused.
   */
  isPausedPerToast(): boolean {
    return this._isExpanded && !this._isPaused;
  }

  /**
   * Whether the group has no toasts left.
   *
   * @returns true when the last toast was removed.
   */
  isEmpty(): boolean {
    return !this._toasts.length;
  }

  /**
   * Whether the toast in front is shown joining the group.
   *
   * @returns true when the toast in front is the last one added to the collapsed group, over a toast still open, and
   * has not landed yet.
   */
  isJoining(): boolean {
    return !this._isExpanded && this._toasts.length > 1 && this._toasts[0] === this._lastToast &&
      this._lastLanded !== this._lastToast;
  }
}
