import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the authentication topic.
 */
export const AuthenticationCodes = registerNotificationCodes({
  SIGNED_OUT: notificationCode(NotificationTopic.AUTHENTICATION, 'signed-out'),
  WRONG_CREDENTIALS: notificationCode(NotificationTopic.AUTHENTICATION, 'wrong-credentials'),
  NO_ACCESS: notificationCode(NotificationTopic.AUTHENTICATION, 'no-access'),
  TOKEN_EXPIRED: notificationCode(NotificationTopic.AUTHENTICATION, 'token-expired'),
  LOGIN_FAILED: notificationCode(NotificationTopic.AUTHENTICATION, 'login-failed'),
});
