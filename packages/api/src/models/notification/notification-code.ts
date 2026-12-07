import {NotificationTopic} from './notification-topic';

/**
 * Identifies a notification by its topic and code. Its text is looked up as `notifications.<topic>.<code>`.
 */
export interface NotificationCode {
  /** The area the cause belongs to. */
  readonly topic: NotificationTopic;
  /** Names the event, unique within the topic. */
  readonly code: string;
}

/**
 * Defines a notification code. Call it only in the `codes/*.codes.ts` files; code that raises a notification
 * uses their entries.
 *
 * @param topic - The area the cause belongs to.
 * @param code - Names the event, in kebab-case, unique within the topic.
 * @returns The notification code.
 */
export function notificationCode(topic: NotificationTopic, code: string): NotificationCode {
  return {topic, code};
}

/**
 * A topic's notification codes, by name.
 */
export type NotificationCodes = Record<string, NotificationCode>;

/**
 * Registers a topic's notification codes. It checks at compile time that every entry is a notification code and
 * returns the codes unchanged, with their names.
 *
 * @param codes - The topic's codes, by name.
 * @returns The same codes.
 */
export function registerNotificationCodes<T extends NotificationCodes>(codes: T): T {
  return codes;
}
