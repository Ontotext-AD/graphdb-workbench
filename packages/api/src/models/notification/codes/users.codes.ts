import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the users topic.
 */
export const UsersCodes = registerNotificationCodes({
  LIST_LOAD_FAILED: notificationCode(NotificationTopic.USERS, 'list-load-failed'),
  LOAD_FAILED: notificationCode(NotificationTopic.USERS, 'load-failed'),
  CREATED: notificationCode(NotificationTopic.USERS, 'created'),
  CREATE_FAILED: notificationCode(NotificationTopic.USERS, 'create-failed'),
  UPDATED: notificationCode(NotificationTopic.USERS, 'updated'),
  UPDATE_FAILED: notificationCode(NotificationTopic.USERS, 'update-failed'),
  DELETE_FAILED: notificationCode(NotificationTopic.USERS, 'delete-failed'),
  ROLES_LOAD_FAILED: notificationCode(NotificationTopic.USERS, 'roles-load-failed'),
});
