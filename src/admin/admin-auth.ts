/**
 * Admin Authentication Service
 * Manages session tokens and credential validation
 */

import { randomUUID } from 'crypto';

/**
 * Session storage: token -> expiryTimestamp
 */
const sessions = new Map<string, number>();

/**
 * Session TTL in milliseconds (24 hours)
 */
const SESSION_TTL = 24 * 60 * 60 * 1000;

/**
 * Validate admin credentials against environment variables
 */
export function validateCredentials(username: string, password: string): boolean {
  const envUsername = Bun.env.ADMIN_USERNAME;
  const envPassword = Bun.env.ADMIN_PASSWORD;

  if (!envUsername || !envPassword) {
    console.warn('⚠️  Admin credentials not configured in environment');
    return false;
  }

  return username === envUsername && password === envPassword;
}

/**
 * Create a new session token with expiry
 */
export function createSession(): string {
  const token = randomUUID();
  const expiryTime = Date.now() + SESSION_TTL;

  sessions.set(token, expiryTime);
  console.log(`✅ Admin session created: ${token.slice(0, 8)}... (expires at ${new Date(expiryTime).toISOString()})`);

  return token;
}

/**
 * Validate if a session token is still active
 */
export function validateSession(token: string): boolean {
  if (!token) return false;

  const expiryTime = sessions.get(token);
  if (!expiryTime) {
    return false;
  }

  // Check if session has expired
  if (Date.now() > expiryTime) {
    sessions.delete(token);
    console.log(`⏰ Admin session expired: ${token.slice(0, 8)}...`);
    return false;
  }

  return true;
}

/**
 * Destroy a session token
 */
export function destroySession(token: string): void {
  if (sessions.has(token)) {
    sessions.delete(token);
    console.log(`🔒 Admin session destroyed: ${token.slice(0, 8)}...`);
  }
}

/**
 * TODO: Remain unused // May use in future
 * Cleanup expired sessions (run periodically)
 */
// export function cleanupExpiredSessions(): void {
//   const now = Date.now();
//   let cleanedCount = 0;
//
//   for (const [token, expiryTime] of sessions.entries()) {
//     if (now > expiryTime) {
//       sessions.delete(token);
//       cleanedCount++;
//     }
//   }
//
//   if (cleanedCount > 0) {
//     console.log(`🧹 Cleaned up ${cleanedCount} expired admin sessions`);
//   }
// }

/**
 * Extract session token from cookie header
 */
export function extractSessionFromCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === 'admin_session') {
      return value;
    }
  }

  return null;
}
