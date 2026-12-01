import {NotificationTopic, NotificationType} from '@ontotext/workbench-api';

/**
 * A notification raised from a test page.
 */
export interface TestNotification {
  /** The severity. */
  type: NotificationType;
  /** The topic of the code. */
  topic: NotificationTopic;
  /** The code, unique within the topic. */
  code: string;
  /** Values shown in the message. */
  parameters?: Record<string, unknown>;
  /** Context such as the server's error text; the toast shows only `error`. */
  details?: Record<string, string>;
  /** The route the user goes to by selecting the notification. */
  link?: string;
}
