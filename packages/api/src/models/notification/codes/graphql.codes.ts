import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the graphql topic.
 */
export const GraphqlCodes = registerNotificationCodes({
  ENDPOINTS_LOAD_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'endpoints-load-failed'),
  ENDPOINT_GENERATION_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'endpoint-generation-failed'),
  ENDPOINT_IMPORT_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'endpoint-import-failed'),
  ENDPOINT_SETTINGS_LOAD_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'endpoint-settings-load-failed'),
  ENDPOINT_SETTINGS_SAVED: notificationCode(NotificationTopic.GRAPHQL, 'endpoint-settings-saved'),
  ENDPOINT_SETTINGS_SAVE_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'endpoint-settings-save-failed'),
  DEFAULT_ENDPOINT_SET: notificationCode(NotificationTopic.GRAPHQL, 'default-endpoint-set'),
  DEFAULT_ENDPOINT_SET_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'default-endpoint-set-failed'),
  ENDPOINT_ACTIVATED: notificationCode(NotificationTopic.GRAPHQL, 'endpoint-activated'),
  ENDPOINT_DEACTIVATED: notificationCode(NotificationTopic.GRAPHQL, 'endpoint-deactivated'),
  ENDPOINT_STATE_CHANGE_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'endpoint-state-change-failed'),
  ENDPOINT_DELETED: notificationCode(NotificationTopic.GRAPHQL, 'endpoint-deleted'),
  ENDPOINT_DELETE_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'endpoint-delete-failed'),
  SCHEMA_EXPORT_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'schema-export-failed'),
  REPORT_LOAD_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'report-load-failed'),
  REPORT_DELETED: notificationCode(NotificationTopic.GRAPHQL, 'report-deleted'),
  REPORT_DELETE_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'report-delete-failed'),
  GENERATION_SETTINGS_LOAD_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'generation-settings-load-failed'),
  SCHEMA_SHAPES_LOAD_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'schema-shapes-load-failed'),
  SHACL_SHAPE_GRAPHS_LOAD_FAILED: notificationCode(NotificationTopic.GRAPHQL, 'shacl-shape-graphs-load-failed'),
  QUERY_ABORTED: notificationCode(NotificationTopic.GRAPHQL, 'query-aborted'),
});
