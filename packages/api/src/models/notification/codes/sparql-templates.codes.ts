import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the sparql-templates topic.
 */
export const SparqlTemplatesCodes = registerNotificationCodes({
  LIST_LOAD_FAILED: notificationCode(NotificationTopic.SPARQL_TEMPLATES, 'list-load-failed'),
  DELETED: notificationCode(NotificationTopic.SPARQL_TEMPLATES, 'deleted'),
  DELETE_FAILED: notificationCode(NotificationTopic.SPARQL_TEMPLATES, 'delete-failed'),
  CREATED: notificationCode(NotificationTopic.SPARQL_TEMPLATES, 'created'),
  UPDATED: notificationCode(NotificationTopic.SPARQL_TEMPLATES, 'updated'),
  SAVE_FAILED: notificationCode(NotificationTopic.SPARQL_TEMPLATES, 'save-failed'),
});
