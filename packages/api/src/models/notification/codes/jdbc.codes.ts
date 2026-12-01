import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the jdbc topic.
 */
export const JdbcCodes = registerNotificationCodes({
  CONFIGS_LOAD_FAILED: notificationCode(NotificationTopic.JDBC, 'configs-load-failed'),
  CONFIG_DELETE_FAILED: notificationCode(NotificationTopic.JDBC, 'config-delete-failed'),
  CONFIG_SAVE_FAILED: notificationCode(NotificationTopic.JDBC, 'config-save-failed'),
  CONFIG_SAVED: notificationCode(NotificationTopic.JDBC, 'config-saved'),
  CONFIG_UPDATED: notificationCode(NotificationTopic.JDBC, 'config-updated'),
  PREVIEW_EMPTY: notificationCode(NotificationTopic.JDBC, 'preview-empty'),
  PREVIEW_FAILED: notificationCode(NotificationTopic.JDBC, 'preview-failed'),
  COLUMNS_MISSING: notificationCode(NotificationTopic.JDBC, 'columns-missing'),
  COLUMN_NAMES_SUGGESTION_FAILED: notificationCode(NotificationTopic.JDBC, 'column-names-suggestion-failed'),
  COLUMN_TYPES_SUGGESTION_FAILED: notificationCode(NotificationTopic.JDBC, 'column-types-suggestion-failed'),
  COLUMN_TYPE_SUGGESTION_FAILED: notificationCode(NotificationTopic.JDBC, 'column-type-suggestion-failed'),
  COLUMN_TYPE_SUGGESTED: notificationCode(NotificationTopic.JDBC, 'column-type-suggested'),
  COLUMN_TYPE_UNCHANGED: notificationCode(NotificationTopic.JDBC, 'column-type-unchanged'),
});
