import {RepositorySteps} from '../../steps/repository-steps';
import {AttachRepositorySteps} from '../../steps/repositories/attach-repository-steps';
import {ModalDialogSteps} from '../../steps/modal-dialog-steps';
import {RepositoriesStubs} from '../../stubs/repositories/repositories-stubs';

describe('Edit remote location', () => {
    let locationUrl;

    beforeEach(() => {
        locationUrl = 'http://endpoint/repo/edit-' + Date.now();
        cy.addRemoteLocation({
            uri: locationUrl,
            locationType: 'SPARQL',
            authType: 'basic',
            username: 'username',
            password: 'password'
        });
        RepositorySteps.visit();
    });

    afterEach(() => {
        cy.deleteRemoteLocation(locationUrl);
    });

    it('should save the changes to a remote location', () => {
        // Given I open the edit dialog of a SPARQL endpoint location
        RepositoriesStubs.spyEditLocation();
        RepositorySteps.editSparqlLocation(locationUrl);
        AttachRepositorySteps.getUsernameInput().should('have.value', 'username');

        // When I change the username, enter the password again and save
        AttachRepositorySteps.clearUsername();
        AttachRepositorySteps.enterUsername('new-username');
        AttachRepositorySteps.enterPassword('new-password');
        AttachRepositorySteps.saveRemoteLocation();

        // Then the dialog closes and the locations are loaded again
        cy.wait('@editLocation');
        ModalDialogSteps.getDialog().should('not.exist');
        cy.wait('@getLocations');

        // And the location has the new username when I open it again
        RepositorySteps.editSparqlLocation(locationUrl);
        AttachRepositorySteps.getUsernameInput().should('have.value', 'new-username');
    });
});
