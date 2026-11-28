import '../../core/services/graphql.service';
import {
    EndpointDefinitionFileList,
    ImportStatus,
} from "../../models/graphql/endpoint-definition-file";
import {
    fileToImportDefinitionsMapper, importEndpointDefinitionListMapper,
} from "../services/file-to-import-definition.mapper";
import {resolvePlaygroundUrlWithEndpoint} from "../services/endpoint-utils";
import {GraphqlEndpointInfo} from "../../models/graphql/graphql-endpoints-info";
import {LoggerProvider} from "../../core/services/logger-provider";
import {GraphqlCodes, Notification, notify} from '@ontotext/workbench-api';

const logger = LoggerProvider.logger;

const modules = [
    'ngFileUpload',
    'graphdb.framework.core.services.graphql-service',
];

angular
    .module('graphdb.framework.graphql.controllers.import-endpoint-definition-modal', modules)
    .controller('ImportEndpointDefinitionModalController', ImportEndpointDefinitionModalController);

ImportEndpointDefinitionModalController.$inject = ['$scope', '$q', '$uibModal', '$uibModalInstance', 'data', 'GraphqlService', 'GraphqlContextService'];

function ImportEndpointDefinitionModalController($scope, $q, $uibModal, $uibModalInstance, data, GraphqlService, GraphqlContextService) {
    // =========================
    // Private variables
    // =========================

    const allowedFileTypes = ['.zip', '.yaml', '.yml'];

    // =========================
    // Public variables
    // =========================

    $scope.allowedFileTypesString = allowedFileTypes.join(',');

    /**
     * The import status enum.
     * @type {{PENDING: string, SUCCESS: string, FAIL: string, SKIP: string}}
     */
    $scope.ImportStatus = ImportStatus;

    /**
     * Current active repository ID.
     */
    $scope.repositoryId = data.repositoryId;

    /**
     * The list of files selected for import.
     * @type {EndpointDefinitionFileList}
     */
    $scope.definitionFiles = new EndpointDefinitionFileList();

    /**
     * The progress of the upload.
     * @type {number|undefined}
     */
    $scope.progress = undefined;

    /**
     * Flag indicating if the upload has finished. Used to show/hide the progress bar which in some cases might remain
     * because the progress event might come out of sync and a come after the success event. This clearly happens during
     * UI tests, but it might happen in real life as well.
     * @type {boolean}
     */
    $scope.uploadFinished = false;

    // =========================
    // Public functions
    // =========================

    /**
     * Event handler triggered when files are selected in the file input.
     * @param {Array} $files The selected files.
     * @param {File} $file The selected file.
     * @param {Array} $newFiles The new files selected.
     * @param {Array} $duplicateFiles The duplicate files selected.
     * @param {Array} $invalidFiles The invalid files selected.
     */
    $scope.onFilesChange = ($files, $file, $newFiles, $duplicateFiles, $invalidFiles) => {
        let selectedFiles = $newFiles || [];

        // find out files with invalid extensions in the list
        const invalidFiles = selectedFiles.filter((file) => {
            const extension = '.' + file.name.split('.').pop().toLowerCase();
            return !allowedFileTypes.includes(extension);
        });
        if (invalidFiles.length) {
            logger.error(`The following files have invalid extensions: ${invalidFiles.map((file) => file.name).join(', ')}`);
        }
        // filter out invalid files
        selectedFiles = selectedFiles.filter((file) => {
            const extension = '.' + file.name.split('.').pop().toLowerCase();
            return allowedFileTypes.includes(extension);
        });
        // if no valid files are left, return
        if (!selectedFiles || !selectedFiles.length) {
            return;
        }
        // Reset error state when adding new files
        $scope.progress = undefined;
        // Filter out duplicates by comparing file names
        const existingFileNames = new Set($scope.definitionFiles.getFileNames());
        const filesToAdd = selectedFiles.filter((file) => !existingFileNames.has(file.name));
        $scope.definitionFiles.appendFiles(fileToImportDefinitionsMapper(filesToAdd, ImportStatus.PENDING).list);
    };

    /**
     * Event handler triggered when the user clicks the upload button. The selected files are uploaded to the server
     * which then processes them and if definitions are valid, graphql endpoints are created for each definition.
     * The server response contains reports for each definition file.
     */
    $scope.onImport = () => {
        $scope.uploadFinished = false;
        const payload = buildUploadPayloadObject();
        GraphqlService.importEndpointDefinition($scope.repositoryId, payload)
            .progress((evt) => {
                if (!$scope.uploadFinished) {
                    $scope.progress = Math.min(100, parseInt(100.0 * evt.loaded / evt.total));
                }
            })
            .success((response) => {
                $scope.progress = undefined;
                $scope.uploadFinished = true;
                $scope.definitionFiles = importEndpointDefinitionListMapper(response, $scope.repositoryId, $scope.definitionFiles);
            })
            .error((errors) => {
                $scope.progress = undefined;
                $scope.uploadFinished = true;
                notify(Notification.error(GraphqlCodes.ENDPOINT_IMPORT_FAILED).withDetails({error: getError(errors)}));
            });
    };

    /**
     * Triggered when the user clicks the remove file button. The file is removed from the list of selected files.
     * @param {EndpointDefinitionFile} definitionFile The file to be removed.
     */
    $scope.onRemoveFile = (definitionFile) => {
        $scope.definitionFiles.removeFile(definitionFile);
        if ($scope.definitionFiles.size === 0) {
            $scope.progress = undefined;
        }
    };

    /**
     * Event handler triggered when the user clicks on the generated endpoint link. Opens the GraphQL Playground with
     * the selected endpoint.
     * @param {string} endpointId The ID of the endpoint to explore.
     */
    $scope.onExploreEndpoint = (endpointId) => {
        const url = resolvePlaygroundUrlWithEndpoint(endpointId);
        GraphqlContextService.setSelectedEndpoint(new GraphqlEndpointInfo({
            endpointId,
        }));
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    /**
     * Event handler triggered when the user clicks the view report link. Opens the report modal with the given
     * definition file.
     * @param {EndpointGenerationReport} endpointGenerationReport The report to display.
     * @returns {Promise} The promise that resolves when the modal is closed.
     */
    $scope.onOpenReport = (event, endpointGenerationReport) => {
        event.preventDefault();
        return $uibModal.open({
            templateUrl: 'js/angular/graphql/templates/modal/endpoint-generation-failure-result-modal.html',
            controller: 'EndpointGenerationResultFailureModalController',
            windowClass: 'endpoint-generation-failure-result-modal',
            size: 'lg',
            backdrop: 'static',
            resolve: {
                data: () => {
                    return {
                        endpointReport: endpointGenerationReport,
                    };
                },
            },
        }).result;
    };

    /**
     * Closes the modal.
     */
    $scope.close = () => {
        $uibModalInstance.dismiss('cancel');
    };

    // =========================
    // Private functions
    // =========================

    /**
     * Builds the payload object for the import request. FormData object is created and the files are appended to it.
     * @returns {FormData} The payload object.
     */
    const buildUploadPayloadObject = () => {
        const payload = new FormData();
        $scope.definitionFiles.processWith((definition) => {
            payload.append('importFiles', definition.file, definition.file.name);
        });
        return payload;
    };

    const init = () => {
    };

    // =========================
    // Initialization
    // =========================

    init();
}
