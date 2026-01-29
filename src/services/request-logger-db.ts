/**
 * Request/Response Database Logger
 * Logs requests and responses to SQLite without leaking credentials
 * Implements request deduplication via hashing
 */

import { createHash, randomUUID } from 'crypto';
import { query, queryOne, execute, getDatabase } from './db';

interface StoredRequest {
  id: string;
  provider_id: string;
  request_hash: string;
  method: string;
  url: string;
  query_params?: string;
  body?: string;
  headers?: string;
  created_at: string;
}

interface StoredResponse {
  id: string;
  request_id: string;
  status_code: number;
  headers?: string;
  body?: string;
  body_preview?: string;
  response_time_ms: number;
  created_at: string;
}

interface CacheEntry {
  request_hash: string;
  latest_response_id: string;
  hit_count: number;
  last_hit_at: string;
}

/**
 * Sensitive header names that should not be logged
 */
const SENSITIVE_HEADERS = new Set([
  'authorization',
  'x-api-key',
  'cookie',
  'x-auth-token',
  'bearer',
  'api-key',
  'access-token',
  'secret',
  'password',
]);

/**
 * Sanitize headers by removing sensitive information
 */
function sanitizeHeaders(headers: Headers | Record<string, string> | null): Record<string, string> | null {
  if (!headers) return null;

  const sanitized: Record<string, string> = {};

  if (headers instanceof Headers) {
    headers.forEach((value, key) => {
      if (!SENSITIVE_HEADERS.has(key.toLowerCase())) {
        sanitized[key] = value;
      }
    });
  } else {
    for (const [key, value] of Object.entries(headers)) {
      if (!SENSITIVE_HEADERS.has(key.toLowerCase())) {
        sanitized[key] = value;
      }
    }
  }

  return Object.keys(sanitized).length > 0 ? sanitized : null;
}

/**
 * Generate hash of request for deduplication
 * Hash includes: method, url (without query), body
 */
export function generateRequestHash(method: string, url: string, body?: string): string {
  const urlObj = new URL(url);
  const baseUrl = `${urlObj.protocol}//${urlObj.host}${urlObj.pathname}`;

  const hashInput = `${method}:${baseUrl}:${body || ''}`;
  return createHash('sha256').update(hashInput).digest('hex');
}

/**
 * Check if request hash exists in cache
 */
export function checkRequestCache(requestHash: string): CacheEntry | null {
  return queryOne<CacheEntry>(
    'SELECT * FROM request_cache WHERE request_hash = ?',
    [requestHash]
  );
}

/**
 * Log request to database
 */
