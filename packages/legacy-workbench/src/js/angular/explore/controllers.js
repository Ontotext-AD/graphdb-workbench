import 'angular/utils/file-types';
import 'angular/rest/explore.rest.service';
import {saveAs} from 'lib/FileSaver-patch';
import {ResourceInfo} from "../models/resource/resource-info";
import {ContextType, ContextTypes} from "../models/resource/context-type";
import {RoleType} from "../models/resource/role-type";
import {RenderingMode} from "../models/ontotext-yasgui/rendering-mode";
import {DISABLE_YASQE_BUTTONS_CONFIGURATION} from "../core/directives/yasgui-component/yasgui-component-directive.util";
import * as jsonld from 'jsonld';
import {ExportSettingsCtrl} from "../core/components/export-settings-modal/controller";
import {
    GraphConfigService,
    openInNewTab,
    SecurityContextService,
    service,
    notify,
    Notification,
    NamespacesCodes,
    ResourcesCodes,
    ExportCodes,
} from '@ontotext/workbench-api';
import {ObjectUtils} from '../utils/object-utils';

/**
 * The roles which apply to a resource which is not a triple term.
 * @type {string[]}
 */
const PLAIN_RESOURCE_ROLES = [RoleType.SUBJECT, RoleType.PREDICATE, RoleType.OBJECT, RoleType.CONTEXT, RoleType.ALL];

const modules = [
    'ngCookies',
    'ngRoute',
    'ui.bootstrap',
    'graphdb.framework.core',
    'graphdb.framework.core.services.repositories',
    'graphdb.framework.explore.services',
    'graphdb.workbench.utils.filetypes',
    'graphdb.framework.rest.explore.rest.service',
];

angular
    .module('graphdb.framework.explore.controllers', modules)
    .controller('ExploreCtrl', ExploreCtrl)
    .controller('EditResourceCtrl', EditResourceCtrl)
    .controller('ViewTrigCtrl', ViewTrigCtrl);

ExploreCtrl.$inject = [
    '$scope',
    '$location',
    '$routeParams',
    '$repositories',
    '$uibModal',
    'ClassInstanceDetailsService',
    'ModalService',
    'RDF4JRepositoriesRestService',
    'FileTypes',
    '$jwtAuth',
    '$translate',
    '$q',
    'ExploreRestService'];

