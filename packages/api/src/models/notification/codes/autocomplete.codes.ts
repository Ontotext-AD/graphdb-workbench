import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the autocomplete topic.
 */
export const AutocompleteCodes = registerNotificationCodes({
  OFF: notificationCode(NotificationTopic.AUTOCOMPLETE, 'off'),
  STATUS_LOAD_FAILED: notificationCode(NotificationTopic.AUTOCOMPLETE, 'status-load-failed'),
  IRI_INDEXING_STATUS_LOAD_FAILED: notificationCode(NotificationTopic.AUTOCOMPLETE, 'iri-indexing-status-load-failed'),
  INDEX_STATUS_LOAD_FAILED: notificationCode(NotificationTopic.AUTOCOMPLETE, 'index-status-load-failed'),
  LABEL_CONFIG_LOAD_FAILED: notificationCode(NotificationTopic.AUTOCOMPLETE, 'label-config-load-failed'),
  LABEL_IRI_INVALID: notificationCode(NotificationTopic.AUTOCOMPLETE, 'label-iri-invalid'),
  LABEL_CONFIG_SAVE_FAILED: notificationCode(NotificationTopic.AUTOCOMPLETE, 'label-config-save-failed'),
  LABEL_CONFIG_REMOVE_FAILED: notificationCode(NotificationTopic.AUTOCOMPLETE, 'label-config-remove-failed'),
  PLUGIN_CHECK_FAILED: notificationCode(NotificationTopic.AUTOCOMPLETE, 'plugin-check-failed'),
  ENABLE_FAILED: notificationCode(NotificationTopic.AUTOCOMPLETE, 'enable-failed'),
  DISABLE_FAILED: notificationCode(NotificationTopic.AUTOCOMPLETE, 'disable-failed'),
  IRI_INDEXING_TOGGLE_FAILED: notificationCode(NotificationTopic.AUTOCOMPLETE, 'iri-indexing-toggle-failed'),
  BUILD_FAILED: notificationCode(NotificationTopic.AUTOCOMPLETE, 'build-failed'),
  INTERRUPT_FAILED: notificationCode(NotificationTopic.AUTOCOMPLETE, 'interrupt-failed'),
  LEGACY_OFF: notificationCode(NotificationTopic.AUTOCOMPLETE, 'legacy-off'),
});
