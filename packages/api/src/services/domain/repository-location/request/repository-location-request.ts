import {AuthenticationType} from '../../../../models/security';
import {RepositoryLocationType} from '../../../../models/repository-location';

/**
 * The repository location data the server takes when a location is added.
 */
export interface RepositoryLocationRequest {
  /** The location URL. */
  uri: string;
  /** The label shown for the location. */
  label: string;
  /** The user for basic authentication; empty otherwise. */
  username: string;
  /** The password for basic authentication; empty otherwise. */
  password: string;
  /** How the workbench authenticates to the location. */
  authType: AuthenticationType | undefined;
  /** The kind of location. */
  locationType: RepositoryLocationType | undefined;
  /** Whether the location is the active one. */
  active: boolean | undefined;
  /** The repository selected by default in the location. */
  defaultRepository: string;
}
