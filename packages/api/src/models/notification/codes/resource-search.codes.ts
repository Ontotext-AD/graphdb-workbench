import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the resource-search topic.
 */
export const ResourceSearchCodes = registerNotificationCodes({
  INPUT_EMPTY: notificationCode(NotificationTopic.RESOURCE_SEARCH, 'input-empty'),
  URI_INVALID: notificationCode(NotificationTopic.RESOURCE_SEARCH, 'uri-invalid'),
  USE_VIEW_RESOURCE: notificationCode(NotificationTopic.RESOURCE_SEARCH, 'use-view-resource'),
  PREVIOUS_RESULT_MISSING: notificationCode(NotificationTopic.RESOURCE_SEARCH, 'previous-result-missing'),
  LEGACY_INPUT_EMPTY: notificationCode(NotificationTopic.RESOURCE_SEARCH, 'legacy-input-empty'),
  LEGACY_URI_INVALID: notificationCode(NotificationTopic.RESOURCE_SEARCH, 'legacy-uri-invalid'),
});
