import {Route, RouteDefinition} from '../models/models';

export function getWorkbenchRoutes(): Route[] {
  const routeDefinitions: RouteDefinition[] = [
    {
      path: 'login',
      default: false,
    },
    {
      path: 'new-view',
      default: false,
    },
    {
      path: 'sparql-new',
      default: false,
    },
    {
      path: 'graph-navigator',
      default: false,
    },
    {
      // PROTOTYPE (GDB-15995): separate restrictions view
      path: 'page-restricted',
      default: false,
    },
    {
      default: true,
    },
  ];

  return routeDefinitions.map((r) => ({
    type: 'route',
    ...(r.path && { path: r.path }),
    routes: [{type: 'application', name: '@ontotext/workbench'}],
    default: r.default,
  }));
}
