import repoTemplate from '../fixtures/repo-template.json';

export const REPOSITORIES_URL = '/rest/repositories';
const AUTOCOMPLETE_URL = '/rest/autocomplete/';

const PRESET_REPO = 'ontotext.gdb.repository.selectedRepository';

Cypress.Commands.add('createRepository', (options = {}) => {
    cy.request({
        method: 'POST',
        url: REPOSITORIES_URL,
        body: Cypress._.defaultsDeep(options, repoTemplate),
        headers: {
            'Content-Type': 'application/json'
        }
    }).then((response) => {
        cy.waitUntil(() => response && response.status === 201); // 201 Created
        cy.log('Created repository with ID:', options.id);
    });
});

Cypress.Commands.add('deleteRepository', (id, secured = false) => {
    // unset the repository before delete to avoid missing repo errors
    unsetRepository();
    // Note: Going through /rest/repositories because it would not fail if the repo is missing
    const url = REPOSITORIES_URL + '/' + id;

    // Navigates to the home view => helps by cancelling any pending requests
    // if a test completes too fast and the tested view was about to load something
    // that needs the just deleted repo.
    cy.visit('/', {failOnStatusCode: false});
    let headers = {'Content-Type': 'application/json'};
    if (secured) {
        const authHeader = Cypress.env('adminToken');
        headers = {...headers,
            'Authorization': authHeader
        }
    }
    return cy.request({
            method: 'DELETE',
            url: url,
            headers,
        // Prevent Cypress from failing the test on non-2xx status codes
            failOnStatusCode: false
        }).then((response) => {
        cy.waitUntil(() => response);
    });
});

Cypress.Commands.add('presetRepository', (id, location = '') => {
    cy.setLocalStorage(PRESET_REPO, JSON.stringify({id: id, location}));
    cy.waitUntil(() =>
        cy.getLocalStorage(PRESET_REPO)
            .then((preset) => {
                const presetRepo = JSON.parse(preset);
                return presetRepo && presetRepo.id === id && presetRepo.location === location;
            }));
    cy.log('Pre-set repository:', id);
});

Cypress.Commands.add('setDefaultRepository', (repositoryId) => {
    return cy.request({
        method: 'POST',
        url: 'rest/locations/active/default-repository',
        body: {defaultRepository: repositoryId},
        headers: {'Content-Type': 'application/json'},
    });
});

Cypress.Commands.add('setStatisticsEnabled', (enabled) => {
    return cy.request({
        method: 'POST',
        url: 'rest/graphdb-settings/statistics',
        form: true,
        body: {enabled},
    });
});

Cypress.Commands.add('removeDefaultRepository', () => {
    return cy.request({
        method: 'POST',
        url: 'rest/locations/active/default-repository',
        body: {},
        headers: {'Content-Type': 'application/json'},
    });
});

Cypress.Commands.add('unsetRepository', () => {
    cy.removeLocalStorage(PRESET_REPO);
    cy.waitUntil(() =>
        cy.getLocalStorage(PRESET_REPO)
            .then((preset) => {
                return !preset;
            }));
});

/**
 * Speeds up any following requests
 */
Cypress.Commands.add('initializeRepository', (id) => {
    const url = REPOSITORIES_URL + '/' + id + '/size';
    cy.request('GET', url)
        .then((response) => {
            cy.waitUntil(() => response && response.status === 200);
        });
});

/**
 * Attaches a remote location through the REST API.
 *
 * @param {object} location - The location as the server takes it: uri, locationType, authType, username, password.
 */
Cypress.Commands.add('addRemoteLocation', (location) => {
    return cy.request({
        method: 'POST',
        url: '/rest/locations',
        body: location
    });
});

/**
 * A command for deleting remote locations by URI. It sends a DELETE request to the appropriate endpoint and waits until
 * the response is received.
 *
 * @param {string} uri - The URI of the remote location to be deleted.
 */
Cypress.Commands.add('deleteRemoteLocation', (uri) => {
    cy.request({
        method: 'DELETE',
        url: '/rest/locations?uri=' + encodeURIComponent(uri),
        headers: {
            'Content-Type': 'application/json'
        },
        failOnStatusCode: false
    }).then((response) => {
        cy.waitUntil(() => response);
    });
});

Cypress.Commands.add('enableAutocomplete', (repositoryId) => {
    toggleAutocomplete(repositoryId, true);
});

Cypress.Commands.add('disableAutocomplete', (repositoryId) => {
    toggleAutocomplete(repositoryId, false);
});

Cypress.Commands.add('getNamespaces', (id) => {
    return cy.request({
        method: 'GET',
        url: `repositories/${id}/namespaces`,
        headers: {
            'Accept': 'application/json'
        }
    });
});

Cypress.Commands.add('unsetRepository', () => unsetRepository())

const toggleAutocomplete = (repositoryId, enable) => {
    cy.request({
        method: 'POST',
        url: `${AUTOCOMPLETE_URL}enabled?enabled=${enable}`,
        headers: {
            'X-GraphDB-Repository': repositoryId
        }
    }).then((response) => {
        cy.waitUntil(() => response && response.body === `Autocomplete was ${enable ? 'enabled' : 'disabled'}`);
    });
    waitAutocomplete(repositoryId);
};

const waitAutocomplete = function (repositoryId) {
    cy.waitUntil(() =>
        cy.request({
            method: 'GET',
            url: AUTOCOMPLETE_URL + 'status',
            headers: {
                'X-GraphDB-Repository': repositoryId
            }
        }).then((response) => response.status === 200 && (response.body === 'READY' || response.body === 'NONE')));
};

const unsetRepository = () => {
    cy.removeLocalStorage(PRESET_REPO);
    cy.log('Unset repository');
}
