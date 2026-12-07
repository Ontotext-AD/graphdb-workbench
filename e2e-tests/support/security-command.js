Cypress.Commands.add('switchOnSecurity', () => {
    return cy.request({
        method: 'POST',
        url: `/rest/security`,
        body: 'true',
        headers: {
            'Content-Type': 'application/json'
        },
        // Prevent Cypress from failing the test on non-2xx status codes
        failOnStatusCode: false
    });
});

Cypress.Commands.add('loginAsAdmin', () => {
    return cy.request({
        method: 'POST',
        url: '/rest/login',
        body: {
            username: 'admin',
            password: 'root',
        },
        headers: {
            'Content-Type': 'application/json',
        },
        failOnStatusCode: true,
    }).then((response) => {
        const authHeader = response.headers['authorization'];
        Cypress.env('adminToken', authHeader);
    });
});

Cypress.Commands.add('loginAs', (username, password) => {
    return cy.request({
        method: 'POST',
        url: '/rest/login',
        body: {
            username,
            password,
        },
        headers: {
            'Content-Type': 'application/json',
        },
        failOnStatusCode: true,
    }).then((response) => {
        const authHeader = response.headers['authorization'];
        const token = Array.isArray(authHeader)
            ? authHeader[0]
            : authHeader;
        cy.window().then((win) => {
            win.localStorage.setItem('ontotext.gdb.auth.jwt', token);
            win.localStorage.setItem('ontotext.gdb.auth.authenticated', 'true');
        });
    });
});

Cypress.Commands.add('switchOffSecurity', (secured = false) => {
    let headers = {'Content-Type': 'application/json'};
    if (secured) {
        const authHeader = Cypress.env('adminToken');
        headers = {...headers,
            'Authorization': authHeader
        }
    }
    return cy.request({
        method: 'POST',
        url: '/rest/security',
        body: 'false',
        headers,
        failOnStatusCode: true,
    });
});

Cypress.Commands.add('switchOffFreeAccess', (secured = false) => {
    let headers = {'Content-Type': 'application/json'};
    if (secured) {
        const authHeader = Cypress.env('adminToken');
        headers = {...headers,
            'Authorization': authHeader
        }
    }
    return cy.request({
        method: 'POST',
        url: '/rest/security/free-access',
        body: {
            'enabled': false
        },
        headers,
        failOnStatusCode: true,
    });
});

/**
 * Switches free access on.
 *
 * @param {boolean} secured Whether to send the admin token, when security is on.
 * @param {string[]} [authorities] The rights of the free access user, e.g. ['READ_REPO_repo1', 'WRITE_REPO_repo1'].
 * Left out of the request when not given.
 */
Cypress.Commands.add('switchOnFreeAccess', (secured = false, authorities) => {
    let headers = {'Content-Type': 'application/json'};
    if (secured) {
        const authHeader = Cypress.env('adminToken');
        headers = {...headers,
            'Authorization': authHeader
        }
    }
    return cy.request({
        method: 'POST',
        url: '/rest/security/free-access',
        body: {
            'enabled': true,
            authorities
        },
        headers,
        failOnStatusCode: false,
    });
});
