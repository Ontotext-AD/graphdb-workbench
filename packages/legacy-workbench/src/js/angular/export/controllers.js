import 'angular/core/services';
import 'angular/core/services/repositories.service';
import 'angular/core/services/jwt-auth.service';
import 'angular/utils/file-types';
import 'angular/rest/export.rest.service';
import {saveAs} from 'lib/FileSaver-patch';
import {decodeHTML} from "../../../app";
import {cloneDeep} from "lodash";
import {ExportSettingsCtrl} from "../core/components/export-settings-modal/controller";
import {
    service,
    RepositoryContextService,
    AuthenticationStorageService,
    REPOSITORY_ID_PARAM,
    RdfVersionUtil,
    notify,
    Notification,
    ExportCodes,
    GraphsCodes,
} from '@ontotext/workbench-api';

const modules = [
    'ngCookies',
    'ui.bootstrap',
    'graphdb.framework.core.services.repositories',
    'graphdb.framework.core.services.jwtauth',
    'graphdb.workbench.utils.filetypes',
    'graphdb.framework.rest.export.service',
];

const exportCtrl = angular.module('graphdb.framework.impex.export.controllers', modules);

exportCtrl.controller('ExportCtrl',
  ['$scope', '$http', '$location', '$timeout', 'ModalService', 'filterFilter', '$repositories', 'ExportRestService', 'RDF4JRepositoriesRestService',
      'FileTypes', '$translate', '$uibModal', 'RDF4JRepositoriesService',
      function($scope, $http, $location, $timeout, ModalService, filterFilter, $repositories, ExportRestService, RDF4JRepositoriesRestService,
        FileTypes, $translate, $uibModal, RDF4JRepositoriesService) {
            const authStorageService = service(AuthenticationStorageService);

            $scope.getActiveRepository = function() {
                return $repositories.getActiveRepository();
            };

            /**
            * Defines the maximum number of graphs to be loaded in the view.
            *
            * The view becomes too heavy when displaying all graphs, which can impact performance.
            * This constant limits the number of graphs that will be loaded to ensure smooth rendering.
            */
            $scope.MAX_LOADED_GRAPHS = 100000;

            $scope.exportFormats = FileTypes;
            $scope.deleting = {};
            $scope.showExportDDTooltip = true;
            $scope.page = 1;
            $scope.pageSize = 50;
            $scope.pageSizeOptions = [10, 20, 50, 100];
            $scope.displayGraphs = [];
            $scope.exportFilter = '';
            $scope.export = true;
            $scope.exportMultipleGraphs = false;
            $scope.hasMoreGraphs = false;
            $scope.repoExportFormat = {
                name: 'TriG',
                type: 'application/x-trig',
                extension: '.trig',
            };
            $scope.selectedGraphs = {
                exportGraphs: {},
            };

            $scope.$watch(function() {
                return $repositories.getActiveRepository();
            }, function() {
                $scope.exportFilter = '';
                $scope.getGraphs();
                $scope.selectedAll = false;
                $timeout(function() {
                    $scope.changePageSize($scope.pageSize);
                }, 100);
            });

            $scope.isShacl = function(iri) {
                return iri === "http%3A%2F%2Frdf4j.org%2Fschema%2Frdf4j%23SHACLShapeGraph";
            };

            /// <summary>Get Graphs that are part of the Active Repository.</summary>
            $scope.getGraphs = function() {
                if ($scope.getActiveRepository()) {
                    $scope.loader = true;
                    $scope.hasMoreGraphs = false;
                    // Try to load one more file than the maximum limit.
                    // This allows us to check if there is at least one additional file beyond the set max limit.
                    RDF4JRepositoriesRestService.getGraphs($scope.getActiveRepository(), $scope.MAX_LOADED_GRAPHS + 1)
                        .success((data) => {
                        if (data.results.bindings.length > $scope.MAX_LOADED_GRAPHS) {
                            $scope.hasMoreGraphs = true;
                            data.results.bindings.pop();
                        }

                        data.results.bindings.unshift({
                            contextID: {
                                type: 'default',
                                value: 'import.default.graph',
                            },
                        });
                        // Assemble repository ID param for resource links.
                        const selectedRepository = service(RepositoryContextService).getSelectedRepository();
                        let repositoryIdParam = '';
                        if (selectedRepository) {
                            repositoryIdParam = `&${REPOSITORY_ID_PARAM}=${selectedRepository.id}`;
                        }
                        $scope.graphsByValue = {};
                        Object.keys(data.results.bindings).forEach(function(key) {
                            const binding = data.results.bindings[key];
                            if (binding.contextID.type === 'bnode') {
                                binding.contextID.value = '_:' + binding.contextID.value;
                            } else if (binding.contextID.type === 'default') {
                                binding.contextID.uri = encodeURIComponent('http://www.openrdf.org/schema/sesame#nil');
                                binding.contextID.clearUri = 'DEFAULT';
                                binding.contextID.exportUri = 'null';
                                binding.contextID.longName = 'default graph';
                            } else {
                                binding.contextID.uri = encodeURIComponent(binding.contextID.value);
                                binding.contextID.clearUri = 'GRAPH <' + binding.contextID.value + '>';
                                binding.contextID.exportUri = encodeURIComponent('<' + binding.contextID.value + '>');
                                binding.contextID.longName = 'named graph ' + binding.contextID.value;
                            }
                            binding.contextID.href = `resource?uri=${binding.contextID.uri}&role=context${repositoryIdParam}`;
                            $scope.graphsByValue[binding.contextID.value] = binding.contextID;
                        });
                        $scope.graphs = data.results.bindings;
                        $scope.filteredGraphs = cloneDeep($scope.graphs);
                        $scope.displayGraphs = $scope.filteredGraphs.slice($scope.pageSize * ($scope.page - 1), $scope.pageSize * $scope.page);
                        $scope.loader = false;
                        $scope.selectedGraphs.exportGraphs = {};
                        $scope.matchedElements = $scope.graphs;
                    }).error(function(data, status) {
                        const msg = getError(data, status);
                        if (msg === 'There is no active location!') {
                            $repositories.setRepository('');
                            notify(Notification.error(GraphsCodes.LIST_LOAD_FAILED).withDetails({error: msg}));
                        }
                        $scope.loader = false;
                    });
                } else {
                    $scope.loader = false;
                }
            };

            $scope.onGraphSearch = function() {
                $scope.matchedElements = [];
                $scope.deselectAll();
                $scope.filterResults();
            };

            $scope.filterResults = function() {
                angular.forEach($scope.graphs, function(item) {
                    if (item.contextID.value.indexOf($scope.exportFilter) !== -1) {
                        $scope.matchedElements.push(item);
                    }
                });
            };

            $scope.downloadExport = function(downloadUrl, format) {
                let url = downloadUrl + '&Accept=' + encodeURIComponent(RdfVersionUtil.withVersion(format.type));
                const auth = authStorageService.getAuthToken().getValue();
                if (auth) {
                    url = url + '&authToken=' + encodeURIComponent(auth);
                }
                const win = window.open(url);
                $timeout(function() {
                    if (!win.closed && win.location.href !== 'about:blank') {
                        win.close();
                        notify(Notification.error(ExportCodes.DOWNLOAD_FAILED).withParameters({repositoryId: $repositories.getActiveRepository()}));
                    }
                }, 100);
            };

            /*
             *
             * @method downloadJSONLDExport
             * @param {String} data format
             * @param [String] array of string contexts if multiple graphs were selected or single graph object
             * @param {String} context/frame link
             * @param {Object} current repository
             * @param {Object} graphsByValue
             * @param {Object} JSONLDMode (name and mode link)
             */
            function downloadJSONLDExport(format, context, link, repo, graphsByValue, JSONLDMode) {
                const acceptHeader = format.type + ';profile=' + JSONLDMode.link;
                const headers = {
                    'accept': acceptHeader,
                    'link': link,
                };
                ExportRestService.getExportedStatementsAsJSONLD(context, repo, graphsByValue, authStorageService.getAuthToken().getValue(), headers)
                    .then(function({data, filename}) {
                        saveAs(data, filename);
                    })
                    .catch(function(res) {
                        // data is received as blob
                        res.data.text()
                            .then((message) => {
                                notify(Notification.error(ExportCodes.DOWNLOAD_FAILED)
                                    .withParameters({repositoryId: repo.id})
                                    .withDetails({error: res.status === 431 ? res.statusText : message}));
                            });
                    });
            }

            /// <summary>Trigger the custom event for DD tooltip.</summary>
            $scope.openExportDDTooltip = function() {
                if ($scope.showExportDDTooltip) {
                    $timeout(function() {
                        $('#tooltipTarget').trigger('showExportDDTooltip');
                    }, 0);
                    $timeout(function() {
                        $('#tooltipTarget').trigger('showExportDDTooltip');
                    }, 3000);

                    //Set to false so the tooltip shows only once
                    $scope.showExportDDTooltip = false;
                }
            };

            /// <summary>Fill the hidden form and submit it to start download document.</summary>
            $scope.exportRepo = function(format, contextID) {
                if (format.type === 'application/rdf+xml' || format.type === 'text/plain' || format.type === 'text/turtle' || format.type === 'text/rdf+n3') {
                    ModalService.openSimpleModal({
                        title: $translate.instant('common.warning'),
                        message: decodeHTML($translate.instant('export.format.warning.msg')),
                        warning: true,
                    }).result
                        .then(function() {
                            $scope.startDownload(format, contextID);
                        });
                } else {
                    $scope.startDownload(format, contextID);
                }
            };

          /**
           * Calls the GET graphs endpoint without params, in order to download all the graphs from the BE.
           */
          $scope.downloadAllGraphs = function() {
              RDF4JRepositoriesService.downloadGraphsAsFile($scope.getActiveRepository())
                  .then(function({data, filename}) {
                      saveAs(data, filename);
                  })
                  .catch(function(res) {
                      // data is received as blob
                      res.data.text()
                          .then((message) => {
                              notify(Notification.error(ExportCodes.DOWNLOAD_FAILED)
                                  .withParameters({repositoryId: $scope.getActiveRepository()})
                                  .withDetails({error: res.status === 431 ? res.statusText : message}));
                          });
                  });
          };

            /*
             * Open a dialog with additional export settings for JSONLD format.
             *
             * @method openJSONLDExportSettings
             * @param {String} data format
             * @param {String} string context if there is any (or string from multiple contexts if there are multiple selected graphs for export)
             * @param {Boolean} true if the method is invoked for multiple selected graphs export
             */
            $scope.openJSONLDExportSettings = function(format, context) {
                const modalInstance = $uibModal.open({
                    templateUrl: 'js/angular/core/components/export-settings-modal/exportSettingsModal.html',
                    controller: ExportSettingsCtrl,
                    size: 'lg',
                    scope: $scope,
                    resolve: {
                        format: function() {
                            return format.name;
                        },
                    },
                });

                modalInstance.result.then(function(data) {
                    const relValue = data.currentMode.name === 'framed' ? 'frame' : 'context';
                    const linkHeader = data.link ? `<${data.link}>; rel="http://www.w3.org/ns/json-ld#${relValue}"` : '';
                    downloadJSONLDExport(format, context, linkHeader, $repositories.getActiveRepositoryObject(), $scope.graphsByValue, data.currentMode);
                });
            };

            $scope.startDownload = function(format, contextID) {
                //If it's graph set the url for ?context=
                let downloadUrl;
                const repo = $repositories.getActiveRepositoryObject();
                if (contextID) {
                    downloadUrl = `repositories/${repo.id}/statements?infer=false&context=${$scope.graphsByValue[contextID.value].exportUri}&location=${encodeURIComponent(repo.location)}`;
                } else {
                    downloadUrl = `repositories/${repo.id}/statements?infer=false&location=${encodeURIComponent(repo.location)}`;
                }
                $scope.downloadExport(downloadUrl, format);
            };

            $scope.hasMultipleSelected = function() {
                if (_.isEmpty($scope.selectedGraphs.exportGraphs)) {
                    return !_.isEmpty($scope.selectedGraphs.exportGraphs);
                } else {
                    for (const index in $scope.selectedGraphs.exportGraphs) {
                        if ($scope.selectedGraphs.exportGraphs[index] === true) {
                            return true;
                        }
                    }
                    return false;
                }
            };

            $scope.openJSONLDExportSettingsForSelectedGraphs = function(format) {
                const contextsArray = Object.keys($scope.selectedGraphs.exportGraphs)
                    .filter((index) => $scope.selectedGraphs.exportGraphs[index])
                    .map((index) => $scope.graphsByValue[index].exportUri);

                if (contextsArray) {
                    $scope.openJSONLDExportSettings(format, contextsArray);
                } else {
                      ModalService.openSimpleModal({
                          title: $translate.instant('export.multiple.graph'),
                          message: $translate.instant('export.check.graphs.msg'),
                          warning: true,
                      });
                }
            };

            $scope.exportSelectedGraphs = function(format) {
                let contextStr = '';
                for (const index in $scope.selectedGraphs.exportGraphs) {
                    if ($scope.selectedGraphs.exportGraphs[index]) {
                        contextStr += 'context=' + $scope.graphsByValue[index].exportUri + '&';
                    }
                }

                if (contextStr) {
                    const startDownload = function() {
                        contextStr = contextStr.substring(0, contextStr.length - 1);
                        const downloadUrl = 'repositories/' + $scope.getActiveRepository() + '/statements?infer=false&' + contextStr;
                        $scope.downloadExport(downloadUrl, format);
                    };

                    if (format.type === 'application/rdf+xml' || format.type === 'text/plain' || format.type === 'text/turtle' || format.type === 'text/rdf+n3') {
                        ModalService.openSimpleModal({
                            title: $translate.instant('common.warning'),
                            message: decodeHTML($translate.instant('export.format.warning.msg')),
                            warning: true,
                        }).result
                            .then(function() {
                                startDownload();
                            });
                    } else {
                        startDownload();
                    }
                } else {
                    ModalService.openSimpleModal({
                        title: $translate.instant('export.multiple.graph'),
                        message: $translate.instant('export.check.graphs.msg'),
                        warning: true,
                    });
                }
            };

            $scope.$watch('exportFilter', function() {
                $scope.filteredGraphs = filterFilter($scope.graphs, $scope.exportFilter);
                if ($scope.getActiveRepository() && angular.element(document).find('.btn.btn-secondary.btn-sm.dropdown-toggle span').length) {
                    const valueOfFilteredGraphsButton = angular.element(document).find('.btn.btn-secondary.btn-sm.dropdown-toggle span')[0].innerHTML.trim();
                    let valueOfFilteredGraphs;
                    if (valueOfFilteredGraphsButton === 'All') {
                        valueOfFilteredGraphs = $scope.filteredGraphs.length;
                    }
                    if ($scope.filteredGraphs && $scope.filteredGraphs.length > $scope.pageSize && valueOfFilteredGraphsButton !== 'All') {
                        valueOfFilteredGraphs = $scope.pageSize;
                    }
                    $scope.changePageSize(valueOfFilteredGraphs);
                    $scope.changePagination();
                }
            });

            $scope.changePagination = function() {
                $scope.selectedAll = false;
                if (angular.isDefined($scope.filteredGraphs)) {
                    $scope.displayGraphs = $scope.filteredGraphs.slice($scope.pageSize * ($scope.page - 1), $scope.pageSize * $scope.page);
                }
            };

            $scope.changePageSize = function(size) {
                $('.ot-graph-page-size').removeClass('active');
                $scope.page = 1;
                if (size) {
                    $scope.pageSize = size;
                    $scope.changePagination();
                }
                if ($scope.filteredGraphs && $scope.exportFilter !== '') {
                    $scope.displayGraphs = $scope.filteredGraphs;
                }
            };

            $scope.checkAll = function() {
                $scope.selectedAll = $scope.selectedAll || false;

                angular.forEach($scope.displayGraphs, function(item) {
                    if (item.contextID.uri) {
                        $scope.selectedGraphs.exportGraphs[item.contextID.value] = $scope.selectedAll;
                    }
                });
            };

            $scope.deselectAll = function() {
                $scope.selectedAll = false;
                angular.forEach($scope.displayGraphs, function(item) {
                    if (item.contextID.uri) {
                        $scope.selectedGraphs.exportGraphs[item.contextID.value] = false;
                    }
                });
            };

            $scope.dropRepository = function() {
                if (!$scope.canWriteActiveRepo()) {
                    return;
                }
                $scope.deleting['*'] = true;

                ModalService.openSimpleModal({
                    title: $translate.instant('export.confirm.clear.msg'),
                    message: $translate.instant('export.warning.clear.repo.msg', {repo: $repositories.getActiveRepository()}),
                    warning: true,
                }).result
                    .then(function() {
                        $timeout(function() {
                            RDF4JRepositoriesRestService.addStatements($repositories.getActiveRepository(), 'update=CLEAR ALL')
                                .then(function() {
                                    $scope.deleting['*'] = false;
                                    notify(Notification.success(GraphsCodes.REPOSITORY_CLEARED).withParameters({repositoryId: $repositories.getActiveRepository()}));
                                    $scope.getGraphs();
                                }, function(err) {
                                    $scope.deleting['*'] = false;
                                    const errMsg = err.data;
                                    if (typeof errMsg === "string" && errMsg.indexOf("Clearing all statements in the " +
                                        "repository is incompatible with collecting history") > -1) {
                                        notify(Notification.error(GraphsCodes.REPOSITORY_CLEAR_HISTORY_CONFLICT).withParameters({repositoryId: $repositories.getActiveRepository()}));
                                    } else {
                                        notify(Notification.error(GraphsCodes.REPOSITORY_CLEAR_FAILED)
                                            .withParameters({repositoryId: $repositories.getActiveRepository()})
                                            .withDetails({error: getError(err, err.status)}));
                                    }
                                });
                        }, 100);
                    });
            };

            function dropGraph(ctx) {
                const longName = ctx.contextID.longName;
                $scope.deleting[ctx] = true;
                ModalService.openSimpleModal({
                    title: $translate.instant('export.confirm.clear.graph'),
                    message: $translate.instant('export.clear.graph.warning', {longName: longName}),
                    warning: true,
                }).result
                    .then(function() {
                        $timeout(function() {
                            const data = `update=CLEAR ${ctx.contextID.clearUri}`;
                            RDF4JRepositoriesRestService.addStatements($repositories.getActiveRepository(), data)
                                .then(function() {
                                    $scope.deleting[ctx] = false;
                                    notify(Notification.success(GraphsCodes.GRAPH_CLEARED).withParameters({graph: longName}));
                                    $scope.getGraphs();
                                    $scope.exportFilter = '';
                                    $scope.filteredGraphs.length = 0;
                                    $scope.updateResults();
                                    $scope.changePageSize($scope.pageSize);
                                }, function(err) {
                                    $scope.deleting[ctx] = false;
                                    notify(Notification.error(GraphsCodes.GRAPH_CLEAR_FAILED)
                                        .withParameters({graph: longName})
                                        .withDetails({error: getError(err, err.status)}));
                                });
                        }, 100);
                    }, function() {
                        $scope.deleting[ctx] = false;
                    });
            }

            function dropSelectedGraphs(ctx) {
                const selectedGraphsForDelete = [];
                angular.forEach($scope.selectedGraphs.exportGraphs, function(value, key) {
                    if (value) {
                        selectedGraphsForDelete.push(key);
                    }
                });

                if (selectedGraphsForDelete.length > 0) {
                    $scope.deleting[ctx] = true;
                    ModalService.openSimpleModal({
                        title: $translate.instant('export.confirm.clear.graph'),
                        message: $translate.instant('export.warning.clear.graph.msg'),
                        warning: true,
                    }).result.then(function() {
                        $timeout(function() {
                            let counterOfClearedGraphs = 0;
                            angular.forEach(selectedGraphsForDelete, function(contextID) {
                                const data = `update=CLEAR ${$scope.graphsByValue[contextID].clearUri}`;
                                RDF4JRepositoriesRestService.addStatements($repositories.getActiveRepository(), data)
                                    .then(function() {
                                        $scope.loader = true;
                                        $scope.selectedGraphs.exportGraphs[contextID] = false;
                                        delete $scope.selectedGraphs.exportGraphs[contextID];
                                        counterOfClearedGraphs++;
                                        if (selectedGraphsForDelete.length === counterOfClearedGraphs) {
                                            $scope.selectedAll = false;
                                            $scope.exportFilter = '';
                                            $scope.filteredGraphs.length = 0;
                                            $scope.getGraphs();
                                            $scope.updateResults();
                                            $scope.changePageSize($scope.pageSize);
                                            notify(Notification.success(GraphsCodes.GRAPHS_CLEARED));
                                            $scope.loader = false;
                                        }
                                    }, function(err) {
                                        const longName = $scope.graphsByValue[contextID].longName;
                                        notify(Notification.error(GraphsCodes.GRAPH_CLEAR_FAILED)
                                            .withParameters({graph: longName})
                                            .withDetails({error: getError(err, err.status)}));
                                        $scope.selectedAll = false;
                                    });
                            });
                        }, 100);
                    }, function() {
                        $scope.deleting[ctx] = false;
                    });
                }
            }

            $scope.dropContext = function(ctx) {
                if (!$scope.canWriteActiveRepo()) {
                    return;
                }
                if (angular.isDefined(ctx)) {
                    dropGraph(ctx);
                } else {
                    dropSelectedGraphs(ctx);
                }
            };
        }]);
