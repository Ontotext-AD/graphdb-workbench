import {GraphNavigatorSteps} from '../../steps/graph-navigator-steps';
import {LoginSteps} from '../../steps/login-steps';
import {HeaderSteps} from '../../steps/header-steps';

const FILE_TO_IMPORT = 'resource-test-data.ttl';
const SEED_RESOURCE_ENCODED = 'http:%2F%2Fexample.com%2Fontology%23CustomerLoyalty';

Cypress.env('set_default_user_data', false);

describe('Graph Navigator sign in with free access', () => {
    let repositoryId;

    beforeEach(() => {
        repositoryId = 'graph-navigator-login-' + Date.now();
        cy.createRepository({id: repositoryId});
        cy.importServerFile(repositoryId, FILE_TO_IMPORT);
        cy.presetRepository(repositoryId);
        cy.switchOnSecurity();
        cy.loginAsAdmin();
        cy.switchOnFreeAccess(true, [`READ_REPO_${repositoryId}`, `WRITE_REPO_${repositoryId}`]);
    });

    afterEach(() => {
        cy.loginAsAdmin();
        cy.deleteRepository(repositoryId, true);
        cy.switchOffFreeAccess(true);
        cy.switchOffSecurity(true);
    });

    it('should keep me on the Graph Navigator with my diagram when I cancel the sign in', () => {
        // Given I work as the free access user, and I have opened a resource in the Graph Navigator.
        GraphNavigatorSteps.visit(SEED_RESOURCE_ENCODED);
        GraphNavigatorSteps.getElements().should('have.length', 1);
        GraphNavigatorSteps.verifyDiagramSaved();

        // When I click Login.
        HeaderSteps.login();

        // Then I am asked first, because the diagram is cleared, and that it can be exported first.
        GraphNavigatorSteps.getConfirmDialog().should('be.visible')
            .and('contain', 'Are you sure that you want to sign in?')
            .and('contain', 'Export to JSON');

        // When I cancel.
        GraphNavigatorSteps.cancelDialog();

        // Then I stay on the Graph Navigator with my diagram.
        GraphNavigatorSteps.getConfirmDialog().should('not.exist');
        GraphNavigatorSteps.verifyUrl();
        HeaderSteps.getLoginButton().should('be.visible');
        GraphNavigatorSteps.getElements().should('have.length', 1);
    });

    it('should clear the diagram and sign me in without asking about the repository when I confirm', () => {
        // Given I work as the free access user, and I have opened a resource in the Graph Navigator.
        GraphNavigatorSteps.visit(SEED_RESOURCE_ENCODED);
        GraphNavigatorSteps.getElements().should('have.length', 1);
        GraphNavigatorSteps.verifyDiagramSaved();

        // When I click Login and confirm.
        HeaderSteps.login();
        GraphNavigatorSteps.confirmDialog();

        // Then the diagram is cleared, and the login form opens.
        GraphNavigatorSteps.verifyDiagramCleared();
        LoginSteps.verifyUrl();

        // When I sign in, which returns me to the Graph Navigator with the resource in the URL.
        LoginSteps.loginWithUser('admin', 'root');
        HeaderSteps.getUserMenu().should('be.visible');

        // Then I am not asked about a repository change, and the resource is on the canvas again.
        GraphNavigatorSteps.getElements().should('have.length', 1);
        GraphNavigatorSteps.getConfirmDialog().should('not.exist');
    });
});
