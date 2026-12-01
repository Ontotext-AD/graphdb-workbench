const TOAST_TYPES = ['success', 'info', 'warning', 'error'];

export class ToasterSteps {
    /**
     * Gets the toasts of a type.
     *
     * @param {string} [type] - The toast type: success, info, warning or error. All toasts when omitted.
     * @returns {Cypress.Chainable} The matching toasts.
     */
    static getToast(type) {
        return cy.get((type ? [type] : TOAST_TYPES).map((toastType) => `[data-test="toast-${toastType}"]`).join(', '));
    }

    static getWarningToast() {
        return ToasterSteps.getToast('warning');
    }

    static verifySuccess(successMessage) {
        return ToasterSteps.getToast()
            .should('exist')
            .find('[data-test="toast-message"]')
            .and('contain', successMessage);
    }

    static getToasterMessage() {
        return ToasterSteps.getToast().find('[data-test="toast-message"]')
    }

    static verifyError(errorMessage) {
        return ToasterSteps.getToast('error')
            .should('be.visible')
            .and('contain', errorMessage);
    }
}
