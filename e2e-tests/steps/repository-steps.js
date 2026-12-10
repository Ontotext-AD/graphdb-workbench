import {REPOSITORIES_URL} from "../support/repository-commands";
import {BaseSteps} from "./base-steps.js";
import {ModalDialogSteps} from "./modal-dialog-steps.js";

export class RepositorySteps extends BaseSteps {

    /**
     * Opens the Repositories page.
     *
     * @param {Object} [options]
     * @param {boolean} [options.waitForLocations=true] Whether to wait until the page and its locations are loaded. Pass
     * `false` to act on the page while the locations still load.
     */
    static visit({waitForLocations = true} = {}) {
        cy.intercept('GET', '/rest/locations').as('getLocations');
        cy.intercept(REPOSITORIES_URL + '/all').as('getRepositories');
        cy.visit('/repository');
        if (!waitForLocations) {
            return;
        }
        RepositorySteps.waitUntilRepositoriesPageIsLoaded();
        // Consumes the initial locations request, so a later cy.wait('@getLocations') in a test matches the next one.
        // It must stay after the page-loaded check, which has a longer timeout than cy.wait for the request to start.
        cy.wait('@getLocations');
    }

    static visitEditPage(repositoryId) {
        cy.visit(`repository/edit/${repositoryId}?location=`);
    }

    static verifyRepositoryCreateViewUrl() {
        return cy.url().should('include', '/repository/create');
    }

    static getRepositoryPage() {
        return cy.get('#wb-repository');
    }

    static getRepositoriesPage() {
        return cy.get('#wb-repositories');
    }

    /**
     * Opens the settings dialog of the active location.
     *
     * @return {Cypress.Chainable} The settings button.
     */
    static openLocationSettings() {
        return RepositorySteps.getRepositoriesPage().getByTestId('location-settings-btn').click();
    }

    static getCreateRepositoryButton() {
        return cy.get('#wb-repositories-addRepositoryLink');
    }

    // The page loader is hidden once the locations are loaded, regardless of the user's role.
    static waitUntilRepositoriesPageIsLoaded() {
        RepositorySteps.getRepositoriesPage()
            .should('be.visible')
            .find('.ot-loader-new-content')
            .should('not.be.visible');
    }

    static getRepositoriesDropdown() {
        cy.getByTestId('onto-repository-selector')
            .scrollIntoView();
        return cy.getByTestId('onto-repository-selector').should('be.visible');
    }

    static getRepositorySelection() {
        cy.getByTestId('repository-selection')
            .scrollIntoView();
        return cy.getByTestId('repository-selection').should('be.visible');
    }

    static verifyRepositoryIsSelected(repositoryId) {
        return RepositorySteps.getRepositorySelection().should('contain', repositoryId);
    }

    static getRepositoriesInDropdown() {
        return cy.get('.onto-dropdown-menu-item');
    }


    static getRepositoriesList() {
        return cy.get('#wb-repositories-repositoryInGetRepositories');
    }

    static getActiveRepositoryRow() {
        return this.getRepositoriesList().find('.repository.active');
    }

    static getRepositories() {
        return RepositorySteps.getRepositoriesList()
            .find('.repository');
    }

    static getRepositoryFromList(repository) {
        RepositorySteps.waitLoader();
        return RepositorySteps.getRepositoriesList()
            .find('.repository')
            .contains(repository)
            // Return the whole repo row
            .closest('.repository');
    }

    static getConnectRepositoryButtons(repoId) {
        return cy.getByTestId(`repository-${repoId}`).find('td').first();
    }

    static clickConnectRepositoryButton(repositoryId) {
        this.getConnectRepositoryButtons(repositoryId).click();
    }

    static waitLoader() {
        cy.get('.ot-loader-new-content').should('not.be.visible');
    }

    static getRepositoryConnectionOffBtn(id) {
        return RepositorySteps.getRepositoryFromList(id).find('.icon-connection-off');
    }

    static activateRepository(id) {
        RepositorySteps.getRepositoryConnectionOffBtn(id).click();
    }

    static getRepositoryConnectionOnBtn(id) {
        return RepositorySteps.getRepositoryFromList(id).find('.icon-connection-on');
    }

