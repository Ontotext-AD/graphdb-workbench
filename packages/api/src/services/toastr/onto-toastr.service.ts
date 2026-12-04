import {Service} from '../../providers/service/service';
import {ToastMessage} from '../../models/toastr/toast-message';
import {ToastType} from '../../models/toastr/toast-type';
import {CREATE_TOAST_EVENT} from '../../models/toastr/toastr-constants';
import {EventEmitter} from '../../emitters/event.emitter';
import {ToastConfig} from '../../models/toastr/toast-config';
import {service} from '../../providers';
import {NotificationService} from '../notification/notification.service';
import {Notification} from '../../models/notification/notification';
import {OntoToastrMapper} from './mappers/onto-toastr.mapper';
import {LanguageContextService} from '../language';
import {TranslationUtil} from '../utils/translation-util';
import {HtmlUtil} from '../utils/html-util';

/**
 * Shows toasts, and every notification added to the {@link NotificationService} once
 * {@link subscribeToNotificationEvents} is called.
 */
export class OntoToastrService implements Service {
  private readonly eventEmitter = new EventEmitter<ToastMessage>();
  private readonly notificationService = service(NotificationService);
  private readonly languageContextService = service(LanguageContextService);

  /**
   * Displays an error toast notification.
   *
   * @param message - The text of the toast, as HTML. It is sanitised before display.
   * @param config - Additional configuration for the toast notification
   */
  error(message: string, config?: ToastConfig): void {
    this.createToastElement(message, ToastType.ERROR, config);
  }

  /**
   * Displays an informational toast notification.
   *
   * @param message - The text of the toast, as HTML. It is sanitised before display.
   * @param config - Additional configuration for the toast notification
   */
  info(message: string, config?: ToastConfig): void {
    this.createToastElement(message, ToastType.INFO, config);
  }

  /**
   * Displays a success toast notification.
   *
   * @param message - The text of the toast, as HTML. It is sanitised before display.
   * @param config - Additional configuration for the toast notification
   */
  success(message: string, config?: ToastConfig): void {
    this.createToastElement(message, ToastType.SUCCESS, config);
  }

  /**
   * Displays a warning toast notification.
   *
   * @param message - The text of the toast, as HTML. It is sanitised before display.
   * @param config - Additional configuration for the toast notification
   */
  warning(message: string, config?: ToastConfig): void {
    this.createToastElement(message, ToastType.WARNING, config);
  }

  /**
   * Subscribes to notification events and shows them as toasts.
   */
  subscribeToNotificationEvents(): void {
    this.notificationService.onNotificationAdded((notification: Notification) => {
      const toast = OntoToastrMapper.fromNotification(notification, this.buildNotificationMessage(notification));
      this.createToastElement(toast.message, toast.type, toast.config);
    });
  }

  private createToastElement(message: string, type: ToastType, config?: ToastConfig): void {
    this.eventEmitter.emit({NAME: CREATE_TOAST_EVENT, payload: new ToastMessage(type, HtmlUtil.sanitize(message), config)});
  }

  /**
   * Builds the message of a notification, `notifications.<topic>.<code>`. When it has no translation, the message is
   * `notifications.fallback`, which names the topic and the code.
   */
  private buildNotificationMessage(notification: Notification): string {
    const {topic, code} = notification.code;
    const key = `notifications.${topic}.${code}`;
    const bundle = this.languageContextService.getLanguageBundle();
    const [textKey, parameters] = TranslationUtil.find(bundle, key) === undefined
      ? ['notifications.fallback', {topic, code}]
      : [key, notification.parameters];
    return TranslationUtil.translateHtml(bundle, textKey, parameters) ?? HtmlUtil.escape(key);
  }
}
