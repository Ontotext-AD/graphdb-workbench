/**
 * The data the server takes when the default repository of the active location changes.
 */
export interface DefaultRepositoryRequest {
  /** The repository to make the default one; left out to remove the default repository. */
  defaultRepository?: string;
}
