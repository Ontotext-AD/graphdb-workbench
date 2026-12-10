import {AuthenticationType} from '../../../../models/security';
import {RepositoryLocationType} from '../../../../models/repository-location';

/**
 * The repository location data the server takes when a location is added or edited.
 */
export interface RepositoryLocationRequest {
  /** The location URL. */
  uri: string;
  /** The label shown for the location. */
  label: string;
  /** The user for basic authentication; left out otherwise. */
  username?: string;
  /** The password for basic authentication; left out otherwise, as the server stores an empty one. */
  password?: string;
  /** How the workbench authenticates to the location. */
  authType: AuthenticationType;
  /** The kind of location. */
  locationType: RepositoryLocationType;
  /** Whether the location is the active one. */
  active?: boolean;
  /** The repository selected by default in the location. */
  defaultRepository: string;
}
