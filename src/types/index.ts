/**
 * Type definitions for request state and routing
 */

import type { RouteConfig } from '../config/rules';
import type { GlobalVariables } from '../config/variables';

export interface ProviderState {
  proxyKey: string;
  name: string;
  baseUrl: string;
  route: RouteConfig;
  variables: GlobalVariables;
  pathParams: Record<string, string>;  // e.g., { id: '123' }
}

export interface RequestState {
  provider?: ProviderState;
  params?: Record<string, string>;  // Route parameters
  [key: string]: any;
}

/**
 * Extend Request with state property
 */
declare global {
  interface Request {
    state?: RequestState;
  }
}
