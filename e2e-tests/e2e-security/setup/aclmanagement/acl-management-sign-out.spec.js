import {AclManagementSteps, ACL} from '../../../steps/setup/acl-management-steps';
import {ApplicationSteps} from '../../../steps/application-steps';
import {HeaderSteps} from '../../../steps/header-steps';
import {LoginSteps} from '../../../steps/login-steps';
import {ModalDialogSteps} from '../../../steps/modal-dialog-steps';

const UNSAVED_CHANGES_MESSAGE = 'You have unsaved changes. Are you sure that you want to exit?';

Cypress.env('set_default_user_data', false);

describe('ACL Management sign out with unsaved changes', () => {
    let repositoryId;

    beforeEach(() => {
        repositoryId = 'acl-management-sign-out-' + Date.now();
        cy.createRepository({id: repositoryId});
        cy.presetRepository(repositoryId);
        cy.initializeRepository(repositoryId);
        // The rules are imported before security is switched on, because the REST calls below are anonymous.
        AclManagementSteps.importRules(repositoryId);
        cy.switchOnSecurity();
        cy.loginAsAdmin();
        // Given I am signed in and I am on the ACL management page with the rules loaded.
        LoginSteps.visitInProdMode();
        LoginSteps.loginWithUser('admin', 'root');
        HeaderSteps.getUserMenu().should('be.visible');
        AclManagementSteps.visit();
        ApplicationSteps.getLoader().should('not.exist');
        AclManagementSteps.getAclRules().should('have.length', ACL.length);
    });

    afterEach(() => {
        cy.loginAsAdmin();
        cy.deleteRepository(repositoryId, true);
        cy.switchOffSecurity(true);
    });

    it('should sign me out without a confirmation when there are no unsaved changes', () => {
        // When I sign out
        HeaderSteps.logout();

        // Then I am signed out without being asked
        LoginSteps.getLoginPage().should('be.visible');
        ModalDialogSteps.getDialog().should('not.exist');
    });

    it('should keep me signed in and keep my unsaved rule when I cancel the sign out', () => {
        // Given I have added a rule that is not saved
        AclManagementSteps.addRule(1);
        AclManagementSteps.getAclRules().should('have.length', ACL.length + 1);

        // When I sign out
        HeaderSteps.logout();

        // Then I am asked about the unsaved changes while I am still signed in: the page has not left the ACL view
        // and the user menu is still in the header. The menu is checked for existence, not visibility, because the
        // dialog backdrop covers the header.
        ModalDialogSteps.getDialog().should('be.visible')
            .and('contain.text', UNSAVED_CHANGES_MESSAGE);
        cy.location('pathname').should('eq', '/aclmanagement');
        HeaderSteps.getUserMenu().should('exist');

        // When I cancel
        ModalDialogSteps.cancel();

        // Then I am still signed in, on the ACL management page, and the unsaved rule is still there
        ModalDialogSteps.getDialog().should('not.exist');
        HeaderSteps.getUserMenu().should('be.visible');
        AclManagementSteps.getPage().should('be.visible');
        AclManagementSteps.getAclRules().should('have.length', ACL.length + 1);
    });

    it('should keep me signed in and keep my unsaved rule when I close the dialog', () => {
        // Given I have added a rule that is not saved
        AclManagementSteps.addRule(1);
        AclManagementSteps.getAclRules().should('have.length', ACL.length + 1);

        // When I sign out and close the dialog with its close button
        HeaderSteps.logout();
        ModalDialogSteps.getDialog().should('be.visible')
            .and('contain.text', UNSAVED_CHANGES_MESSAGE);
        ModalDialogSteps.close();

        // Then I am still signed in, and the unsaved rule is still there
        ModalDialogSteps.getDialog().should('not.exist');
        HeaderSteps.getUserMenu().should('be.visible');
        AclManagementSteps.getAclRules().should('have.length', ACL.length + 1);
    });

    it('should sign me out without a second confirmation when I confirm the sign out', () => {
        // Given I have added a rule that is not saved
        AclManagementSteps.addRule(1);
        AclManagementSteps.getAclRules().should('have.length', ACL.length + 1);

        // When I sign out and confirm
        HeaderSteps.logout();
        ModalDialogSteps.getDialog().should('be.visible')
            .and('contain.text', UNSAVED_CHANGES_MESSAGE);
        ModalDialogSteps.confirm();

        // Then I am signed out, and I am not asked about the unsaved changes again
        LoginSteps.getLoginPage().should('be.visible');
        ModalDialogSteps.getDialog().should('not.exist');
    });
});
