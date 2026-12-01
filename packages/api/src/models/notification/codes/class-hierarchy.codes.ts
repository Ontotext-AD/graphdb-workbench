import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the class-hierarchy topic.
 */
export const ClassHierarchyCodes = registerNotificationCodes({
  LOAD_FAILED: notificationCode(NotificationTopic.CLASS_HIERARCHY, 'load-failed'),
  ANIMATIONS_DISABLED: notificationCode(NotificationTopic.CLASS_HIERARCHY, 'animations-disabled'),
  BROWSER_SLOW: notificationCode(NotificationTopic.CLASS_HIERARCHY, 'browser-slow'),
  CLASS_COUNT_REDUCED: notificationCode(NotificationTopic.CLASS_HIERARCHY, 'class-count-reduced'),
  CLASS_COUNT_REDUCED_IE: notificationCode(NotificationTopic.CLASS_HIERARCHY, 'class-count-reduced-ie'),
  LABEL_LOAD_FAILED: notificationCode(NotificationTopic.CLASS_HIERARCHY, 'label-load-failed'),
  INSTANCES_LOAD_FAILED: notificationCode(NotificationTopic.CLASS_HIERARCHY, 'instances-load-failed'),
});
