import {BaseSteps} from './base-steps.js';

/**
 * Steps for the confirmation dialog of the new Workbench (PrimeNG `p-confirmdialog`), which asks to confirm an action or
 * only informs the user.
 */
export class ConfirmDialogSteps extends BaseSteps {
    static getDialog() {
        return cy.get('.p-confirmdialog');
    }

    static confirm() {
        ConfirmDialogSteps.getDialog().find('.confirm-btn').click();
    }
}
