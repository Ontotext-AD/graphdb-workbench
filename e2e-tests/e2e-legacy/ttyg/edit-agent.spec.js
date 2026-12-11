import {RepositoriesStubs} from "../../stubs/repositories/repositories-stubs";
import {TTYGViewSteps} from "../../steps/ttyg/ttyg-view-steps";
import {TTYGStubs} from "../../stubs/ttyg/ttyg-stubs";
import {TtygAgentSettingsModalSteps} from "../../steps/ttyg/ttyg-agent-settings-modal.steps";
import {ToasterSteps} from "../../steps/toaster-steps";
import {AutocompleteStubs} from "../../stubs/autocomplete/autocomplete-stubs";
import {ModalDialogSteps} from "../../steps/modal-dialog-steps";

describe('TTYG edit an agent', () => {
    const repositoryId = 'starwars';

    beforeEach(() => {
        RepositoriesStubs.stubRepositories(0, '/repositories/get-ttyg-repositories.json');
        RepositoriesStubs.stubBaseEndpoints(repositoryId);
        RepositoriesStubs.stubRepositoryModel(repositoryId);
        cy.presetRepository(repositoryId);
        TTYGStubs.stubAgentDefaultsGet();
    });

    it(' should be able to edit an agent.', () => {
        TTYGStubs.stubChatsListGet();
        TTYGStubs.stubAgentListGet();
        TTYGStubs.stubChatGet();
        // Given I have opened the ttyg page
        TTYGViewSteps.visit();
        cy.wait('@get-chat-list');
        cy.wait('@get-agent-list');
        cy.wait('@get-chat');
        // When I select an agent that don't have activated additional extraction method
        TTYGViewSteps.openAgentSettingsModalForAgent(0);

        // Then I expect that the iri discovery checkbox is not checked
        TtygAgentSettingsModalSteps.getIriDiscoverySearchCheckbox().should('not.be.checked');

        // When I check the iri discovery checkbox
        TtygAgentSettingsModalSteps.checkIriDiscoverySearchCheckbox();

        // and save the agent.
        TTYGStubs.stubAgentEdit();
        TtygAgentSettingsModalSteps.saveAgent();
        cy.wait('@edit-agent').then((interception) => {
            expect(interception.request.body.additionalExtractionMethods[0].method).to.equal('iri_discovery_search');
        });
        // Then I expect the agent to be saved
        ToasterSteps.verifySuccess('The agent \'agent-1\' was saved successfully.');
    });

    it('should preserve the temperature and topP values of the edited agent', () => {
        TTYGStubs.stubChatsListGet();
        TTYGStubs.stubAgentListGet();
        TTYGStubs.stubChatGet();
        // GIVEN: I have opened the ttyg page
        TTYGViewSteps.visit();
        cy.wait('@get-chat-list');
        cy.wait('@get-agent-list');
        cy.wait('@get-chat');

        // WHEN: I open the settings of an agent whose temperature and topP differ from the default values
        TTYGViewSteps.openAgentSettingsModalForAgent(0);

        // THEN: I expect the values of the agent to be loaded instead of the default ones
        TtygAgentSettingsModalSteps.getTemperatureSliderField().should('have.value', '0');
        TtygAgentSettingsModalSteps.getTopPField().should('have.value', '0');

        // WHEN: I disable the temperature setting
        TtygAgentSettingsModalSteps.toggleTemperature();
        // THEN: I expect the temperature controls to be disabled
        TtygAgentSettingsModalSteps.getTemperatureField().should('be.disabled');
        TtygAgentSettingsModalSteps.getTemperatureSliderField().should('be.disabled');

        // WHEN: I enable the temperature setting again
        TtygAgentSettingsModalSteps.toggleTemperature();
        // THEN: I expect the temperature value of the agent to be restored instead of the default one
        TtygAgentSettingsModalSteps.getTemperatureSliderField().should('have.value', '0');

        // WHEN: I disable the topP setting
        TtygAgentSettingsModalSteps.toggleTop();
        // THEN: I expect the topP control to be disabled
        TtygAgentSettingsModalSteps.getTopPField().should('be.disabled');

        // WHEN: I enable the topP setting again
        TtygAgentSettingsModalSteps.toggleTop();
        // THEN: I expect the topP value of the agent to be restored instead of the default one
        TtygAgentSettingsModalSteps.getTopPField().should('have.value', '0');

        // WHEN: I save the agent
        TTYGStubs.stubAgentEdit();
        TtygAgentSettingsModalSteps.saveAgent();
        // THEN: I expect the values of the agent to be sent instead of the default ones
        cy.wait('@edit-agent').then((interception) => {
            expect(interception.request.body.temperature).to.equal(0);
            expect(interception.request.body.topP).to.equal(0);
        });
        ToasterSteps.verifySuccess('The agent \'agent-1\' was saved successfully.');
    });

    it('should not be able to edit an agent if an extraction method is selected but the precondition has failed', () => {
        TTYGStubs.stubChatsListGet();
        TTYGStubs.stubAgentListGet();
        TTYGStubs.stubChatGet();
        RepositoriesStubs.stubFtsSearchDisabled(repositoryId);
        // GIVEN: I have opened the TTYG page
        TTYGViewSteps.visit();
        cy.wait('@get-chat-list');
        cy.wait('@get-agent-list');
        cy.wait('@get-chat');
        // WHEN: I try to edit an agent that has the FTS extraction method enabled, but FTS is disabled in the repository
        TTYGViewSteps.openAgentSettingsModalForAgent(0);

        // THEN: The Save Agent button should be disabled
        TtygAgentSettingsModalSteps.getSaveAgentButton().should('be.disabled');
        // AND: The panel of the FTS extraction method should be expanded, so that the reason is visible
        TtygAgentSettingsModalSteps.getFtsDisabledHelp().should('be.visible');

        // WHEN: I try to collapse the panel of the FTS extraction method
        TtygAgentSettingsModalSteps.toggleFTSExtractionMethodPanel();
        // THEN: The panel should remain expanded, because the precondition error is not resolved yet
        TtygAgentSettingsModalSteps.getFtsDisabledHelp().should('be.visible');
        TtygAgentSettingsModalSteps.getSaveAgentButton().should('be.disabled');
    });

    it('should be able to edit Autocomplete extraction method option', () => {
        TTYGStubs.stubAgentListGet('/ttyg/agent/get-agent-list-autocomplete-query.json');
        // Given I have opened the ttyg page
        TTYGViewSteps.visit();
        cy.wait('@get-agent-list');
        // When I select an agent that don't have activated additional extraction method
        TTYGViewSteps.openAgentSettingsModalForAgent(0);

        // Then I expect that the autocomplete iri discovery checkbox is not checked
        TtygAgentSettingsModalSteps.getAutocompleteSearchCheckbox().should('not.be.checked');

        // When I check the autocomplete iri discovery checkbox
        TtygAgentSettingsModalSteps.checkAutocompleteSearchCheckbox();

        // Then I can set a value for the max results
        TtygAgentSettingsModalSteps.setAutocompleteMaxResults(2);

        // When I save the agent
        TTYGStubs.stubAgentEdit();
        TtygAgentSettingsModalSteps.saveAgent();
        cy.wait('@edit-agent').then((interception) => {
            const additionalMethod = interception.request.body.additionalExtractionMethods[0];
            expect(additionalMethod).to.not.be.undefined;
            expect(additionalMethod.method).to.equal('autocomplete_iri_discovery_search');
            expect(additionalMethod.limit).to.equal(2);
        });
        // Then I expect the agent to be saved
        ToasterSteps.verifySuccess('The agent \'Test autocomplete extraction agent\' was saved successfully.');
        TTYGViewSteps.editCurrentAgent();
        TtygAgentSettingsModalSteps.toggleAutocompleteSearchPanel();

        // When: I select a repository with disabled autocomplete
        AutocompleteStubs.stubAutocompleteEnabled(false);
        TtygAgentSettingsModalSteps.selectRepository('biomarkers');
        // Then: I expect to see a disabled message
        TtygAgentSettingsModalSteps.getAutocompleteDisabledMessage().should('be.visible');

        // When: I click on the link to enable autocomplete
        TtygAgentSettingsModalSteps.clickOnEnableFTSSearch();
        // Then: I expect a confirmation dialog displayed.
        ModalDialogSteps.getDialogBody().contains('If you proceed with enabling the autocomplete index, GraphDB will open in a new tab and switch to the biomarkers repository.');

        // When: I don't confirm the dialog
        ModalDialogSteps.cancelDialogWithBody('If you proceed with enabling the autocomplete index, GraphDB will open in a new tab and switch to the biomarkers repository.');
        // Then: I expect the dialog be disappeared and the disabled message still visible
        TtygAgentSettingsModalSteps.getAutocompleteDisabledMessage().should('be.visible');
    });

    it('should allow copy of External integration configuration', () => {
        TTYGStubs.stubAgentListGet('/ttyg/agent/get-agent-list-autocomplete-query.json');
        TTYGStubs.getExternalUrl();
        // Given I have opened the ttyg page
        TTYGViewSteps.visit();
        cy.wait('@get-agent-list');
        // When I select an agent
        TTYGViewSteps.openAgentSettingsModalForAgent(0);

        // Then I should see the External integration configuration button
        TtygAgentSettingsModalSteps.getExtIntegrationConfigBtn().should('be.visible');
        // When I click the button
        TtygAgentSettingsModalSteps.openExtIntegrationConfig();
        cy.wait('@external-url');
        // The url dialog should open
        TtygAgentSettingsModalSteps.getExternalIntegrationModal().should('be.visible');
        // The dialog should have all the fields
        TtygAgentSettingsModalSteps.getAgentUrlField().invoke('val')
            .then((val) => {
                expect(val).to.equal('asst_G8EtHyT8kAGeDmCa3Nh6y74v');
            });

        TtygAgentSettingsModalSteps.getMethodUrlField().invoke('val')
            .then((val) => {
                expect(val).to.equal('http://user-pc:7200/rest/llm/tool/ttyg/asst_G8EtHyT8kAGeDmCa3Nh6y74v');
            });

        TtygAgentSettingsModalSteps.getDifyUrlField().invoke('val')
            .then((val) => {
                expect(val).to.equal('http://user-pc:7200/rest/llm/ttyg/asst_G8EtHyT8kAGeDmCa3Nh6y74v/dify');
            });
    });

    it('should show Context size if not openai-assistants API', () => {
        // Open TTYG page and select first agent
        TTYGStubs.stubForApiType('default');
        TTYGViewSteps.visit();
        cy.wait('@get-agent-list');
        TTYGViewSteps.openAgentSettingsModalForAgent(0);

        // Then I should see the Context size field
        TtygAgentSettingsModalSteps.getContextSizeField().should('be.visible');
        // When I clear the value
        TtygAgentSettingsModalSteps.clearContextSize();
        // And click another field
        TtygAgentSettingsModalSteps.clickLLMModelField();
        // Then the error for required should appear
        TtygAgentSettingsModalSteps.getContextSizeError().should('be.visible');
        // When I type a value
        TtygAgentSettingsModalSteps.enterContextSize('120000');
        // Then the error disappears
        TtygAgentSettingsModalSteps.getContextSizeError().should('not.exist');
        // I should be allowed to reset the value of the Context size
        TtygAgentSettingsModalSteps.resetContextSizeValue();
    });

    it('should NOT show Context size if openai-assistants API', () => {
        // Open TTYG page and select first agent
        TTYGStubs.stubForApiType('assistants');
        TTYGViewSteps.visit();
        cy.wait('@get-agent-list');
        TTYGViewSteps.openAgentSettingsModalForAgent(0);
        // Then I should see the Context size field
        TtygAgentSettingsModalSteps.getContextSizeField().should('not.exist');
    });

    it('should show the agent name as typed in the agent saved toast', () => {
        const agentName = 'R&D <b>Sales</b>';
        TTYGStubs.stubChatsListGet();
        TTYGStubs.stubAgentListGet();
        TTYGStubs.stubChatGet();
        // GIVEN: I have opened the TTYG page
        TTYGViewSteps.visit();
        cy.wait('@get-chat-list');
        cy.wait('@get-agent-list');
        cy.wait('@get-chat');
        // WHEN: I rename an agent to a name with HTML-special characters and save it
        TTYGViewSteps.openAgentSettingsModalForAgent(0);
        TtygAgentSettingsModalSteps.clearAgentName();
        TtygAgentSettingsModalSteps.typeAgentName(agentName);
        TTYGStubs.stubAgentEdit();
        TtygAgentSettingsModalSteps.saveAgent();
        // THEN: The name is sent as typed
        cy.wait('@edit-agent').then((interception) => {
            expect(interception.request.body.name).to.equal(agentName);
        });
        // AND: The toast shows the name exactly as typed, without HTML entities or rendered markup
        ToasterSteps.verifySuccess(`The agent '${agentName}' was saved successfully.`);
        ToasterSteps.getToasterMessage().find('b').should('not.exist');
    });

    it('should show the agent name as typed in the external integration modal label', () => {
        const agentName = 'R&D <b>Sales</b>';
        TTYGStubs.stubAgentListGet('/ttyg/agent/get-agent-list-autocomplete-query.json');
        TTYGStubs.getExternalUrl();
        // GIVEN: I have opened the TTYG page
        TTYGViewSteps.visit();
        cy.wait('@get-agent-list');
        // WHEN: I type an agent name with HTML-special characters and open the external integration configuration
        TTYGViewSteps.openAgentSettingsModalForAgent(0);
        TtygAgentSettingsModalSteps.clearAgentName();
        TtygAgentSettingsModalSteps.typeAgentName(agentName);
        TtygAgentSettingsModalSteps.openExtIntegrationConfig();
        cy.wait('@external-url');
        // THEN: The label shows the agent name exactly as typed, without HTML entities or rendered markup
        TtygAgentSettingsModalSteps.getExternalIntegrationModal()
            .find('h6.modal-title')
            .should('contain.text', `Access ${agentName} query methods via OpenAPI endpoints`);
        TtygAgentSettingsModalSteps.getExternalIntegrationModal()
            .find('h6.modal-title b')
            .should('not.exist');
    });
});
