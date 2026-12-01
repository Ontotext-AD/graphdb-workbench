import {Injectable} from '@angular/core';
import {Notification, notify} from '@ontotext/workbench-api';

/**
 * Angular service for raising notifications. Every notification is shown as a toast.
 */
@Injectable({
  providedIn: 'root'
})
export class NotificationProviderService {

  /**
   * Raises the notification.
   *
   * @param notification - The notification, built with a registry code, such as
   * `Notification.error(GraphNavigatorCodes.DATA_FETCH_FAILED)`.
   */
  notify(notification: Notification): void {
    notify(notification);
  }
}
