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
  LEGACY_LIST_LOAD_FAILED: notificationCode(NotificationTopic.SAVED_QUERIES, 'legacy-list-load-failed'),
  LEGACY_LOAD_FAILED: notificationCode(NotificationTopic.SAVED_QUERIES, 'legacy-load-failed'),
  LEGACY_SAVED: notificationCode(NotificationTopic.SAVED_QUERIES, 'legacy-saved'),
  LEGACY_UPDATED: notificationCode(NotificationTopic.SAVED_QUERIES, 'legacy-updated'),
  LEGACY_SAVE_FAILED: notificationCode(NotificationTopic.SAVED_QUERIES, 'legacy-save-failed'),
  LEGACY_DELETED: notificationCode(NotificationTopic.SAVED_QUERIES, 'legacy-deleted'),
  LEGACY_DELETE_FAILED: notificationCode(NotificationTopic.SAVED_QUERIES, 'legacy-delete-failed'),
});
