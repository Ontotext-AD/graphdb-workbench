import {BaseSteps} from '../base-steps';

export class NotificationSteps extends BaseSteps {
  static visit() {
    super.visit('notification');
  }

  static clickSuccessNotificationButton() {
    cy.get('#success-notification').click();
  }

  static clickInfoNotificationButton() {
    cy.get('#info-notification').click();
  }

  static clickWarningNotificationButton() {
    cy.get('#warning-notification').click();
  }

  static clickErrorNotificationButton() {
    cy.get('#error-notification').click();
  }

  static clickMarkupNotificationButton() {
    cy.get('#markup-notification').click();
  }

  static clickMissingTextNotificationButton() {
    cy.get('#missing-text-notification').click();
  }

  static clickLinkNotificationButton() {
    cy.get('#link-notification').click();
  }
}
