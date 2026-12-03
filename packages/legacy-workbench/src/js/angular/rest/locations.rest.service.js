angular
    .module('graphdb.framework.rest.locations.service', [])
    .factory('LocationsRestService', LocationsRestService);

LocationsRestService.$inject = ['$http'];

const LOCATIONS_ENDPOINT = 'rest/locations';
const ACTIVE_LOCATION_ENDPOINT = `${LOCATIONS_ENDPOINT}/active`;
const RPC_ADDRESS_ENDPOINT = 'rest/info/rpc-address';
const EXTERNAL_URL_ENDPOINT = 'rest/info/external-url';

function LocationsRestService($http) {
    return {
        addLocation,
        editLocation,
        deleteLocation,
        setDefaultRepository,
        getLocationRpcAddress,
        getExternalUrl,
    };

    function addLocation(data) {
        return $http.post(LOCATIONS_ENDPOINT, data);
    }

    function editLocation(data) {
        return $http.put(LOCATIONS_ENDPOINT, data);
    }

    function deleteLocation(uri) {
        return $http.delete(`${LOCATIONS_ENDPOINT}?uri=${uri}`);
    }

    function setDefaultRepository(repositoryId) {
        return $http({
            url: `${ACTIVE_LOCATION_ENDPOINT}/default-repository`,
            method: 'POST',
            data: {
                defaultRepository: repositoryId,
            },
        });
    }

    function getLocationRpcAddress(location) {
        return $http.get(`${RPC_ADDRESS_ENDPOINT}`, {
            params: {
                location,
            },
        });
    }

    /**
     * Calls the backend to fetch the external URL for Copy Agent links.
     * @returns {Promise<string>} the external URL
     */
    function getExternalUrl() {
        return $http.get(EXTERNAL_URL_ENDPOINT);
    }
}
