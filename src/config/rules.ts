/**
 * Route Rules System
 * Define route-specific transformations without regex
 * Rules execute in order per route match
 *
 * SCOPE:
 * ✅ IMPLEMENTED:
 *   - replace_header
 *   - add_header
 *   - remove_header
 *   - replace_query_param
 *   - add_query_param
 *
 * ⏳ TODO (Future Scope):
 *   - modify_body: Function-based body transformation
 *   - cache: Response caching with TTL
 */

import type { GlobalVariables } from './variables';
import type { RequestState } from '../types/index';

/**
 * Mask secrets - show only last 4 characters
 */
function maskSecret(value: string): string {
  if (value.length <= 4) return '****';
  return '*'.repeat(value.length - 4) + value.slice(-4);
}

/* ========== Rule Types ========== */

export type RuleType = 'set_header' | 'add_header' | 'remove_header' | 'replace_query_param' | 'add_query_param' | 'modify_body' | 'cache';

export interface SetHeaderRule {
  type: 'set_header';
  data: {
    key: string;  // Header name
    value: string; // Value with {variable} substitution supported
  };
}

export interface AddHeaderRule {
  type: 'add_header';
  data: {
    key: string;
    value: string; // Value with {variable} substitution supported
  };
}

export interface RemoveHeaderRule {
  type: 'remove_header';
  data: {
    key: string;  // Header name to remove
  };
}

export interface ReplaceQueryParamRule {
  type: 'replace_query_param';
  data: {
    key: string;  // Query param name
    value: string; // Value with {variable} substitution supported
  };
}

export interface AddQueryParamRule {
  type: 'add_query_param';
  data: {
    key: string;
    value: string; // Value with {variable} substitution supported
  };
}

// ⏳ TODO (Future Scope): Body modification
// export interface ModifyBodyRule {
//   type: 'modify_body';
//   data: (body: any) => any | Promise<any>;  // Function to modify body
// }

// ⏳ TODO (Future Scope): Response caching
// export interface CacheRule {
//   type: 'cache';
//   data: {
//     ttl?: number;  // Cache TTL in seconds
//     key?: string;  // Custom cache key
//   };
// }

export type Rule =
  | SetHeaderRule
  | AddHeaderRule
  | RemoveHeaderRule
  | ReplaceQueryParamRule
  | AddQueryParamRule;
  // | ModifyBodyRule         // ⏳ TODO: Future scope
  // | CacheRule              // ⏳ TODO: Future scope

/* ========== Route Configuration ========== */

export interface RouteConfig {
  url: string;           // Route path (e.g., "/v1/chat/completions" or "/api/*")
  method: string | string[];  // HTTP method(s): "GET", "POST", "ALL", ["GET", "POST"]
  baseUrl?: string;      // Optional override base URL for this route
  cost_model?: string;   // Optional cost model key (e.g., "openai_chat") - scoped for future
  config?: Rule[];       // Rules to apply for this route
}

/**
 * Token Management Configuration
 * Handles OAuth token refresh automatically for providers that need it
 */
export interface TokenConfig {
  enabled: boolean;
  cache_key: string; // Key for caching token
  endpoint: string; // Full path: /v1/oauth/token
  method: 'GET' | 'POST';
  credentials: {
    client_id_var: string; // Variable name like 'pipedream_client_id'
    client_secret_var: string; // Variable name like 'pipedream_client_secret'
  };
  request_body?: {
    grant_type?: string;
    [key: string]: unknown;
  };
  token_path?: string; // JSON path to token in response, default: 'access_token'
  ttl_path?: string; // JSON path to TTL in response, default: 'expires_in'
  ttl_buffer_seconds?: number; // Buffer before actual expiry (default: 15*60 = 900 seconds)
}

export interface ProviderConfig {
  name: string;
  base_url: string;
  routes: RouteConfig[];
  token?: TokenConfig; // Optional token management
}

/* ========== Rule Execution ========== */

/**
 * Execute rules for a matched route
 *
 * Currently implemented:
 * - replace_header
 * - add_header
 * - remove_header
 * - replace_query_param (handled in handler)
 * - add_query_param (handled in handler)
 *
 * TODO (Future):
 * - modify_body: Transform request body with function
 * - cache: Configure response caching
 */
