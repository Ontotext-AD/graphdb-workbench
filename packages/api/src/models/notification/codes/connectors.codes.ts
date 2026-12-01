import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the connectors topic.
 */
export const ConnectorsCodes = registerNotificationCodes({
  LIST_LOAD_FAILED: notificationCode(NotificationTopic.CONNECTORS, 'list-load-failed'),
  CREATED: notificationCode(NotificationTopic.CONNECTORS, 'created'),
  CREATE_FAILED: notificationCode(NotificationTopic.CONNECTORS, 'create-failed'),
  REPAIRED: notificationCode(NotificationTopic.CONNECTORS, 'repaired'),
  REPAIR_FAILED: notificationCode(NotificationTopic.CONNECTORS, 'repair-failed'),
  DELETED: notificationCode(NotificationTopic.CONNECTORS, 'deleted'),
  FORCE_DELETED: notificationCode(NotificationTopic.CONNECTORS, 'force-deleted'),
  REMOTE_INDEX_NOT_DELETED: notificationCode(NotificationTopic.CONNECTORS, 'remote-index-not-deleted'),
  DELETE_FAILED: notificationCode(NotificationTopic.CONNECTORS, 'delete-failed'),
  FIELD_VALUE_INVALID: notificationCode(NotificationTopic.CONNECTORS, 'field-value-invalid'),
  MAP_KEY_EMPTY: notificationCode(NotificationTopic.CONNECTORS, 'map-key-empty'),
  MAP_KEY_DUPLICATE: notificationCode(NotificationTopic.CONNECTORS, 'map-key-duplicate'),
});
