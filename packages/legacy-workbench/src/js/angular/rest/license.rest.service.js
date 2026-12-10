angular
    .module('graphdb.framework.rest.license.service', [
        'ngFileUpload',
    ])
    .factory('LicenseRestService', LicenseRestService);

LicenseRestService.$inject = ['$http', 'Upload'];

function LicenseRestService($http, Upload) {
    return {
        getInfo,
        getVersion,
    };

    function getInfo() {
        return $http.get('rest/info/properties');
    }

    function getVersion(locationUri) {
        return $http.get('rest/info/version', {
            headers: {
                'X-GraphDB-Repository-Location': locationUri,
            },
        });
    }
}
