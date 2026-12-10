import 'angular/ttyg/controllers/external-integration-configuration-modal.controller';
import {TTYG_ERROR_MSG_LENGTH} from "./constants";
import {ProductInfoService, service} from '@ontotext/workbench-api';

angular
    .module('graphdb.framework.ttyg.services.externalIntegrationModal',
        ['graphdb.framework.ttyg.controllers.external-integration-configuration-modal'])
    .factory('ExternalIntegrationModalService', ExternalIntegrationModalService);

ExternalIntegrationModalService.$inject = ['$uibModal', 'toastr', '$q'];

function ExternalIntegrationModalService($uibModal, toastr, $q) {
    const productInfoService = service(ProductInfoService);

    function buildDialogModel(agent, baseUrl) {
        return {
            agentName: agent.name,
            agentId: agent.id,
            queryMethodsUrl: `${baseUrl}/rest/llm/tool/ttyg/${agent.id}`,
            difyExtensionUrl: `${baseUrl}/rest/llm/ttyg/${agent.id}/dify`,
        };
    }

    function open(agent) {
        return $q.when(productInfoService.fetchExternalUrl())
            .then((externalUrl) => {
                const dialogModel = buildDialogModel(agent, externalUrl);

                return $uibModal.open({
                    templateUrl: 'js/angular/ttyg/templates/modal/external-integration-configuration-modal.html',
                    controller: 'ExternalIntegrationConfigurationModalController',
                    windowClass: 'external-integration-configuration-modal',
                    backdrop: 'static',
                    resolve: {
                        dialogModel: () => dialogModel,
                    },
                }).result
                    .then(() => {
                        // Modal was closed with success - do nothing
                    })
                    .catch(() => {
                        // Modal was dismissed — do nothing
                    });
            })
            .catch((error) => {
                // Catches API failure
                // Pass only the data and status, as the legacy $http error had, so the message stays the same.
                toastr.error(getError({data: error.data, status: error.status}, 0, TTYG_ERROR_MSG_LENGTH));
            });
    }

    return {open};
}
