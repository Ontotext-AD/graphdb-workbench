import {RepositoryLocationRestService} from './repository-location-rest.service';
import {RepositoryLocation, RepositoryLocationList} from '../../../models/repository-location';
import {Service} from '../../../providers/service/service';
import {ServiceProvider} from '../../../providers';
import {
  mapActiveRepositoryLocationResponseToModel,
  mapRepositoryLocationListResponseToModel
} from './mappers/repository-location.mapper';
import {mapRepositoryLocationModelToRequest} from './mappers/repository-location-request.mapper';

/**
 * The RepositoryLocationService class is responsible for fetching repository-location-related data from the backend
 * and mapping the responses to application models.
 */
export class RepositoryLocationService implements Service {
  private readonly locationRestService: RepositoryLocationRestService;

  constructor() {
    this.locationRestService = ServiceProvider.get(RepositoryLocationRestService);
  }

  /**
   * Fetches the active repository location.
   *
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving to the active location, or to `undefined` when there is none.
   */
  fetchActiveRepositoryLocation(signal?: AbortSignal): Promise<RepositoryLocation | undefined> {
    return this.locationRestService
      .getActiveRepositoryLocation(signal)
      .then(mapActiveRepositoryLocationResponseToModel);
  }

  /**
   * Fetches the {@link RepositoryLocationList}.
   *
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving to the locations.
   */
  fetchRepositoryLocations(signal?: AbortSignal): Promise<RepositoryLocationList> {
    return this.locationRestService
      .getRepositoryLocations(signal)
      .then(mapRepositoryLocationListResponseToModel);
  }

  /**
   * Attaches a repository location to the workbench.
   *
   * @param location - The location to attach.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the location is attached, or rejected with the server error.
   */
  attachRepositoryLocation(location: RepositoryLocation, signal?: AbortSignal): Promise<void> {
    return this.locationRestService.attachRepositoryLocation(mapRepositoryLocationModelToRequest(location), signal);
  }

  /**
   * Saves the changes to a repository location.
   *
   * @param location - The location to save; its URL says which location it is.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the location is saved, or rejected with the server error.
   */
  editRepositoryLocation(location: RepositoryLocation, signal?: AbortSignal): Promise<void> {
    return this.locationRestService.editRepositoryLocation(mapRepositoryLocationModelToRequest(location), signal);
  }

  /**
   * Detaches a repository location from the workbench. Its repositories stay on the server.
   *
   * @param uri - The URL of the location to detach.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the location is detached, or rejected with the server error.
   */
  detachRepositoryLocation(uri: string, signal?: AbortSignal): Promise<void> {
    return this.locationRestService.detachRepositoryLocation(uri, signal);
  }

  /**
   * Makes a repository the default one of the active location. The workbench selects it when no repository is selected.
   *
   * @param repositoryId - The repository ID.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the default repository is set, or rejected with the server error.
   */
  setDefaultRepository(repositoryId: string, signal?: AbortSignal): Promise<void> {
    return this.locationRestService.setDefaultRepository({defaultRepository: repositoryId}, signal);
  }

  /**
   * Removes the default repository of the active location, so the workbench selects no repository by itself.
   *
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the default repository is removed, or rejected with the server error.
   */
  removeDefaultRepository(signal?: AbortSignal): Promise<void> {
    return this.locationRestService.setDefaultRepository({}, signal);
  }

  /**
   * Fetches whether the active location sends anonymous statistics.
   *
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving to `true` when statistics are sent, or rejected with the server error; 404 means the
   * location's GraphDB version doesn't support the setting.
   */
  fetchStatisticsEnabled(signal?: AbortSignal): Promise<boolean> {
    return this.locationRestService.getStatisticsEnabled(signal);
  }

  /**
   * Turns sending anonymous statistics from the active location on or off.
   *
   * @param enabled - `true` to send statistics.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the setting is saved, or rejected with the server error.
   */
  setStatisticsEnabled(enabled: boolean, signal?: AbortSignal): Promise<void> {
    return this.locationRestService.setStatisticsEnabled(enabled, signal);
  }

  /**
   * Fetches the RPC address of a repository location, the address its GraphDB uses in a cluster.
   *
   * @param uri - The URL of the location; empty for the local one.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving to the RPC address, such as `graphdb-b:7300`, or rejected with the server error (for
   * example when the location isn't attached).
   */
  fetchRpcAddress(uri: string, signal?: AbortSignal): Promise<string> {
    return this.locationRestService.getRpcAddress(uri, signal);
  }
}
