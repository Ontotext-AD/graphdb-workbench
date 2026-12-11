import {PluginsSteps} from "../../../steps/setup/plugins-steps";

describe('Plugins list layout', () => {
    let repositoryId;

    beforeEach(() => {
        repositoryId = 'plugins-layout-' + Date.now();
        cy.createRepository({id: repositoryId});
        cy.presetRepository(repositoryId);
    });

    afterEach(() => {
        cy.deleteRepository(repositoryId);
    });

    it('Should fill the full width of the list below 860px', () => {
        // Given, I use a narrow viewport
        cy.viewport(800, 900);
        // When, I visit the Plugins page
        PluginsSteps.visit();
        PluginsSteps.waitUntilPluginsPageIsLoaded();
        // Then, every row is as wide as the list
        PluginsSteps.getPluginsList().invoke('innerWidth').then(listWidth => {
            PluginsSteps.getPluginRows().each($row => {
                expect($row.outerWidth()).to.equal(listWidth);
            });
        });
    });

    it('Should keep rows 625px wide at 860px and above', () => {
        // Given, I use a wide viewport
        cy.viewport(1280, 900);
        // When, I visit the Plugins page
        PluginsSteps.visit();
        PluginsSteps.waitUntilPluginsPageIsLoaded();
        // Then, every row is 625px wide
        PluginsSteps.getPluginRows().each($row => {
            expect($row.css('width')).to.equal('625px');
        });
    });

    it('Should show transparent rows in the light theme', () => {
        // Given, the light theme is selected
        PluginsSteps.visitWithTheme('light');
        PluginsSteps.waitUntilPluginsPageIsLoaded();
        // Then, the rows show the page background
        PluginsSteps.getPluginRows().first().should('have.css', 'background-color', 'rgba(0, 0, 0, 0)');
    });

    it('Should show striped rows in the dark theme', () => {
        // Given, the dark theme is selected
        PluginsSteps.visitWithTheme('dark');
        PluginsSteps.waitUntilPluginsPageIsLoaded();
        // Then, the rows have a background of their own
        PluginsSteps.getPluginRows().first().should('not.have.css', 'background-color', 'rgba(0, 0, 0, 0)');
    });

    it('Should not stripe rows with JavaScript', () => {
        // Given, I visit the Plugins page
        PluginsSteps.visit();
        PluginsSteps.waitUntilPluginsPageIsLoaded();
        // Then, no row carries the class the old table striping used
        PluginsSteps.getPluginRows().should('have.length.greaterThan', 0);
        PluginsSteps.getPluginRows().should('not.have.class', 'grey-row');
    });
});
