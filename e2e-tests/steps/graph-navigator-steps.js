import {BaseSteps} from "./base-steps.js";

const VIEW_URL = '/graph-navigator';
const DIAGRAM_STORAGE_KEY = 'ontotext.gdb.graphNavigator.diagram';

export class GraphNavigatorSteps extends BaseSteps {

    static visit(uri) {
        cy.visit(`${VIEW_URL}${uri ? ('?uri=' + uri) : ''}`);
    }

    static visitWithRepositoryInUrl(repositoryId) {
        cy.visit(`${VIEW_URL}?repositoryId=${repositoryId}`);
    }

    static visitWithQuery(query, {inference = false, sameAs = false} = {}) {
        cy.visit(`${VIEW_URL}?query=${encodeURIComponent(query)}&inference=${inference}&sameAs=${sameAs}`);
    }

    static verifyUrl() {
        this.validateUrl(`${Cypress.config('baseUrl')}${VIEW_URL}`);
    }

    static verifyStartResourceUri(uri) {
        cy.getQueryParam('uri').should('eq', uri);
    }

    static verifyOnlyRepositoryParam(repositoryId) {
        cy.location('search').should('eq', `?repositoryId=${repositoryId}`);
    }

    static getComponent() {
        return cy.get('graphwise-reactodia');
    }

    static getWorkspace() {
        return GraphNavigatorSteps.getComponent().find('.reactodia-workspace');
    }

    static getCanvas() {
        return GraphNavigatorSteps.getComponent().find('.reactodia-canvas');
    }

    static getElements() {
        return GraphNavigatorSteps.getCanvas().find('[data-element-id]');
    }

    static getElement(text) {
        return GraphNavigatorSteps.getCanvas().find(`[data-element-id]`).contains(text).first();
    }

    static getSearchInput() {
        return GraphNavigatorSteps.getComponent().find('.reactodia-unified-search__search-input');
    }

    static getSearchSectionTab(name) {
        return GraphNavigatorSteps.getComponent().find('.reactodia-unified-search__section-tab').contains(name);
    }

    static searchEntities(text) {
        GraphNavigatorSteps.getSearchInput().click();
        GraphNavigatorSteps.getSearchSectionTab('Entities').click();
        GraphNavigatorSteps.getSearchInput().clear().type(`${text}{enter}`);
    }

    static getSettingsButton() {
        return cy.get('[data-test="graph-navigator-settings-btn"]');
    }

    static openSettings() {
        GraphNavigatorSteps.getSettingsButton().click();
    }

    static closeSettings() {
        cy.get('.graph-navigator-settings-drawer .p-drawer-close-button').click();
    }

    static clickOnCanvas() {
        GraphNavigatorSteps.getCanvas().click('bottomLeft');
    }

    static getSettingsSidebar() {
        return cy.get('[data-test="graph-navigator-settings-sidebar"]');
    }

    static getSettingsFileInput() {
        return this.getByTestId('graph-navigator-settings-upload').find('.p-fileupload-choose-button input[type=file]');
    }

    static selectSettingsFile(file) {
        // PrimeNG hides the file input (display: none), so force is needed to select a file on it.
        this.getSettingsFileInput().selectFile(file, {force: true});
    }

    static getSelectedSettingsFile(fileName) {
        return GraphNavigatorSteps.getSettingsSidebar().contains(fileName);
    }

    static getUploadErrors() {
        return this.getByTestId('graph-navigator-settings-upload-errors');
    }

    static getUploadError(property) {
        return GraphNavigatorSteps.getUploadErrors().contains('[data-test="graph-navigator-settings-upload-error"]', property);
    }

    static getUploadButton() {
        return GraphNavigatorSteps.getSettingsSidebar().find('.p-fileupload-upload-button');
    }

    static clickUpload() {
        GraphNavigatorSteps.getUploadButton().click();
    }

    static clickCancelFile() {
        GraphNavigatorSteps.getSettingsSidebar().find('.p-fileupload-cancel-button').click();
    }

    static getBrowseButton() {
        return GraphNavigatorSteps.getSettingsSidebar().find('.p-fileupload-choose-button');
    }

    static clickExport() {
        cy.get('[data-test="graph-navigator-settings-export-btn"] button').click();
    }

    static getResetButton() {
        return cy.get('[data-test="graph-navigator-settings-reset-btn"] button');
    }

    static clickReset() {
        GraphNavigatorSteps.getResetButton().click();
    }

    static getConfirmDialog() {
        return cy.get('.modal-dialog');
    }

    static confirmDialog() {
        GraphNavigatorSteps.getConfirmDialog().find('.confirm-btn').click();
    }

    static cancelDialog() {
        GraphNavigatorSteps.getConfirmDialog().find('.cancel-btn').click();
    }

    /**
     * Answers the question about a saved diagram of another repository: discard it.
     */
    static discardDiagramOfAnotherRepository() {
        GraphNavigatorSteps.confirmDialog();
    }

    /**
     * Answers the question about a saved diagram of another repository: keep it.
     */
    static keepDiagramOfAnotherRepository() {
        GraphNavigatorSteps.cancelDialog();
    }

    /**
     * Waits until the diagram on the canvas is saved, which happens shortly after each change.
     */
    static verifyDiagramSaved() {
        cy.window().its('localStorage').invoke('getItem', DIAGRAM_STORAGE_KEY).should('not.be.null');
    }

    static verifyDiagramCleared() {
        cy.window().its('localStorage').invoke('getItem', DIAGRAM_STORAGE_KEY).should('be.null');
    }

    static verifyFileDownloaded(fileName) {
        cy.readFile('cypress/downloads/' + fileName);
    }
}
