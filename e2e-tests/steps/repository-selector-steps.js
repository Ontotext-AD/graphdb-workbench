export class RepositorySelectorSteps {

    static getRepositorySelectorDropdown() {
        return cy.get('.onto-repository-selector');
    }

    static getRepositorySelectorsButton() {
        return RepositorySelectorSteps.getRepositorySelectorDropdown().find('.onto-dropdown-button .repository-selection');
    }
    static hoverSelectedRepository() {
        // The button loads its tooltip on the first mouseover and shows it on the next one, as when a user moves the
        // pointer across the button. So hover the repository name and then the arrow of the button.
        RepositorySelectorSteps.getRepositorySelectorsButton().realHover();
        RepositorySelectorSteps.getRepositorySelectorDropdown().getByTestId('onto-dropdown-button-arrow').realHover();
    }

    static openRepositorySelectors() {
        RepositorySelectorSteps.getRepositorySelectorsButton().click();
    }

    static getRepositorySelectorButton(repositoryId) {
        return RepositorySelectorSteps.getRepositorySelectorDropdown().find('.repository-selector-dropdown-item .repository-id').contains(repositoryId);
    }

    static selectRepository(repositoryId) {
        RepositorySelectorSteps.openRepositorySelectors();
        RepositorySelectorSteps.getRepositorySelectorButton(repositoryId).click();
    }

    static getSelectedRepository() {
        return RepositorySelectorSteps.getRepositorySelectorDropdown().find('.active-repository');
    }

    static getRepositoryItem(repositoryId) {
        return RepositorySelectorSteps.getRepositorySelectorButton(repositoryId).closest('.onto-dropdown-menu-item');
    }

    static hoverRepositoryItem(repositoryId) {
        RepositorySelectorSteps.getRepositoryItem(repositoryId).realHover();
    }

    static getRepositoryFedxDeprecatedTag(repositoryId) {
        return RepositorySelectorSteps.getRepositoryItem(repositoryId).getByTestId('repository-selector-fedx-deprecated-tag');
    }

    static getRepositoryTooltip() {
        return cy.get('.onto-tooltip-box onto-repository-info');
    }

    static getRepositoryTooltipPart(name) {
        return RepositorySelectorSteps.getRepositoryTooltip().find(`[data-test="repository-info-${name}"]`);
    }
}
