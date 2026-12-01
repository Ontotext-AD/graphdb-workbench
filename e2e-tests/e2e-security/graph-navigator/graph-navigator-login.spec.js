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

    it('should keep the diagram without asking about the repository when I sign in', () => {
        // Given I work as the free access user, and I have opened a resource in the Graph Navigator.
        GraphNavigatorSteps.visit(SEED_RESOURCE_ENCODED);
        GraphNavigatorSteps.getElements().should('have.length', 1);

        // When I sign in, which returns me to the Graph Navigator.
        HeaderSteps.login();
        LoginSteps.loginWithUser('admin', 'root');
        HeaderSteps.getUserMenu().should('be.visible');

        // Then I am not asked about a repository change, and the resource is on the canvas.
        GraphNavigatorSteps.getElements().should('have.length', 1);
        GraphNavigatorSteps.getConfirmDialog().should('not.exist');
    });
});
