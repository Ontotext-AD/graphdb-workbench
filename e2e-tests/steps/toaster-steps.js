export class ToasterSteps {
    /**
     * Matches the toasts of both onto-toastr and angular-toastr.
     *
     * @param {string} [type] - The toast type: success, info, warning or error. All toasts when omitted.
     * @returns {Cypress.Chainable} The matching toasts.
     */
    static getToast(type) {
        return cy.get(type ? `[data-test="toast-${type}"], .toast.toast-${type}` : '.toast');
    }

    static getWarningToast() {
        return ToasterSteps.getToast('warning');
    }

    static verifyTitle(title) {
        return ToasterSteps.getToast()
            .find('.toast-title')
            .should('be.visible')
            .and('contain', title);
    }

    static verifySuccess(successMessage) {
        return ToasterSteps.getToast()
            .should('exist')
            .find('.toast-message')
            .and('contain', successMessage);
    }

    static getToasterMessage() {
        return ToasterSteps.getToast().find('.toast-message')
    }

    static verifyWarning(warningMessage) {
        return ToasterSteps.getToast()
            .find('.toast-warning')
            .should('be.visible')
            .find('.toast-message')
            .and('contain', warningMessage);
    }

    static verifyError(errorMessage) {
        return ToasterSteps.getToast('error')
            .should('be.visible')
            .and('contain', errorMessage);
    }

    static verifyNewToasterError(errorMessage) {
        return ToasterSteps.getToast()
            .should('be.visible')
            .and('have.class', 'toast error')
            .find('.toast-message')
            .and('contain', errorMessage);
    }
}
