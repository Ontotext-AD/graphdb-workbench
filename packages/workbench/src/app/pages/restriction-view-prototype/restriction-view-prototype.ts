// PROTOTYPE (GDB-15995), throwaway: a restricted page sends the user to a separate restrictions view.
// Made to show the behaviour to the designer. Do not merge.
import {inject} from '@angular/core';
import {CanActivateFn, Data, Router} from '@angular/router';
import {RepositoryContextService, service, ViewRestriction} from '@ontotext/workbench-api';
import {RestrictionResolverService} from '../../services/page-restrictions/restriction-resolver.service';
import {WorkbenchRouteData} from '../../models/route/workbench-route';

/** The path of the restrictions view. */
export const RESTRICTION_VIEW_PATH = 'page-restricted';

/** The query param of the restrictions view with the URL of the restricted page. */
export const FROM_QUERY_PARAM = 'from';

/**
 * Builds the view restriction declared by the route data.
 */
export function toViewRestriction(data?: Data): ViewRestriction {
  return new ViewRestriction(
    data?.['viewRestrictions'] ?? [],
    data?.['allowedRepositoryTypes'] ?? [],
    data?.['requiredRepositoryPermission']
  );
}

/**
 * Whether the route declares any restriction.
 */
export function hasRestrictions(data?: Data): boolean {
  const viewRestriction = toViewRestriction(data);
  return viewRestriction.restrictions.length > 0
    || viewRestriction.allowedRepositoryTypes.length > 0
    || !!viewRestriction.requiredRepositoryPermission;
}

/**
 * Whether the route is restricted now. Uses the same resolver as the restriction messages, so the guard and the
 * restrictions view agree.
 */
export function isRouteRestricted(data: Data | undefined, resolver: RestrictionResolverService): boolean {
  if (!hasRestrictions(data)) {
    return false;
  }
  const context = {
    selectedRepository: service(RepositoryContextService).getSelectedRepository(),
    viewRestriction: toViewRestriction(data),
    pageTitle: data?.['title'] ?? ''
  };
  return resolver.resolve(context).length > 0 || resolver.isRepositoryPickerRequired(context);
}

/**
 * Builds the URL of the restrictions view for the restricted page at `url`.
 */
export function restrictionViewUrl(router: Router, url: string) {
  return router.createUrlTree(['/', RESTRICTION_VIEW_PATH], {queryParams: {[FROM_QUERY_PARAM]: url}});
}

/**
 * Sends the user to the restrictions view when the page is restricted on opening.
 */
export const restrictedPageGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  if (!isRouteRestricted(route.data, inject(RestrictionResolverService))) {
    return true;
  }
  return restrictionViewUrl(router, state.url);
};

/**
 * Returns the route data of the page at `url`, e.g. of the restricted page the restrictions view is for.
 */
export function getRouteDataForUrl(router: Router, url: string | null | undefined): WorkbenchRouteData | undefined {
  if (!url) {
    return undefined;
  }
  const path = router.parseUrl(url).root.children['primary']?.segments[0]?.path;
  return router.config.find((route) => route.path === path)?.data as WorkbenchRouteData | undefined;
}
