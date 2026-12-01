import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the domain-range topic.
 */
export const DomainRangeCodes = registerNotificationCodes({
  LOAD_FAILED: notificationCode(NotificationTopic.DOMAIN_RANGE, 'load-failed'),
  NO_DATA: notificationCode(NotificationTopic.DOMAIN_RANGE, 'no-data'),
});
