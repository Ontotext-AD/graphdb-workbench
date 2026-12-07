import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the graphs topic.
 */
export const GraphsCodes = registerNotificationCodes({
  LIST_LOAD_FAILED: notificationCode(NotificationTopic.GRAPHS, 'list-load-failed'),
  REPOSITORY_CLEARED: notificationCode(NotificationTopic.GRAPHS, 'repository-cleared'),
  REPOSITORY_CLEAR_FAILED: notificationCode(NotificationTopic.GRAPHS, 'repository-clear-failed'),
  // The server refuses to clear a repository that collects history.
  REPOSITORY_CLEAR_HISTORY_CONFLICT: notificationCode(NotificationTopic.GRAPHS, 'repository-clear-history-conflict'),
  GRAPH_CLEARED: notificationCode(NotificationTopic.GRAPHS, 'graph-cleared'),
  GRAPHS_CLEARED: notificationCode(NotificationTopic.GRAPHS, 'graphs-cleared'),
  GRAPH_CLEAR_FAILED: notificationCode(NotificationTopic.GRAPHS, 'graph-clear-failed'),
  LIST_TRUNCATED: notificationCode(NotificationTopic.GRAPHS, 'list-truncated'),
});