    static clickRepositoryIcon(repositoryId, selector) {
        RepositorySteps.getRepositoryFromList(repositoryId)
            .should('be.visible')
            .find(selector)
            // Forcefully clicking it due to https://github.com/cypress-io/cypress/issues/695
            .should('be.visible')
            .and('not.be.disabled')
            .click();
    }

    static getRepositoryActions(repositoryId) {
        return  RepositorySteps.getRepositoryFromList(repositoryId).find('.repository-actions');
    }

    static getCopyRepositoryButton(repositoryId) {
        return RepositorySteps.getRepositoryActions(repositoryId).find('.copy-repository-btn');
    }

    static getEditRepositoryButton(repositoryId) {
        return RepositorySteps.getRepositoryActions(repositoryId).find('.edit-repository-btn');
    }

    static getDownloadRepositoryConfigurationButton(repositoryId) {
        return RepositorySteps.getRepositoryActions(repositoryId).find('.download-repository-config-btn');
    }

    static getRestartRepositoryButton(repositoryId) {
        return RepositorySteps.getRepositoryActions(repositoryId).find('.restart-repository-btn');
    }

    static getDeleteRepositoryButton(repositoryId) {
        return RepositorySteps.getRepositoryActions(repositoryId).find('.delete-repository-btn');
    }

    /**
     * Gets the button that makes the repository the default one.
     *
     * @param {string} repositoryId The repository ID.
     * @return {Cypress.Chainable} The button.
     */
    static getSetDefaultRepositoryButton(repositoryId) {
        return RepositorySteps.getRepositoryFromList(repositoryId).getByTestId('repository-set-default-btn');
    }

    /**
     * Makes the repository the default one, or stops it being the default when it already is.
     *
     * @param {string} repositoryId The repository ID.
     */
    static toggleDefaultRepository(repositoryId) {
        RepositorySteps.getSetDefaultRepositoryButton(repositoryId).click();
    }

    static getPageButtons() {
        return RepositorySteps.getRepositoriesPage().find('.btns-all');
    }

    static editRepository(repositoryId) {
        RepositorySteps.clickRepositoryIcon(repositoryId, '.repository-actions .edit-repository-btn');
    }

    static getRepositoryTypeDropdown() {
        return cy.get('#type');
    }

    static restartRepository(repositoryId) {
        RepositorySteps.clickRepositoryIcon(repositoryId, '.repository-actions .restart-repository-btn');
    }

    static getEditViewRestartButton() {
        return cy.get('#restartRepo');
    }

    static getRepositoryRestartButton(repositoryId) {
        return RepositorySteps.getRepositoryFromList(repositoryId)
            .should('be.visible')
            .find('.repository-actions .restart-repository-btn');
    }

    static createRepository() {
        RepositorySteps.getCreateRepositoryButton().click();
    }

    static getRepositoryTypeButton(type) {
        if (type) {
            return cy.get('#repository-type-' + type + '-btn');
        } else {
            return cy.get('.create-repo-btn').first();
        }
    }

    static chooseRepositoryType(type) {
        RepositorySteps.getRepositoryTypeButton(type).click();
    }

    static createFedexRepositoryType() {
        RepositorySteps.chooseRepositoryType('fedx');
        // FedX is deprecated, so its creation is confirmed in a dialog.
        RepositorySteps.confirmModal();
    }

    static getRepositoryTypeFedxDeprecationMessage(type) {
        return RepositorySteps.getRepositoryTypeButton(type).find(RepositorySteps.buildTestIdAttr('repository-type-fedx-deprecation-message'));
    }

    static getRepositoryFedxDeprecatedTag(repositoryId) {
        return RepositorySteps.getRepositoryFromList(repositoryId).find(RepositorySteps.buildTestIdAttr('repository-fedx-deprecated-tag'));
    }

    static hoverRepositoryInList(repositoryId) {
        // "mouseover" sets the repository of the popover, "mouseenter" opens it.
        RepositorySteps.getRepositoryFromList(repositoryId).find(RepositorySteps.buildTestIdAttr('repository-popover-trigger'))
            .trigger('mouseover')
            .trigger('mouseenter');
    }

    static getRepositoryPopoverDeprecationMessage() {
        return RepositorySteps.getByTestId('repository-info-popover').find(RepositorySteps.buildTestIdAttr('repository-deprecation-message'));
    }

