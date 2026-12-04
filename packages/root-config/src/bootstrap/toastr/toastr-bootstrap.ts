import {OntoToastrService, service} from '@ontotext/workbench-api';

/**
 * Shows every notification as a toast. Called after the custom elements are defined, so `onto-toastr` listens for
 * the toasts, including the ones for notifications queued during the bootstrap.
 */
export const bootstrapToastr = (): void => {
  service(OntoToastrService).subscribeToNotificationEvents();
};
