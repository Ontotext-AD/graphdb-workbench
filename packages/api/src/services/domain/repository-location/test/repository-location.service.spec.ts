import {RepositoryLocationService} from '../repository-location.service';
import {RepositoryLocation, RepositoryLocationList, RepositoryLocationType} from '../../../../models/repository-location';
import {AuthenticationType} from '../../../../models/security';
import {RepositoryLocationMockProvider} from './repository-location-mock-provider';
import {TestUtil} from '../../../utils/test/test-util';
import {ResponseMock} from '../../../http/test/response-mock';
import {HttpErrorResponse} from '../../../../models/http';

const STATISTICS_URL = 'rest/graphdb-settings/statistics';
const RPC_ADDRESS_URL = 'rest/info/rpc-address?location=http%3A%2F%2Fgraphdb-b%3A7200';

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
      RepositoryLocationMockProvider.provideRawRemoteRepositoryLocation({authType: 'signature', errorMsg: 'Connection refused'})
    ]));

    // When the locations are fetched
    const locations = await repositoryLocationService.fetchRepositoryLocations();

    // Then both locations are returned as models, in the order of the server
    expect(locations).toEqual(new RepositoryLocationList([
      RepositoryLocationMockProvider.provideRepositoryLocation(''),
      RepositoryLocationMockProvider.provideRemoteRepositoryLocation({
        authType: AuthenticationType.SIGNATURE,
        errorMsg: 'Connection refused'
      })
    ]));
  });

  test('fetchRepositoryLocations should treat a location without a type as a GraphDB location', async () => {
    // Given the server has a remote location without a type, as older GraphDB versions stored it
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse([
      RepositoryLocationMockProvider.provideRawRemoteRepositoryLocation({locationType: null})
    ]));

    // When the locations are fetched
    const locations = await repositoryLocationService.fetchRepositoryLocations();

    // Then the location is a GraphDB location
    expect(locations).toEqual(new RepositoryLocationList([
      RepositoryLocationMockProvider.provideRemoteRepositoryLocation()
    ]));
  });

  test('fetchRepositoryLocations should treat a location without an authentication as one without authentication', async () => {
    // Given the server has a remote location without an authentication type
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse([
      RepositoryLocationMockProvider.provideRawRemoteRepositoryLocation({authType: null})
    ]));

    // When the locations are fetched
    const locations = await repositoryLocationService.fetchRepositoryLocations();

    // Then the location has no authentication
    expect(locations).toEqual(new RepositoryLocationList([
      RepositoryLocationMockProvider.provideRemoteRepositoryLocation()
    ]));
  });

  test('fetchRepositoryLocations should leave out the credentials the server does not return', async () => {
    // Given a location with basic authentication, which the server returns without its password
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse([
      RepositoryLocationMockProvider.provideRawRemoteRepositoryLocation({username: 'admin', authType: 'basic'})
    ]));

    // When the locations are fetched
    const location = (await repositoryLocationService.fetchRepositoryLocations()).getItems()[0];

    // Then the location has the username and no password, not an empty one
    expect(location.username).toBe('admin');
    expect(location.password).toBeUndefined();
  });

  test('fetchRepositoryLocations should send the request with the given abort signal', async () => {
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse([]));
    const abortController = new AbortController();

    // When the locations are fetched with an abort signal
    await repositoryLocationService.fetchRepositoryLocations(abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest('rest/locations')?.signal).toBe(abortController.signal);
  });

  test('attachRepositoryLocation should send the location to the server', async () => {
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
    await repositoryLocationService.attachRepositoryLocation(location);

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

  test('attachRepositoryLocation should leave out the credentials of a location without basic authentication', async () => {
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse(''));

    // When a location with signature authentication is added
    await repositoryLocationService.attachRepositoryLocation(new RepositoryLocation({
      uri: 'http://remote:7200',
      authType: AuthenticationType.SIGNATURE
    }));

    // Then the server gets no username and no password
    const body = JSON.parse(TestUtil.getRequest('rest/locations')?.body as string);
    expect(body).not.toHaveProperty('username');
    expect(body).not.toHaveProperty('password');
  });

  test('attachRepositoryLocation should send the request with the given abort signal', async () => {
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse(''));
    const abortController = new AbortController();

    // When a location is added with an abort signal
    await repositoryLocationService.attachRepositoryLocation(new RepositoryLocation({uri: 'http://remote:7200'}), abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest('rest/locations')?.signal).toBe(abortController.signal);
  });

  test('editRepositoryLocation should send the changed location to the server', async () => {
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse(''));
    const location = new RepositoryLocation({
      uri: 'http://endpoint/repo',
      username: 'new-username',
      password: 'new-password',
      authType: AuthenticationType.BASIC,
      locationType: RepositoryLocationType.SPARQL,
      active: false,
      defaultRepository: 'books'
    });

    // When the changes to a location are saved
    await repositoryLocationService.editRepositoryLocation(location);

    // Then the server gets the location in a PUT request
    const request = TestUtil.getRequest('rest/locations');
    expect(request?.method).toBe('PUT');
    expect(JSON.parse(request?.body as string)).toEqual({
      uri: 'http://endpoint/repo',
      label: '',
      username: 'new-username',
      password: 'new-password',
      authType: 'basic',
      locationType: 'SPARQL',
      active: false,
      defaultRepository: 'books'
    });
  });

  test('editRepositoryLocation should not send a password the server did not return', async () => {
    // Given a location with basic authentication, which the server returns without its password
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse([
      {
        uri: 'http://remote:7200',
        label: 'Remote',
        username: 'admin',
        password: null,
        authType: 'basic',
        locationType: 'GDB',
        defaultRepository: null,
        active: false,
        local: false,
        system: false,
        errorMsg: null
      }
    ]));
    const location = (await repositoryLocationService.fetchRepositoryLocations()).getItems()[0];
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse(''));

    // When the location is saved without a new password
    await repositoryLocationService.editRepositoryLocation(location);

    // Then the server gets no password, so it keeps the stored one
    const body = JSON.parse(TestUtil.getRequest('rest/locations')?.body as string);
    expect(body).not.toHaveProperty('password');
    expect(body.username).toBe('admin');
  });

  test('editRepositoryLocation should send the request with the given abort signal', async () => {
    TestUtil.mockResponse(new ResponseMock('rest/locations').setResponse(''));
    const abortController = new AbortController();

    // When the changes to a location are saved with an abort signal
    await repositoryLocationService.editRepositoryLocation(new RepositoryLocation({uri: 'http://endpoint/repo'}), abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest('rest/locations')?.signal).toBe(abortController.signal);
  });

  test('detachRepositoryLocation should ask the server to remove the location', async () => {
    const url = 'rest/locations?uri=http%3A%2F%2Fendpoint%2Frepo';
    TestUtil.mockResponse(new ResponseMock(url).setResponse(''));

    // When a location is removed
    await repositoryLocationService.detachRepositoryLocation('http://endpoint/repo');

    // Then the server gets a DELETE request with the location URL
    expect(TestUtil.getRequest(url)?.method).toBe('DELETE');
  });

  test('detachRepositoryLocation should send the request with the given abort signal', async () => {
    const url = 'rest/locations?uri=http%3A%2F%2Fendpoint%2Frepo';
    TestUtil.mockResponse(new ResponseMock(url).setResponse(''));
    const abortController = new AbortController();

    // When a location is removed with an abort signal
    await repositoryLocationService.detachRepositoryLocation('http://endpoint/repo', abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest(url)?.signal).toBe(abortController.signal);
  });

  test('setDefaultRepository should make the repository the default one of the active location', async () => {
    const url = 'rest/locations/active/default-repository';
    TestUtil.mockResponse(new ResponseMock(url).setResponse(''));

    // When a repository is made the default one
    await repositoryLocationService.setDefaultRepository('books');

    // Then the server gets the repository in a POST request
    const request = TestUtil.getRequest(url);
    expect(request?.method).toBe('POST');
    expect(JSON.parse(request?.body as string)).toEqual({defaultRepository: 'books'});
  });

  test('removeDefaultRepository should leave the active location without a default repository', async () => {
    const url = 'rest/locations/active/default-repository';
    TestUtil.mockResponse(new ResponseMock(url).setResponse(''));

    // When the default repository is removed
    await repositoryLocationService.removeDefaultRepository();

    // Then the server gets a POST request without a repository
    const request = TestUtil.getRequest(url);
    expect(request?.method).toBe('POST');
    expect(JSON.parse(request?.body as string)).toEqual({});
  });

  test('setDefaultRepository should send the request with the given abort signal', async () => {
    const url = 'rest/locations/active/default-repository';
    TestUtil.mockResponse(new ResponseMock(url).setResponse(''));
    const abortController = new AbortController();

    // When a repository is made the default one with an abort signal
    await repositoryLocationService.setDefaultRepository('books', abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest(url)?.signal).toBe(abortController.signal);
  });

  test('removeDefaultRepository should send the request with the given abort signal', async () => {
    const url = 'rest/locations/active/default-repository';
    TestUtil.mockResponse(new ResponseMock(url).setResponse(''));
    const abortController = new AbortController();

    // When the default repository is removed with an abort signal
    await repositoryLocationService.removeDefaultRepository(abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest(url)?.signal).toBe(abortController.signal);
  });

  test('fetchStatisticsEnabled should tell whether anonymous statistics are sent', async () => {
    TestUtil.mockResponse(new ResponseMock(STATISTICS_URL).setResponse('true'));

    // When the statistics setting is fetched
    const enabled = await repositoryLocationService.fetchStatisticsEnabled();

    // Then it is the server value as a boolean
    expect(enabled).toBe(true);
  });

  test('fetchStatisticsEnabled should reject when the server cannot return the setting', async () => {
    // Given the server answers with 404
    TestUtil.mockResponse(new ResponseMock(STATISTICS_URL).setStatus(404));

    // When the statistics setting is fetched
    const result = repositoryLocationService.fetchStatisticsEnabled();

    // Then the request fails with the HTTP error, so the settings dialog can show it
    await expect(result).rejects.toBeInstanceOf(HttpErrorResponse);
  });

  test('setStatisticsEnabled should send the setting to the server as a form', async () => {
    TestUtil.mockResponse(new ResponseMock(STATISTICS_URL).setResponse(''));

    // When sending anonymous statistics is turned on
    await repositoryLocationService.setStatisticsEnabled(true);

    // Then the server gets the setting as a form in a POST request
    const request = TestUtil.getRequest(STATISTICS_URL);
    expect(request?.method).toBe('POST');
    expect((request?.headers as Record<string, string>)['Content-Type']).toBe('application/x-www-form-urlencoded');
    expect(String(request?.body)).toBe('enabled=true');
  });

  test('fetchStatisticsEnabled should send the request with the given abort signal', async () => {
    TestUtil.mockResponse(new ResponseMock(STATISTICS_URL).setResponse('false'));
    const abortController = new AbortController();

    // When the statistics setting is fetched with an abort signal
    await repositoryLocationService.fetchStatisticsEnabled(abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest(STATISTICS_URL)?.signal).toBe(abortController.signal);
  });

  test('setStatisticsEnabled should send the request with the given abort signal', async () => {
    TestUtil.mockResponse(new ResponseMock(STATISTICS_URL).setResponse(''));
    const abortController = new AbortController();

    // When the statistics setting is saved with an abort signal
    await repositoryLocationService.setStatisticsEnabled(false, abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest(STATISTICS_URL)?.signal).toBe(abortController.signal);
  });

  test('fetchRpcAddress should return the RPC address of the location', async () => {
    TestUtil.mockResponse(new ResponseMock(RPC_ADDRESS_URL).setResponse('graphdb-b:7300'));

    // When the RPC address of a location is fetched
    const rpcAddress = await repositoryLocationService.fetchRpcAddress('http://graphdb-b:7200');

    // Then it is the address the server returns
    expect(rpcAddress).toBe('graphdb-b:7300');
  });

  test('fetchRpcAddress should reject with the server error when the location is not attached', async () => {
    const serverError = {message: 'Location http://graphdb-b:7200 is not attached.'};
    TestUtil.mockResponse(new ResponseMock(RPC_ADDRESS_URL).setStatus(500).setResponse(serverError));

    // When the RPC address of a location that isn't attached is fetched
    const rpcAddress = repositoryLocationService.fetchRpcAddress('http://graphdb-b:7200');

    // Then the promise is rejected with the server's status and message
    await expect(rpcAddress).rejects.toMatchObject({status: 500, data: serverError});
  });

  test('fetchRpcAddress should send the request with the given abort signal', async () => {
    TestUtil.mockResponse(new ResponseMock(RPC_ADDRESS_URL).setResponse('graphdb-b:7300'));
    const abortController = new AbortController();

    // When the RPC address is fetched with an abort signal
    await repositoryLocationService.fetchRpcAddress('http://graphdb-b:7200', abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest(RPC_ADDRESS_URL)?.signal).toBe(abortController.signal);
  });
});
