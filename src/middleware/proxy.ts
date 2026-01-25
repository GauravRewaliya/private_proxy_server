/**
 * Proxy Middleware
 * Extracts proxy key from Authorization header and matches to provider routes
 * Loads variables from environment and applies route rules
 *
 * SCOPE:
 * ✅ IMPLEMENTED:
 *   - Extract proxy key from Authorization header
 *   - Match route to provider config
 *   - Load global variables from environment
 *
 * ⏳ TODO (Future):
 *   - Request rate limiting per provider
 *   - Request logging/audit trail
 */

import type { RequestState } from '../types/index';
import { loadVariables, type GlobalVariables } from '../config/variables';
import { getProviderConfig, type ProviderConfig } from '../config/providers';
import { matchRoute, extractPathParams } from '../config/rules';

/**
 * Extract proxy key from Authorization or x-api-key header
 * Authorization format: "Bearer px_xxx" or just the proxy key
 * x-api-key format: "px_xxx" (direct proxy key)
 */
function extractProxyKey(req: Request): string | null {
  // Try Authorization header first
  const authHeader = req.headers.get('authorization');
  if (authHeader) {
    // Try "Bearer px_xxx" format
    const bearerMatch = authHeader.match(/Bearer\s+(px_\w+)/);
    if (bearerMatch) return bearerMatch[1];

    // Try direct format
    if (authHeader.startsWith('px_')) return authHeader;
  }

  // Try x-api-key header
  const apiKeyHeader = req.headers.get('x-api-key');
  if (apiKeyHeader && apiKeyHeader.startsWith('px_')) {
    return apiKeyHeader;
  }

  return null;
}

/**
 * Match request to provider route
 */
function findMatchingRoute(
  pathname: string,
  method: string,
  provider: ProviderConfig
) {
  for (const route of provider.routes) {
    // Check path match
    if (!matchRoute(pathname, route.url)) {
      continue;
    }

    // Check method match
    const routeMethods = Array.isArray(route.method) ? route.method : [route.method];
    const methodMatches =
      routeMethods.includes('ALL') ||
      routeMethods.includes(method.toUpperCase());

    if (!methodMatches) {
      continue;
    }

    // Found matching route
    return route;
  }

  return null;
}

/**
 * Proxy middleware - extracts proxy key and matches to provider route
 */
export function proxyMiddleware(req: Request, variables: GlobalVariables): RequestState {
  const state: RequestState = {};
  const url = new URL(req.url);
  const pathname = url.pathname;

  const proxyKey = extractProxyKey(req);

  if (!proxyKey) {
    return state;
  }

  const providerConfig = getProviderConfig(proxyKey);
  if (!providerConfig) {
    console.warn(`Unknown proxy key: ${proxyKey}`);
    return state;
  }

  // For /info endpoint, don't require route matching
  if (pathname === '/info') {
    // Use the first route as default (all routes have the same variables/config)
    const defaultRoute = providerConfig.routes[0];
    const pathParams = {};

    state.provider = {
      proxyKey,
      name: providerConfig.name,
      baseUrl: providerConfig.base_url,
      route: defaultRoute,
      variables,
      pathParams,
    };

    return state;
  }

  // Strip /api prefix from pathname for route matching
  // Routes are defined as /v1/*, not /api/v1/*
  let pathForMatching = pathname;
  if (pathForMatching.startsWith('/api')) {
    pathForMatching = pathForMatching.slice(4);
  }

  console.log(`🔍 Route matching for ${req.method} ${pathForMatching}`);
  console.log(`   Available routes:`, providerConfig.routes.map(r => `${r.method} ${r.url}`));

  // Match route
  const route = findMatchingRoute(
    pathForMatching,
    req.method,
    providerConfig
  );

  if (!route) {
    console.warn(
      `❌ No matching route for ${req.method} ${pathForMatching} in provider ${proxyKey}`
    );
    return state;
  }

  console.log(`✓ Matched route: ${route.method} ${route.url} with ${route.config?.length || 0} rules`);

  // Extract path parameters
  const pathParams = extractPathParams(pathForMatching, route.url);

  state.provider = {
    proxyKey,
    name: providerConfig.name,
    baseUrl: providerConfig.base_url,
    route,
    variables,
    pathParams,
  };

  return state;
}

/**
 * Load variables from environment (called at server startup)
 */
export function initializeVariables(): GlobalVariables {
  const variables = loadVariables();

  // Log loaded variables (excluding secrets)
  console.log('📦 Variables loaded:');
  const publicVars = Object.entries(variables)
    .filter(([key]) => !key.includes('key'))
    .map(([key, value]) => `  ${key}: ${value ? '✓' : '✗'}`);

  console.log(publicVars.join('\n'));

  return variables;
}
