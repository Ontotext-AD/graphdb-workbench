import {NotificationTopic, NotificationType} from '@ontotext/workbench-api';

/**
 * A notification raised from a test page.
 */
export interface TestNotification {
  type: NotificationType;
  topic: NotificationTopic;
  code: string;
  parameters?: Record<string, unknown>;
  details?: Record<string, string>;
  link?: string;
}
