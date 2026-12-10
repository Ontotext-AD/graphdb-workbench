import {RepositorySteps} from '../../steps/repository-steps';
import {RepositorySelectorSteps} from '../../steps/repository-selector-steps';
import {RepositoriesStubs} from '../../stubs/repositories/repositories-stubs';

describe('Default repository', () => {
    let repositoryId;

    beforeEach(() => {
        repositoryId = 'default-repository-' + Date.now();
        cy.createRepository({id: repositoryId});
    });

    afterEach(() => {
        cy.removeDefaultRepository();
        cy.deleteRepository(repositoryId);
    });

    it('should select the default repository when the workbench opens', () => {
        // Given I make a repository the default one
        RepositoriesStubs.spySetDefaultRepository();
        RepositorySteps.visit();
        RepositorySteps.toggleDefaultRepository(repositoryId);
        cy.wait('@setDefaultRepository');

        // When I open the workbench without a selected repository
        cy.unsetRepository();
        RepositorySteps.visit();

        // Then the default repository is selected
        RepositorySelectorSteps.getSelectedRepository().should('contain', repositoryId);
    });

    it('should not keep a removed default repository', () => {
        // Given the repository is the default one
        cy.setDefaultRepository(repositoryId);
        RepositoriesStubs.spySetDefaultRepository();
        RepositorySteps.visit();
        // And the workbench has selected it, as it does with the default repository when none is selected
        RepositorySelectorSteps.getSelectedRepository().should('contain', repositoryId);

        // When I remove the default repository and open the workbench again
        RepositorySteps.toggleDefaultRepository(repositoryId);
        cy.wait('@setDefaultRepository');
        cy.unsetRepository();
        RepositorySteps.visit();

        // Then the repository is not the default one
        RepositorySteps.getSetDefaultRepositoryButton(repositoryId).should('not.have.class', 'active');
    });
});
