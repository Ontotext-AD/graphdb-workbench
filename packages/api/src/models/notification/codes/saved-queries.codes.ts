import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the saved-queries topic.
 */
export const SavedQueriesCodes = registerNotificationCodes({
  LIST_LOAD_FAILED: notificationCode(NotificationTopic.SAVED_QUERIES, 'list-load-failed'),
  LOAD_FAILED: notificationCode(NotificationTopic.SAVED_QUERIES, 'load-failed'),
  SHARED_LOAD_FAILED: notificationCode(NotificationTopic.SAVED_QUERIES, 'shared-load-failed'),
  SAVED: notificationCode(NotificationTopic.SAVED_QUERIES, 'saved'),
  UPDATED: notificationCode(NotificationTopic.SAVED_QUERIES, 'updated'),
  SAVE_FAILED: notificationCode(NotificationTopic.SAVED_QUERIES, 'save-failed'),
  DELETED: notificationCode(NotificationTopic.SAVED_QUERIES, 'deleted'),
  DELETE_FAILED: notificationCode(NotificationTopic.SAVED_QUERIES, 'delete-failed'),
});
