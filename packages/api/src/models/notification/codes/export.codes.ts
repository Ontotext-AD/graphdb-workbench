import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the export topic.
 */
export const ExportCodes = registerNotificationCodes({
  DOWNLOAD_FAILED: notificationCode(NotificationTopic.EXPORT, 'download-failed'),
  STATEMENTS_DOWNLOAD_FAILED: notificationCode(NotificationTopic.EXPORT, 'statements-download-failed'),
});
