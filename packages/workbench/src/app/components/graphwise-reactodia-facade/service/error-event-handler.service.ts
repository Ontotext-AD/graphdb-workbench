import {inject, Injectable} from '@angular/core';
import {translate} from '@jsverse/transloco';
import {EventDetail, EventType} from 'graphwise-reactodia';
import {GraphNavigatorCodes, Notification, NotificationCode} from '@ontotext/workbench-api';
import {GraphwiseReactodiaEventHandler} from '../models/graphwise-reactodia-event-handler';
import {LoggerProvider} from '../../../services/logger/logger-provider';
import {NotificationProviderService} from '../../../services/notification/notification-provider.service';

const ERROR_CODE_TO_NOTIFICATION_CODE: Record<string, NotificationCode> = {
  'missing-required-prop': GraphNavigatorCodes.REQUIRED_SETTING_MISSING,
  'data-fetch': GraphNavigatorCodes.DATA_FETCH_FAILED,
  'diagram-load': GraphNavigatorCodes.DIAGRAM_LOAD_FAILED,
  'diagram-import': GraphNavigatorCodes.DIAGRAM_IMPORT_FAILED,
  'local-diagram-read': GraphNavigatorCodes.LOCAL_DIAGRAM_READ_FAILED,
  'local-diagram-save': GraphNavigatorCodes.LOCAL_DIAGRAM_SAVE_FAILED,
  'unknown-ui-config': GraphNavigatorCodes.UI_CONFIG_UNKNOWN
};

/**
 * Handles the errors graphwise-reactodia reports.
 */
@Injectable()
export class ErrorEventHandler implements GraphwiseReactodiaEventHandler<EventType.ERROR> {
  private readonly notificationProviderService = inject(NotificationProviderService);
  private readonly logger = LoggerProvider.logger;

  canHandle(type: EventType): boolean {
    return type === EventType.ERROR;
  }

  /**
   * Logs the reported error and notifies the user.
   *
   * @param detail - The `error` event detail.
   */
  handle(detail: EventDetail<EventType.ERROR>): void {
    const {code, error} = detail.payload;
    const notificationCode = ERROR_CODE_TO_NOTIFICATION_CODE[code.toLowerCase()] ?? GraphNavigatorCodes.UNEXPECTED_ERROR;
    this.logger.error(translate(`notifications.${notificationCode.topic}.${notificationCode.code}`), error);
    this.notificationProviderService.notify(Notification.error(notificationCode));
  }
}
