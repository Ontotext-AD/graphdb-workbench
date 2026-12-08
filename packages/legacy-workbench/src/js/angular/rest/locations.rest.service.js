angular
    .module('graphdb.framework.rest.locations.service', [])
    .factory('LocationsRestService', LocationsRestService);

LocationsRestService.$inject = ['$http'];

const EXTERNAL_URL_ENDPOINT = 'rest/info/external-url';

function LocationsRestService($http) {
    return {
        getExternalUrl,
    };

    /**
     * Calls the backend to fetch the external URL for Copy Agent links.
     * @returns {Promise<string>} the external URL
     */
    function getExternalUrl() {
        return $http.get(EXTERNAL_URL_ENDPOINT);
    }
}
