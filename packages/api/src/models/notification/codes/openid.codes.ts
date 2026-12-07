import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the openid topic.
 */
export const OpenIdCodes = registerNotificationCodes({
  TOKEN_REFRESH_FAILED: notificationCode(NotificationTopic.OPENID, 'token-refresh-failed'),
  TOKEN_RETRIEVAL_FAILED: notificationCode(NotificationTopic.OPENID, 'token-retrieval-failed'),
  PKCE_STATE_INVALID: notificationCode(NotificationTopic.OPENID, 'pkce-state-invalid'),
  USER_NO_ACCESS: notificationCode(NotificationTopic.OPENID, 'user-no-access'),
  AUTH_FLOW_UNKNOWN: notificationCode(NotificationTopic.OPENID, 'auth-flow-unknown'),
});
