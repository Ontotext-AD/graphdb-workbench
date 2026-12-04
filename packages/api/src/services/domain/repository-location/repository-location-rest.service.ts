import {HttpService} from '../../http/http.service';
import {RepositoryLocationResponse} from './response/repository-location-response';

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
}
