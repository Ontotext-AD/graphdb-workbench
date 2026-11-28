import {NotificationTopic} from '../notification-topic';
import {notificationCode} from '../notification-code';

/**
 * Notification codes of the clipboard topic.
 */
export const ClipboardCodes = {
  URL_COPIED: notificationCode(NotificationTopic.CLIPBOARD, 'url-copied'),
  COPIED: notificationCode(NotificationTopic.CLIPBOARD, 'copied'),
  QUERY_COPIED: notificationCode(NotificationTopic.CLIPBOARD, 'query-copied'),
  COPY_NOT_SUPPORTED: notificationCode(NotificationTopic.CLIPBOARD, 'copy-not-supported'),
};
