import {ToastrPosition} from './toastr-position';
import {ToastType} from './toast-type';

/**
 * Configuration class for the entire Toastr container.
 * Provides settings to control the behavior of all toast notifications.
 */
export class ToastrConfig {
  private static instance: ToastrConfig;

  /**
   * The time in milliseconds a toast is shown, by severity. See {@link ToastConfig.timeout}.
   */
  timeouts: Record<ToastType, number>;

  /**
   * The position of the toast container on the screen.
   */
  position: ToastrPosition;

  private constructor(config: ToastrConfig) {
    this.timeouts = config.timeouts;
    this.position = config.position;
  }

  /**
   * Returns the default configuration for toast notifications.
   * @returns {ToastrConfig} The singleton instance of ToastrConfig with default settings
   */
  static getDefaultConfig(): ToastrConfig {
    if(!this.instance) {
      this.instance = new ToastrConfig({
        timeouts: {
          [ToastType.ERROR]: 10000,
          [ToastType.WARNING]: 8000,
          [ToastType.SUCCESS]: 5000,
          [ToastType.INFO]: 5000,
        },
        position: ToastrPosition.BOTTOM_RIGHT,
      });
    }
    return this.instance;
  }
}
