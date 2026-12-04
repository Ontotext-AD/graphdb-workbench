import {notify, Notification, ClipboardCodes} from '@ontotext/workbench-api';

angular
    .module('graphdb.framework.core.controllers', [])
    .controller('CopyToClipboardModalCtrl', CopyToClipboardModalCtrl)
    .controller('SimpleModalCtrl', SimpleModalCtrl)
    .controller('ViewQueryCtrl', ViewQueryCtrl);

SimpleModalCtrl.$inject = ['$scope', '$uibModalInstance', '$sce', 'config'];

function SimpleModalCtrl($scope, $uibModalInstance, $sce, config) {
    $scope.confirmButtonKey = config.confirmButtonKey;
    $scope.title = config.title;
    $scope.message = $sce.trustAsHtml(config.message);

    $scope.ok = function () {
        $uibModalInstance.close();
    };

    $scope.cancel = function () {
        $uibModalInstance.dismiss('cancel');
    };
}

CopyToClipboardModalCtrl.$inject = ['$scope', '$uibModalInstance', 'uri', '$timeout'];

function CopyToClipboardModalCtrl($scope, $uibModalInstance, uri, $timeout) {
    $uibModalInstance.opened.then(function () {
        $timeout(() => {
            $('#clipboardURI')[0].select();
        }, 0);
    });

    $scope.clipboardURI = uri;

    $scope.ok = function () {
        try {
            const copyText = document.getElementById('clipboardURI');
            copyText.select();
            document.execCommand('copy');
            notify(Notification.success(ClipboardCodes.LEGACY_URL_COPIED));
        } catch (e) {
            notify(Notification.error(ClipboardCodes.COPY_NOT_SUPPORTED));
        }
        $uibModalInstance.close();
    };

    $scope.cancel = function () {
        $uibModalInstance.dismiss('cancel');
    };
}

ViewQueryCtrl.$inject = ['$scope', '$uibModalInstance', 'query'];

function ViewQueryCtrl($scope, $uibModalInstance, query) {
    $scope.query = query;
    $scope.cancel = function () {
        $uibModalInstance.dismiss('cancel');
    };

    $scope.selectQuery = function () {
        $scope.selectElement($('#create-query'));
    };

    $scope.copyQueryToClipboard = function () {
        try {
            $scope.selectQuery();
            document.execCommand('copy');
            $uibModalInstance.close();
            notify(Notification.success(ClipboardCodes.QUERY_COPIED));
        } catch (e) {
            notify(Notification.error(ClipboardCodes.COPY_NOT_SUPPORTED));
        }
    };

    // TODO: Rerewrite this in angular/whatever if desired
    $scope.selectElement = function (elements) {
        if (elements.length > 0) {
            if (window.getSelection) {
                const sel = window.getSelection();
                sel.removeAllRanges();
                const range = document.createRange();
                range.selectNodeContents(elements[0].firstChild);
                sel.addRange(range);
            } else if (document.selection) {
                const textRange = document.body.createTextRange();
                textRange.moveToElementText(elements[0]);
                textRange.select();
            }
        }
    };
}
