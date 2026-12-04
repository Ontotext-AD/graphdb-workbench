import {ToastrSteps} from "../../steps/toastr/toastr-steps";

const assertToastMessage = (type, toastIconClass) => {
  ToastrSteps.getToastGroupToasts(type)
    .first()
    .should('have.class', type)
    .and('contain', 'This is a toast message')
    .find('i')
    .should('have.class', toastIconClass);
}

describe('OntoToastr', () => {
  it('should display different toast types', () => {
    // Given I visit the onto-toastr page
    ToastrSteps.visit();

    // When I click on the success toast button
    ToastrSteps.clickSuccessToastButton();

    // Then I expect a success toast to be displayed
    ToastrSteps.getVisibleToasts().should('have.length', 1);
    assertToastMessage('success', 'ri-checkbox-circle-line');

    // When I click on the info toast button
    ToastrSteps.clickInfoToastButton();

    // Then I expect an info toast to be displayed
    ToastrSteps.getVisibleToasts().should('have.length', 2);
    assertToastMessage('info', 'ri-information-2-line');

    // When I click on the warning toast button
    ToastrSteps.clickWarningToastButton();

    // Then I expect a warning toast to be displayed
    ToastrSteps.getVisibleToasts().should('have.length', 3);
    assertToastMessage('warning', 'ri-alert-line');

    // When I click on the error toast button
    ToastrSteps.clickErrorToastButton();

    // Then I expect an error toast to be displayed
    ToastrSteps.getVisibleToasts().should('have.length', 4);
    assertToastMessage('error', 'ri-close-circle-line');

    // And messages should disappear after 5 seconds
    ToastrSteps.getVisibleToasts().should('have.length', 0);
  });

  it('should group toasts of one severity', () => {
    // Given I visit the onto-toastr page
    ToastrSteps.visit();

    // When I raise three error toasts
    ToastrSteps.clickErrorToastButton();
    ToastrSteps.clickErrorToastButton();
    ToastrSteps.clickErrorToastButton();

    // Then I expect one error group with a badge counting three toasts
    ToastrSteps.getToastGroupBadgeCount('error').should('have.text', '3');

    // When I expand the group
    ToastrSteps.expandToastGroup('error');

    // Then I expect to see the three toasts
    ToastrSteps.getToastGroupToasts('error').should('have.length', 3);
    ToastrSteps.getToastGroupBadge('error').should('not.exist');
  });

  it('should render markup correctly', () => {
    // Given I visit the onto-toastr page
    ToastrSteps.visit();

    // When, I display a toast, containing an HTML anchor tag
    ToastrSteps.clickLinkToastButton();

    // Then, the toast should contain a valid anchor tag
    ToastrSteps.getVisibleToasts()
      .first()
      .find('a')
      .should('have.attr', 'href', '#')
      .and('contain.text', 'Click here for more information');
  });
});
