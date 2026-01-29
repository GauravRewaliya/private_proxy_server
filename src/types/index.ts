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

export interface APIKeyState {
  id: string;
  key_id: string;
  app_name: string;
  status: 'active' | 'disabled' | 'revoked';
}

export interface RequestState {
  provider?: ProviderState;
  params?: Record<string, string>;  // Route parameters

  // API Key Management (v0.0.2+)
  api_key?: APIKeyState;
  api_key_id?: string;
  app_name?: string;
  auth_error?: string;

  // Admin panel
  admin?: {
    authenticated: boolean;
  };

  // Request context
  path?: string;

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
