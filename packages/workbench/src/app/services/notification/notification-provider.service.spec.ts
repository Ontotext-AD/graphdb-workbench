import {GraphNavigatorCodes, Notification, notify} from '@ontotext/workbench-api';
import {NotificationProviderService} from './notification-provider.service';

jest.mock('@ontotext/workbench-api', () => ({
  ...jest.requireActual('@ontotext/workbench-api'),
  notify: jest.fn()
}));

const mockNotify = notify as jest.MockedFunction<typeof notify>;

describe('NotificationProviderService', () => {
  let service: NotificationProviderService;

  beforeEach(() => {
    service = new NotificationProviderService();
    mockNotify.mockClear();
  });

  it('should raise the notification', () => {
    const notification = Notification.error(GraphNavigatorCodes.DATA_FETCH_FAILED).withParameters({repositoryId: 'repo'});

    service.notify(notification);

    expect(mockNotify).toHaveBeenCalledTimes(1);
    expect(mockNotify).toHaveBeenCalledWith(notification);
  });
});
