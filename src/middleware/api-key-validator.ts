/**
 * API Key Validator Middleware
 * Validates API keys when DIRECT_ACCESS is disabled
 * v0.0.2: Dynamic API key management (simplified)
 */

import type { RequestState } from '../types/index';
import { validateAPIKey } from '../services/api-key-manager';

/**
 * Extract API key from Authorization header
 */
function extractAPIKey(req: Request): string | null {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return null;

  // Check for Bearer token
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7); // Remove 'Bearer ' prefix
  }

  return null;
}

/**
 * Check if DIRECT_ACCESS is enabled
 */
function isDirectAccessEnabled(): boolean {
  const directAccess = Bun.env.DIRECT_ACCESS;
  return directAccess !== 'false'; // Default to true for backward compatibility
}

/**
 * Validate API key and attach to request state
 */
export function validateAPIKeyMiddleware(req: Request, state: RequestState): void {
  // Skip validation for admin routes
  if (req.url.includes('/admin')) {
    return;
  }

  // Extract token from Authorization header
  const token = extractAPIKey(req);
  if (!token) {
    // If DIRECT_ACCESS disabled, require API key
    if (!isDirectAccessEnabled()) {
      state.auth_error = 'Missing API key in Authorization header';
    }
    return;
  }

  // Check if it's a proxy auth key (starts with sk_)
  if (token.startsWith('sk_')) {
    const apiKey = validateAPIKey(token);
    if (apiKey) {
      // Valid proxy auth key - attach to state
      state.api_key = apiKey;
      state.api_key_id = apiKey.proxy_auth_key;
      state.app_name = apiKey.app_name;
    } else if (!isDirectAccessEnabled()) {
      // Invalid/expired key and DIRECT_ACCESS disabled
      state.auth_error = 'Invalid or expired API key';
    }
  }
  // Otherwise if DIRECT_ACCESS enabled, allow provider keys (px_openai, etc.)
}

/**
 * Check if request has valid authentication when DIRECT_ACCESS=false
 */
export function isRequestAuthenticated(state: RequestState): boolean {
  // Skip admin routes
  if (state.path?.includes('/admin')) {
    return true;
  }

  // If DIRECT_ACCESS disabled, require valid API key
  if (!isDirectAccessEnabled()) {
    return !state.auth_error && !!state.api_key;
  }

  // Otherwise allow (DIRECT_ACCESS enabled)
  return true;
}

/**
 * Get authentication error if any
 */
export function getAuthError(state: RequestState): string | null {
  if (!isDirectAccessEnabled()) {
    return state.auth_error || null;
  }
  return null;
}
