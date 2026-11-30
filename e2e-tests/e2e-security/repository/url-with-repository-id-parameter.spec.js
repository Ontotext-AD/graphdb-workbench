import {RepositorySelectorSteps} from '../../steps/repository-selector-steps.js';
import {LoginSteps} from '../../steps/login-steps.js';
import {UserAndAccessSteps} from '../../steps/setup/user-and-access-steps.js';
import HomeSteps from '../../steps/home-steps.js';
import {GraphNavigatorSteps} from '../../steps/graph-navigator-steps.js';
import {ConfirmDialogSteps} from '../../steps/confirm-dialog-steps.js';
import {ModalDialogSteps} from '../../steps/modal-dialog-steps.js';

describe('URL with Repository ID parameter', () => {
    let repositoryId;

    beforeEach(() => {
        repositoryId = 'repository-in-url-' + Date.now();
        cy.createRepository({id: repositoryId});
        cy.presetRepository(repositoryId);
    })

    afterEach(() => {
        cy.loginAsAdmin();
        cy.switchOffSecurity(true);
        cy.deleteRepository(repositoryId);
    });

    it('should set repositoryId in url after enable security->login', () => {
        enableSecurity(repositoryId);
        // When user logs in again
        LoginSteps.loginWithUser('admin', 'root');
        // Then repositoryId parameter should be present in the URL and repository should be selected in the selector
        UserAndAccessSteps.getUsersCatalogContainer().should('be.visible');
        cy.url().should('include', 'repositoryId=' + repositoryId);
        RepositorySelectorSteps.getSelectedRepository().should('contain', repositoryId);
    });

    it('should set repositoryId in ur after first login', () => {
        // Given security is on
        cy.switchOnSecurity();
        // And I log in with user admin
        LoginSteps.visitLoginPage();
        LoginSteps.loginWithUser('admin', 'root');
        // Then repositoryId parameter should be present in the URL and repository should be selected in the selector
        HomeSteps.getView().should('be.visible');
        cy.url().should('include', 'repositoryId=' + repositoryId);
        RepositorySelectorSteps.getSelectedRepository().should('contain', repositoryId);
    });

    it('should open a page of the new Workbench with repositoryId in url after login', () => {
        // Given security is on
        cy.switchOnSecurity();
        // When I open a page of the new Workbench, which loads its code only when it is opened
        GraphNavigatorSteps.visit();
        // Then the login page should be shown
        LoginSteps.getLoginPage().should('be.visible');
        // When I log in with user admin
        LoginSteps.loginWithUser('admin', 'root');
        // Then the page should open with only the repositoryId parameter in the URL
        GraphNavigatorSteps.verifyUrl();
        GraphNavigatorSteps.verifyOnlyRepositoryParam(repositoryId);
        // And the repository should be selected in the selector
        RepositorySelectorSteps.getSelectedRepository().should('contain', repositoryId);
    });
});

