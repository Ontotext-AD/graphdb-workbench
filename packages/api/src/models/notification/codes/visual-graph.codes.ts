import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the visual-graph topic.
 */
export const VisualGraphCodes = registerNotificationCodes({
  CONFIGS_LOAD_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'configs-load-failed'),
  CONFIG_LOAD_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'config-load-failed'),
  CONFIG_CREATED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'config-created'),
  CONFIG_CREATE_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'config-create-failed'),
  CONFIG_SAVED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'config-saved'),
  CONFIG_SAVE_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'config-save-failed'),
  CONFIG_DELETE_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'config-delete-failed'),
  CONFIG_SAMPLES_LOAD_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'config-samples-load-failed'),
  CONFIG_NAME_MISSING: notificationCode(NotificationTopic.VISUAL_GRAPH, 'config-name-missing'),
  START_NODE_MISSING: notificationCode(NotificationTopic.VISUAL_GRAPH, 'start-node-missing'),
  START_QUERY_MISSING: notificationCode(NotificationTopic.VISUAL_GRAPH, 'start-query-missing'),
  QUERY_INVALID: notificationCode(NotificationTopic.VISUAL_GRAPH, 'query-invalid'),
  QUERY_EXPLAIN_NOT_SUPPORTED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'query-explain-not-supported'),
  QUERY_UPDATE_NOT_ALLOWED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'query-update-not-allowed'),
  GRAPH_LOAD_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'graph-load-failed'),
  QUERY_GRAPH_LOAD_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'query-graph-load-failed'),
  CONFIG_GRAPH_LOAD_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'config-graph-load-failed'),
  LINKS_LIMIT_INVALID: notificationCode(NotificationTopic.VISUAL_GRAPH, 'links-limit-invalid'),
  IRI_REQUIRED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'iri-required'),
  TAG_IRI_REQUIRED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'tag-iri-required'),
  IRI_OR_WILDCARD_REQUIRED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'iri-or-wildcard-required'),
  WILDCARD_NOT_ALLOWED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'wildcard-not-allowed'),
  WILDCARD_NOT_LAST: notificationCode(NotificationTopic.VISUAL_GRAPH, 'wildcard-not-last'),
  NODE_LINKS_LIMIT_REACHED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'node-links-limit-reached'),
  NODE_NO_NEW_LINKS: notificationCode(NotificationTopic.VISUAL_GRAPH, 'node-no-new-links'),
  NODE_EXPAND_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'node-expand-failed'),
  NODE_PROPERTIES_LOAD_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'node-properties-load-failed'),
  SAVED_GRAPHS_LOAD_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'saved-graphs-load-failed'),
  SAVED_GRAPH_OPEN_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'saved-graph-open-failed'),
  SAVED_GRAPH_SAVED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'saved-graph-saved'),
  SAVED_GRAPH_SAVE_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'saved-graph-save-failed'),
  SAVED_GRAPH_EDITED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'saved-graph-edited'),
  SAVED_GRAPH_EDIT_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'saved-graph-edit-failed'),
  SAVED_GRAPH_DELETED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'saved-graph-deleted'),
  SAVED_GRAPH_DELETE_FAILED: notificationCode(NotificationTopic.VISUAL_GRAPH, 'saved-graph-delete-failed'),
});
