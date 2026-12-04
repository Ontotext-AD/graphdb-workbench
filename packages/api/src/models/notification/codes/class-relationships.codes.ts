import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the class-relationships topic.
 */
export const ClassRelationshipsCodes = registerNotificationCodes({
  LOAD_FAILED: notificationCode(NotificationTopic.CLASS_RELATIONSHIPS, 'load-failed'),
  STATUS_LOAD_FAILED: notificationCode(NotificationTopic.CLASS_RELATIONSHIPS, 'status-load-failed'),
  CALCULATION_FAILED: notificationCode(NotificationTopic.CLASS_RELATIONSHIPS, 'calculation-failed'),
  FORCE_COUNT_FAILED: notificationCode(NotificationTopic.CLASS_RELATIONSHIPS, 'force-count-failed'),
});
