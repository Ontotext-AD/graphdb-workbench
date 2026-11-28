import {NotificationTopic} from '../notification-topic';
import {notificationCode} from '../notification-code';

/**
 * Notification codes of the query-monitoring topic.
 */
export const QueryMonitoringCodes = {
  ABORT_REQUESTED: notificationCode(NotificationTopic.QUERY_MONITORING, 'abort-requested'),
  ABORT_FAILED: notificationCode(NotificationTopic.QUERY_MONITORING, 'abort-failed'),
};
