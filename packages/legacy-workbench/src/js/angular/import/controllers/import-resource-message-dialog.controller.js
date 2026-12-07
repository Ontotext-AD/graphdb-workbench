import {LoggerProvider} from "../../core/services/logger-provider";
import {notify, Notification, ClipboardCodes} from "@ontotext/workbench-api";

angular
    .module('graphdb.framework.impex.import.controllers.import-resource-message-dialog', [])
    .controller('ImportResourceMessageDialogController', ImportResourceMessageDialogController);

ImportResourceMessageDialogController.$inject = ['$scope', '$uibModalInstance', 'message'];

const logger = LoggerProvider.logger;

function ImportResourceMessageDialogController($scope, $uibModalInstance, message) {
    $scope.message = message;


    $scope.close = () => {
        $uibModalInstance.dismiss();
    };

    $scope.copyToClipboard = () => {
        navigator.clipboard.writeText($scope.message)
            .then(() => {
                notify(Notification.success(ClipboardCodes.COPIED));
                $scope.close();
            }, (err) => {
                logger.error('Could not copy text: ', err);
            });
    };
}
