import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the sparql topic.
 */
export const SparqlCodes = registerNotificationCodes({
  RESULTS_DOWNLOAD_FAILED: notificationCode(NotificationTopic.SPARQL, 'results-download-failed'),
  EDITOR_MESSAGE: notificationCode(NotificationTopic.SPARQL, 'editor-message'),
});
