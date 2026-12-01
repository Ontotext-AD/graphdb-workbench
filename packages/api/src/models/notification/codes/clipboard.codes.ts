import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the clipboard topic.
 */
export const ClipboardCodes = registerNotificationCodes({
  URL_COPIED: notificationCode(NotificationTopic.CLIPBOARD, 'url-copied'),
  COPIED: notificationCode(NotificationTopic.CLIPBOARD, 'copied'),
  QUERY_COPIED: notificationCode(NotificationTopic.CLIPBOARD, 'query-copied'),
  COPY_NOT_SUPPORTED: notificationCode(NotificationTopic.CLIPBOARD, 'copy-not-supported'),
  LEGACY_URL_COPIED: notificationCode(NotificationTopic.CLIPBOARD, 'legacy-url-copied'),
});
