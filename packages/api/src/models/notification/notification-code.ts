import {NotificationTopic} from './notification-topic';

/**
 * Identifies a notification by its topic and code. Its text is looked up as `notifications.<topic>.<code>`.
 */
export interface NotificationCode {
  /** The area the cause belongs to. */
  readonly topic: NotificationTopic;
  /** Names the event, unique within the topic. */
  readonly code: string;
  /** Overrides whether the notification is retained in the panel. The default depends on the severity. */
  readonly shouldRetain?: boolean;
}

/**
 * Defines a notification code. Call it only in the `codes/*.codes.ts` files; code that raises a notification
 * uses their entries.
 *
 * @param topic - The area the cause belongs to.
 * @param code - Names the event, in kebab-case, unique within the topic.
 * @param shouldRetain - Overrides whether the notification is retained in the panel.
 * @returns The notification code.
 */
export function notificationCode(topic: NotificationTopic, code: string, shouldRetain?: boolean): NotificationCode {
  return {topic, code, shouldRetain};
}
