import {GraphqlPlaygroundConfig} from '../../models/graphql/graphql-playground-config';
import '../../core/services/graphql.service';
import 'angular/core/directives/graphql-playground/graphql-playground.directive';
import {
    GraphqlPlaygroundDirectiveUtil,
} from "../../core/directives/graphql-playground/graphql-playground-directive.util";
import {
    service,
    LanguageContextService,
    AuthenticationStorageService,
    RuntimeConfigurationContextService,
    ThemeService,
    RepositoryContextService,
    GraphqlCodes,
    Notification,
    notify,
} from '@ontotext/workbench-api';

const modules = [
    'graphdb.framework.core.services.graphql-service',
    'graphdb.framework.core.directives.graphql-playground',
];

angular
    .module('graphdb.framework.graphql.controllers.graphql-playground-view', modules)
    .controller('GraphqlPlaygroundViewCtrl', GraphqlPlaygroundViewCtrl);

GraphqlPlaygroundViewCtrl.$inject = ['$scope', '$location', '$repositories', '$languageService', 'GraphqlService', 'GraphqlContextService'];

function GraphqlPlaygroundViewCtrl($scope, $location, $repositories, $languageService, GraphqlService, GraphqlContextService) {
    // =========================
    // Private variables
    // =========================

    let subscriptions = [];
    const authStorageService = service(AuthenticationStorageService);
    const runtimeConfigurationContextService = service(RuntimeConfigurationContextService);
    const themeService = service(ThemeService);
    const repositoryContextService = service(RepositoryContextService);
    const languageContextService = service(LanguageContextService);

    // =========================
    // Public variables
    // =========================

    /**
     * Flag indicating if the view finished initialization.
     * @type {boolean}
     */
    $scope.initialized = false;

    /**
     * @type {boolean}
     */
    $scope.loadingEndpoints = false;

    /**
     * @type {SelectMenuOptionsModel|undefined}
     */
    $scope.selectedGraphqlEndpoint = undefined;

    /**
     * @type {SelectMenuOptionsModel[]}
     */
    $scope.graphqlEndpoints = [];

    /**
     * @type {GraphqlPlaygroundConfig}
     */
    $scope.configuration = undefined;

    /**
     * A flag indicating if the selected source repository is local. This allows showing a warning message in the UI.
     * @type {boolean}
     */
    $scope.isSelectedRepositoryLocal = false;

    // =========================
    // Public methods
    // =========================

    /**
     * Indicates if there is an active repository.
     * @return {*}
     */
    $scope.getActiveRepositoryNoError = () => {
        return $repositories.getActiveRepository();
    };

    /**
     * Handles the change of the selected GraphQL endpoint.
     * @param {SelectMenuOptionsModel} selectedEndpoint - The selected endpoint.
     */
    $scope.onGraphqlEndpointChange = (selectedEndpoint) => {
        updateConfiguration(selectedEndpoint);
    };

    // =========================
    // Private methods
    // =========================
    const onInit = () => {
        loadEndpoints().finally(() => {
            $scope.initialized = true;
        });
    };

    /**
     * Builds the configuration object for the GraphQL Playground.
     * @param {string} endpoint - The selected endpoint.
     * @return {GraphqlPlaygroundConfig} - The configuration object.
     */
    const buildConfig = (endpoint) => {
        const endpointUrl = endpoint.replace(/^\//, '');
        const config = {
            endpoint: endpointUrl,
            headers: getHeaders,
            selectedLanguage: $languageService.getLanguage(),
            defaultQuery: 'query Object {\n  object(limit: 100) {\n    id\n  }\n}',
            editorsThemeName: themeService.getCodeEditorThemeName(),
        };
        return new GraphqlPlaygroundConfig(config);
    };

    const getHeaders = () => {
        // Generates a new tracking alias for queries based on time
        const trackAlias = `graphql-playground-query-${performance.now()}-${Date.now()}`;
        const headers = {
            'X-GraphDB-Track-Alias': trackAlias,
        };
        const authToken = authStorageService.getAuthToken().getValue();
        if (authToken) {
            headers['Authorization'] = authToken;
        }
        return headers;
    };

    /**
     * Finds the default endpoint from the list of endpoints.
     * @param {SelectMenuOptionsModel[]} endpoints - The list of endpoints.
     * @returns {SelectMenuOptionsModel|undefined}
     */
    const findDefaultEndpoint = (endpoints) => {
        return endpoints.find((endpoint) => endpoint.data.default);
    };

    /**
     * Finds an endpoint by label.
     * @param {SelectMenuOptionsModel[]} endpoints - The list of endpoints.
     * @param label - The label of the endpoint. The label is same as the endpointId.
     * @returns {SelectMenuOptionsModel|undefined}
     */
    const findEndpointByLabel = (endpoints, label) => {
        return endpoints.find((endpoint) => endpoint.label === label);
    };

    /**
     * Resolves the selected endpoint. The priority of which endpoint should be selected is as follows:
     * 1. If there is a query parameter with the endpoint id. This is used when the user opens the page with a direct url.
     * 2. If there is a selected endpoint in the graphql context. This is used when the user navigates from some other
     * view which stores the selected endpoint in the context in advance.
     * 3. If there is an endpoint which is set as default.
     * 4. In none of the above is true, then first one from the list is selected.
     * @return {SelectMenuOptionsModel}
     */
    const resolveSelectedEndpoint = () => {
        const queryParams = $location.search();
        const endpointIdFromUrl = queryParams.endpointId;
        if (endpointIdFromUrl) {
            const endpointSelectOption = findEndpointByLabel($scope.graphqlEndpoints, endpointIdFromUrl);
            if (endpointSelectOption) {
                return endpointSelectOption;
            }
        }

        const selectedEndpoint = GraphqlContextService.getSelectedEndpoint();
        if (selectedEndpoint) {
            const endpointSelectOption = findEndpointByLabel($scope.graphqlEndpoints, selectedEndpoint.endpointId);
            if (endpointSelectOption) {
                return endpointSelectOption;
            }
        }

        const defaultEndpoint = findDefaultEndpoint($scope.graphqlEndpoints);
        if (defaultEndpoint) {
            return defaultEndpoint;
        }

        return $scope.graphqlEndpoints[0];
    };

    /**
     * Initializes the view by setting all needed variables in the scope.
     * @param {SelectMenuOptionsModel[]} endpointsSelectMenuOptions
     */
    const initView = (endpointsSelectMenuOptions) => {
        $scope.graphqlEndpoints = endpointsSelectMenuOptions;
        $scope.selectedGraphqlEndpoint = resolveSelectedEndpoint();
        $scope.configuration = buildConfig($scope.selectedGraphqlEndpoint.value);
    };

    /**
     * Triggers the loading of the GraphQL endpoints for the active repository.
     * @return {Promise<void>}
     */
    const loadEndpoints = () => {
        $scope.loadingEndpoints = true;
        const currentRepository = $repositories.getActiveRepository();
        return GraphqlService.getEndpointsAsSelectMenuOptions(currentRepository)
            .then((endpointsSelectMenuOptions) => {
                if (endpointsSelectMenuOptions.length) {
                    initView(endpointsSelectMenuOptions);
                } else {
                    resetScope();
                }
            })
            .catch((error) => {
                resetScope();
                notify(Notification.error(GraphqlCodes.ENDPOINTS_LOAD_FAILED).withDetails({error: getError(error)}));
            })
            .finally(() => {
                $scope.loadingEndpoints = false;
            });
    };

    /**
     * Updates the configuration object with the new endpoint. This must create a new object to trigger the change
     * detection.
     * @param {SelectMenuOptionsModel} endpoint
     */
    const updateConfiguration = (endpoint) => {
        $scope.configuration = buildConfig(endpoint.value);
    };

    /**
     * Handles the change of the active repository.
     * @param {object} repositoryObject
     */
    const getSelectedRepositoryChangeHandler = (repositoryObject) => {
        if (!repositoryObject) {
            return;
        }
        $scope.isSelectedRepositoryLocal = repositoryObject.local;
        if ($scope.isSelectedRepositoryLocal) {
            onInit();
        }
    };

    /**
     * Handles language change events and updates the GraphQL Playground component's language.
     *
     * @param {string} language - The new locale to be set for the GraphQL Playground.
     */
    const getLanguageChangeHandler = (language) => {
        const hasGraphqlEndpoints = $scope.graphqlEndpoints?.length;
        // The GraphQL Playground is rendered only when at least one GraphQL endpoint exists.
        // Therefore, we attempt to locate it and change language only in that case.
        if (hasGraphqlEndpoints) {
            GraphqlPlaygroundDirectiveUtil.getGraphqlPlaygroundComponentAsync("#graphql-playground")
                .then((graphqlPlayground) => {
                    graphqlPlayground.setLanguage(language);
            })
            .catch((error) =>{
                // GraphQL Playground was not found, do nothing
                });
        }
    };

    /**
     * Resets the scope variables. This is used to clear the view when there are no GraphQL endpoints for example
     */
    const resetScope = () => {
        $scope.selectedGraphqlEndpoint = undefined;
        $scope.graphqlEndpoints = [];
        $scope.configuration = undefined;
    };

    const onThemeChanged = () => {
        const hasGraphqlEndpoints = $scope.graphqlEndpoints && $scope.graphqlEndpoints.length;
        // The GraphQL Playground is rendered only when at least one GraphQL endpoint exists.
        // Therefore, we attempt to locate it and apply the theme only in that case.
        if (hasGraphqlEndpoints) {
            GraphqlPlaygroundDirectiveUtil.getGraphqlPlaygroundComponentAsync("#graphql-playground")
                .then((graphqlPlayground) =>
                    graphqlPlayground.setEditorsTheme(themeService.getCodeEditorThemeName()))
                .catch((error) =>{
                    console.error('Failed to locate the GraphQL Playground instance.', error);
                });
        }
    };

    /**
     * Unsubscribes all watchers.
     */
    const unsubscribeAll = () => {
        subscriptions.forEach((subscription) => subscription());
    };

    // =========================
    // Subscriptions
    // =========================

    subscriptions = [
        repositoryContextService.onSelectedRepositoryChanged(getSelectedRepositoryChangeHandler),
        languageContextService.onSelectedLanguageChanged(getLanguageChangeHandler),
        runtimeConfigurationContextService.onThemeModeChanged(onThemeChanged),
    ];
    $scope.$on('$destroy', unsubscribeAll);
}
