import {RepositoryPermissionType} from '@ontotext/workbench-api';
import {routes} from './app.routes';

describe('app routes', () => {
  it('should require read access to the selected repository for the Graph Navigator', () => {
    // GIVEN: The workbench routes

    // WHEN: Looking up the Graph Navigator route
    const graphNavigatorRoute = routes.find((route) => route.path === 'graph-navigator');

    // THEN: The route should require read access, so a user without it sees the restriction instead of the diagram
    expect(graphNavigatorRoute?.data?.requiredRepositoryPermission).toBe(RepositoryPermissionType.READ);
  });
});
