import {NotificationTopic} from '../notification-topic';
import {notificationCode} from '../notification-code';

/**
 * Notification codes of the sparql topic.
 */
export const SparqlCodes = {
  RESULTS_DOWNLOAD_FAILED: notificationCode(NotificationTopic.SPARQL, 'results-download-failed'),
  EDITOR_MESSAGE: notificationCode(NotificationTopic.SPARQL, 'editor-message'),
};
