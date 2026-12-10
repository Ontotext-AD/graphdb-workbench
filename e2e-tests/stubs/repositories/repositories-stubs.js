import {Stubs} from '../stubs';
import {REPOSITORIES_URL} from '../../support/repository-commands';
import {GlobalOperationsStatusesStub} from '../global-operations-statuses-stub.js';
import repoTemplate from "../../fixtures/repo-template.json";

/**
 * Returns the pattern that matches the request for the size of a repository, on any host and with any query.
 *
 * @param {string} repositoryId The id of the repository.
 * @return {string} The pattern.
 */
const getRepositorySizeUrl = (repositoryId) => `**${REPOSITORIES_URL}/${repositoryId}/size*`;

export class RepositoriesStubs extends Stubs {
    static stubRepositories(withDelay = 0, fixture = '/repositories/get-repositories.json') {
        RepositoriesStubs.stubGetQueryResponse('/rest/repositories/all', fixture, 'get-all-repositories', withDelay);
    }

    static stubFreeAccess(withDelay = 0, fixture = '/repositories/free-access.json') {
        RepositoriesStubs.stubGetQueryResponse('/rest/security/free-access', fixture, 'free-access', withDelay);
    }

    static spyGetRepositories() {
        cy.intercept('GET', '/rest/repositories/all').as('getRepositories');
    }

    static spyGetActiveLocations() {
        cy.intercept('GET', '/rest/locations/active').as('getActiveLocations');
    }

    static spyGetRepository(id) {
        cy.intercept(`GET`, `${REPOSITORIES_URL}/${id}?location=`).as('getRepository');
    }

    /**
     * Spies on the request for the size of a repository, without changing its response.
     *
     * @param {string} repositoryId The id of the repository.
     * @param {string} alias The alias of the request, to wait for it with <code>cy.wait('@alias')</code>.
     */
    static spyGetRepositorySize(repositoryId, alias = 'getRepositorySize') {
        cy.intercept('GET', getRepositorySizeUrl(repositoryId)).as(alias);
    }

    /**
     * Records the requests for the size of a repository in a spy, without changing their response. Use it to check
     * that the size was not requested: <code>cy.get('@alias').should('not.have.been.called')</code>.
     *
     * @param {string} repositoryId The id of the repository.
     * @param {string} alias The alias of the spy.
     */
    static spyGetRepositorySizeCalls(repositoryId, alias = 'getRepositorySizeCalls') {
        cy.intercept('GET', getRepositorySizeUrl(repositoryId), cy.spy().as(alias));
    }

    /**
     * Makes the request for the size of a repository fail with a server error.
     *
     * @param {string} repositoryId The id of the repository.
     * @param {string} alias The alias of the request, to wait for it with <code>cy.wait('@alias')</code>.
     */
    static stubGetRepositorySizeError(repositoryId, alias = 'getRepositorySizeError') {
        cy.intercept('GET', getRepositorySizeUrl(repositoryId),
            {statusCode: 500, body: 'Internal Server Error'}).as(alias);
    }

    static stubLocations(withDelay = 0) {
        RepositoriesStubs.stubQueryResponse('/rest/locations', '/repositories/get-locations.json', 'get-locations', withDelay);
    }

    /**
     * Answers the request for the locations with two GraphDB locations, the local one and a remote one.
     *
     * @param {number} withDelay The delay of the response in milliseconds.
     */
    static stubTwoGraphDBLocations(withDelay = 0) {
        RepositoriesStubs.stubGetQueryResponse('/rest/locations', '/repositories/get-two-graphdb-locations.json', 'getTwoGraphDBLocations', withDelay);
    }

    static spyCreateLocation() {
        cy.intercept('POST', '/rest/locations').as('createLocation');
    }

    static spyEditLocation() {
        cy.intercept('PUT', '/rest/locations').as('editLocation');
    }

    static spyDeleteLocation() {
        cy.intercept('DELETE', '/rest/locations?**').as('deleteLocation');
    }

    /**
     * Spies on the request that sets or removes the default repository, as `setDefaultRepository`.
     */
    static spySetDefaultRepository() {
        cy.intercept('POST', '/rest/locations/active/default-repository').as('setDefaultRepository');
    }

    /**
     * Spies on the request that saves the statistics setting, as `setStatisticsEnabled`.
     */
    static spySetStatisticsEnabled() {
        cy.intercept('POST', '/rest/graphdb-settings/statistics').as('setStatisticsEnabled');
    }

    /**
     * Answers the statistics setting request with 404, as a location whose version doesn't support it.
     */
    static stubGetStatisticsEnabledNotFound() {
        cy.intercept('GET', '/rest/graphdb-settings/statistics', {statusCode: 404}).as('getStatisticsEnabled');
    }

    static stubEditOntopResponse(repositoryId) {
        this.interceptRepository(repositoryId, 200);
    }

    static stubGetRepositoryConfig(repositoryId, fixture = '/repositories/get-repository-config.json') {
        RepositoriesStubs.stubQueryResponse(`/rest/repositories/${repositoryId}`, fixture, 'get-repository-config');
    }

