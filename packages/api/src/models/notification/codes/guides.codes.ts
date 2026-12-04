import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the guides topic.
 */
export const GuidesCodes = registerNotificationCodes({
  // Free text from an external guide plugin, passed as the `message` parameter.
  PLUGIN_MESSAGE: notificationCode(NotificationTopic.GUIDES, 'plugin-message'),
  NOT_FOUND: notificationCode(NotificationTopic.GUIDES, 'not-found'),
  START_FAILED: notificationCode(NotificationTopic.GUIDES, 'start-failed'),
  STEP_FAILED: notificationCode(NotificationTopic.GUIDES, 'step-failed'),
  // The translated text of the guide step, passed as the `message` parameter.
  STEP_VALIDATION_FAILED: notificationCode(NotificationTopic.GUIDES, 'step-validation-failed'),
  RESOURCE_DOWNLOAD_FAILED: notificationCode(NotificationTopic.GUIDES, 'resource-download-failed'),
});
