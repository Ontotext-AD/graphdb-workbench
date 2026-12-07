import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the import topic.
 */
export const ImportCodes = registerNotificationCodes({
  STOP_FAILED: notificationCode(NotificationTopic.IMPORT, 'stop-failed'),
  DEFAULT_SETTINGS_LOAD_FAILED: notificationCode(NotificationTopic.IMPORT, 'default-settings-load-failed'),
  FILES_LOAD_FAILED: notificationCode(NotificationTopic.IMPORT, 'files-load-failed'),
  STATUS_CLEAR_FAILED: notificationCode(NotificationTopic.IMPORT, 'status-clear-failed'),
  UPLOAD_LIMIT_LOAD_FAILED: notificationCode(NotificationTopic.IMPORT, 'upload-limit-load-failed'),
  SERVER_FILES_IMPORT_FAILED: notificationCode(NotificationTopic.IMPORT, 'server-files-import-failed'),
  FILE_NOT_FOUND: notificationCode(NotificationTopic.IMPORT, 'file-not-found'),
  FILE_TOO_LARGE: notificationCode(NotificationTopic.IMPORT, 'file-too-large'),
  BZIP2_NOT_SUPPORTED: notificationCode(NotificationTopic.IMPORT, 'bzip2-not-supported'),
  FILE_UPLOAD_FAILED: notificationCode(NotificationTopic.IMPORT, 'file-upload-failed'),
  UPLOAD_FAILED: notificationCode(NotificationTopic.IMPORT, 'upload-failed'),
  TEXT_IMPORT_FAILED: notificationCode(NotificationTopic.IMPORT, 'text-import-failed'),
  TEXT_UPDATE_FAILED: notificationCode(NotificationTopic.IMPORT, 'text-update-failed'),
  URL_IMPORT_FAILED: notificationCode(NotificationTopic.IMPORT, 'url-import-failed'),
  GRAPH_ALREADY_LISTED: notificationCode(NotificationTopic.IMPORT, 'graph-already-listed'),
});