function ExploreCtrl(
    $scope,
    $location,
    $routeParams,
    $repositories,
    $uibModal,
    ClassInstanceDetailsService,
    ModalService,
    RDF4JRepositoriesRestService,
    FileTypes,
    $jwtAuth,
    $translate,
    $q,
    ExploreRestService) {
    const securityContextService = service(SecurityContextService);
    const graphConfigService = service(GraphConfigService);

    $scope.ContextTypes = ContextTypes;
    $scope.contextTypes = ContextType.getAllType();
    $scope.currentContextTypeId = ContextTypes.EXPLICIT.id;
    $scope.roles = [RoleType.TRIPLE_TERM, ...PLAIN_RESOURCE_ROLES];

    $scope.resourceInfo = undefined;

    // Defaults
    $scope.isLoading = false;
    $scope.fileTypes = FileTypes;

    let usedPrefixes;

    // =========================
    // Public functions
    // =========================
    $scope.toggleSameAs = () => {
        $scope.resourceInfo.sameAs = !$scope.resourceInfo.sameAs;
        $scope.exploreResource();
    };

    $scope.getActiveRepository = () => {
        return $repositories.getActiveRepository();
    };

    $scope.isTripleResource = () => {
        return !!$scope.resourceInfo?.triple;
    };

    /**
     * The "triple term" role applies to triple terms only, so its tab is not rendered for any other resource.
     *
     * @param {string} role the role of the tab
     * @return {boolean} true if the tab of the given role has to be rendered
     */
    $scope.isRoleTabVisible = (role) => {
        return role !== RoleType.TRIPLE_TERM || $scope.isTripleResource();
    };

    /**
     * Shortens the IRIs of a triple term to their local names, e.g.
     * <<(<http://example.com/s> <http://example.com/p> <http://example.com/o>)>> becomes <<(<s> <p> <o>)>>.
     * Blank nodes and literals are left as they are.
     *
     * @param {string} tripleTerm the triple term, wrapped in <<( )>>
     * @return {string} the triple term with its IRIs replaced by their local names
     */
    $scope.getTripleTermLocalNames = (tripleTerm) => {
        return tripleTerm.replace(/<([^<>\s]*)>/g, (match, iri) => `<${ClassInstanceDetailsService.getLocalName(iri)}>`);
    };

    /**
     * Builds a link to the SPARQL editor holding a query which looks up all statements
     * that have the given triple term as their object.
     *
     * @param {string} tripleTerm the triple term, wrapped in <<( )>>
     * @return {string} a relative link to the SPARQL editor with the query as a parameter
     */
    $scope.getTripleTermLookupLink = (tripleTerm) => {
        const query = `SELECT ?s ?p ?tt
WHERE {
    VALUES ?tt {
        ${tripleTerm}
    }
    ?s ?p ?tt .
}`;
        return `sparql?query=${encodeURIComponent(query)}`;
    };

    $scope.getLocalName = (uri) => {
        return ClassInstanceDetailsService.getLocalName(uri);
    };

    const initResourceReference = (resourceInfo) => {
        if ($routeParams.prefix && $routeParams.localName && usedPrefixes[$routeParams.prefix]) {
            // /resource/PREFIX/LOCAL -> URI = expanded PREFIX + LOCAL
            resourceInfo.uri = usedPrefixes[$routeParams.prefix] + $routeParams.localName;
        } else if ($location.search().uri) {
            // uri parameter -> URI
            resourceInfo.uri = $location.search().uri + ($location.hash() ? '#' + $location.hash() : '');
        } else if ($location.search().triple) {
            // uri parameter -> URI
            resourceInfo.triple = $location.search().triple + ($location.hash() ? '#' + $location.hash() : '');
        } else {
            // absolute URI -> URI
            resourceInfo.uri = $location.absUrl();
        }
        // remove angle brackets which were allowed when filling out the search input field
        // but are forbidden when passing the uri as a query parameter
        resourceInfo.uri = resourceInfo.uri && resourceInfo.uri.replace(/<|>/g, "");
    };

    $scope.loadResource = () => {
        // Get resource details
        ExploreRestService.getResourceDetails($scope.resourceInfo.uri, $scope.resourceInfo.triple, $scope.resourceInfo.context)
            .success((data) => {
                $scope.resourceInfo.details = data;
                $scope.resourceInfo.context = $scope.resourceInfo.details.context;
                if ($scope.resourceInfo.uri !== 'object') {
                    $scope.resourceInfo.details.encodeURI = encodeURIComponent($scope.resourceInfo.details.uri);
                }
            })
            .error((data) => notify(Notification.error(ResourcesCodes.DETAILS_LOAD_FAILED).withDetails({error: getError(data)})));

        $scope.exploreResource();
    };

    $scope.isContextAvailable = () => {
        return $scope.resourceInfo.context !== null && $scope.resourceInfo.context === "http://rdf4j.org/schema/rdf4j#SHACLShapeGraph";
    };

    $scope.goToGraphsViz = ({detail: payload}) => {
        if (payload.action === 'create') {
            openInNewTab('graphs-visualizations');
            return;
        }

        $location
            .path('graphs-visualizations')
            .search('uri', $scope.resourceInfo.uri)
            .search('config', payload.graphConfig?.id);
    };

    $scope.goToGraphNavigator = () => {
        $location
            .path('graph-navigator')
            .search('uri', $scope.resourceInfo.uri);
    };

    $scope.fetchGraphConfigs = () => {
        return () => graphConfigService.getGraphConfigs().then((graphConfigs) => graphConfigs.getItems());
    };

    // Get resource table
    $scope.exploreResource = () => {
        toggleOntoLoader(true);
        if (ObjectUtils.isNullOrUndefined($routeParams.context)) {
            $scope.resourceInfo.context = $routeParams.context;
        }
        // Remember the role in the URL so the URL is stable and leads back to the same view
        $location.search('role', $scope.resourceInfo.role);
        // Changing the URL parameters adds a history entry in the browser history, and this causes incorrect behavior of the browser's back button functionality.
        // To resolve this issue, we replace the current URL without adding a new history entry.
        $location.replace();
        getGraph();
    };

    $scope.downloadExport = (fileType) => {
        ExploreRestService.getGraph($scope.resourceInfo, fileType.type)
            .then((data) => {
                if (fileType.type.indexOf('json') > -1) {
                    data = JSON.stringify(data);
                }
                // TODO: Use bowser library to get the browser type
                const ua = navigator.userAgent.toLowerCase();
                if (ua.indexOf('safari') !== -1 && ua.indexOf('chrome') === -1) {
                    window.open('data:attachment/csv;filename="statements.' + fileType.extension + '",' + encodeURIComponent(data), 'statements.' + fileType.extension);
                } else {
                    const file = new Blob([data], {type: fileType.type});
                    saveAs(file, 'statements' + fileType.extension);
                }
            })
            .catch((error) => {
                notify(Notification.error(ExportCodes.STATEMENTS_DOWNLOAD_FAILED).withDetails({error: getError(error)}));
            })
            .finally(() => {
                toggleOntoLoader(false);
            });
    };

    $scope.openJSONLDExportSettings = function(format) {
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
            $scope.downloadJSONLDExport(format, data.link, data.currentMode);
        });
    };

    $scope.downloadJSONLDExport = function(format, link, mode) {
        ExploreRestService.getGraph($scope.resourceInfo, format.type, link)
            .then(async function(data) {
                if (format.name === "JSON") {
                    data = JSON.stringify(data);
                }

                if (format.name === 'JSON-LD') {
                    switch (mode.name) {
                        case "expanded":
                            data = await jsonld.expand(data);
                            data = JSON.stringify(data);
                            break;
                        case "flattened":
                            data = await jsonld.flatten(data, link);
                            data = JSON.stringify(data);
                            break;
                        case "compacted":
                            data = await jsonld.compact(data, link);
                            data = JSON.stringify(data);
                            break;
                        case "context":
                            data = await jsonld.context(data, link);
                            data = JSON.stringify(data);
                            break;
                        case "frame":
                            data = await jsonld.frame(data, link);
                            data = JSON.stringify(data);
                            break;
                        case "framed":
                            data = await jsonld.compact(data, link);
                            data = JSON.stringify(data);
                            break;
                    }
                }
                // TODO: Use bowser library to get the browser type
                const ua = navigator.userAgent.toLowerCase();
                if (ua.indexOf('safari') !== -1 && ua.indexOf('chrome') === -1) {
                    window.open('data:attachment/csv;filename="statements.' + format.extension + '",' + encodeURIComponent(data), 'statements.' + format.extension);
                } else {
                    const file = new Blob([data], {type: format.type});
                    saveAs(file, 'statements' + format.extension);
                }
            }).catch(function(data) {
                notify(Notification.error(ExportCodes.STATEMENTS_DOWNLOAD_FAILED).withDetails({error: getError(data)}));
            });
    };

    $scope.changeRole = (role) => {
        if ($scope.resourceInfo.triple) {
            return;
        }
        $scope.resourceInfo.role = role;
        if ($scope.resourceInfo.role === RoleType.CONTEXT) {
            $scope.resourceInfo.contextType = ContextTypes.EXPLICIT;
        }
        $scope.exploreResource();
    };

    $scope.changeInference = (contextTypeId) => {
        $scope.resourceInfo.contextType = ContextType.getContextType(contextTypeId);
        $scope.exploreResource();
    };

    $scope.copyToClipboardResult = (uri) => {
        ModalService.openCopyToClipboardModal(uri);
    };

    /**
     * ================================================
     * Cypress test support — global exposure hack ️
     * ================================================
     * `jsonld` id imported as local ES modules
     * and is not available in the global `window` scope at runtime.
     *
     * However, Cypress tests often rely on mocking/stubbing or spying on
     * functions like `jsonld.compact()` to isolate behavior.
     *
     * Cypress’ `cy.stub(win, 'someFunction')` only works for **own properties**
     * of the `window` object. That means: unless `jsonld` is explicitly attached
     * to `window`, Cypress cannot replace or observe it.
     *
     * This block ensures that in cypress mode (`window.Cypress`),
     * we attach `jsonld` to `window`, making it accessible
     * to Cypress tests that need to stub or assert usage.
     */
    if (window.Cypress) {
        window.jsonld = jsonld;
    }

    // =========================
    // Private functions
    // =========================
    const initComponent = () => {
        const principal = securityContextService.getAuthenticatedUser();
        $repositories.getPrefixes($repositories.getActiveRepository())
            .then((usedPrefixesResponse) => {
                initResourceInfo();
                setInferAndSameAs(principal);
                usedPrefixes = usedPrefixesResponse;
                $scope.loadResource();
            })
            .catch((error) => {
                notify(
                    Notification.error(NamespacesCodes.LOAD_FAILED)
                        .withParameters({repositoryId: $repositories.getActiveRepository()})
                        .withDetails({error: getError(error)}),
                );
            });
    };

    const initResourceInfo = () => {
        if ($scope.resourceInfo) {
            return;
        }
        $scope.resourceInfo = new ResourceInfo();
        initResourceReference($scope.resourceInfo);

        if (ObjectUtils.isNullOrUndefined($routeParams.context)) {
            $scope.resourceInfo.context = $routeParams.context;
        }

        $scope.resourceInfo.role = resolveRole();
    };

    /**
     * Resolves the role of the loaded resource. A triple term always takes the "triple term" role, and that
     * role applies to nothing else, so an unknown role, or a "triple term" role, coming from the url is
     * discarded for any other resource in favour of the default one.
     *
     * @return {string} the role of the loaded resource
     */
    const resolveRole = () => {
        if ($scope.resourceInfo.triple) {
            return RoleType.TRIPLE_TERM;
        }
        const role = $location.search().role;
        return PLAIN_RESOURCE_ROLES.includes(role) ? role : RoleType.SUBJECT;
    };

    const toggleOntoLoader = (showLoader) => {
        $scope.isLoading = !!showLoader;
    };

    const updateYasguiConfiguration = (additionalConfiguration = {}) => {
        const config = {};
        angular.extend(config, $scope.yasguiConfig || getDefaultYasguiConfiguration(), additionalConfiguration);
        $scope.yasguiConfig = config;
    };

    const getDefaultYasguiConfiguration = () => {
        return {
            showEditorTabs: false,
            showToolbar: false,
            showResultTabs: false,
            showFullscreenButton: false,
            showResultInfo: true,
            downloadAsOn: false,
            showQueryButton: false,
            componentId: 'resource-view-component',
            prefixes: usedPrefixes,
            maxPersistentResponseSize: 0,
            render: RenderingMode.YASR,
            showYasqeActionButtons: false,
            yasqeActionButtons: DISABLE_YASQE_BUTTONS_CONFIGURATION,
        };
    };

    const getGraph = () => {
        ExploreRestService.getGraph($scope.resourceInfo)
            .then((data) => {
                updateYasguiConfiguration({sparqlResponse: data});
            })
            .catch((error) => {
                notify(Notification.error(ResourcesCodes.LOAD_FAILED).withDetails({error: getError(error)}));
            })
            .finally(() => {
                toggleOntoLoader(false);
            });
    };

    const setInferAndSameAs = (principal) => {
        // Get the predefined settings for sameAs and inference per user
        $scope.resourceInfo.contextType = principal.appSettings['DEFAULT_INFERENCE'] && !$scope.resourceInfo.role === RoleType.CONTEXT ? ContextTypes.ALL : ContextTypes.EXPLICIT;
        $scope.resourceInfo.sameAs = principal.appSettings['DEFAULT_INFERENCE'] && principal.appSettings['DEFAULT_SAMEAS'];
    };

    const removeAllListeners = () => {
        subscriptions.forEach((subscription) => subscription());
    };

    // =========================
    // Event handler functions
    // =========================

    $scope.$on('$destroy', removeAllListeners);
    const subscriptions = [];

    // Wait until the active repository object is set, otherwise "canWriteActiveRepo()" may return a wrong result and the "ontotext-yasgui"
    // readOnly configuration may be incorrect.
    subscriptions.push($scope.$watch(function() {
        return $scope.getActiveRepositoryObject();
    }, function(activeRepo) {
        if (activeRepo) {
            initComponent();
        }
    }));
}

