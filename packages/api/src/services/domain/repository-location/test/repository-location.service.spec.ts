import {RepositoryLocationService} from '../repository-location.service';
import {
  RepositoryLocation,
  RepositoryLocationList,
  RepositoryLocationType
} from '../../../../models/repository-location';
import {AuthenticationType} from '../../../../models/security';
import {RepositoryLocationMockProvider} from './repository-location-mock-provider';
import {TestUtil} from '../../../utils/test/test-util';
import {ResponseMock} from '../../../http/test/response-mock';

describe('RepositoryLocationService', () => {
  let repositoryLocationService: RepositoryLocationService;

  beforeEach(() => {
    repositoryLocationService = new RepositoryLocationService();
  });

  test('fetchActiveRepositoryLocation should return the active repository location', async () => {
    const rawRepository = RepositoryLocationMockProvider.provideRawRepositoryLocation('repo-location-uri');
    TestUtil.mockResponse(new ResponseMock('rest/locations/active').setResponse(rawRepository));
    const expectedResult = RepositoryLocationMockProvider.provideRepositoryLocation('repo-location-uri');

    // When the service is called to fetch the active repository location,
    const activeRepositoryLocation = await repositoryLocationService.fetchActiveRepositoryLocation();

    // Then the result should be an instance of RepositoryLocation,
    expect(activeRepositoryLocation).toBeInstanceOf(RepositoryLocation);
    // and it should match the expected repository location.
    expect(activeRepositoryLocation).toEqual(expectedResult);
  });

  test('fetchActiveRepositoryLocation should return undefined when there is no active location', async () => {
    // Given the server sends an empty body
    TestUtil.mockResponse(new ResponseMock('rest/locations/active').setResponse(''));

    // When the active location is fetched
    const activeRepositoryLocation = await repositoryLocationService.fetchActiveRepositoryLocation();

    // Then there is no location
    expect(activeRepositoryLocation).toBeUndefined();
  });

  test('fetchActiveRepositoryLocation should send the request with the given abort signal', async () => {
    TestUtil.mockResponse(new ResponseMock('rest/locations/active').setResponse(''));
    const abortController = new AbortController();

    // When the active location is fetched with an abort signal
    await repositoryLocationService.fetchActiveRepositoryLocation(abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest('rest/locations/active')?.signal).toBe(abortController.signal);
  });

  test('fetchRepositoryLocations should return every repository location', async () => {
    // Given the server has a local location and a remote location with an error
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse([
      RepositoryLocationMockProvider.provideRawRepositoryLocation(''),
      {
        uri: 'http://remote:7200',
        label: 'Remote',
        username: null,
        password: null,
        authType: 'signature',
        locationType: 'GDB',
        defaultRepository: null,
        active: false,
        local: false,
        system: false,
        errorMsg: 'Connection refused'
      }
    ]));

    // When the locations are fetched
    const locations = await repositoryLocationService.fetchRepositoryLocations();

    // Then both locations are returned as models, in the order of the server
    expect(locations).toEqual(new RepositoryLocationList([
      RepositoryLocationMockProvider.provideRepositoryLocation(''),
      new RepositoryLocation({
        uri: 'http://remote:7200',
        label: 'Remote',
        authType: AuthenticationType.SIGNATURE,
        locationType: RepositoryLocationType.GDB,
        active: false,
        local: false,
        system: false,
        errorMsg: 'Connection refused'
      })
    ]));
  });

  test('fetchRepositoryLocations should send the request with the given abort signal', async () => {
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse([]));
    const abortController = new AbortController();

    // When the locations are fetched with an abort signal
    await repositoryLocationService.fetchRepositoryLocations(abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest('rest/locations')?.signal).toBe(abortController.signal);
  });

  test('addRepositoryLocation should send the location to the server', async () => {
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse(''));
    const location = new RepositoryLocation({
      uri: 'http://remote:7200',
      username: 'admin',
      password: 'secret',
      authType: AuthenticationType.BASIC,
      locationType: RepositoryLocationType.GDB,
      active: true
    });

    // When a location is added
    await repositoryLocationService.addRepositoryLocation(location);

    // Then the server gets it in a POST request
    const request = TestUtil.getRequest('rest/locations');
    expect(request?.method).toBe('POST');
    expect(JSON.parse(request?.body as string)).toEqual({
      uri: 'http://remote:7200',
      label: '',
      username: 'admin',
      password: 'secret',
      authType: 'basic',
      locationType: 'GDB',
      active: true,
      defaultRepository: ''
    });
  });

  test('addRepositoryLocation should send the request with the given abort signal', async () => {
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse(''));
    const abortController = new AbortController();

    // When a location is added with an abort signal
    await repositoryLocationService.addRepositoryLocation(new RepositoryLocation({uri: 'http://remote:7200'}), abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest('rest/locations')?.signal).toBe(abortController.signal);
  });
});
