import {RepositoryLocation} from '../../../../models/repository-location';
import {MapperFn} from '../../../../providers/mapper/mapper-fn';
import {RepositoryLocationRequest} from '../request/repository-location-request';

/**
 * Maps a {@link RepositoryLocation} to the data the server takes when a location is added or edited.
 *
 * @param location - The location model.
 * @returns The location as the server takes it.
 */
export const mapRepositoryLocationModelToRequest: MapperFn<RepositoryLocation, RepositoryLocationRequest> = (location) => {
  return {
    uri: location.uri,
    label: location.label,
    username: location.username,
    password: location.password,
    authType: location.authType,
    locationType: location.locationType,
    active: location.active,
    defaultRepository: location.defaultRepository
  };
};
