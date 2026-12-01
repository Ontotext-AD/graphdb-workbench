import { OntoToastrMapper } from '../onto-toastr.mapper';
import { Notification, OpenIdCodes } from '../../../../models/notification';
import { ToastType } from '../../../../models/toastr';
import { ClassNotInitializableError } from '../../../../error/class-not-initializable/class-not-initializable-error';

describe('OntoToastrMapper', () => {
  it('should map Notification.type to corresponding ToastType (ERROR)', () => {
    const toast = OntoToastrMapper.fromNotification(Notification.error(OpenIdCodes.USER_NO_ACCESS), 'text');
    expect(toast.type).toBe(ToastType.ERROR);
  });

  it('should map Notification.type to corresponding ToastType (SUCCESS)', () => {
    const toast = OntoToastrMapper.fromNotification(Notification.success(OpenIdCodes.USER_NO_ACCESS), 'text');
    expect(toast.type).toBe(ToastType.SUCCESS);
  });

  it('should map Notification.type to corresponding ToastType (WARNING)', () => {
    const toast = OntoToastrMapper.fromNotification(Notification.warning(OpenIdCodes.USER_NO_ACCESS), 'text');
    expect(toast.type).toBe(ToastType.WARNING);
  });

  it('should map Notification.type to corresponding ToastType (INFO)', () => {
    const toast = OntoToastrMapper.fromNotification(Notification.info(OpenIdCodes.USER_NO_ACCESS), 'text');
    expect(toast.type).toBe(ToastType.INFO);
  });

  it('should default to INFO when Notification.type is undefined', () => {
    const toast = OntoToastrMapper.fromNotification(new Notification(OpenIdCodes.USER_NO_ACCESS), 'text');
    expect(toast.type).toBe(ToastType.INFO);
  });

  it('should use the given text as the message', () => {
    const toast = OntoToastrMapper.fromNotification(Notification.error(OpenIdCodes.USER_NO_ACCESS), 'No access');
    expect(toast.message).toBe('No access');
  });

  it('should pass the server error text of the details and leave out the other details', () => {
    const n = Notification.error(OpenIdCodes.AUTH_FLOW_UNKNOWN)
      .withDetails({error: 'Server error', view: 'Other detail'});
    const toast = OntoToastrMapper.fromNotification(n, 'text');

    expect(toast.config?.details).toBe('Server error');
    expect(JSON.stringify(toast)).not.toContain('Other detail');
  });

  it('should pass the link', () => {
    const toast = OntoToastrMapper.fromNotification(Notification.warning(OpenIdCodes.USER_NO_ACCESS).withLink('autocomplete'), 'text');
    expect(toast.config?.link).toBe('autocomplete');
  });

  it('should throw ClassNotInitializableError when trying to instantiate the class', () => {
    // Bypass TS private constructor check in runtime
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const Ctor: any = OntoToastrMapper as unknown as new() => any;
    expect(() => new Ctor()).toThrow(ClassNotInitializableError);
  });
});
