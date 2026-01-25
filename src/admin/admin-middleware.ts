/**
 * Admin Authentication Middleware
 * Checks for valid admin session and sets authentication state
 */

import type { RequestState } from '../types/index';
import { validateSession, extractSessionFromCookie } from './admin-auth';

export interface AdminState {
  authenticated: boolean;
}

/**
 * Admin authentication middleware
 * Checks admin_session cookie and validates the token
 */
export function adminAuthMiddleware(req: Request, state: RequestState): void {
  // Extract session token from cookie header
  const cookieHeader = req.headers.get('cookie');
  const sessionToken = extractSessionFromCookie(cookieHeader);

  // Validate session
  const isAuthenticated = sessionToken ? validateSession(sessionToken) : false;

  // Set admin state
  state.admin = {
    authenticated: isAuthenticated,
  };
}