    static getFedxDeprecationWarning() {
        return RepositorySteps.getByTestId('repository-fedx-deprecation-warning');
    }

    static getFedxMigrationLink() {
        return RepositorySteps.getByTestId('repository-fedx-migration-link');
    }

    static getFedxDeprecationDialogMigrationLink() {
        // The link comes from a translation rendered as HTML, which cannot keep a data-test attribute.
        return ModalDialogSteps.getDialogBody().find('a');
    }

    static getGDBRepositoryTypeButton() {
       return RepositorySteps.getRepositoryTypeButton('gdb');
    }

    static clickGDBRepositoryTypeButton() {
        RepositorySteps.getGDBRepositoryTypeButton().click();
    }

    static getRepositoryCreateForm() {
        return cy.get('#newRepoForm').should('be.visible');
    }

    /**
     * Gets the location select of the create repository form.
     *
     * @return {Cypress.Chainable} The location select.
     */
    static getLocationSelect() {
        return RepositorySteps.getRepositoryCreateForm().getByTestId('repository-location-select');
    }

    static getRepositoryIdField() {
        return RepositorySteps.getRepositoryCreateForm().find('#id');
    }

    static typeRepositoryId(id) {
        RepositorySteps.getRepositoryIdField().type(id);
    }

    static getRepositoryTitleField() {
        return RepositorySteps.getRepositoryCreateForm().find('#title');
    }

    static getRepositoryIdEditElement() {
        return cy.get('.ot-edit-input');
    }

    static getUsernameFieldEditRepo() {
        return cy.get('.form-group #username');
    }

    static typeUsernameInEditRepo(username) {
        this.getUsernameFieldEditRepo().type(username);
    }

    static clickSaveEditedRepo() {
        cy.get('#addEditOntopRepository').click();
    }

    static typeURL(url) {
        cy.get('#url').type(url);
    }

    static editRepositoryId() {
        this.getRepositoryIdEditElement().click();
    }

    static getGDBIdInput() {
        return cy.getByTestId('gdb-repo-id-input');
    }

    static typeRepoId(id) {
        return this.getGDBIdInput()
            // https://github.com/cypress-io/cypress/issues/18747
            .type(id, {force: true})
            .should('have.value', id);
    }

    static typeRepositoryTitle(title) {
        RepositorySteps.getRepositoryTitleField().clear().type(title);
    }

    static getRepositoryRulesetMenu() {
        return RepositorySteps.getRepositoryCreateForm().find('#ruleset');
    }

    /**
     * Selects a ruleset in the repository form by its name in the dropdown.
     * @param {string} rulesetName the ruleset name, e.g. 'OWL-Horst (Optimized)'
     */
    static selectRuleset(rulesetName) {
        return RepositorySteps.getRepositoryRulesetMenu().select(rulesetName);
    }

    /**
     * Verifies which ruleset is selected in the repository form.
     * @param {string} rulesetName the expected ruleset name, e.g. 'OWL-Horst (Optimized)'
     */
    static verifySelectedRuleset(rulesetName) {
        return RepositorySteps.getRepositoryRulesetMenu().find('option:selected').should('have.text', rulesetName);
    }

    static getAdditionalPropertiesTextArea() {
        return RepositorySteps.getRepositoryCreateForm().find('#additionalProperties');
    }

    static getRepositoryDisableSameAsCheckbox() {
        return RepositorySteps.getRepositoryCreateForm().find('#disableSameAs');
    }

    static getRepositoryBaseURLField() {
        return RepositorySteps.getRepositoryCreateForm().find('#baseURL');
    }

    static typeRepositoryBaseURL(baseURL) {
        return RepositorySteps.getRepositoryBaseURLField().clear().type(baseURL);
    }

    static getRepositoryContextIndexCheckbox() {
        return RepositorySteps.getRepositoryCreateForm().find('#enableContextIndex');
    }

    static getRepositoryFtsCheckbox() {
        return RepositorySteps.getRepositoryCreateForm().find('#enableFtsIndex');
    }

    static getSaveRepositoryButton() {
        return cy.get('#addSaveRepository');
    }

