import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the acl topic.
 */
export const AclCodes = registerNotificationCodes({
  RULES_LOAD_FAILED: notificationCode(NotificationTopic.ACL, 'rules-load-failed'),
  RULES_UPDATED: notificationCode(NotificationTopic.ACL, 'rules-updated'),
  RULES_UPDATE_FAILED: notificationCode(NotificationTopic.ACL, 'rules-update-failed'),
  RULES_REVERTED: notificationCode(NotificationTopic.ACL, 'rules-reverted'),
  RULES_DUPLICATED: notificationCode(NotificationTopic.ACL, 'rules-duplicated'),
});
