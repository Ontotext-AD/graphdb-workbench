import {HttpService} from '../../http/http.service';
import {RepositoryLocationResponse} from './response/repository-location-response';
import {RepositoryLocationRequest} from './request/repository-location-request';

const LOCATIONS_ENDPOINT = 'rest/locations';

/**
 * Calls the backend endpoints for repository locations.
 */
export class RepositoryLocationRestService extends HttpService {
  /**
   * Fetches the repository locations.
   *
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving to the locations.
   */
  getRepositoryLocations(signal?: AbortSignal): Promise<RepositoryLocationResponse[]> {
    return this.get<RepositoryLocationResponse[]>(LOCATIONS_ENDPOINT, {signal});
  }

  /**
   * Fetches the active repository location.
   *
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving to the active location, or to an empty string when there is none.
   */
  getActiveRepositoryLocation(signal?: AbortSignal): Promise<RepositoryLocationResponse | ''> {
    return this.get<RepositoryLocationResponse | ''>(`${LOCATIONS_ENDPOINT}/active`, {signal});
  }

  /**
   * Adds a repository location.
   *
   * @param location - The location to add.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the location is added.
   */
  addRepositoryLocation(location: RepositoryLocationRequest, signal?: AbortSignal): Promise<void> {
    return this.post<void>(LOCATIONS_ENDPOINT, {body: location, signal});
  }

  /**
   * Saves the changes to a repository location.
   *
   * @param location - The location to save; its URL says which location it is.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the location is saved.
   */
  editRepositoryLocation(location: RepositoryLocationRequest, signal?: AbortSignal): Promise<void> {
    return this.put<void>(LOCATIONS_ENDPOINT, {body: location, signal});
  }

  /**
   * Removes a repository location.
   *
   * @param uri - The URL of the location to remove.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the location is removed.
   */
  deleteRepositoryLocation(uri: string, signal?: AbortSignal): Promise<void> {
    return this.delete<void>(LOCATIONS_ENDPOINT, {params: {uri}, signal});
  }
}
