angular
    .module('graphdb.framework.rest.locations.service', [])
    .factory('LocationsRestService', LocationsRestService);

LocationsRestService.$inject = ['$http'];

const RPC_ADDRESS_ENDPOINT = 'rest/info/rpc-address';
const EXTERNAL_URL_ENDPOINT = 'rest/info/external-url';

function LocationsRestService($http) {
    return {
        getLocationRpcAddress,
        getExternalUrl,
    };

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
