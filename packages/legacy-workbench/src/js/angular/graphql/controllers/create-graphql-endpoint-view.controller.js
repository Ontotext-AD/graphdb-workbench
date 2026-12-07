import '../../core/services/graphql.service';
import '../services/graphql-context.service';
import {
    ConfigureEndpointStep,
    GenerateEndpointStep, SchemaSourceType,
    SelectSchemaSourceStep,
} from "../../models/graphql/create-endpoint-wizard-steps";
import {endpointUrl} from "../models/endpoints";
import {Wizard} from "../../models/graphql/wizard";
import 'angular/graphql/directives/select-schema-sources.directive';
import 'angular/graphql/directives/configure-endpoint.directive';
import 'angular/graphql/directives/generate-endpoint.directive';
import {GraphqlEventName} from "../services/graphql-context.service";
import {resolvePlaygroundUrlWithEndpoint} from "../services/endpoint-utils";
import {
    RepositoryContextService,
    RepositoryPermissionType,
    RepositoryType,
    service,
    AuthorizationService,
    GraphqlCodes,
    Notification,
    notify,
} from '@ontotext/workbench-api';

const modules = [
    'graphdb.framework.core.services.graphql-service',
    'graphdb.framework.graphql.services.graphql-context',
    'graphdb.framework.graphql.directives.select-schema-sources',
    'graphdb.framework.graphql.directives.configure-endpoint',
    'graphdb.framework.graphql.directives.generate-endpoint',
];

angular
    .module('graphdb.framework.graphql.controllers.create-graphql-endpoint-view', modules)
    .controller('CreateGraphqlEndpointViewCtrl', CreateGraphqlEndpointViewCtrl);

CreateGraphqlEndpointViewCtrl.$inject = ['$scope', '$location', '$repositories', '$translate', '$uibModal', 'ModalService', 'GraphqlService', 'GraphqlContextService'];

