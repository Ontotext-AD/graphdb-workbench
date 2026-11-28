import {NotificationTopic} from '../notification-topic';
import {notificationCode} from '../notification-code';

/**
 * Notification codes of the system-report topic.
 */
export const SystemReportCodes = {
  INFO_LOAD_FAILED: notificationCode(NotificationTopic.SYSTEM_REPORT, 'info-load-failed'),
  STATUS_LOAD_FAILED: notificationCode(NotificationTopic.SYSTEM_REPORT, 'status-load-failed'),
  CREATE_FAILED: notificationCode(NotificationTopic.SYSTEM_REPORT, 'create-failed'),
};
