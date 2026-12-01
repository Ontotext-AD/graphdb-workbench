import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the query-monitoring topic.
 */
export const QueryMonitoringCodes = registerNotificationCodes({
  ABORT_REQUESTED: notificationCode(NotificationTopic.QUERY_MONITORING, 'abort-requested'),
  ABORT_FAILED: notificationCode(NotificationTopic.QUERY_MONITORING, 'abort-failed'),
});