export async function executeRules(
  rules: Rule[] | undefined,
  req: Request,
  variables: GlobalVariables
): Promise<{
  headers: Headers;
  body?: BodyInit;
}> {
  const headers = new Headers(req.headers);
  let body = req.body;

  if (!rules || rules.length === 0) {
    console.log('📋 No rules to execute');
    return { headers, body };
  }

  console.log(`📋 Executing ${rules.length} rules`);

  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i];
    console.log(`\n  [Rule ${i + 1}/${rules.length}] Type: ${rule.type}`);

    switch (rule.type) {
      case 'set_header': {
        const { key, value } = rule.data;
        const substituted = await substituteInValue(value, variables);
        headers.set(key, substituted);
        break;
      }

      case 'add_header': {
        const { key, value } = rule.data;
        const substituted = await substituteInValue(value, variables);
        console.log(`    + add_header: "${key}" = "${substituted}"`);
        headers.append(key, substituted);
        console.log(`    ✓ Header appended. Current values: ${JSON.stringify(headers.getSetCookie?.() || headers.get(key))}`);
        break;
      }

      case 'remove_header': {
        const { key } = rule.data;
        console.log(`    - remove_header: "${key}"`);
        headers.delete(key);
        console.log(`    ✓ Header deleted`);
        break;
      }

      case 'replace_query_param': {
        // Handled in handler (getQueryParamRules)
        console.log(`    ⊗ replace_query_param: handled by handler`);
        break;
      }

      case 'add_query_param': {
        // Handled in handler (getQueryParamRules)
        console.log(`    ⊕ add_query_param: handled by handler`);
        break;
      }

      // ⏳ TODO: Implement in future scope
      // case 'modify_body': {
      //   if (body) {
      //     const bodyText = await req.text();
      //     const bodyJson = JSON.parse(bodyText);
      //     const modified = await rule.data(bodyJson);
      //     body = JSON.stringify(modified);
      //   }
      //   break;
      // }

      // ⏳ TODO: Implement in future scope
      // case 'cache': {
      //   // Store cache config for handler
      //   break;
      // }
    }
  }

  console.log(`\n✓ All rules executed`);
  return { headers, body };
}

/**
 * Get query param rules for a route
 */
export function getQueryParamRules(rules: Rule[] | undefined): {
  replace: Map<string, string>;
  add: Map<string, string>;
} {
  const replace = new Map<string, string>();
  const add = new Map<string, string>();

  if (!rules) return { replace, add };

  for (const rule of rules) {
    if (rule.type === 'replace_query_param') {
      replace.set(rule.data.key, rule.data.value);
    } else if (rule.type === 'add_query_param') {
      add.set(rule.data.key, rule.data.value);
    }
  }

  return { replace, add };
}

/**
 * Apply query param rules to URL
 */
export async function applyQueryParamRules(
  url: URL,
  replace: Map<string, string>,
  add: Map<string, string>,
  variables: GlobalVariables
): Promise<void> {
  // Replace params (remove client value, add server value)
  for (const [key, value] of replace.entries()) {
    url.searchParams.delete(key);
    const substituted = await substituteInValue(value, variables);
    url.searchParams.set(key, substituted);
  }

  // Add params (only if not already present)
  for (const [key, value] of add.entries()) {
    if (!url.searchParams.has(key)) {
      const substituted = await substituteInValue(value, variables);
      url.searchParams.set(key, substituted);
    }
  }
}

/**
 * Substitute variables in a value string
 * Supports {variable_name} syntax
 */
async function substituteInValue(value: string, variables: GlobalVariables): Promise<string> {
  let result = value;

  // Find all {variable} patterns
  const pattern = /\{([a-zA-Z0-9_]+)\}/g;
  const matches = Array.from(value.matchAll(pattern));

  for (const match of matches) {
    const varName = match[1];
    const varValueOrFunc = variables[varName];

    if (!varValueOrFunc) continue;

    // Handle both static strings and dynamic functions
    let substitutedValue: string | undefined;
    if (typeof varValueOrFunc === 'function') {
      try {
        substitutedValue = await varValueOrFunc();
      } catch (error) {
        console.error(`Error computing variable '${varName}':`, error);
      }
    } else {
      substitutedValue = varValueOrFunc;
    }

    if (substitutedValue) {
      result = result.replace(`{${varName}}`, substitutedValue);
    }
  }

  return result;
}

/**
 * Match a request URL to a route pattern
 */
export function matchRoute(
  pathname: string,
  routeUrl: string
): boolean {
  // Exact match
  if (routeUrl === pathname) {
    return true;
  }

  // Wildcard match (e.g., "/api/*" matches "/api/v1/chat")
  if (routeUrl.endsWith('/*')) {
    const basePath = routeUrl.slice(0, -2); // Remove "/*"
    return pathname.startsWith(basePath);
  }

  // Parameter match (e.g., "/projects/{id}" matches "/projects/123")
  const routeParts = routeUrl.split('/').filter(Boolean);
  const pathParts = pathname.split('/').filter(Boolean);

  if (routeParts.length !== pathParts.length) {
    return false;
  }

  for (let i = 0; i < routeParts.length; i++) {
    const routePart = routeParts[i];
    const pathPart = pathParts[i];

    // Parameter (e.g., "{id}")
    if (routePart.startsWith('{') && routePart.endsWith('}')) {
      continue; // Any value matches
    }

    // Exact match
    if (routePart !== pathPart) {
      return false;
    }
  }

  return true;
}

/**
 * Extract path parameters from URL
 */
export function extractPathParams(
  pathname: string,
  routeUrl: string
): Record<string, string> {
  const params: Record<string, string> = {};
  const routeParts = routeUrl.split('/').filter(Boolean);
  const pathParts = pathname.split('/').filter(Boolean);

  for (let i = 0; i < routeParts.length; i++) {
    const routePart = routeParts[i];

    if (routePart.startsWith('{') && routePart.endsWith('}')) {
      const paramName = routePart.slice(1, -1); // Remove { and }
      params[paramName] = pathParts[i];
    }
  }

  return params;
}
