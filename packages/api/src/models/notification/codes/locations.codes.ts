import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the locations topic.
 */
export const LocationsCodes = registerNotificationCodes({
  LOAD_FAILED: notificationCode(NotificationTopic.LOCATIONS, 'load-failed'),
  ADD_FAILED: notificationCode(NotificationTopic.LOCATIONS, 'add-failed'),
  EDIT_FAILED: notificationCode(NotificationTopic.LOCATIONS, 'edit-failed'),
  DELETE_FAILED: notificationCode(NotificationTopic.LOCATIONS, 'delete-failed'),
});
