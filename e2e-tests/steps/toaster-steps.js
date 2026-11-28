export class ToasterSteps {
    static getToast(type) {
        return cy.get(type ? `[data-test="toast-${type}"]` : '[data-test^="toast-"]');
    }

    static getWarningToast() {
        return ToasterSteps.getToast('warning');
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

    static verifyError(errorMessage) {
        return ToasterSteps.getToast('error')
            .should('be.visible')
            .and('contain', errorMessage);
    }
}
