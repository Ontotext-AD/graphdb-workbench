import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the tracking topic.
 */
export const TrackingCodes = registerNotificationCodes({
  SETTINGS_LOAD_FAILED: notificationCode(NotificationTopic.TRACKING, 'settings-load-failed'),
  SETTINGS_SAVED: notificationCode(NotificationTopic.TRACKING, 'settings-saved'),
  SETTINGS_SAVE_FAILED: notificationCode(NotificationTopic.TRACKING, 'settings-save-failed'),
  CONSENT_APPLY_FAILED: notificationCode(NotificationTopic.TRACKING, 'consent-apply-failed'),
  COOKIE_CONSENT_LOAD_FAILED: notificationCode(NotificationTopic.TRACKING, 'cookie-consent-load-failed'),
});
