import {GraphNavigatorSteps} from '../../steps/graph-navigator-steps';
import {LoginSteps} from '../../steps/login-steps';
import {HeaderSteps} from '../../steps/header-steps';

const FILE_TO_IMPORT = 'resource-test-data.ttl';
const SEED_RESOURCE_ENCODED = 'http:%2F%2Fexample.com%2Fontology%23CustomerLoyalty';

Cypress.env('set_default_user_data', false);

describe('Graph Navigator sign out with free access', () => {
    let repositoryId;

    beforeEach(() => {
        repositoryId = 'graph-navigator-logout-' + Date.now();
        cy.createRepository({id: repositoryId});
        cy.importServerFile(repositoryId, FILE_TO_IMPORT);
        cy.presetRepository(repositoryId);
        cy.switchOnSecurity();
        cy.loginAsAdmin();
        cy.switchOnFreeAccess(true, [`READ_REPO_${repositoryId}`, `WRITE_REPO_${repositoryId}`]);
        // Given I am signed in, and I have drawn a diagram in the Graph Navigator.
        // With free access the free access user is signed in, so the login form opens from the header.
        LoginSteps.visitInProdMode();
        HeaderSteps.login();
        LoginSteps.loginWithUser('admin', 'root');
        HeaderSteps.getUserMenu().should('be.visible');
        GraphNavigatorSteps.visit(SEED_RESOURCE_ENCODED);
        GraphNavigatorSteps.getElements().should('have.length', 1);
        GraphNavigatorSteps.verifyDiagramSaved();
    });

    afterEach(() => {
        cy.loginAsAdmin();
        cy.deleteRepository(repositoryId, true);
        cy.switchOffFreeAccess(true);
        cy.switchOffSecurity(true);
    });

    it('should keep me signed in with my diagram when I cancel the sign out', () => {
        // When I sign out.
        HeaderSteps.logout();

        // Then I am asked first, because the diagram is cleared, and that it can be exported first.
        GraphNavigatorSteps.getConfirmDialog().should('be.visible')
            .and('contain', 'Are you sure that you want to sign out?')
            .and('contain', 'Export to JSON');

        // When I cancel.
        GraphNavigatorSteps.cancelDialog();

        // Then I am still signed in, and my diagram is still on the canvas.
        GraphNavigatorSteps.getConfirmDialog().should('not.exist');
        HeaderSteps.getUserMenu().should('be.visible');
        GraphNavigatorSteps.getElements().should('have.length', 1);
    });

    it('should sign me out and clear the diagram when I confirm the sign out', () => {
        // When I sign out and confirm.
        HeaderSteps.logout();
        GraphNavigatorSteps.confirmDialog();

        // Then I am signed out, and the free access user sees an empty canvas.
        HeaderSteps.getLoginButton().should('be.visible');
        GraphNavigatorSteps.getCanvas().should('exist');
        GraphNavigatorSteps.getElements().should('not.exist');
        // And I am not asked about the repository change that follows the sign out.
        GraphNavigatorSteps.getConfirmDialog().should('not.exist');
    });
});
