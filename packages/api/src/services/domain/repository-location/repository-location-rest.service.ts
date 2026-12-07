import {HttpService} from '../../http/http.service';
import {RepositoryLocationResponse} from './response/repository-location-response';
import {RepositoryLocationRequest} from './request/repository-location-request';
import {DefaultRepositoryRequest} from './request/default-repository-request';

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
   * Attaches a repository location to the workbench.
   *
   * @param location - The location to attach.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the location is attached.
   */
  attachRepositoryLocation(location: RepositoryLocationRequest, signal?: AbortSignal): Promise<void> {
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
   * Detaches a repository location from the workbench.
   *
   * @param uri - The URL of the location to detach.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the location is detached.
   */
  detachRepositoryLocation(uri: string, signal?: AbortSignal): Promise<void> {
    return this.delete<void>(LOCATIONS_ENDPOINT, {params: {uri}, signal});
  }

  /**
   * Sets or removes the default repository of the active location.
   *
   * @param request - The default repository; a request without one removes the default repository.
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving when the default repository is changed.
   */
  setDefaultRepository(request: DefaultRepositoryRequest, signal?: AbortSignal): Promise<void> {
    return this.post<void>(`${LOCATIONS_ENDPOINT}/active/default-repository`, {body: request, signal});
  }
}
