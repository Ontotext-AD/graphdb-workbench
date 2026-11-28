import {NotificationTopic} from '../notification-topic';
import {notificationCode} from '../notification-code';

/**
 * Notification codes of the plugins topic.
 */
export const PluginsCodes = {
  LIST_LOAD_FAILED: notificationCode(NotificationTopic.PLUGINS, 'list-load-failed'),
  TOGGLE_FAILED: notificationCode(NotificationTopic.PLUGINS, 'toggle-failed'),
  ACTIVE_CHECK_FAILED: notificationCode(NotificationTopic.PLUGINS, 'active-check-failed'),
  ACTIVATE_FAILED: notificationCode(NotificationTopic.PLUGINS, 'activate-failed'),
};
