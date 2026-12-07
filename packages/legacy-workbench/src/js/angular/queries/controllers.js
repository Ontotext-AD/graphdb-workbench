import 'angular/core/services';
import 'angular/rest/monitoring.rest.service';
import {MonitoringTrackRecord} from "../models/monitoring/query-and-update/monitoring-track-record";
import {MonitoringTrackRecordType} from "../models/monitoring/query-and-update/monitoring-track-record-type";
import {
    AuthenticationService,
    service,
    AuthenticationStorageService,
    notify,
    Notification,
    QueryMonitoringCodes,
} from '@ontotext/workbench-api';
import {ObjectUtils} from "../utils/object-utils";

const queriesCtrl = angular.module('graphdb.framework.jmx.queries.controllers', [
    'ui.bootstrap',
    'graphdb.framework.rest.monitoring.service',
]);

queriesCtrl.controller('QueriesCtrl', ['$scope', '$uibModal', '$interval', '$repositories', '$jwtAuth', 'ModalService',
    'MonitoringRestService', '$translate',
    function($scope, $uibModal, $interval, $repositories, $jwtAuth, ModalService, MonitoringRestService, $translate) { // NOSONAR
        // =========================
        // Private variables
        // =========================
        const authenticationService = service(AuthenticationService);
        const authStorageService = service(AuthenticationStorageService);

        // =========================
        // Public variables
        // =========================
        $scope.loader = true;
        $scope.stringLimit = 500;
        $scope.expanded = {};
        $scope.error = '';
        $scope.paused = false;

        function containsIPV4(ip) {
            const blocks = ip.split('.');
            for (let i = 0, sequence = 0; i < blocks.length; i++) {
                if (parseInt(blocks[i], 10) >= 0 && parseInt(blocks[i], 10) <= 255) {
                    sequence++;
                } else {
                    sequence = 0;
                }
                if (sequence === 4) {
                    return true;
                }
            }
            return false;
        }

        const parser = document.createElement('a');

        // Parses a node of the kind http://host.example.com:7200/repositories/repo#NN,
        // where NN is the track ID into an array [NN, host:7200, repo].
        $scope.parseNode = function(node) {
            if (ObjectUtils.isNullOrUndefined(node)) {
                return null;
            }

            let shortUrl = 'local';
            if (node.indexOf('://localhost:') < 0 && node.indexOf('://localhost/') < 0) {
                parser.href = node;
                let hostname = parser.hostname;
                if (!containsIPV4(parser.hostname)) {
                    hostname = parser.hostname.split('.')[0];
                }
                shortUrl = hostname + ':' + parser.port;
            }
            const match = node.match(/\/repositories\/([^/]+)#(\d+)/);

            return [match[2], shortUrl, match[1]];
        };

        $scope.togglePause = function() {
            $scope.paused = !$scope.paused;
        };

        $scope.getQueries = function() {
            // Skip execution if already getting from previous call, if paused, if jolokia returned an error,
            // or if no repository is available
            if ($scope.getQueriesRunning || $scope.paused || $scope.error || !$repositories.getActiveRepository()) {
                return;
            }

            $scope.getQueriesRunning = true;
            MonitoringRestService.monitorQuery($repositories.getActiveRepository()).success(function(data) {
                const newQueries = data;
                $scope.noQueries = newQueries.length === 0;

                // Converts array to object. Angular seems to handle updates on objects better, i.e.
                // it doesn't recreate DOM elements for queries that are already displayed.
                $scope.queries = {};
                for (let i = 0; i < newQueries.length; i++) {
                    newQueries[i].parsedNode = $scope.parseNode(newQueries[i].node);
                    $scope.queries[newQueries[i].trackId] = new MonitoringTrackRecord(newQueries[i]);
                }

                $scope.noActiveRepository = false;
                $scope.loader = false;
                $scope.getQueriesRunning = false;
            }).error(function(data) {
                $scope.error = getError(data);
                $scope.loader = false;
                $scope.getQueriesRunning = false;
            });
        };

        const timer = $interval(function() {
            // Don't call getQueries for Ontop type repository
            if ($repositories.isActiveRepoOntopType()) {
                return;
            }
            $scope.getQueries();
        }, 1000);

        $scope.$on('$destroy', function() {
            $interval.cancel(timer);
        });

        $scope.deleteQueryHttp = function(queryId) {
            $scope.loader = true;
            MonitoringRestService.deleteQuery(queryId, $repositories.getActiveRepository()).success(function() {
                notify(Notification.success(QueryMonitoringCodes.ABORT_REQUESTED).withParameters({queryId}));
                $scope.loader = false;
            }).error(function(data) {
                notify(Notification.error(QueryMonitoringCodes.ABORT_FAILED).withParameters({queryId}).withDetails({error: getError(data)}));

                $scope.loader = false;
            });
        };

        $scope.abortQuery = function(queryId) {
            ModalService.openSimpleModal({
                title: $translate.instant('confirm.abort'),
                message: $translate.instant('confirm.abort.warning.msg'),
                warning: true,
            }).result.then(function() {
                $scope.deleteQueryHttp(queryId);
            });
        };

        /**
         * Downloads the executed query.
         * @param record {MonitoringTrackRecord} The monitoring track record whose query will be downloaded.
         */
        $scope.downloadQuery = function(record) {
            const trackId = record.trackId;
            const filename = 'query_' + trackId + (record.type === MonitoringTrackRecordType.GRAPHQL ? '.json' : '.rq');
            let link = 'rest/monitor/repository/' + $repositories.getActiveRepository()
                + '/query/download?query=' + encodeURIComponent(trackId)
                + '&filename=' + encodeURIComponent(filename);
            if (authenticationService.isAuthenticated()) {
                link = link + '&authToken=' + encodeURIComponent(authStorageService.getAuthToken().getValue());
            }

            window.open(link, '_blank');
        };

        $scope.toggleQueryExpanded = function(queryId) {
            $scope.expanded[queryId] = !$scope.expanded[queryId];
        };
    }]);


queriesCtrl.controller('DeleteQueryCtrl', ['$scope', '$uibModalInstance', function($scope, $uibModalInstance) {
    $scope.ok = function() {
        $uibModalInstance.close();
    };

    $scope.cancel = function() {
        $uibModalInstance.dismiss('cancel');
    };
}]);