EditResourceCtrl.$inject = ['$scope', '$http', '$location', '$repositories', '$uibModal', '$timeout', 'ClassInstanceDetailsService', 'StatementsService', 'RDF4JRepositoriesRestService', '$translate'];

function EditResourceCtrl($scope, $http, $location, $repositories, $uibModal, $timeout, ClassInstanceDetailsService, StatementsService, RDF4JRepositoriesRestService, $translate) {
    $scope.uriParam = $location.search().uri;
    $scope.newRow = {
        subject: $scope.uriParam,
        object: {
            type: 'uri',
            datatype: '',
        },
    };
    $scope.newResource = false;
    $scope.datatypeOptions = StatementsService.getDatatypeOptions();

    $scope.activeRepository = function() {
        return $repositories.getActiveRepository();
    };

    $scope.getClassInstancesDetails = getClassInstancesDetails;
    $scope.addStatement = addStatement;
    $scope.removeStatement = removeStatement;
    $scope.getLocalName = getLocalName;
    $scope.checkValid = checkValid;
    $scope.validEditRow = validEditRow;
    $scope.viewTrig = viewTrig;
    $scope.save = save;

    function getClassInstancesDetails() {
        RDF4JRepositoriesRestService.getNamespaces($scope.activeRepository())
            .success(function(data) {
                $scope.namespaces = data.results.bindings.map(function(e) {
                    return {
                        prefix: e.prefix.value,
                        uri: e.namespace.value,
                    };
                });
                $scope.loader = false;
            }).error(function(data) {
            notify(
                Notification.warning(NamespacesCodes.LOAD_FAILED)
                    .withParameters({repositoryId: $scope.activeRepository()})
                    .withDetails({error: getError(data)}),
            );
            $scope.loader = false;
        });

        ClassInstanceDetailsService.getDetails($scope.uriParam)
            .success(function(data) {
                $scope.details = data;
                $scope.details.encodeURI = encodeURIComponent($scope.details.uri);
            }).error(function(data) {
            notify(Notification.error(ResourcesCodes.DETAILS_LOAD_FAILED).withDetails({error: getError(data)}));
        });

        ClassInstanceDetailsService.getGraph($scope.uriParam)
            .then(function(res) {
                const statements = StatementsService.buildStatements(res, $scope.uriParam);
                $scope.statements = statements;
                $scope.newResource = !statements.length;
            });
    }

    $scope.$watch(function() {
        return $repositories.getActiveRepository();
    }, function() {
        if ($scope.activeRepository()) {
            $scope.getClassInstancesDetails();
        }
    });

    $scope.validateUri = function(val) {
        let check = true;
        const text = val ? val : '';

        if (text.indexOf(':') === -1) {
            check = false;
        } else {
            const prefix = text.substring(0, text.indexOf(':'));
            const uriForPrefixNotAvailable = ClassInstanceDetailsService.getNamespaceUriForPrefix($scope.namespaces, prefix) === '';
            if (uriForPrefixNotAvailable) {
                // TODO: There's this reported useless escape character for this regex, but I'm not sure if and can I fix it.
                if (/^(http:\/\/www\.|https:\/\/www\.|http:\/\/|https:\/\/)[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,5}(:[0-9]{1,5})?(\/.*)?$/.test(text) === false) {
                    check = false;
                }

                const count = text.match(/\//g);

                if (count === undefined || count.length < 3) {
                    check = false;
                }
            } else {
                const restText = text.substring(text.indexOf(':') + 1).trim();
                if (restText.length < 1) {
                    check = false;
                }
            }
        }

        return check;
    };

    function addStatement() {
        $scope.newRowPredicate.$setSubmitted();
        $scope.newRowObject.$setSubmitted();
        $scope.newRowContext.$setSubmitted();
        if ($scope.newRowPredicate.$valid && $scope.newRowObject.$valid && $scope.newRowContext.$valid) {
            $scope.statements.push(_.cloneDeep($scope.newRow));
            $scope.newRow = {
                subject: $scope.uriParam,
                object: {
                    type: 'uri',
                    datatype: '',
                },
            };
            $scope.newRowPredicate.$setPristine();
            $scope.newRowPredicate.$setUntouched();
            $scope.newRowObject.$setPristine();
            $scope.newRowObject.$setUntouched();
            $scope.newRowContext.$setPristine();
            $scope.newRowContext.$setUntouched();
        }
    }

    function checkValid(data) {
        if (!angular.isUndefined(data)) {
            return true;
        }
        return $translate.instant('explore.validation');
    }

    function validEditRow() {
        return $scope.rowform.$valid;
    }

    function removeStatement(idx) {
        $scope.statements.splice(idx, 1);
    }

    function getLocalName(uri) {
        return ClassInstanceDetailsService.getLocalName(uri);
    }

    function viewTrig() {
        $uibModal.open({
            templateUrl: 'js/angular/explore/templates/viewTrig.html',
            controller: 'ViewTrigCtrl',
            size: 'lg',
            resolve: {
                data: function() {
                    return StatementsService.transformToTrig($scope.statements);
                },
            },
        });
    }

    function save() {
        const method = $scope.newResource ? 'POST' : 'PUT';
        $http({
            method: method,
            url: 'rest/resource?uri=' + encodeURIComponent($scope.uriParam),
            headers: {
                'Content-Type': 'application/x-trig',
            },
            data: StatementsService.transformToTrig($scope.statements),
        }).success(function() {
            notify(Notification.success(ResourcesCodes.SAVED).withParameters({resource: $scope.uriParam}));
            const timer = $timeout(function() {
                $location.path('resource').search('uri', $scope.uriParam);
            }, 500);
            $scope.$on("$destroy", function() {
                $timeout.cancel(timer);
            });
        }).error(function(data) {
            notify(Notification.error(ResourcesCodes.SAVE_FAILED).withParameters({resource: $scope.uriParam}).withDetails({error: getError(data)}));
        });
    }
}

ViewTrigCtrl.$inject = ['$scope', '$uibModalInstance', 'data'];

function ViewTrigCtrl($scope, $uibModalInstance, data) {
    $scope.trig = data;

    $scope.cancel = function() {
        $uibModalInstance.dismiss('cancel');
    };
}
