import 'angular/core/services';
import 'angular/core/directives';
import 'angular/utils/uri-utils';
import 'angular/rest/rdfrank.rest.service';
import 'ng-tags-input/build/ng-tags-input.min';
import {mapNamespacesResponse} from "../rest/mappers/namespaces-mapper";
import {service, LicenseContextService, notify, Notification, NamespacesCodes, RdfRankCodes} from '@ontotext/workbench-api';

const rdfRankApp = angular.module('graphdb.framework.rdfrank', [
    'ngRoute',
    'ngTagsInput',
    'graphdb.framework.utils.uriutils',
    'graphdb.framework.rest.rdfrank.service'
]);

rdfRankApp.controller('RDFRankCtrl', ['$scope', '$rootScope', '$interval', '$repositories', '$timeout', 'ClassInstanceDetailsService', 'UriUtils', 'RDF4JRepositoriesRestService', 'RdfRankRestService', '$translate',
    function ($scope, $rootScope, $interval, $repositories, $timeout, ClassInstanceDetailsService, UriUtils, RDF4JRepositoriesRestService, RdfRankRestService, $translate) {
        // =========================
        // Private variables
        // =========================
        const licenseContextService = service(LicenseContextService);
        let timer;

        function cancelTimer() {
            if (timer) {
                $interval.cancel(timer);
            }
        }

        $scope.pluginName = 'rdfrank';

        $scope.setPluginIsActive = function (isPluginActive) {
            $scope.pluginIsActive = isPluginActive;
        };

        const refreshStatus = function () {
            RdfRankRestService.getStatus()
                .success(function (data) {
                    $scope.currentRankStatus = data;
                }).error(function (data) {
                    notify(Notification.error(RdfRankCodes.STATUS_LOAD_FAILED).withDetails({error: getError(data)}));
                });
        };

        const loadNamespaces = () => {
            RDF4JRepositoriesRestService.getNamespaces($repositories.getActiveRepository())
                .then(mapNamespacesResponse)
                .then((namespacesModel) => {
                    $scope.namespaces = namespacesModel;
                })
                .catch((response) => {
                    notify(
                        Notification.warning(NamespacesCodes.LOAD_FAILED)
                            .withParameters({repositoryId: $repositories.getActiveRepository()})
                            .withDetails({error: getError(response)}),
                    );
                });
        };

        const refreshPage = function () {
            refreshStatus();
            refreshFilteringStatus();
            refreshFilteringConfig();
        };

        const updateFilterList = function () {
            return {
                INCLUDED_PREDICATES: {name: 'Included Predicates', predicate: 'includedPredicates', placeholderKey: 'rdfrank.include.predicates', fieldNameKey: 'rdfrank.include.label'},
                INCLUDED_GRAPHS: {name: 'Included Graphs', predicate: 'includedGraphs', placeholderKey: 'rdfrank.include.graphs', fieldNameKey: 'rdfrank.include.label'},
                EXCLUDED_PREDICATES: {name: 'Excluded Predicates', predicate: 'excludedPredicates', placeholderKey: 'rdfrank.exclude.predicates', fieldNameKey: 'rdfrank.exclude.label'},
                EXCLUDED_GRAPHS: {name: 'Excluded Graphs', predicate: 'excludedGraphs', placeholderKey: 'rdfrank.exclude.graphs', fieldNameKey: 'rdfrank.exclude.label'}
            };
        };

        $scope.checkForPlugin = function () {
            $scope.pluginFound = false;

            $scope.setLoader(true);
            RdfRankRestService.checkRdfRankPluginEnabled()
                .success(function (data) {
                    $scope.pluginFound = (data === true);
                    if ($scope.pluginFound) {
                        loadNamespaces();
                        refreshPage();
                    } else {
                        $scope.loading = false;
                    }
                })
                .error(function (data) {
                    notify(Notification.error(RdfRankCodes.PLUGIN_CHECK_FAILED).withDetails({error: getError(data)}));
                }).finally(function () {
                $scope.setLoader(false);
            });
        };

        const refreshFilteringStatus = function () {
            RdfRankRestService.checkFilteringEnabled()
                .success(function (data) {
                    $scope.filteringEnabled = data;
                }).error(function (data) {
                    notify(Notification.error(RdfRankCodes.FILTERING_STATUS_LOAD_FAILED).withDetails({error: getError(data)}));
                });
        };

        const refreshFilteringConfig = function () {
            Object.values($scope.filterLists).forEach(function (list) {
                RdfRankRestService.filter(list.predicate)
                    .success(function (data) {
                        return list.elements = data;
                    }).error(function (data) {
                        notify(Notification.error(RdfRankCodes.FILTERS_LOAD_FAILED).withDetails({error: getError(data)}));
                    });
            });
            RdfRankRestService.includeExplicit()
                .success(function (data) {
                    $scope.includeExplicit = data;
                }).error(function (data) {
                    notify(Notification.error(RdfRankCodes.INCLUDE_EXPLICIT_LOAD_FAILED).withDetails({error: getError(data)}));
                });
            RdfRankRestService.includeImplicit()
                .success(function (data) {
                    $scope.includeImplicit = data;
                }).error(function (data) {
                    notify(Notification.error(RdfRankCodes.INCLUDE_IMPLICIT_LOAD_FAILED).withDetails({error: getError(data)}));
                });
        };

        $scope.rdfStatus = {
            CANCELED: 'CANCELED',
            COMPUTED: 'COMPUTED',
            COMPUTING: 'COMPUTING',
            EMPTY: 'EMPTY',
            ERROR: 'ERROR',
            OUTDATED: 'OUTDATED',
            CONFIG_CHANGED: 'CONFIG_CHANGED'
        };

        $scope.filterLists = updateFilterList();

        $scope.setLoader = function (loader, message) {
            $timeout.cancel($scope.loaderTimeout);
            if (loader) {
                $scope.loaderTimeout = $timeout(function () {
                    $scope.loader = loader;
                    $scope.loaderMessage = message;
                }, 300);
            } else {
                $scope.loader = false;
            }
        };

        $scope.getLoaderMessage = function () {
            return $scope.loaderMessage || $translate.instant('common.loading');
        };

        $scope.computeRank = function () {
            $scope.setLoader(true, $translate.instant('rdfrank.full.computation'));

            RdfRankRestService.compute().success(function () {
                $scope.currentRankStatus = $scope.rdfStatus.COMPUTING;
            }).error(function (data) {
                notify(Notification.error(RdfRankCodes.COMPUTE_FAILED).withDetails({error: getError(data)}));
            }).finally(function () {
                $scope.setLoader(false);
            });
        };

        $scope.computeIncrementalRank = function () {
            $scope.setLoader(true, $translate.instant('rdfrank.incremental.computation'));

            RdfRankRestService.computeIncremental().success(function () {
                $scope.currentRankStatus = $scope.rdfStatus.COMPUTING;
            }).error(function (data) {
                notify(Notification.error(RdfRankCodes.INCREMENTAL_COMPUTE_FAILED).withDetails({error: getError(data)}));
            }).finally(function () {
                $scope.setLoader(false);
            });
        };

        $scope.interruptComputation = function () {
            $scope.setLoader(true, $translate.instant('index.interrupt'));

            RdfRankRestService.interrupt().success(function () {
                refreshStatus();
            }).error(function (data) {
                notify(Notification.error(RdfRankCodes.INTERRUPT_FAILED).withDetails({error: getError(data)}));
            }).finally(function () {
                $scope.setLoader(false);
            });
        };

        $scope.getDegradedReason = function () {
            return $repositories.getDegradedReason();
        };

        $scope.$on('repositoryIsSet', function () {
            cancelTimer();
            if (!licenseContextService.getLicenseSnapshot().valid ||
                !$repositories.getActiveRepository() ||
                    $repositories.isActiveRepoOntopType() ||
                        $repositories.isActiveRepoFedXType()) {
                return;
            }
            $scope.checkForPlugin();
            pullStatus();
        });

        $scope.toggleFiltering = function () {
            RdfRankRestService.toggleFiltering(!$scope.filteringEnabled).success(function () {
                refreshStatus();
                refreshFilteringStatus();
                refreshFilteringConfig();
            }).error(function (data) {
                notify(Notification.error(RdfRankCodes.FILTERING_TOGGLE_FAILED).withDetails({error: getError(data)}));
            }).finally(function () {
                $scope.setLoader(false);
            });
        };

        $scope.toggleIncludeExplicit = function () {
            RdfRankRestService.toggleIncludeExplicit(!$scope.includeExplicit).success(function () {
                refreshStatus();
                refreshFilteringConfig();
            }).error(function (data) {
                notify(Notification.error(RdfRankCodes.INCLUDE_EXPLICIT_TOGGLE_FAILED).withDetails({error: getError(data)}));
            }).finally(function () {
                $scope.setLoader(false);
            });
        };

        $scope.toggleIncludeImplicit = function () {
            RdfRankRestService.toggleIncludeImplicit(!$scope.includeImplicit).success(function () {
                refreshStatus();
                refreshFilteringConfig();
            }).error(function (data) {
                notify(Notification.error(RdfRankCodes.INCLUDE_IMPLICIT_TOGGLE_FAILED).withDetails({error: getError(data)}));
            }).finally(function () {
                $scope.setLoader(false);
            });
        };

        const _addToList = function (list, iri) {
            const data = {
                iri: iri
            };
            RdfRankRestService.updateFilter(list.predicate, data)
                .success(function () {
                    refreshStatus();
                    refreshFilteringConfig();
                }).error(function (data) {
                    notify(Notification.error(RdfRankCodes.FILTER_ADD_FAILED).withParameters({iri}).withDetails({error: getError(data)}));
                    refreshFilteringConfig();
                });
        };

        $scope.addToList = function (list, iri) {
            let iriText = iri.text.toString();
            iriText = UriUtils.expandPrefix(iriText, $scope.namespaces);
            if (UriUtils.isValidIri(iri, iriText) && iriText !== "") {
                _addToList(list, iriText);
            } else {
                refreshFilteringConfig();
                notify(Notification.error(RdfRankCodes.IRI_INVALID).withParameters({value: iri.text.toString()}));
            }
        };

        const _deleteFromList = function (list, iri) {
            const data = {
                iri: iri
            };
            RdfRankRestService.deleteFilter(list.predicate, data)
                .success(function () {
                    refreshStatus();
                    refreshFilteringConfig();
                }).error(function (data) {
                    notify(Notification.error(RdfRankCodes.FILTER_DELETE_FAILED).withParameters({iri}).withDetails({error: getError(data)}));
                });
        };

        $scope.deleteFromList = function (list, iri) {
            _deleteFromList(list, iri.text, $scope.namespaces);
        };

        const pullStatus = function () {
            timer = $interval(function () {
                $scope.$broadcast('checkIsActive');
                if ($scope.pluginFound) {
                    refreshStatus();
                }
            }, 5000);
        };

        const languageChangedSubscription = $rootScope.$on('$translateChangeSuccess', () => {
            $scope.filterLists = updateFilterList();
        });

        $scope.$on('$destroy', function () {
            languageChangedSubscription();
            cancelTimer();
        });

        const init = function () {
            if (!licenseContextService.getLicenseSnapshot().valid ||
                !$repositories.getActiveRepository() ||
                    $repositories.isActiveRepoOntopType() ||
                        $repositories.isActiveRepoFedXType()) {
                return;
            }
            $scope.checkForPlugin();
            pullStatus();
            updateFilterList();
        };

        init();
    }]);