    static saveRepository() {
        RepositorySteps.getSaveRepositoryButton().click();
        RepositorySteps.waitLoader();
    }

    static clickRepositoriesDropdown() {
        this.getRepositoriesDropdown().click();
    }

    static selectRepositoryFromDropdown(repositoryId) {
        this.getRepositoriesInDropdown()
            .should('be.visible')
            .contains(repositoryId)
            .first()
            .click();
    }

    static selectRepoFromDropdown(repositoryId) {
        this.clickRepositoriesDropdown();
        this.selectRepositoryFromDropdown(repositoryId);
    }

    static getSHACLRepositoryCheckbox() {
        return cy.get('#isShacl');
    }

    static confirmModal() {
        cy.get('.modal')
            .should('be.visible')
            .and('not.have.class', 'ng-animate')
            .find('.modal-footer .btn-primary')
            .click();
    }

    static getOntopContentConfiguration() {
        return cy.get('#ontop-content');
    }

    static getOntopFunctionalityDisabledMessage() {
        return cy.get('.repository-errors div.alert')
            .should('be.visible')
            .and('contain', 'Some functionalities are not available because')
            .and('contain', ' is read-only Virtual Repository');
    }

    static getLocationsList() {
        return cy.get('#wb-locations-locationInGetLocations')
            .find('tr.location')
            .should('have.length', 1)
            .and('contain', 'Repositories from: ')
            .and('contain', 'Local');
    }

    static getSparqlOntopicTable() {
        return cy.get('#wb-repositories-ontopic-sparql-repositoryInGetRepositories');
    }

    static getDeleteOntopicInstanceBtn(url) {
        return RepositorySteps.getSparqlOntopicTable().find('tr').contains(url).parent().parent().find('.delete-ontopic-location');
    }

    static deleteOntopicInstance(url) {
        RepositorySteps.getDeleteOntopicInstanceBtn(url).click();
    }

    static getDeleteSparqlInstanceBtn(url) {
        return RepositorySteps.getSparqlOntopicTable().find('tr').contains(url).parent().parent().find('.delete-sparql-location');
    }

    static deleteSparqlLocation(url) {
        RepositorySteps.getDeleteSparqlInstanceBtn(url).click();
    }

    static getEditOntopicInstanceBtn(url) {
        return RepositorySteps.getSparqlOntopicTable().find('tr').contains(url).parent().parent().find('.edit-ontopic-location');
    }

    static editOntopicInstance(url) {
        RepositorySteps.getEditOntopicInstanceBtn(url).click();
    }

    static getEditSparqlLocationBtn(url) {
        return RepositorySteps.getRepositoriesPage().getByTestId(`repository-edit-sparql-location-${url}`);
    }

    static editSparqlLocation(url) {
        RepositorySteps.getEditSparqlLocationBtn(url).click();
    }

    static getRestartRemoteRepoButton(row) {
        return this.getRemoteGraphDBTable().eq(row).find('.repository-actions .restart-repository-btn');
    }

    static getRemoteGraphDBTable() {
        return cy.get('#wb-locations-locationInGetRemoteLocations');
    }

    static getLocalGraphDBTable() {
        return cy.get('#wb-locations-locationInGetLocations');
    }

    static selectRulesetFile() {
        cy.get('#additionalParams .form-group .selectFiles').click();
    }

    static uploadRulesetFile(file) {
        cy.get('input[type=file]').eq(1).selectFile(file, {force: true});
    }

    static getRepoIcon(type) {
        return this.getLocalGraphDBTable().get(`.lead .icon-repo-${type}`);
    }

    static assertRepositoryStatus(repositoryId, status) {
        RepositorySteps.getRepositoryFromList(repositoryId).as('repo');
        cy.get('@repo').should('be.visible');
        cy.get('@repo').find('.repository-status .text-secondary').contains(status);
    }

    static getEntityIndexSize() {
        return RepositorySteps.getRepositoryCreateForm().find('#entityIndexSize');
    }

    static getFedexMembersPanel() {
        return this.getRepositoryPage().find('#fedx-members');
    }

    static selectFedexMember(repositoryId) {
        this.getFedexMembersPanel()
            .find('.form-local-repos')
            .find('.location-item')
            .contains(repositoryId)
            .click();
    }
}
