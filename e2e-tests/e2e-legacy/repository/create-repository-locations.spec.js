import {RepositorySteps} from '../../steps/repository-steps';
import {RepositoriesStubs} from '../../stubs/repositories/repositories-stubs';

describe('Create repository: locations', () => {
    it('should offer every location when the Repositories page is left while the locations load', () => {
        // Given the locations load slowly
        RepositoriesStubs.stubTwoGraphDBLocations(3000);
        // Don't wait for the locations: the page must be left while they still load.
        RepositorySteps.visit({waitForLocations: false});

        // When I open the create repository page before the locations are loaded
        RepositorySteps.createRepository();
        RepositorySteps.chooseRepositoryType('gdb');

        // Then I can choose any of the locations
        RepositorySteps.getLocationSelect().find('option').should('have.length', 2);
    });
});
