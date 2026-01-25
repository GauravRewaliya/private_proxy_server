/**
 * Generic Token Manager Service
 * Dynamically handles OAuth token fetching, caching, and refresh for any provider
 * Configuration-driven - works with any provider that needs OAuth
 */

import { cache } from '../utils/cache';
import type { TokenConfig } from '../config/rules';
import type { GlobalVariables } from '../config/variables';

/**
 * Get token from cache or fetch a new one
 * Works with any provider configured with token management
 */
export async function getProviderToken(
  baseUrl: string,
  tokenConfig: TokenConfig,
  variables: GlobalVariables
): Promise<string | null> {
  const { cache_key, endpoint, method, credentials, request_body, token_path = 'access_token', ttl_path = 'expires_in', ttl_buffer_seconds = 900 } = tokenConfig;

  // Check if valid token exists in cache
  const cachedToken = cache.get(cache_key) as string | null;
  if (cachedToken) {
    console.log(`🔐 Token cached (${cache_key}): Using cached token`);
    return cachedToken;
  }

  console.log(`🔄 Token fetch (${cache_key}): Fetching new token from ${endpoint}...`);

  try {
    // Get credentials from variables
    const clientId = variables[credentials.client_id_var];
    const clientSecret = variables[credentials.client_secret_var];

    if (!clientId || !clientSecret) {
      console.error(`❌ Token fetch (${cache_key}): Missing credentials - ${credentials.client_id_var} or ${credentials.client_secret_var}`);
      return null;
    }

    const tokenUrl = new URL(endpoint, baseUrl).toString();

    // Build request body
    let body: string | undefined;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (method === 'POST') {
      const bodyObj = request_body || {
        grant_type: 'client_credentials',
      };

      // Merge with credentials
      const fullBody = {
        ...bodyObj,
        client_id: clientId,
        client_secret: clientSecret,
      };

      body = JSON.stringify(fullBody);
    }

    // Fetch token
    const response = await fetch(tokenUrl, {
      method,
      headers,
      body,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Token fetch (${cache_key}): HTTP ${response.status} - ${errorText}`);
      return null;
    }

    const data = await response.json() as Record<string, unknown>;

    // Extract token using token_path
    const token = getNestedValue(data, token_path) as string | undefined;
    if (!token) {
      console.error(`❌ Token fetch (${cache_key}): Token not found at path '${token_path}'`);
      return null;
    }

    // Extract TTL using ttl_path
    const expiresIn = (getNestedValue(data, ttl_path) as number) || 3600; // Default 1 hour

    // Cache token with TTL (expires_in - buffer)
    const cacheTtl = Math.max(expiresIn - ttl_buffer_seconds, 60); // Min 60 seconds
    cache.set(cache_key, token, cacheTtl);

    console.log(`✅ Token cached (${cache_key}): New token cached (expires in ${Math.floor(cacheTtl / 60)} minutes)`);

    return token;
  } catch (error) {
    console.error(`❌ Token fetch (${cache_key}): ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

/**
 * Get nested value from object using dot notation
 * Example: getNestedValue({a: {b: {c: 'value'}}}, 'a.b.c') => 'value'
 */
function getNestedValue(obj: unknown, path: string): unknown {
  if (!path) return obj;

  const keys = path.split('.');
  let current: unknown = obj;

  for (const key of keys) {
    if (current && typeof current === 'object' && key in current) {
      current = (current as Record<string, unknown>)[key];
    } else {
      return undefined;
    }
  }

  return current;
}

/**
 * Clear cached token (useful if token becomes invalid)
 */
export function clearToken(cacheKey: string): void {
  cache.delete(cacheKey);
  console.log(`🗑️  Token (${cacheKey}): Cached token cleared`);
}

/**
 * Check if token exists and is still valid
 */
export function hasToken(cacheKey: string): boolean {
  return cache.has(cacheKey);
}
