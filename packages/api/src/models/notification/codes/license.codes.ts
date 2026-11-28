import {NotificationTopic} from '../notification-topic';
import {notificationCode} from '../notification-code';

/**
 * Notification codes of the license topic.
 */
export const LicenseCodes = {
  REMOVE_FAILED: notificationCode(NotificationTopic.LICENSE, 'remove-failed'),
  FILE_READ_FAILED: notificationCode(NotificationTopic.LICENSE, 'file-read-failed'),
  INVALID: notificationCode(NotificationTopic.LICENSE, 'invalid'),
  REGISTER_FAILED: notificationCode(NotificationTopic.LICENSE, 'register-failed'),
  CODE_MISSING: notificationCode(NotificationTopic.LICENSE, 'code-missing'),
};
