import {WorkbenchRoute} from './models/route/workbench-route';
import {documentationLinkResolve} from './services/route-data-resolver';
import {RepositoryPermissionType, ViewRestrictionCondition} from '@ontotext/workbench-api';
// PROTOTYPE (GDB-15995): separate restrictions view
import {RESTRICTION_VIEW_PATH, restrictedPageGuard} from './pages/restriction-view-prototype/restriction-view-prototype';

export const routes: WorkbenchRoute[] = [
  {
    path: 'sparql-new',
    data: {
      title: 'sparql_editor.title',
      helpInfo: 'sparql_editor.helpInfo',
      documentationUrl: 'sparql-queries.html',
      viewRestrictions: [ViewRestrictionCondition.IS_REPOSITORY_NOT_SELECTED],
    },
    resolve: {documentationLink: documentationLinkResolve},
    canActivate: [restrictedPageGuard],
    loadComponent: () => import('./pages/sparql-editor/sparql-editor-page.component').then(m => m.SparqlEditorPageComponent)
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login-page.component').then(m => m.LoginPageComponent)
  },
  {
    path: 'ux-test',
    loadComponent: () => import('./pages/ux-test/ux-test-page.component').then(m => m.UxTestPageComponent)
  },
  {
    path: 'graph-navigator',
    data: {
      title: 'graph_navigator.title',
      helpInfo: 'graph_navigator.helpInfo',
      viewRestrictions: [
        ViewRestrictionCondition.IS_REPOSITORY_NOT_SELECTED,
        ViewRestrictionCondition.IS_LICENSE_INVALID,
      ],
      requiredRepositoryPermission: RepositoryPermissionType.READ,
    },
    canActivate: [restrictedPageGuard],
    loadComponent: () => import('./pages/graph-navigator/graph-navigator-page.component').then(m => m.GraphNavigatorPageComponent)
  },
  {
    // PROTOTYPE (GDB-15995)
    path: RESTRICTION_VIEW_PATH,
    loadComponent: () => import('./pages/restriction-view-prototype/restriction-view-prototype-page.component').then(m => m.RestrictionViewPrototypePageComponent)
  },
  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found-page.component').then(m => m.NotFoundPageComponent)
  }
];