function CreateGraphqlEndpointViewCtrl($scope, $location, $repositories, $translate, $uibModal, ModalService, GraphqlService, GraphqlContextService) {
    // =========================
    // Private variables
    // =========================

    const repositoryContextService = service(RepositoryContextService);
    const authorizationService = service(AuthorizationService);

    const subscriptions = [];

    // =========================
    // Public variables
    // =========================
    $scope.RepositoryPermissionType = RepositoryPermissionType;

    /**
     * The source repositories select menu model.
     * @type {SelectMenuOptionsModel[]}
     */
    $scope.sourceRepositories = [];

    /**
     * The selected source repository.
     * @type {SelectMenuOptionsModel|undefined}
     */
    $scope.selectedSourceRepository = undefined;

    /**
     * The previous selected source repository is same as the selected source repository when the view is initialized.
     * It is used to restore the selected source repository when the user cancels the source repository change.
     * @type {SelectMenuOptionsModel|undefined}
     */
    $scope.previousSelectedSourceRepository = undefined;

    /**
     * The create endpoint wizard model.
     * @type {Wizard|undefined}
     */
    $scope.wizardModel = undefined;

    /**
     * Current wizard step model.
     * @type {WizardStep|undefined}
     */
    $scope.currentStep = undefined;

    /**
     * A flag indicating if the endpoint generation is in progress. This allows to disable some UI elements during the
     * generation process.
     * @type {boolean}
     */
    $scope.generatingEndpoint = false;

    /**
     * A flag indicating if the selected source repository is local. This allows to show a warning message in the UI.
     * @type {boolean}
     */
    $scope.isSelectedRepositoryLocal = false;

    /**
     * A flag indicating whether the selected repository is of type 'graphdb'
     * @type {boolean}
     */
    $scope.isGraphDBRepository = false;

    /**
     * A flag indicating if user can maintain the selected repository.
     * @type {boolean}
     */
    $scope.canMaintainSelectedRepository = false;

    /**
     * A flag indicating if there is a selected repository.
     * @type {boolean}
     */
    $scope.hasSelectedRepository = false;

    $scope.RepositoryType = RepositoryType;

    // =========================
    // Public methods
    // =========================

    /**
     * Handles the change of the selected source repository.
     * @param {SelectMenuOptionsModel} selectedRepository The selected source repository.
     */
    $scope.onSelectedSourceRepositoryChange = (selectedRepository) => {
        ModalService.openConfirmationModal({
                title: $translate.instant('graphql.create_endpoint.messages.source_repository_changed.title'),
                message: $translate.instant('graphql.create_endpoint.messages.source_repository_changed.body'),
                confirmButtonKey: 'common.confirm',
            },
            () => {
                $scope.previousSelectedSourceRepository = $scope.selectedSourceRepository;
                // store the new selection explicitly because the old value will be there until the change handler
                // exits
                $scope.selectedSourceRepository = selectedRepository;
                GraphqlContextService.updateSourceRepository(selectedRepository.value);
                // Recreate the endpoint configuration and the wizard as the new source repository may have different data.
                GraphqlContextService.createEndpointConfig();
                setupWizard();
            },
            () => {
                $scope.selectedSourceRepository = $scope.previousSelectedSourceRepository;
            });
    };

    /**
     * Activates the wizard step.
     * @param {WizardStep} step
     */
    $scope.activateStep = (step) => {
        $scope.wizardModel.setStepActive(step);
        setCurrentStep(step);
    };

    /**
     * Handles the click on the step in the wizard. We allow only to go back to previous steps.
     * @param {WizardStep} step The step to go to.
     */
    $scope.onStepClick = (step) => {
        if ($scope.wizardModel.isAPreviousStep(step)) {
            $scope.wizardModel.setStepActive(step);
            setCurrentStep(step);
        }
    };

    // =========================
    // Private methods
    // =========================

    /**
     * Executes the generation of the GraphQL endpoint from the GraphQL schema shapes.
     * @param {GraphqlEndpointConfiguration} endpointConfiguration The endpoint configuration.
     * @returns {Promise<void>}
     */
    const generateEndpointFromGraphqlShapes = (endpointConfiguration) => {
        $scope.generatingEndpoint = true;
        const endpointCreateRequest =
            endpointConfiguration.toCreateEndpointFromShapesRequest(GraphqlContextService.getSourceRepository());
        let generationReport;
        return GraphqlService.generateEndpointFromGraphqlShapes($repositories.getActiveRepository(), endpointCreateRequest)
            .then((endpointGenerationReportList) => {
                generationReport = endpointGenerationReportList;
            })
            .catch((error) => {
                notify(Notification.error(GraphqlCodes.ENDPOINT_GENERATION_FAILED).withDetails({error: getError(error)}));
            })
            .finally(() => {
                GraphqlContextService.endpointGenerated(generationReport);
                $scope.generatingEndpoint = false;
            });
    };

    /**
     * Executes the generation of the GraphQL endpoint from the ontologies.
     * @param {GraphqlEndpointConfiguration} endpointConfiguration The endpoint configuration.
     * @returns {Promise<void>}
     */
    const generateEndpointFromOntologies = (endpointConfiguration) => {
        $scope.generatingEndpoint = true;
        const endpointCreateRequest =
            endpointConfiguration.toCreateEndpointFromOwlRequest(GraphqlContextService.getSourceRepository());
        let generationReport;
        return GraphqlService.generateEndpointFromOwl($repositories.getActiveRepository(), endpointCreateRequest)
            .then((endpointGenerationReport) => {
                generationReport = endpointGenerationReport;
            })
            .catch((error) => {
                notify(Notification.error(GraphqlCodes.ENDPOINT_GENERATION_FAILED).withDetails({error: getError(error)}));
            })
            .finally(() => {
                $scope.generatingEndpoint = false;
                GraphqlContextService.endpointGenerated(generationReport);
            });
    };

    /**
     * Handles the generation of the GraphQL endpoint. There are two options for generating the endpoint:
     * 1. Generate the endpoint from the GraphQL shacl shapes.
     * 2. Generate the endpoint from ontologies and/or shacl shapes.
     * @param {GraphqlEndpointConfiguration} endpointConfiguration The endpoint configuration.
     */
    const onGenerateEndpoint = (endpointConfiguration) => {
        const generateFromGraphqlShapes = endpointConfiguration.schemaSourceType === SchemaSourceType.GRAPHQL_SCHEMA_SHAPES;
        const generateFromOntologies = endpointConfiguration.schemaSourceType === SchemaSourceType.SHACL_SHAPES;
        if (generateFromGraphqlShapes) {
            return generateEndpointFromGraphqlShapes(endpointConfiguration);
        } else if (generateFromOntologies) {
            return generateEndpointFromOntologies(endpointConfiguration);
        }
    };

    /**
     * Handles the returning to the previous step in the create endpoint wizard.
     */
    const onPreviousEndpointCreationStep = () => {
        setCurrentStep($scope.wizardModel.previousStep());
    };

    /**
     * Handles the transition to the next step in the create endpoint wizard.
     */
    const onNextEndpointCreationStep = () => {
        setCurrentStep($scope.wizardModel.nextStep());
    };

    /**
     * Handles the termination of the create endpoint wizard.
     */
    const onCancelEndpointCreation = () => {
        $location.path(endpointUrl.ENDPOINT_MANAGEMENT);
    };

    /**
     * Handles the finish of the endpoint generation workflow by redirecting to the endpoint management view.
     */
    const onFinishEndpointGeneration = () => {
        $location.path(endpointUrl.ENDPOINT_MANAGEMENT);
    };

    /**
     * Opens the GraphQL Playground with the selected endpoint in a new browser tab.
     * @param {EndpointGenerationReport} endpointInfo The endpoint info.
     */
    const onExploreEndpointInPlayground = (endpointInfo) => {
        const url = resolvePlaygroundUrlWithEndpoint(endpointInfo.endpointId);
        GraphqlContextService.setSelectedEndpoint(endpointInfo);
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    /**
     * Opens the endpoint generation report modal.
     * @param {EndpointGenerationReport} endpointReport
     * @returns {Promise<void>}
     */
    const onShowEndpointReport = (endpointReport) => {
        return $uibModal.open({
            templateUrl: 'js/angular/graphql/templates/modal/endpoint-generation-failure-result-modal.html',
            controller: 'EndpointGenerationResultFailureModalController',
            windowClass: 'endpoint-generation-failure-result-modal',
            size: 'lg',
            backdrop: 'static',
            resolve: {
                data: () => {
                    return {
                        endpointReport,
                    };
                },
            },
        }).result;
    };

    /**
     * Sets the current step in the create endpoint wizard.
     * @param {WizardStep} step The current step.
     */
    const setCurrentStep = (step) => {
        $scope.currentStep = step;
    };

    /**
     * Handles the change of the active repository.
     * @param {object} repositoryObject
     */
    const getActiveRepositoryObjectHandler = (repositoryObject) => {
        if (repositoryObject) {
            onInit();
        }
    };

    /**
     * Loads all repository objects and sets the selected source repository to be the same as the active repository.
     */
    const setupSourceRepositories = () => {
        $scope.sourceRepositories = $repositories.getRepositoriesAsSelectMenuOptions(
            () => $repositories.getLocalReadableGraphdbRepositories()
                .filter((repository) => authorizationService.canMaintainRepo(repository)),
        );
        const activeRepository = repositoryContextService.getSelectedRepository();
        $scope.hasSelectedRepository = !!activeRepository;
        $scope.isSelectedRepositoryLocal = !!activeRepository?.local;
        $scope.isGraphDBRepository = RepositoryType.GRAPH_DB === activeRepository.type;
        // Graphql endpoints can't be created on remote repositories.
        if ($scope.isSelectedRepositoryLocal) {
            $scope.selectedSourceRepository = $scope.sourceRepositories
                .find((repo) => repo.value === activeRepository.id);
            GraphqlContextService.updateSourceRepository($scope.selectedSourceRepository?.value);
            $scope.previousSelectedSourceRepository = $scope.selectedSourceRepository;

            // Sets a flag indicating whether the user has maintenance permission for the selected repository.
            $scope.canMaintainSelectedRepository = $scope.hasSelectedRepository && authorizationService.canMaintainRepo(activeRepository);
        }
    };

    /**
     * Initializes the create endpoint wizard with the steps.
     */
    const setupWizard = () => {
        $scope.wizardModel = new Wizard()
            .addStep(new SelectSchemaSourceStep())
            .addStep(new ConfigureEndpointStep())
            .addStep(new GenerateEndpointStep());
        setCurrentStep($scope.wizardModel.getActiveStep());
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

    subscriptions.push(GraphqlContextService.subscribe(GraphqlEventName.GENERATE_ENDPOINT, onGenerateEndpoint));
    subscriptions.push(GraphqlContextService.subscribe(GraphqlEventName.PREVIOUS_ENDPOINT_CREATION_STEP, onPreviousEndpointCreationStep));
    subscriptions.push(GraphqlContextService.subscribe(GraphqlEventName.NEXT_ENDPOINT_CREATION_STEP, onNextEndpointCreationStep));
    subscriptions.push(GraphqlContextService.subscribe(GraphqlEventName.CANCEL_ENDPOINT_CREATION, onCancelEndpointCreation));
    subscriptions.push(GraphqlContextService.subscribe(GraphqlEventName.FINISH_GENERATION_WORKFLOW, onFinishEndpointGeneration));
    subscriptions.push(GraphqlContextService.subscribe(GraphqlEventName.EXPLORE_ENDPOINT_IN_PLAYGROUND, onExploreEndpointInPlayground));
    subscriptions.push(GraphqlContextService.subscribe(GraphqlEventName.OPEN_ENDPOINT_GENERATION_REPORT, onShowEndpointReport));
    subscriptions.push($scope.$watch($scope.getActiveRepositoryObject, getActiveRepositoryObjectHandler));
    $scope.$on('$destroy', unsubscribeAll);

    // =========================
    // Initialization
    // =========================

    const onInit = () => {
        // Reinitialize the wizard only if the source repository is not selected. From this point on, the wizard will
        // be reinitialized only when the user changes the source repository.
        if (!$scope.selectedSourceRepository) {
            GraphqlContextService.createEndpointConfig();
            setupWizard();
            setupSourceRepositories();
        }
    };
}
