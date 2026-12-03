import {AuthenticationType} from '../../../../models/security';
import {RepositoryLocation, RepositoryLocationType} from '../../../../models/repository-location';
import {RepositoryLocationResponse} from '../response/repository-location-response';

const REMOTE_LOCATION_URI = 'https://remote:7200';

export class RepositoryLocationMockProvider {
  static provideRepositoryLocation(uri: string) {
    return new RepositoryLocation(RepositoryLocationMockProvider.provideRawRepositoryLocation(uri));
  }

  static provideRawRepositoryLocation(uri: string) {
    return {
      uri,
      label: '',
      username: '',
      password: '',
      authType: AuthenticationType.NONE,
      locationType: RepositoryLocationType.GDB,
      active: true,
      local: true,
      system: false,
      errorMsg: '',
      defaultRepository: ''
    };
  }

  /**
   * Provides a remote GraphDB location as the server sends it, without credentials, authentication or errors.
   *
   * @param overrides - The fields that differ from these defaults.
   * @returns The server location.
   */
  static provideRawRemoteRepositoryLocation(overrides: Partial<RepositoryLocationResponse> = {}): RepositoryLocationResponse {
    return {
      uri: REMOTE_LOCATION_URI,
      label: 'Remote',
      username: null,
      password: null,
      authType: 'none',
      locationType: 'GDB',
      defaultRepository: null,
      active: false,
      local: false,
      system: false,
      errorMsg: null,
      ...overrides
    };
  }

  /**
   * Provides the model of {@link provideRawRemoteRepositoryLocation}.
   *
   * @param overrides - The fields that differ from these defaults.
   * @returns The location model.
   */
  static provideRemoteRepositoryLocation(overrides: Partial<RepositoryLocation> = {}): RepositoryLocation {
    return new RepositoryLocation({
      uri: REMOTE_LOCATION_URI,
      label: 'Remote',
      authType: AuthenticationType.NONE,
      locationType: RepositoryLocationType.GDB,
      active: false,
      local: false,
      system: false,
      ...overrides
    });
  }
}
