import {RepositoryLocation, RepositoryLocationList, RepositoryLocationType} from '../../../../models/repository-location';
import {MapperFn} from '../../../../providers/mapper/mapper-fn';
import {RepositoryLocationResponse} from '../response/repository-location-response';
import {toEnum} from '../../../utils';
import {AuthenticationType} from '../../../../models/security';

/**
 * Maps a server repository location to a {@link RepositoryLocation}.
 *
 * @param data - The location as the server sends it.
 * @returns The location model.
 */
export const mapRepositoryLocationResponseToModel: MapperFn<RepositoryLocationResponse, RepositoryLocation> = (data) => {
  return new RepositoryLocation({
    uri: data.uri,
    label: data.label,
    username: data.username ?? undefined,
    password: data.password ?? undefined,
    authType: data.authType ? toEnum(AuthenticationType, data.authType) : undefined,
    locationType: data.locationType ? toEnum(RepositoryLocationType, data.locationType) : undefined,
    active: data.active,
    local: data.local,
    system: data.system,
    errorMsg: data.errorMsg ?? '',
    defaultRepository: data.defaultRepository ?? undefined,
  });
};

/**
 * Maps the server's active repository location to a {@link RepositoryLocation}.
 *
 * @param data - The location as the server sends it; an empty string when there is no active location.
 * @returns The location model, or `undefined` when there is no active location.
 */
export const mapActiveRepositoryLocationResponseToModel: MapperFn<RepositoryLocationResponse | '', RepositoryLocation | undefined> = (data) => {
  return data ? mapRepositoryLocationResponseToModel(data) : undefined;
};

/**
 * Maps the server's list of repository locations to a {@link RepositoryLocationList}.
 *
 * @param data - The locations as the server sends them.
 * @returns The location list.
 */
export const mapRepositoryLocationListResponseToModel: MapperFn<RepositoryLocationResponse[], RepositoryLocationList> = (data) => {
  return new RepositoryLocationList(data.map(mapRepositoryLocationResponseToModel));
};
