import HomeSteps from '../../steps/home-steps';
import {MainMenuSteps} from '../../steps/main-menu-steps';

describe('Main menu item height', () => {

    beforeEach(() => {
        HomeSteps.visit();
        // The menu has items with a submenu and items without one
        MainMenuSteps.getMenuExplore().should('be.visible');
        MainMenuSteps.getMenuImport().should('be.visible');
    });

    it('should be the same for items with and without a submenu', () => {
        // Given I have opened the workbench
        // Then I expect all menu items to have the same height
        MainMenuSteps.verifyMenuItemsHaveSameHeight();
    });

    it('should be the same for items with and without a submenu in the collapsed menu', () => {
        // Given I have opened the workbench
        // When I collapse the menu
        MainMenuSteps.toggleMenu();
        MainMenuSteps.getCollapsedMenu().should('exist');
        // Then I expect all menu items to have the same height
        MainMenuSteps.verifyMenuItemsHaveSameHeight();
    });
});
