import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the namespaces topic.
 */
export const NamespacesCodes = registerNotificationCodes({
  LOAD_FAILED: notificationCode(NotificationTopic.NAMESPACES, 'load-failed'),
  KNOWN_PREFIXES_ADD_FAILED: notificationCode(NotificationTopic.NAMESPACES, 'known-prefixes-add-failed'),
  SAVED: notificationCode(NotificationTopic.NAMESPACES, 'saved'),
  SAVE_FAILED: notificationCode(NotificationTopic.NAMESPACES, 'save-failed'),
  PREFIX_CHANGE_FAILED: notificationCode(NotificationTopic.NAMESPACES, 'prefix-change-failed'),
  DELETED: notificationCode(NotificationTopic.NAMESPACES, 'deleted'),
  DELETED_MANY: notificationCode(NotificationTopic.NAMESPACES, 'deleted-many'),
  DELETE_FAILED: notificationCode(NotificationTopic.NAMESPACES, 'delete-failed'),
  PREFIX_INVALID: notificationCode(NotificationTopic.NAMESPACES, 'prefix-invalid'),
  NAMESPACE_MISSING: notificationCode(NotificationTopic.NAMESPACES, 'namespace-missing'),
  LEGACY_KNOWN_PREFIXES_ADD_FAILED: notificationCode(NotificationTopic.NAMESPACES, 'legacy-known-prefixes-add-failed'),
});
