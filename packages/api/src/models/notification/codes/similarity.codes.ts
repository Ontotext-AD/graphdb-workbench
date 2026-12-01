import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the similarity topic.
 */
export const SimilarityCodes = registerNotificationCodes({
  INDEXES_LOAD_FAILED: notificationCode(NotificationTopic.SIMILARITY, 'indexes-load-failed'),
  INDEX_CREATED: notificationCode(NotificationTopic.SIMILARITY, 'index-created'),
  INDEX_CREATE_FAILED: notificationCode(NotificationTopic.SIMILARITY, 'index-create-failed'),
  INDEX_DELETE_FAILED: notificationCode(NotificationTopic.SIMILARITY, 'index-delete-failed'),
  INDEX_REBUILD_FAILED: notificationCode(NotificationTopic.SIMILARITY, 'index-rebuild-failed'),
  SEARCH_QUERIES_LOAD_FAILED: notificationCode(NotificationTopic.SIMILARITY, 'search-queries-load-failed'),
  SEARCH_FAILED: notificationCode(NotificationTopic.SIMILARITY, 'search-failed'),
  QUERY_VIEW_FAILED: notificationCode(NotificationTopic.SIMILARITY, 'query-view-failed'),
  SEARCH_QUERY_CHANGED: notificationCode(NotificationTopic.SIMILARITY, 'search-query-changed'),
  ANALOGICAL_QUERY_CHANGED: notificationCode(NotificationTopic.SIMILARITY, 'analogical-query-changed'),
  QUERY_CHANGE_FAILED: notificationCode(NotificationTopic.SIMILARITY, 'query-change-failed'),
});
