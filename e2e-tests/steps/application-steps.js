import {ToasterSteps} from "./toaster-steps";

export class ApplicationSteps {

    // notifications
    static getNotifications() {
        return ToasterSteps.getToast()
    }

    static getSuccessNotifications() {
        return ToasterSteps.getToast('success');
    }

    static getErrorNotifications() {
        return ToasterSteps.getToast('error');
    }

    static getInfoNotification() {
        return ToasterSteps.getToast('info');
    }

    static getWarningNotification() {
        return ToasterSteps.getToast('warning');
    }

    static getPopover() {
        return cy.get('.popover');
    }

    // navigation via main menu
    static openImportPage() {
        cy.get('onto-navbar .menu-element').eq(0).click();
    }

    static getLoader() {
        return cy.get('.ot-loader-new-content');
    }

    static getCurrentDate() {
        // Returns the date in ISO format (yyyy-MM-dd) in the local time zone.
        // Using toISOString() returns in UTC, which may fail tests if run between specific times
        // in the local time zone.
        return new Date().toLocaleDateString("en-CA");
    }
}
