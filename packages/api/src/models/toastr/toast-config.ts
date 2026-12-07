import {TranslationParameter} from '../translation';

/**
 * Configuration class for individual toast messages.
 * Configuration options here will override the global ToastrConfig settings.
 */
export class ToastConfig {
  /**
   * The duration in milliseconds for which the toast notification will be displayed.
   */
  timeout?: number;

  /**
   * A function to be called when the toast notification is clicked.
   */
  onClick?: (event: Event) => void;

  /**
   * Remove the toast notification when it is clicked.
   */
  removeOnClick?: boolean;

  /**
   * The title of the toast notification.
   */
  title?: string;

  /**
   * Translation parameters for the toast message.
   */
  translationParams?: TranslationParameter[];

  /**
   * The route to go to when the toast is clicked. The toast closes on click.
   */
  link?: string;

  /**
   * Plain text shown under the message.
   */
  details?: string;

  constructor(data?: Partial<ToastConfig>) {
    this.timeout = data?.timeout || 5000;
    this.onClick = data?.onClick;
    this.removeOnClick = data?.removeOnClick || false;
    this.title = data?.title;
    this.translationParams = data?.translationParams;
    this.link = data?.link;
    this.details = data?.details;
  }
}
