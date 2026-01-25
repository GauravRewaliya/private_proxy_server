/**
 * Pipedream OAuth Token Manager
 * Handles automatic token fetching, caching, and refresh
 * No user intervention needed - just use px_pipedream
 */

import { cache } from '../utils/cache';

const CACHE_KEY = 'pipedream:access_token';
const TOKEN_BUFFER_SECONDS = 15 * 60; // 15 minutes buffer before expiry

interface TokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

/**
 * Get valid access token from cache or fetch new one
 * Automatically handles refresh when expired
 */
export async function getPipedreamAccessToken(
  baseUrl: string,
  clientId: string,
  clientSecret: string
): Promise<string | null> {
  // Check if valid token exists in cache
  const cachedToken = cache.get(CACHE_KEY) as string | null;
  if (cachedToken) {
    console.log('🔐 Pipedream: Using cached access token');
    return cachedToken;
  }

  // Token not in cache or expired, fetch new one
  console.log('🔄 Pipedream: Fetching new access token via OAuth...');

  try {
    const tokenUrl = `${baseUrl}/v1/oauth/token`;

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`🔴 Pipedream OAuth Error: ${response.status} - ${errorText}`);
      return null;
    }

    const data = (await response.json()) as TokenResponse;
    const accessToken = data.access_token;
    const expiresIn = data.expires_in || 3600; // Default 1 hour

    // Cache token with TTL (expires_in - 15 minute buffer)
    const cacheTtl = Math.max(expiresIn - TOKEN_BUFFER_SECONDS, 60); // Min 60 seconds
    cache.set(CACHE_KEY, accessToken, cacheTtl);

    console.log(
      `✅ Pipedream: New token cached (expires in ${Math.floor(cacheTtl / 60)} minutes)`
    );

    return accessToken;
  } catch (error) {
    console.error(`🔴 Pipedream Token Error:`, error);
    return null;
  }
}

/**
 * Clear cached token (useful if token becomes invalid)
 */
export function clearPipedreamToken(): void {
  cache.delete(CACHE_KEY);
  console.log('🗑️  Pipedream: Cached token cleared');
}

/**
 * Check if token exists and is still valid
 */
export function hasPipedreamToken(): boolean {
  return cache.has(CACHE_KEY);
}
