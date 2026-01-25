/**
 * API Key Manager Service
 * Generate, validate, and manage dynamic API keys for applications
 * v0.0.2: Dynamic API key management system (simplified)
 */

import { randomUUID } from 'crypto';
import { query, queryOne, execute } from './db';

interface APIKey {
  id: string;
  proxy_auth_key: string;
  app_name: string;
  title: string | null;
  description: string | null;
  status: 'active' | 'revoked';
  created_at: string;
  expires_at: string | null;
}

interface APIKeyResponse {
  proxy_auth_key: string;
  app_name: string;
  title: string | null;
  created_at: string;
  message: string;
}

/**
 * Generate a new API key for an application
 */
export function generateAPIKey(
  appName: string,
  title?: string,
  description?: string,
  expiresIn?: number | null
): APIKeyResponse {
  // Generate random proxy auth key
  const proxyAuthKey = `sk_${randomUUID().replace(/-/g, '').slice(0, 32)}`;

  // Calculate expiration
  const expiresAt = expiresIn ? new Date(Date.now() + expiresIn).toISOString() : null;

  try {
    execute(
      `INSERT INTO api_keys (
        id, proxy_auth_key, app_name, title, description,
        status, created_at, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'), ?)`,
      [
        randomUUID(),
        proxyAuthKey,
        appName,
        title || null,
        description || null,
        'active',
        expiresAt,
      ]
    );

    console.log(`✅ API Key generated for provider: ${appName}`);

    return {
      proxy_auth_key: proxyAuthKey,
      app_name: appName,
      title: title || null,
      created_at: new Date().toISOString(),
      message: 'Save this key securely - it won\'t be shown again!',
    };
  } catch (error) {
    console.error('❌ Error generating API key:', error);
    throw error;
  }
}

/**
 * Validate an API key
 */
export function validateAPIKey(proxyAuthKey: string): APIKey | null {
  if (!proxyAuthKey) return null;

  try {
    const key = queryOne<APIKey>(
      `SELECT * FROM api_keys WHERE proxy_auth_key = ? AND status = 'active'`,
      [proxyAuthKey]
    );

    if (!key) {
      return null;
    }

    // Check expiration
    if (key.expires_at && new Date(key.expires_at) < new Date()) {
      console.log(`⏰ API Key expired for app: ${key.app_name}`);
      // Mark as revoked
      execute('UPDATE api_keys SET status = ? WHERE id = ?', ['revoked', key.id]);
      return null;
    }

    return key;
  } catch (error) {
    console.error('❌ Error validating API key:', error);
    return null;
  }
}

/**
 * Get all API keys
 */
export function getAllAPIKeys(): APIKey[] {
  try {
    const keys = query<APIKey>(
      `SELECT id, proxy_auth_key, app_name, title, description, status,
              created_at, expires_at
       FROM api_keys
       ORDER BY created_at DESC`
    );
    return keys;
  } catch (error) {
    console.error('❌ Error fetching API keys:', error);
    return [];
  }
}

/**
 * TODO: Remain unused // May use in future
 * Get API key by proxy_auth_key
 */
// export function getAPIKeyByKey(proxyAuthKey: string): APIKey | null {
//   try {
//     const key = queryOne<APIKey>(
//       `SELECT id, proxy_auth_key, app_name, title, description, status,
//               created_at, expires_at
//        FROM api_keys
//        WHERE proxy_auth_key = ?`,
//       [proxyAuthKey]
//     );
//     return key;
//   } catch (error) {
//     console.error('❌ Error fetching API key:', error);
//     return null;
//   }
// }

/**
 * Revoke an API key
 */
export function revokeAPIKey(proxyAuthKey: string): boolean {
  try {
    const result = execute(
      'UPDATE api_keys SET status = ? WHERE proxy_auth_key = ?',
      ['revoked', proxyAuthKey]
    );
    if (result.changes > 0) {
      console.log(`🔒 API Key revoked`);
      return true;
    }
    return false;
  } catch (error) {
    console.error('❌ Error revoking API key:', error);
    return false;
  }
}

/**
 * TODO: Remain unused // May use in future
 * Cleanup expired API keys (run periodically)
 */
// export function cleanupExpiredAPIKeys(): number {
//   try {
//     const result = execute(
//       `UPDATE api_keys SET status = ?
//        WHERE expires_at IS NOT NULL AND expires_at < datetime('now') AND status = ?`,
//       ['revoked', 'active']
//     );
//
//     if (result.changes > 0) {
//       console.log(`🧹 Cleaned up ${result.changes} expired API keys`);
//     }
//
//     return result.changes;
//   } catch (error) {
//     console.error('❌ Error cleaning up expired API keys:', error);
//     return 0;
//   }
// }