    static getFixtureParams() {
        return {
            propertiesFile: {
                name: 'propertiesFile',
                label: 'JDBC properties file',
                value: 'repositories/ontop/ontop_jdbc.properties',
            },
            lensesFile: {
                name: 'lensesFile',
                label: 'Lenses file',
                value: '',
            },
            isShacl: {
                name: 'isShacl',
                label: 'Enable SHACL validation',
                value: 'false',
            },
            owlFile: {
                name: 'owlFile',
                label: 'Ontology file',
                value: '',
            },
            member: {
                name: 'member',
                label: 'FedX repo members',
                value: [],
            },
            constraintFile: {
                name: 'constraintFile',
                label: 'Constraint file',
                value: '',
            },
            obdaFile: {
                name: 'obdaFile',
                label: 'OBDA or R2RML file',
                value: 'repositories/ontop/university-complete.obda',
            },
            dbMetadataFile: {
                name: 'dbMetadataFile',
                label: 'DB metadata file',
                value: '',
            },
        };
    }

    static interceptRepository(id, statusCode, extraParams = {}) {
        cy.intercept(`${REPOSITORIES_URL}/${id}?location=`, {
            statusCode,
            body: {
                id: id,
                title: '',
                type: 'ontop',
                sesameType: 'graphdb:OntopRepository',
                location: '',
                hostName: 'localhost',
                params: {...this.getFixtureParams(), ...extraParams},
            },
        });
    }

    static stubRepoCreationEndpoints(repositoryId) {
        cy.intercept(REPOSITORIES_URL + '/all', {
            statusCode: 200,
            body: {
                '': [
                    {
                        id: repositoryId,
                        title: '',
                        uri: 'http://address:5423/repositories/ontop',
                        externalUrl: 'http://address:5423/repositories/ontop',
                        local: true,
                        type: 'ontop',
                        sesameType: 'graphdb:OntopRepository',
                        location: '',
                        readable: true,
                        writable: true,
                        unsupported: false,
                        state: 'ACTIVE',
                    },
                ],
            },
        }).as('getMockRepositories');

        cy.intercept(`${REPOSITORIES_URL}/${repositoryId}/restart?location=*`, {
            statusCode: 200,
            body: {},
        }).as('restartRepository');

        RepositoriesStubs.stubBaseEndpoints(repositoryId, [{
            prefix: {
                type: 'literal',
                value: 'agg',
            },
            namespace: {
                type: 'literal',
                value: 'http://jena.apache.org/ARQ/function/aggregate#',
            },
        }]);
    }

    static stubSaveOntopResponse(repositoryId) {
        cy.intercept(`${REPOSITORIES_URL}/ontop/jdbc-properties?driverType=*`, {
            statusCode: 200,
            body: {
                id: repositoryId,
                title: '',
                type: 'ontop',
                sesameType: 'graphdb:OntopRepository',
                location: '',
                hostName: 'localhost',
                driverClass: 'postgresql',
                params: this.getFixtureParams(),
            },
        }).as('saveChanges');

        cy.intercept(`/rest/repositories/${repositoryId}`, {statusCode: 200});
    }

    static stubOntopRepository(repositoryId) {
        const alRepositoryResponse = {
            '': [{
                'id': repositoryId,
                'title': '',
                'uri': `http://b:9000/repositories/${repositoryId}`,
                'externalUrl': `http://b:9000/repositories/${repositoryId}`,
                'local': true,
                'type': 'ontop',
                'sesameType': 'graphdb:OntopRepository',
                'location': '',
                'readable': true,
                'writable': true,
                'unsupported': false,
                'state': 'RUNNING',
            }],
        };

        cy.intercept('GET', '/rest/repositories/all', {
            statusCode: 200,
            body: alRepositoryResponse,
        }).as('all-repositories');
    }

    /**
     * @param {string} repositoryId
     * @param {[]}namespaces - An instance of array object have to be:
     *         {
     *             "prefix" : {
     *                 "type" : "literal",
     *                 "value" : "agg"
     *             },
     *             "namespace" : {
     *                 "type" : "literal",
     *                 "value" : "http://jena.apache.org/ARQ/function/aggregate#"
     *             }
     *         }
     */
    static stubNameSpaces(repositoryId, namespaces = []) {
        const namespacesResponse = {
            'head': {
                'vars': [
                    'prefix',
                    'namespace',
                ],
            },
            'results': {
                'bindings': namespaces,
            },
        };
        cy.intercept('GET', `/repositories/${repositoryId}/namespaces`, {
            statusCode: 200,
            body: namespacesResponse,
        }).as('namespaces-response');
    }

    static stubAutocomplete() {
        cy.intercept(`/rest/autocomplete/enabled`, {
            statusCode: 200,
            body: {},
        });
    }

    static stubBaseEndpoints(repositoryId, namespaces) {
        RepositoriesStubs.stubNameSpaces(repositoryId, namespaces);
        RepositoriesStubs.stubAutocomplete();
        GlobalOperationsStatusesStub.stubNoOperationsResponse('starwars');
    }

    static stubRepositoryModel(repositoryId, options = {}) {
        const body = Cypress._.defaultsDeep(
            { id: repositoryId, ...options },
            repoTemplate
        );
        cy.intercept('GET', `/rest/repositories/${repositoryId}`, {
            statusCode: 200,
            body
        }).as('repository-model');
    }

    static stubFtsSearchDisabled(repositoryId) {
        RepositoriesStubs.stubRepositoryModel(repositoryId, {
            params: {
                enableFtsIndex: {
                    value: 'false'
                }
            }
        });
    }

    static spyGetJDBCProperties() {
        cy.intercept('GET', '/rest/repositories/ontop/jdbc-properties?**').as('getJDBCProperties');
    }
}
