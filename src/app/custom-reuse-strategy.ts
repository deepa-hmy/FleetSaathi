import { RouteReuseStrategy, DetachedRouteHandle, ActivatedRouteSnapshot } from '@angular/router';

export class CustomReuseStrategy implements RouteReuseStrategy {
  shouldDetach(route: ActivatedRouteSnapshot): boolean {
    return false; // don't cache any route
  }

  store(route: ActivatedRouteSnapshot, handle: DetachedRouteHandle | null): void {
    // nothing stored
  }

  shouldAttach(route: ActivatedRouteSnapshot): boolean {
    return false; // nothing to reattach
  }

  retrieve(route: ActivatedRouteSnapshot): DetachedRouteHandle | null {
    return null; // nothing to retrieve
  }

  shouldReuseRoute(future: ActivatedRouteSnapshot, curr: ActivatedRouteSnapshot): boolean {
    // ❌ prevent reuse if the route is the same (force destroy + recreate)
    if (future.routeConfig === curr.routeConfig && future.routeConfig?.path === 'vehicle-dashboard') {
      return false;
    }
    return future.routeConfig === curr.routeConfig;
  }
}