export function logRequest(
  providerId: string,
  method: string,
  url: string,
  body?: string,
  headers?: Headers | Record<string, string>
): { request_id: string; request_hash: string; cached_response_id: string | null } {
  const requestHash = generateRequestHash(method, url, body);

  // Check if this request was already made
  const cacheHit = checkRequestCache(requestHash);

  if (!cacheHit) {
    // New request - log it
    const requestId = randomUUID();

    try {
      const sanitizedHeaders = sanitizeHeaders(headers);

      execute(
        `INSERT INTO requests (id, provider_id, request_hash, method, url, body, headers)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          requestId,
          providerId,
          requestHash,
          method,
          url,
          body || null,
          sanitizedHeaders ? JSON.stringify(sanitizedHeaders) : null,
        ]
      );

      console.log(`📝 Request logged: ${requestId} (hash: ${requestHash.slice(0, 8)}...)`);

      return { request_id: requestId, request_hash: requestHash, cached_response_id: null };
    } catch (error) {
      console.error('❌ Error logging request:', error);
      return { request_id: randomUUID(), request_hash: requestHash, cached_response_id: null };
    }
  } else {
    // Cache hit - update counter
    try {
      execute(
        `UPDATE request_cache SET hit_count = hit_count + 1, last_hit_at = CURRENT_TIMESTAMP
         WHERE request_hash = ?`,
        [requestHash]
      );

      console.log(`♻️  Request cache hit: ${requestHash.slice(0, 8)}... (hits: ${cacheHit.hit_count + 1})`);
      return {
        request_id: '',
        request_hash: requestHash,
        cached_response_id: cacheHit.latest_response_id,
      };
    } catch (error) {
      console.error('❌ Error updating cache:', error);
      return { request_id: randomUUID(), request_hash: requestHash, cached_response_id: null };
    }
  }
}

/**
 * Log response to database
 */
export function logResponse(
  requestId: string,
  requestHash: string,
  statusCode: number,
  responseBody?: string,
  responseHeaders?: Headers,
  responseTimeMs?: number
): string {
  if (!requestId) {
    console.warn('⚠️  No request ID for response logging');
    return '';
  }

  const responseId = randomUUID();
  const bodyPreview = responseBody ? responseBody.slice(0, 500) : null;

  try {
    const sanitizedHeaders = sanitizeHeaders(responseHeaders);

    execute(
      `INSERT INTO responses (id, request_id, status_code, body, body_preview, headers, response_time_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        responseId,
        requestId,
        statusCode,
        responseBody || null,
        bodyPreview,
        sanitizedHeaders ? JSON.stringify(sanitizedHeaders) : null,
        responseTimeMs || 0,
      ]
    );

    // Update cache with latest response
    execute(
      `INSERT INTO request_cache (request_hash, latest_response_id, hit_count)
       VALUES (?, ?, 1)
       ON CONFLICT(request_hash) DO UPDATE SET latest_response_id = ?, last_hit_at = CURRENT_TIMESTAMP`,
      [requestHash, responseId, responseId]
    );

    console.log(`📊 Response logged: ${responseId} (status: ${statusCode}, time: ${responseTimeMs}ms)`);

    return responseId;
  } catch (error) {
    console.error('❌ Error logging response:', error);
    return '';
  }
}

/**
 * TODO: Remain unused // May use in future
 * Get request history for a provider
 */
// export function getRequestHistory(providerId: string, limit: number = 10) {
//   return query<StoredRequest>(
//     `SELECT * FROM requests
//      WHERE provider_id = ?
//      ORDER BY created_at DESC
//      LIMIT ?`,
//     [providerId, limit]
//   );
// }

/**
 * Get cache statistics
 */
export function getCacheStats() {
  return queryOne<{ total_requests: number; unique_requests: number; total_cache_hits: number }>(
    `SELECT
       (SELECT COUNT(*) FROM requests) as total_requests,
       (SELECT COUNT(*) FROM request_cache) as unique_requests,
       (SELECT COALESCE(SUM(hit_count), 0) FROM request_cache) as total_cache_hits`
  );
}

/**
 * Log provider info to database
 */
export function logProvider(providerId: string, providerName: string, baseUrl: string): void {
  try {
    execute(
      `INSERT OR IGNORE INTO providers (id, name, base_url) VALUES (?, ?, ?)`,
      [providerId, providerName, baseUrl]
    );
  } catch (error) {
    console.error('❌ Error logging provider:', error);
  }
}

/**
 * Get recent logs with provider info for admin panel
 */
export function getRecentLogsWithProvider(limit: number = 50) {
  return query<{
    id: string;
    method: string;
    url: string;
    request_time: string;
    provider_name: string | null;
    status_code: number | null;
    response_time_ms: number | null;
    body_preview: string | null;
    hit_count: number | null;
  }>(
    `SELECT
       r.id,
       r.method,
       r.url,
       r.created_at as request_time,
       p.name as provider_name,
       res.status_code,
       res.response_time_ms,
       res.body_preview,
       c.hit_count
     FROM requests r
     LEFT JOIN providers p ON r.provider_id = p.id
     LEFT JOIN responses res ON res.request_id = r.id
     LEFT JOIN request_cache c ON c.request_hash = r.request_hash
     ORDER BY r.created_at DESC
     LIMIT ?`,
    [limit]
  );
}