describe('URL with the ID of a repository the user cannot read', () => {
    const username = 'url-repository-reader';
    const password = 'root';
    let readableRepositoryId;
    let unreadableRepositoryId;

    beforeEach(() => {
        readableRepositoryId = 'readable-repository-in-url-' + Date.now();
        unreadableRepositoryId = 'unreadable-repository-in-url-' + Date.now();
        cy.createRepository({id: readableRepositoryId});
        cy.createRepository({id: unreadableRepositoryId});
        cy.createUser({username, password, grantedAuthorities: ['ROLE_USER', `READ_REPO_${readableRepositoryId}`]});
        cy.switchOnSecurity();
    });

    afterEach(() => {
        cy.loginAsAdmin();
        cy.switchOffSecurity(true);
        cy.deleteUser(username);
        cy.deleteRepository(readableRepositoryId);
        cy.deleteRepository(unreadableRepositoryId);
    });

    it('should warn and not select the repository when no repository is selected', () => {
        // Given I am logged in with a user who cannot read the repository, and no repository is selected
        LoginSteps.visitLoginPage();
        LoginSteps.loginWithUser(username, password);
        HomeSteps.getView().should('be.visible');
        // When I open a page of the new Workbench with that repository in the URL
        GraphNavigatorSteps.visitWithRepositoryInUrl(unreadableRepositoryId);
        // Then I should be warned that it does not exist, as I cannot read it
        ConfirmDialogSteps.getDialog().should('be.visible')
            .and('contain', `The repository "${unreadableRepositoryId}" specified in the URL does not exist. Please select an existing repository.`);
        ConfirmDialogSteps.confirm();
        // And no repository should be selected
        RepositorySelectorSteps.getRepositorySelectorsButton().should('have.class', 'no-selected-repository');
        // And the page should stay open, without a redirect to the login page
        GraphNavigatorSteps.verifyUrl();
        LoginSteps.getLoginPage().should('not.exist');
    });

    it('should warn and keep the selected repository when another repository is selected', () => {
        // Given I am logged in with a user who cannot read the repository, and a readable repository is selected
        cy.presetRepository(readableRepositoryId);
        LoginSteps.visitLoginPage();
        LoginSteps.loginWithUser(username, password);
        RepositorySelectorSteps.getSelectedRepository().should('contain', readableRepositoryId);
        // When I open a page of the new Workbench with the unreadable repository in the URL
        GraphNavigatorSteps.visitWithRepositoryInUrl(unreadableRepositoryId);
        // Then I should be warned that it does not exist, as I cannot read it, and offered to continue with the selected one
        ConfirmDialogSteps.getDialog().should('be.visible')
            .and('contain', `The repository "${unreadableRepositoryId}" specified in the URL does not exist. You can continue with the current repository "${readableRepositoryId}" or select another repository.`);
        // When I continue with the selected repository
        ConfirmDialogSteps.confirm();
        // Then the selected repository should be kept and set in the URL
        GraphNavigatorSteps.verifyOnlyRepositoryParam(readableRepositoryId);
        RepositorySelectorSteps.getSelectedRepository().should('contain', readableRepositoryId);
    });

    it('should warn and not select the repository on a legacy page when no repository is selected', () => {
        // Given I am logged in with a user who cannot read the repository, and no repository is selected
        LoginSteps.visitLoginPage();
        LoginSteps.loginWithUser(username, password);
        HomeSteps.getView().should('be.visible');
        // When I open a legacy page with that repository in the URL
        HomeSteps.visitWithRepositoryInUrl(unreadableRepositoryId);
        // Then I should be warned that it does not exist, as I cannot read it
        ModalDialogSteps.getModalAlert().should('be.visible');
        ModalDialogSteps.getDialogBody()
            .should('contain', `The repository "${unreadableRepositoryId}" specified in the URL does not exist. Please select an existing repository.`);
        ModalDialogSteps.clickOKButton();
        // And no repository should be selected
        RepositorySelectorSteps.getRepositorySelectorsButton().should('have.class', 'no-selected-repository');
    });

    it('should warn and keep the selected repository on a legacy page when another repository is selected', () => {
        // Given I am logged in with a user who cannot read the repository, and a readable repository is selected
        cy.presetRepository(readableRepositoryId);
        LoginSteps.visitLoginPage();
        LoginSteps.loginWithUser(username, password);
        RepositorySelectorSteps.getSelectedRepository().should('contain', readableRepositoryId);
        // When I open a legacy page with the unreadable repository in the URL
        HomeSteps.visitWithRepositoryInUrl(unreadableRepositoryId);
        // Then I should be warned that it does not exist, as I cannot read it, and offered to continue with the selected one
        ModalDialogSteps.getModalAlert().should('be.visible');
        ModalDialogSteps.getDialogBody()
            .should('contain', `The repository "${unreadableRepositoryId}" specified in the URL does not exist. You can continue with the current repository "${readableRepositoryId}" or select another repository.`);
        // When I continue with the selected repository
        ModalDialogSteps.clickOKButton();
        // Then the selected repository should be kept and set in the URL
        cy.url().should('include', 'repositoryId=' + readableRepositoryId);
        RepositorySelectorSteps.getSelectedRepository().should('contain', readableRepositoryId);
    });
});

function enableSecurity(repositoryId) {
    // Given security is off
    // When user visits user and access page
    UserAndAccessSteps.visit();
    // Then url should contain repositoryId parameter and repository should be selected in the selector
    cy.url().should('include', 'repositoryId=' + repositoryId);
    RepositorySelectorSteps.getSelectedRepository().should('contain', repositoryId);
    // When user toggles security on
    UserAndAccessSteps.toggleSecurity();
    // Then user should be logged out and login page should be shown
    LoginSteps.getLoginPage().should('be.visible');
    // And repositoryId parameter should not be present in the URL
    cy.url().should('not.include', 'repositoryId=');
}
