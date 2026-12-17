import 'angular/rest/plugins.rest.service';
import 'angular/rest/aclmanagement.rest.service';
import 'angular/core/services/workbench-context.service';
import {mapAclRulesResponse} from '../rest/mappers/aclmanagement-mapper';
import {isEqual} from 'lodash';
import {mapNamespacesResponse} from '../rest/mappers/namespaces-mapper';
import {ACL_SCOPE, DEFAULT_CLEAR_GRAPH_CONTEXT_VALUES, DEFAULT_CONTEXT_VALUES, DEFAULT_URI_VALUES} from './model';
import {EventName, EventService, RepositoryContextService, service} from '@ontotext/workbench-api';

const modules = [
    'graphdb.framework.rest.plugins.service',
    'graphdb.framework.rest.aclmanagement.service',
    'graphdb.core.services.workbench-context',
];

angular
    .module('graphdb.framework.aclmanagement.controllers', modules)
    .controller('AclManagementCtrl', AclManagementCtrl);

AclManagementCtrl.$inject = ['$scope', '$location', 'toastr', 'AclManagementRestService', '$repositories', '$translate', 'ModalService', 'RDF4JRepositoriesRestService', 'WorkbenchContextService'];

function AclManagementCtrl($scope, $location, toastr, AclManagementRestService, $repositories, $translate, ModalService, RDF4JRepositoriesRestService, WorkbenchContextService) {
    $scope.contextValue = undefined;

    //
    // Private fields
    //
    const repositoryContextService = service(RepositoryContextService);
    const eventService = service(EventService);

    /**
     * Holds a list of event handler subscriptions which to be cleaned up on page leave.
     * @type {*[]}
     */
    const subscriptions = [];

    /**
     * Set when the user confirms discarding the unsaved changes in order to sign out. The sign out may navigate
     * away from the page, so the unsaved changes must not be confirmed a second time.
     * @type {boolean}
     */
    let isSignOutConfirmed = false;

    //
    // Public fields
    //

    /**
     * The model for the rule editing form.
     * @type {Object} The edited rule form model.
     */
    $scope.ruleData = {};

    /**
     * Flag controlling the loading indicator while some http operation is in progress.
     * @type {boolean}
     */
    $scope.loading = false;

    /**
     * Namespaces model loaded in advance and passed to all autocomplete fields.
     * @type {{uri: string, prefix: string}[]}
     */
    $scope.namespaces = [];

    /**
     * A list with ACL rules that will be managed in this view.
     * @type {undefined|ACListModel}
     */
    $scope.rulesModel = undefined;

    /**
     * A copy of the model needed for revert or dirty check operations.
     * @type {undefined|ACListModel}
     */
    $scope.rulesModelCopy = undefined;

    /**
     * The index of the rule which is currently moved up/down.
     * @type {undefined|number}
     */
    $scope.selectedRule = undefined;

    /**
     * The index of a rule which is opened for edit or create.
     * @type {undefined|number}
     */
    $scope.editedRuleIndex = undefined;

    /**
     * Represents the scope of the edited rule.
     * @type {undefined|string}
     */
    $scope.editedRuleScope = undefined;

    /**
     * A copy of the currently edited rule. This is used for reverting an edited rule.
     * @type {undefined|ACRuleModel}
     */
    $scope.editedRuleCopy = undefined;

    /**
     * Flag showing if currently edited rule is a new one or not.
     * @type {boolean}
     */
    $scope.isNewRule = false;

    /**
     * Flag showing if the model has been changed. This controls the action buttons availability and prevents leaving
     * the page without confirmation when the model has changes.
     * @type {boolean}
     */
    $scope.modelIsDirty = false;

    /**
     * Indicates whether the scope is dirty or not.
     *
     * @type {Set<string>}
     */
    $scope.dirtyScope = new Set();

    /**
     * Represents the scope of the active tab in a web application.
     *
     * @type {string}
     */
    $scope.activeTabScope = ACL_SCOPE.STATEMENT;

    /**
     * Represents the ACL scope
     * @type {{STATEMENT: string, SYSTEM: string, PLUGIN: string, CLEAR_GRAPH: string}}
     */
    $scope.ACL_SCOPE = ACL_SCOPE;

    /**
     * Represents the default context values used in the scope.
     * These values are used as initial values for the scope variables.
     * @type {string[]}
     */
    $scope.DEFAULT_CONTEXT_VALUES = DEFAULT_CONTEXT_VALUES;
    $scope.DEFAULT_CLEAR_GRAPH_CONTEXT_VALUES = DEFAULT_CLEAR_GRAPH_CONTEXT_VALUES;

    /**
     * The default URI values for the scope.
     * @type {string[]}*
     */
    $scope.DEFAULT_URI_VALUES = DEFAULT_URI_VALUES;

    $scope.rowHeights = {};

    // When the user clicks outside the input, this flag is used to signal that the CUSTOM_ prefix warning icon should appear and the warning text should disappear
    $scope.hasCustomPrefix = false;

    /**
     * Flag indicating that the currently selected repository is a Fedex repository, which is not expected in this view,
     * because ACL is not supported for Fedex repositories. This flag is used to show a warning message and hide the ACL
     * management UI.
     * @type {boolean}
     */
    $scope.unexpectedFedexRepository = false;

    //
    // Public functions
    //

    $scope.isEditMode = () => {
        return $scope.editedRuleIndex === undefined && $scope.rulesModel && $scope.modelIsDirty && $scope.dirtyScope.size > 0;
    };

    /**
     * Adds a new rule at a given index in the rulesModel.
     * @param {string} scope
     * @param {number} index
     */
    $scope.addRule = (scope, index) => {
        $scope.rulesModel.addRule(scope, index);
        $scope.showPrefixWarningIcon(false);
        $scope.editedRuleIndex = index;
        $scope.editedRuleScope = scope;
        $scope.isNewRule = true;
        setModelDirty(scope);
    };

    /**
     * Edits a rule at a given index.
     * @param {string} scope
     * @param {number} index
     */
    $scope.editRule = (scope, index) => {
        $scope.editedRuleIndex = index;
        $scope.editedRuleScope = scope;
        $scope.isNewRule = false;
        $scope.editedRuleCopy = $scope.rulesModel.getRuleCopy(scope, index);
        $scope.rulesModel.setPrefixWarningFlag(scope, index);
        $scope.getRowHeight = 'height: ' + $scope.rowHeights[$scope.editedRuleIndex];
        setModelDirty(scope);
    };

    /**
     * Deletes a rule at a given index.
     * @param {string} scope
     * @param {number} index
     */
    $scope.deleteRule = (scope, index) => {
        ModalService.openConfirmation(
            $translate.instant('common.confirm'),
            $translate.instant('acl_management.rulestable.messages.delete_rule_confirmation', {index: index + 1}),
            () => {
                $scope.rulesModel.removeRule(scope, index);
                setModelDirty(scope);
            });
    };

    /**
     * Saves a rule at a given index in the rulesModel.
     * @param {string} scope
     */
    $scope.saveRule = (scope) => {
        $scope.rulesModel.setPrefixWarningFlag($scope.editedRuleScope, $scope.editedRuleIndex);
        if ($scope.rulesModel.isRuleDuplicated($scope.editedRuleScope, $scope.editedRuleIndex)) {
            notifyDuplication();
            return;
        }

        $scope.editedRuleIndex = undefined;
        $scope.editedRuleScope = undefined;
        $scope.isNewRule = false;
        setModelDirty(scope);
    };

    /**
     * Cancels the editing operation of a rule at a given index.
     * @param {string} scope
     * @param {number} index
     */
    $scope.cancelEditing = (scope, index) => {
        if ($scope.isNewRule) {
            $scope.rulesModel.removeRule(scope, index);
            $scope.isNewRule = false;
        } else {
            $scope.rulesModel.replaceRule(scope, index, $scope.editedRuleCopy);
            $scope.editedRuleCopy = undefined;
        }
        $scope.rulesModel.setPrefixWarningFlag(scope, index);
        $scope.editedRuleIndex = undefined;
        $scope.editedRuleScope = undefined;
        setModelDirty(scope);
    };

    /**
     * Moves a rule on the given index in the rulesModel one position up by swapping it with the rule above.
     * @param {string} scope
     * @param {number} index
     */
    $scope.moveUp = (scope, index) => {
        $scope.rulesModel.moveUp(scope, index);
        setModelDirty(scope);
        if ($scope.modelIsDirty) {
            $scope.selectedRule = index - 1;
        } else {
            $scope.selectedRule = undefined;
        }
    };

    /**
     * Moves a rule on the given index in the rulesModel one position down by swapping it with the rule below.
     * @param {string} scope
     * @param {number} index
     */
    $scope.moveDown = (scope, index) => {
        $scope.rulesModel.moveDown(scope, index);
        setModelDirty(scope);
        if ($scope.modelIsDirty) {
            $scope.selectedRule = index + 1;
        } else {
            $scope.selectedRule = undefined;
        }
    };

    /**
     * Saves the entire ACL list into the DB.
     */
    $scope.saveAcl = () => {
        $scope.loading = true;
        updateAcl()
            .then(fetchAcl)
            .catch((data) => {
                const msg = getError(data);
                toastr.error(msg, $translate.instant('acl_management.errors.updating_rules'));
            })
            .finally(() => {
                $scope.loading = false;
            });
    };

    /**
     * Performs a complete revert of the ACL list by reloading it from the DB.
     */
    $scope.cancelAclSave = () => {
        ModalService.openConfirmation(
            $translate.instant('common.confirm'),
            $translate.instant('acl_management.rulestable.messages.revert_acl_list'),
            () => {
                loadRules();
                toastr.success($translate.instant('acl_management.rulestable.messages.rules_reverted'));
            });
    };

    /**
     * Function to switch between tabs in the user interface.
     * If scope is dirty, the event is prevented.
     *
     * @param {jQuery.Event} event
     * @param {string} scope
     */
    $scope.switchTab = (event, scope) => {
        if ($scope.editedRuleIndex !== undefined) {
            event.preventDefault();
            return;
        }
        $scope.selectedRule = undefined;
        $scope.activeTabScope = scope;
        $scope.ruleKeys = $scope.rulesModel.getRuleKeysByScope($scope.activeTabScope);
    };

    /**
     * Sets the dirty flag on the current scope.
     * This flag is used to indicate that there has been a change on the scope and it needs to be saved or updated.
     *
     * @param {string} scope
     * @return {void}
     */
    $scope.setDirty = function(scope) {
        setModelDirty(scope);
    };

    $scope.showPrefixWarningIcon = function(showWarning) {
        $scope.hasCustomPrefix = showWarning;
    };

    /**
     * Handles event when the "Enter" key is pressed.
     *
     * When "Enter" is pressed, the function first stops the event from propagating and prevents
     * the default form submission behavior.
     * It then triggers a validation process on the entire form.
     * If the form is valid, a save operation is initiated for the current rule associated with the provided scope.
     *
     * @param {Object} event - The keypress event object.
     * @param {string} scope - The affected scope
     * @param {FormController} form - The form object.
     */
    $scope.performSearchActionOnEnter = function(event, scope, form) {
        if (event.keyCode === 13) {
            event.stopPropagation();
            event.preventDefault();
            $scope.triggerValidation(form);
            if (form.$valid) {
                $scope.saveRule(scope);
            }
        }
    };

    /**
     * Triggers the validation of a form or input fields.
     *
     * @param {FormController} form - The form object.
     */
    $scope.triggerValidation = function(form) {
        angular.forEach(form, function(control) {
            if (typeof control === 'object' && control.hasOwnProperty('$modelValue')) {
                control.$setTouched();
            }
        });
    };

    //
    // Private functions
    //

    const fetchAcl = () => {
        const repositoryId = getActiveRepositoryId();
        return AclManagementRestService.getAcl(repositoryId).then((response) => {
            $scope.rulesModel = mapAclRulesResponse(response);
            $scope.rulesModelCopy = mapAclRulesResponse(response);
            resetPageState();
        }).catch((data) => {
            const msg = getError(data);
            toastr.error(msg, $translate.instant('acl_management.errors.loading_rules'));
        });
    };

    const updateAcl = () => {
        const repositoryId = getActiveRepositoryId();
        return AclManagementRestService.updateAcl(repositoryId, $scope.rulesModel.toJSON())
            .then(() => {
                toastr.success($translate.instant('acl_management.rulestable.messages.rules_updated'));
            });
    };

    /**
     * Loads ACL if there is an active repository.
     */
    const loadRules = () => {
        if (getActiveRepositoryId()) {
            $scope.loading = true;
            fetchAcl().finally(() => {
                $scope.loading = false;
            });
        }
    };

    const resetPageState = () => {
        $scope.selectedRule = undefined;
        $scope.editedRuleIndex = undefined;
        $scope.editedRuleScope = undefined;
        $scope.modelIsDirty = false;
        $scope.editedRuleCopy = undefined;
        $scope.unexpectedFedexRepository = false;
        $scope.dirtyScope.clear();
    };

    /**
     * Updates the modelIsDirty flag by comparing the model with its copy created after it was loaded initially.
     * @param {string} scope
     */
    const setModelDirty = (scope) => {
        const scopeIsDirty = !isEqual($scope.rulesModel.getRulesByScope(scope), $scope.rulesModelCopy.getRulesByScope(scope));
        if (scopeIsDirty) {
            $scope.dirtyScope.add(scope);
        } else {
            $scope.dirtyScope.delete(scope);
        }
        $scope.modelIsDirty = $scope.dirtyScope.size > 0;
    };

    /**
     * Gets the currently active repository id.
     * @return {string}
     */
    const getActiveRepositoryId = () => {
        return $repositories.getActiveRepository();
    };

    const notifyDuplication = () => {
        toastr.error($translate.instant('acl_management.errors.duplicated_rules'));
    };

    const loadNamespaces = () => {
        if (!$repositories.getActiveRepository()) {
            return;
        }

        RDF4JRepositoriesRestService.getNamespaces($repositories.getActiveRepository())
            .then(mapNamespacesResponse)
            .then((namespacesModel) => {
                $scope.namespaces = namespacesModel;
            })
            .catch((response) => {
                const msg = getError(response);
                toastr.error(msg, $translate.instant('error.getting.namespaces.for.repo'));
            });
    };

    /**
     * Should warn the user if he tries to close the browser tab while there are unsaved changes.
     * @param {{returnValue: boolean}} event
     */
    const beforeUnloadHandler = (event) => {
        if (hasUnsavedChanges()) {
            event.returnValue = true;
        }
    };

    /**
     * Checks whether the model has unsaved changes which the user has not already agreed to discard by signing out.
     * @return {boolean}
     */
    const hasUnsavedChanges = () => $scope.modelIsDirty && !isSignOutConfirmed;

    /**
     * Asks the user to confirm discarding the unsaved changes before signing out. The sign out is canceled
     * when the user does not confirm.
     * @return {Promise<boolean>} Resolves to <code>true</code> if the sign out should be canceled.
     */
    const shouldCancelLogout = () => {
        return new Promise((resolve) => {
            if (!$scope.modelIsDirty) {
                resolve(false);
                return;
            }
            const title = $translate.instant('common.confirm');
            const message = $translate.instant('acl_management.rulestable.messages.unsaved_changes_confirmation');
            openConfirmDialog(title, message, () => {
                isSignOutConfirmed = true;
                resolve(false);
            }, () => resolve(true));
        });
    };

    /**
     * Cleanup all subscriptions and listeners.
     */
    const unsubscribeListeners = () => {
        window.removeEventListener('beforeunload', beforeUnloadHandler);
        subscriptions.forEach((subscription) => subscription());
    };

    /**
     * Handles location change and asks the user to confirm if there are unsaved changes in the model.
     * @param {Object} event
     * @param {string} newPath
     */
    const locationChangedHandler = (event, newPath) => {
        if (hasUnsavedChanges()) {
            event.preventDefault();
            const title = $translate.instant('common.confirm');
            const message = $translate.instant('acl_management.rulestable.messages.unsaved_changes_confirmation');
            const onConfirm = () => {
                unsubscribeListeners();
                const baseLen = $location.absUrl().length - $location.url().length;
                const path = newPath.substring(baseLen);
                $location.url(path);
            };
            openConfirmDialog(title, message, onConfirm);
        }
    };

    const onAutocompleteEnabledUpdated = (autocompleteEnabled) => {
        $scope.isAutocompleteEnabled = autocompleteEnabled;
    };

    const repositoryChangedHandler = () => {
        resetPageState();
        const selectedRepository = repositoryContextService.getSelectedRepository();
        // ACL expects non-Fedex repository
        if (selectedRepository?.isFedx()) {
            $scope.unexpectedFedexRepository = true;
            return;
        }
        loadRules();
    };

    const repositoryWillChangeHandler = () => {
        return new Promise(function(resolve) {
            if ($scope.modelIsDirty) {
                const onConfirm = () => {
                    resolve(true);
                };

                const onCancel = () => {
                    resolve(false);
                };

                const title = $translate.instant('common.confirm');
                const message = $translate.instant('acl_management.rulestable.messages.unsaved_changes_confirmation');
                openConfirmDialog(title, message, onConfirm, onCancel);
            } else {
                resolve(true);
            }
        });
    };

    const openConfirmDialog = (title, message, onConfirm, onCancel) => {
        ModalService.openSimpleModal({
            title,
            message,
            warning: true,
        }).result.then(function() {
            if (angular.isFunction(onConfirm)) {
                onConfirm();
            }
        }, function() {
            if (angular.isFunction(onCancel)) {
                onCancel();
            }
        });
    };

    /**
     * Initialized the view controller.
     */
    const init = () => {
        loadNamespaces();
        subscriptions.push(WorkbenchContextService.onAutocompleteEnabledUpdated(onAutocompleteEnabledUpdated));

        // Watching for repository changes and reload the rules, because they are stored per repository and reset page state.
        const repositoryChangeSubscription = repositoryContextService.onSelectedRepositoryChanged(repositoryChangedHandler, repositoryWillChangeHandler);
        subscriptions.push(repositoryChangeSubscription);
        // Watching for sign out, so the user can cancel it and keep the unsaved changes
        subscriptions.push(eventService.addCancellationHandler(EventName.LOGOUT, () => shouldCancelLogout()));
        // Watching for url changes
        subscriptions.push($scope.$on('$locationChangeStart', locationChangedHandler));
        // Watching for component destroy
        subscriptions.push($scope.$on('$destroy', unsubscribeListeners));
        // Listening for event fired when browser window is going to be closed
        window.addEventListener('beforeunload', beforeUnloadHandler);
    };

    init();
}
