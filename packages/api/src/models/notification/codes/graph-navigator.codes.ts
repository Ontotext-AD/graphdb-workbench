import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the graph-navigator topic.
 */
export const GraphNavigatorCodes = registerNotificationCodes({
  REQUIRED_SETTING_MISSING: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'required-setting-missing'),
  DATA_FETCH_FAILED: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'data-fetch-failed'),
  DIAGRAM_LOAD_FAILED: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'diagram-load-failed'),
  DIAGRAM_IMPORT_FAILED: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'diagram-import-failed'),
  LOCAL_DIAGRAM_READ_FAILED: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'local-diagram-read-failed'),
  LOCAL_DIAGRAM_SAVE_FAILED: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'local-diagram-save-failed'),
  UI_CONFIG_UNKNOWN: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'ui-config-unknown'),
  UNEXPECTED_ERROR: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'unexpected-error'),
  SETTINGS_LOAD_FAILED: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'settings-load-failed'),
  SETTINGS_UPLOADED: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'settings-uploaded'),
  SETTINGS_UPLOAD_FAILED: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'settings-upload-failed'),
  SETTINGS_RESET: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'settings-reset'),
  SETTINGS_RESET_FAILED: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'settings-reset-failed'),
  SETTINGS_EXPORT_FAILED: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'settings-export-failed'),
  GRAPH_LOAD_FAILED: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'graph-load-failed'),
  AUTOCOMPLETE_OFF: notificationCode(NotificationTopic.GRAPH_NAVIGATOR, 'autocomplete-off'),
});
