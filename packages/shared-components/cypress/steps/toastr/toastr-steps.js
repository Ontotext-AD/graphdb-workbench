import {BaseSteps} from "../base-steps";

export class ToastrSteps extends BaseSteps {
  static visit() {
    super.visit('toastr');
  }

  static getToastr() {
    return cy.get('onto-toastr');
  }

  static getVisibleToasts() {
    return this.getToastr().find('.onto-toast');
  }

  static getToastMessage() {
    return this.getVisibleToasts().first().find('[data-test="toast-message"]');
  }

  static getToastDetails() {
    return this.getVisibleToasts().first().find('[data-test="toast-details"]');
  }

  static getToastGroup(type) {
    return this.getToastr().find(`[data-test="toast-group-${type}"]`);
  }

  static getToastGroupBadge(type) {
    return this.getToastGroup(type).find('[data-test="toast-group-badge"]');
  }

  static getToastGroupBadgeCount(type) {
    return this.getToastGroupBadge(type).find('[data-test="toast-group-badge-count"]');
  }

  static getToastGroupToasts(type) {
    return this.getToastGroup(type).find(`[data-test="toast-${type}"]`);
  }

  static expandToastGroup(type) {
    this.getToastGroupBadge(type).click();
  }

  static clickSuccessToastButton() {
    cy.get('#success-toast-btn').click();
  }

  static clickInfoToastButton() {
    cy.get('#info-toast-btn').click();
  }

  static clickWarningToastButton() {
    cy.get('#warning-toast-btn').click();
  }

  static clickErrorToastButton() {
    cy.get('#error-toast-btn').click();
  }

  static clickLinkToastButton() {
    cy.get('#link-toast-btn').click();
  }
}
