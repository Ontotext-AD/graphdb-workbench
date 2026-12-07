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
   * Adds a repository location.
   *
   * @param location - The location to add.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the location is added, or rejected with the server error.
   */
  addRepositoryLocation(location: RepositoryLocation, signal?: AbortSignal): Promise<void> {
    return this.locationRestService.addRepositoryLocation(mapRepositoryLocationModelToRequest(location), signal);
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
   * Removes a repository location. Its repositories stay on the server.
   *
   * @param uri - The URL of the location to remove.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the location is removed, or rejected with the server error.
   */
  deleteRepositoryLocation(uri: string, signal?: AbortSignal): Promise<void> {
    return this.locationRestService.deleteRepositoryLocation(uri, signal);
  }
}
