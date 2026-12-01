import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the security topic.
 */
export const SecurityCodes = registerNotificationCodes({
  ENABLED: notificationCode(NotificationTopic.SECURITY, 'enabled'),
  DISABLED: notificationCode(NotificationTopic.SECURITY, 'disabled'),
  TOGGLE_FAILED: notificationCode(NotificationTopic.SECURITY, 'toggle-failed'),
  FREE_ACCESS_ENABLED: notificationCode(NotificationTopic.SECURITY, 'free-access-enabled'),
  FREE_ACCESS_DISABLED: notificationCode(NotificationTopic.SECURITY, 'free-access-disabled'),
  FREE_ACCESS_UPDATED: notificationCode(NotificationTopic.SECURITY, 'free-access-updated'),
  FREE_ACCESS_UPDATE_FAILED: notificationCode(NotificationTopic.SECURITY, 'free-access-update-failed'),
});
