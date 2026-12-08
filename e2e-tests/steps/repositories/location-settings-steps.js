import {ModalDialogSteps} from '../modal-dialog-steps';

/**
 * Steps for the settings dialog of the active location.
 */
export class LocationSettingsSteps {
    /**
     * Gets the dialog.
     *
     * @return {Cypress.Chainable} The dialog.
     */
    static getDialog() {
        return ModalDialogSteps.getDialog();
    }

    /**
     * Gets the checkbox that turns sending anonymous statistics on or off.
     *
     * @return {Cypress.Chainable} The checkbox.
     */
    static getStatisticsCheckbox() {
        return LocationSettingsSteps.getDialog().getByTestId('location-settings-statistics-checkbox');
    }

    /**
     * Turns sending anonymous statistics on.
     *
     * @return {Cypress.Chainable} The checkbox.
     */
    static enableStatistics() {
        return LocationSettingsSteps.getStatisticsCheckbox().check();
    }

    /**
     * Saves the settings.
     *
     * @return {Cypress.Chainable} The save button.
     */
    static save() {
        return LocationSettingsSteps.getDialog().getByTestId('location-settings-save-btn').click();
    }

    /**
     * Gets the warning shown when the active location doesn't support the settings.
     *
     * @return {Cypress.Chainable} The warning.
     */
    static getNotSupportedWarning() {
        return LocationSettingsSteps.getDialog().getByTestId('location-settings-not-supported');
    }
}
