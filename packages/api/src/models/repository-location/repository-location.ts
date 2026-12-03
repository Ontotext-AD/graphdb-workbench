import {AuthenticationType} from '../security';
import {RepositoryLocationType} from './repository-location-type';
import {Model} from '../common';

/**
 * Holds location information about a repository ({@link RepositoryType}) instance.
 */
export class RepositoryLocation extends Model<RepositoryLocation> {
  /**
   * The GraphDB location URL.
   */
  uri: string;

  /**
   * Human readable label.
   */
  label: string;

  /**
   * Username for the location if any. This parameter only makes sense for remote locations.
   */
  username: string | undefined;

  /**
   * Password for the location if any. This parameter only makes sense for remote locations. The server never returns
   * it, so it is set only when the user enters a new one.
   */
  password: string | undefined;

  /**
   * Authentication type.
   */
  authType: AuthenticationType;

  /**
   * Remote location type.
   */
  locationType: RepositoryLocationType;

  /**
   * True if the location is the currently active.
   */
  active: boolean | undefined;

  /**
   * True if the location is local (on the same machine as the workbench).
   */
  local: boolean | undefined;

  /**
   * True if the location is the system location.
   */
  system: boolean | undefined;

  /**
   * Error message, if there was an error connecting to this location
   */
  errorMsg: string;

  /**
   * Default repository for the location.
   */
  defaultRepository: string;

  constructor(data?: Partial<RepositoryLocation>) {
    super();
    this.uri = data?.uri || '';
    this.label = data?.label || '';
    this.username = data?.username || undefined;
    this.password = data?.password || undefined;
    this.authType = data?.authType ?? AuthenticationType.NONE;
    this.locationType = data?.locationType ?? RepositoryLocationType.GDB;
    this.active = data?.active;
    this.local = data?.local;
    this.system = data?.system;
    this.errorMsg = data?.errorMsg || '';
    this.defaultRepository = data?.defaultRepository || '';
  }
}
