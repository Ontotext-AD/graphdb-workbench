import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the resources topic.
 */
export const ResourcesCodes = registerNotificationCodes({
  DETAILS_LOAD_FAILED: notificationCode(NotificationTopic.RESOURCES, 'details-load-failed'),
  LOAD_FAILED: notificationCode(NotificationTopic.RESOURCES, 'load-failed'),
  SAVED: notificationCode(NotificationTopic.RESOURCES, 'saved'),
  SAVE_FAILED: notificationCode(NotificationTopic.RESOURCES, 'save-failed'),
});
