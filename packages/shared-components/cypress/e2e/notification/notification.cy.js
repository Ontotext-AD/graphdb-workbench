import {ToastrSteps} from "../../steps/toastr/toastr-steps";
import {NotificationSteps} from "../../steps/notification/notification-steps";

const assertToastMessage = (toastClass, toastIconClass) => {
  ToastrSteps.getVisibleToasts()
    .first()
    .should('have.class', toastClass)
    .and('contain', 'This is a notification message')
    .find('i')
    .should('have.class', toastIconClass);
}

describe('Notification', () => {
  beforeEach(() => {
    // Given I visit the notification page
    NotificationSteps.visit();
  });

  it('should display toast messages upon notification', () => {
    // When I click on the success notification button
    NotificationSteps.clickSuccessNotificationButton();

    // Then I expect a success toastr with the text of the notification code to be displayed
    ToastrSteps.getVisibleToasts().should('have.length', 1);
    assertToastMessage('success', 'ri-checkbox-circle-line');

    // When I click on the info notification button
    NotificationSteps.clickInfoNotificationButton();

    // Then I expect an info toastr to be displayed
    ToastrSteps.getVisibleToasts().should('have.length', 2);
    assertToastMessage('info', 'ri-information-2-line');

    // When I click on the warning notification button
    NotificationSteps.clickWarningNotificationButton();

    // Then I expect a warning toastr to be displayed
    ToastrSteps.getVisibleToasts().should('have.length', 3);
    assertToastMessage('warning', 'ri-alert-line');

    // When I click on the error notification button
    NotificationSteps.clickErrorNotificationButton();

    // Then I expect an error toastr to be displayed
    ToastrSteps.getVisibleToasts().should('have.length', 4);
    assertToastMessage('error', 'ri-close-circle-line');

    // And messages should disappear after 5 seconds
    ToastrSteps.getVisibleToasts().should('have.length', 0);
  });

  it('should render the markup of the text, escape the parameters and show the server error text', () => {
    // When I raise a notification whose text has markup and whose parameter has HTML
    NotificationSteps.clickMarkupNotificationButton();

    // Then I expect the markup of the text to be rendered
    ToastrSteps.getVisibleToasts().should('have.length', 1);
    ToastrSteps.getToastMessage().find('b').should('have.text', 'Repository');
    ToastrSteps.getToastMessage().find('br').should('exist');
    // And the parameter to be shown as text
    ToastrSteps.getToastMessage().should('contain', '<img src="x" onerror="window.injected = true">');
    ToastrSteps.getToastMessage().find('img').should('not.exist');
    cy.window().then((win) => expect(win.injected).to.be.undefined);
    // And the server error text to be shown under the message
    ToastrSteps.getToastMessage().should('not.contain', 'Server error text');
    ToastrSteps.getToastDetails().should('have.text', 'Server error text');
  });

  it('should show the fallback text when the notification code has no text', () => {
    // When I raise a notification whose code has no text
    NotificationSteps.clickMissingTextNotificationButton();

    // Then I expect the fallback text, naming the topic and the code
    ToastrSteps.getToastMessage().should('have.text', 'Notification without text. Topic: repositories, code: missing-text.');
  });

  it('should go to the link of the notification and close the toast on click', () => {
    // When I raise a notification with a link
    NotificationSteps.clickLinkNotificationButton();

    // Then I expect the toast to be styled as a link
    ToastrSteps.getVisibleToasts().should('have.length', 1).and('have.class', 'toast-link');

    // When I click the toast
    ToastrSteps.getVisibleToasts().click();

    // Then I expect to go to the link
    cy.get('.redirect-url').should('contain', 'autocomplete');
    // And the toast to close
    ToastrSteps.getVisibleToasts().should('have.length', 0);
  });
});
