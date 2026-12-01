import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the rdf-rank topic.
 */
export const RdfRankCodes = registerNotificationCodes({
  STATUS_LOAD_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'status-load-failed'),
  PLUGIN_CHECK_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'plugin-check-failed'),
  FILTERING_STATUS_LOAD_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'filtering-status-load-failed'),
  FILTERS_LOAD_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'filters-load-failed'),
  INCLUDE_EXPLICIT_LOAD_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'include-explicit-load-failed'),
  INCLUDE_IMPLICIT_LOAD_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'include-implicit-load-failed'),
  COMPUTE_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'compute-failed'),
  INCREMENTAL_COMPUTE_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'incremental-compute-failed'),
  INTERRUPT_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'interrupt-failed'),
  FILTERING_TOGGLE_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'filtering-toggle-failed'),
  INCLUDE_EXPLICIT_TOGGLE_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'include-explicit-toggle-failed'),
  INCLUDE_IMPLICIT_TOGGLE_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'include-implicit-toggle-failed'),
  FILTER_ADD_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'filter-add-failed'),
  IRI_INVALID: notificationCode(NotificationTopic.RDF_RANK, 'iri-invalid'),
  FILTER_DELETE_FAILED: notificationCode(NotificationTopic.RDF_RANK, 'filter-delete-failed'),
});
