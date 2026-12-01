import {NotificationType} from './notification-type';
import {IdModel} from '../common/id-model';
import {NotificationCode} from './notification-code';

/**
 * A notification raised with a code from the registry. Build it with {@link Notification.error} and the other
 * severity methods.
 */
export class Notification extends IdModel<Notification> {

  /**
   * The registry code. Its text is looked up as `notifications.<topic>.<code>`.
   */
  readonly code: NotificationCode;

  /**
   * The severity.
   */
  type?: NotificationType;

  /**
   * Values that identify which problem it is. They are shown in the message.
   */
  parameters?: Record<string, unknown>;

  /**
   * Context that does not identify the problem, such as the server's error text. The toast shows only `error`.
   */
  details?: Record<string, string>;

  /**
   * The route the user goes to by selecting the notification.
   */
  link?: string;

  /**
   * Creates a notification with the given registry code.
   *
   * @param code - The registry code.
   */
  constructor(code: NotificationCode) {
    super();
    this.code = code;
  }

  /**
   * Sets the severity.
   *
   * @param type - The severity.
   * @returns This notification instance for method chaining.
   */
  withType(type: NotificationType): this {
    this.type = type;
    return this;
  }

  /**
   * Sets the parameters, replacing any set before.
   *
   * @param parameters - Values that identify which problem it is.
   * @returns This notification instance for method chaining.
   */
  withParameters(parameters: Record<string, unknown>): this {
    this.parameters = parameters;
    return this;
  }

  /**
   * Sets the details, replacing any set before.
   *
   * @param details - Context such as the server's error text, e.g. `{error: getError(response)}`.
   * @returns This notification instance for method chaining.
   */
  withDetails(details: Record<string, string>): this {
    this.details = details;
    return this;
  }

  /**
   * Sets the route the user goes to by selecting the notification.
   *
   * @param route - A Workbench route, such as `autocomplete`.
   * @returns This notification instance for method chaining.
   */
  withLink(route: string): this {
    this.link = route;
    return this;
  }

  /**
   * Creates an info notification.
   *
   * @param code - The registry code.
   * @returns The notification.
   */
  static info(code: NotificationCode): Notification {
    return new Notification(code).withType(NotificationType.INFO);
  }

  /**
   * Creates an error notification.
   *
   * @param code - The registry code.
   * @returns The notification.
   */
  static error(code: NotificationCode): Notification {
    return new Notification(code).withType(NotificationType.ERROR);
  }

  /**
   * Creates a warning notification.
   *
   * @param code - The registry code.
   * @returns The notification.
   */
  static warning(code: NotificationCode): Notification {
    return new Notification(code).withType(NotificationType.WARNING);
  }

  /**
   * Creates a success notification.
   *
   * @param code - The registry code.
   * @returns The notification.
   */
  static success(code: NotificationCode): Notification {
    return new Notification(code).withType(NotificationType.SUCCESS);
  }
}
