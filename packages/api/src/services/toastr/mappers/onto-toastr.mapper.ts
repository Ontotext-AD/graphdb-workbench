import {NotificationType} from '../../../models/notification/notification-type';
import {Notification} from '../../../models/notification';
import {ToastMessage, ToastType} from '../../../models/toastr';
import {ClassNotInitializableError} from '../../../error/class-not-initializable/class-not-initializable-error';

const notificationToToastTypeMap: Record<NotificationType, ToastType> = {
  [NotificationType.ERROR]: ToastType.ERROR,
  [NotificationType.SUCCESS]: ToastType.SUCCESS,
  [NotificationType.WARNING]: ToastType.WARNING,
  [NotificationType.INFO]: ToastType.INFO
};

/**
 * Mapper class for mapping OntoNotification to ToastMessage.
 */
export class OntoToastrMapper {
  private constructor() {
    /* Only static methods. New instances shouldn't be created. */
    throw new ClassNotInitializableError();
  }

  /**
   * Maps a notification to a toast.
   * @param notification - The notification to map.
   * @param message - The translated text of the notification, as sanitised HTML.
   * @returns The toast that shows the notification.
   */
  static fromNotification(notification: Notification, message: string): ToastMessage {
    const type = this.notificationTypeToToastType(notification.type);
    return new ToastMessage(type, message, {
      link: notification.link,
      details: notification.details?.error
    });
  };

  private static notificationTypeToToastType(notificationType?: NotificationType): ToastType {
    return notificationType ? notificationToToastTypeMap[notificationType] : ToastType.INFO;
  }
}
