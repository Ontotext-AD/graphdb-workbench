import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the cluster topic.
 */
export const ClusterCodes = registerNotificationCodes({
  CREATED: notificationCode(NotificationTopic.CLUSTER, 'created'),
  CREATE_FAILED: notificationCode(NotificationTopic.CLUSTER, 'create-failed'),
  UPDATED: notificationCode(NotificationTopic.CLUSTER, 'updated'),
  UPDATE_FAILED: notificationCode(NotificationTopic.CLUSTER, 'update-failed'),
  DELETED: notificationCode(NotificationTopic.CLUSTER, 'deleted'),
  DELETED_PARTIALLY: notificationCode(NotificationTopic.CLUSTER, 'deleted-partially'),
  DELETE_FAILED: notificationCode(NotificationTopic.CLUSTER, 'delete-failed'),
  FORM_INVALID: notificationCode(NotificationTopic.CLUSTER, 'form-invalid'),
  CONFIG_LOAD_FAILED: notificationCode(NotificationTopic.CLUSTER, 'config-load-failed'),
  TAG_ADDED: notificationCode(NotificationTopic.CLUSTER, 'tag-added'),
  TAG_ADD_FAILED: notificationCode(NotificationTopic.CLUSTER, 'tag-add-failed'),
  TAG_DELETED: notificationCode(NotificationTopic.CLUSTER, 'tag-deleted'),
  TAG_DELETE_FAILED: notificationCode(NotificationTopic.CLUSTER, 'tag-delete-failed'),
  SECONDARY_MODE_ENABLED: notificationCode(NotificationTopic.CLUSTER, 'secondary-mode-enabled'),
  SECONDARY_MODE_ENABLE_FAILED: notificationCode(NotificationTopic.CLUSTER, 'secondary-mode-enable-failed'),
  SECONDARY_MODE_DISABLED: notificationCode(NotificationTopic.CLUSTER, 'secondary-mode-disabled'),
  SECONDARY_MODE_DISABLE_FAILED: notificationCode(NotificationTopic.CLUSTER, 'secondary-mode-disable-failed'),
});
