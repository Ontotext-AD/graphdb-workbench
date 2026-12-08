import {RepositorySteps} from '../../steps/repository-steps';
import {LocationSettingsSteps} from '../../steps/repositories/location-settings-steps';
import {RepositoriesStubs} from '../../stubs/repositories/repositories-stubs';

describe('Location statistics settings', () => {
    afterEach(() => {
        cy.setStatisticsEnabled(false);
    });

    it('should save the statistics setting', () => {
        // Given sending anonymous statistics is off
        cy.setStatisticsEnabled(false);
        RepositoriesStubs.spySetStatisticsEnabled();
        RepositorySteps.visit();

        // When I turn it on in the location settings and save
        RepositorySteps.openLocationSettings();
        LocationSettingsSteps.enableStatistics();
        LocationSettingsSteps.save();
        cy.wait('@setStatisticsEnabled');

        // Then the setting is on when I open the dialog again
        LocationSettingsSteps.getDialog().should('not.exist');
        RepositorySteps.openLocationSettings();
        LocationSettingsSteps.getStatisticsCheckbox().should('be.checked');
    });

    it('should tell when the active location does not support statistics', () => {
        // Given the active location does not support the statistics setting
        RepositoriesStubs.stubGetStatisticsEnabledNotFound();
        RepositorySteps.visit();

        // When I open the location settings
        RepositorySteps.openLocationSettings();
        cy.wait('@getStatisticsEnabled');

        // Then I see that the setting is not supported
        LocationSettingsSteps.getNotSupportedWarning().should('be.visible');
        LocationSettingsSteps.getStatisticsCheckbox().should('not.be.visible');
    });
});
