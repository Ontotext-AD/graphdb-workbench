import {RepositorySteps} from '../../steps/repository-steps';
import {AttachRepositorySteps} from '../../steps/repositories/attach-repository-steps';
import {ModalDialogSteps} from '../../steps/modal-dialog-steps';
import {RepositoriesStubs} from '../../stubs/repositories/repositories-stubs';

/**
 * Opens the edit dialog of a SPARQL endpoint location until it shows the expected username, closing it after each look.
 *
 * After a save, the page reloads the locations and only then replaces the rows. cy.wait on the locations request ends
 * when the response arrives, before AngularJS has applied it, so on a slow machine (the CI) the edit button of the old
 * row can still be clicked and the dialog opens with the old data. The dialog keeps a copy of the location, so an
 * assertion on it cannot retry: the dialog is opened again instead.
 *
 * @param {string} url - The URL of the SPARQL endpoint location.
 * @param {string} username - The username the dialog should show.
 */
function verifySparqlLocationUsername(url, username) {
    cy.waitUntil(() => {
        RepositorySteps.editSparqlLocation(url);
        return AttachRepositorySteps.getUsernameInput().invoke('val').then((shownUsername) => {
            AttachRepositorySteps.cancelAttaching();
            ModalDialogSteps.getDialog().should('not.exist');
            return cy.wrap(shownUsername === username);
        });
    }, {
        timeout: 20000,
        interval: 500,
        errorMsg: `The SPARQL location ${url} does not show the username ${username}`,
    });
}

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
        verifySparqlLocationUsername(locationUrl, 'new-username');
    });
});
