/**
 * Request/Response Logging Middleware
 * Logs all incoming requests and outgoing responses
 * Includes timing, headers, and status codes
 */

import type { RequestState } from '../types/index';

interface LogEntry {
  timestamp: string;
  method: string;
  path: string;
  query: string;
  statusCode?: number;
  duration?: number;
  proxyKey?: string;
  provider?: string;
  routeMatched?: boolean;
  message?: string;
}

/**
 * Format timestamp as HH:MM:SS
 */
function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * Format duration with appropriate unit
 */
function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms.toFixed(0)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

/**
 * Get status code color for console output
 */
function statusColor(code?: number): string {
  if (!code) return '⚪';
  if (code < 300) return '🟢'; // 2xx
  if (code < 400) return '🔵'; // 3xx
  if (code < 500) return '🟡'; // 4xx
  return '🔴'; // 5xx
}

/**
 * Log incoming request
 */
export function logIncomingRequest(req: Request, state: RequestState): void {
  const url = new URL(req.url);
  const timestamp = formatTime(new Date());
  const proxyKey = state.provider?.proxyKey;
  const routeMatched = !!state.provider?.route;
  const provider = state.provider?.name;

  const routeStatus = routeMatched ? '✅' : '❌';
  const routeInfo = routeMatched ? ` → ${provider}` : ' [NO ROUTE]';

  console.log(
    `${timestamp} 📨 ${req.method.padEnd(6)} ${url.pathname}${url.search ? `?${url.search.slice(1)}` : ''}${routeInfo}`
  );

  if (proxyKey) {
    console.log(`         🔑 Proxy: ${proxyKey}${routeMatched ? ` ${routeStatus}` : ''}`);
  }
}

/**
 * Log response with timing
 */
export function logResponse(
  req: Request,
  response: Response,
  duration: number,
  state: RequestState
): void {
  const url = new URL(req.url);
  const timestamp = formatTime(new Date());
  const statusCode = response.status;
  const color = statusColor(statusCode);
  const durationStr = formatDuration(duration);
  const proxyKey = state.provider?.proxyKey;

  let logLine = `${timestamp} 📤 ${color} ${statusCode}`;
  logLine += ` ${req.method.padEnd(6)} ${url.pathname}`;
  logLine += ` ${durationStr}`;

  if (proxyKey) {
    logLine += ` [${proxyKey}]`;
  }

  console.log(logLine);
}

/**
 * Log 404 Not Found
 */
export function log404(req: Request): void {
  const url = new URL(req.url);
  const timestamp = formatTime(new Date());

  console.log(
    `${timestamp} 📤 🟡 404 ${req.method.padEnd(6)} ${url.pathname}${url.search ? `?${url.search.slice(1)}` : ''} [ROUTE NOT FOUND]`
  );
}

/**
 * Log request error
 */
export function logError(req: Request, error: Error, state?: RequestState): void {
  const url = new URL(req.url);
  const timestamp = formatTime(new Date());
  const proxyKey = state?.provider?.proxyKey;

  console.log(
    `${timestamp} 📤 🔴 ERROR ${req.method.padEnd(6)} ${url.pathname}${proxyKey ? ` [${proxyKey}]` : ''}`
  );
  console.log(`         ${error.message}`);
}

/**
 * Log request body preview (for debugging)
 */
export async function logRequestBody(req: Request): Promise<void> {
  const contentType = req.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    return;
  }

  try {
    const clone = req.clone();
    const body = await clone.json();
    console.log(`         Body: ${JSON.stringify(body).slice(0, 100)}${JSON.stringify(body).length > 100 ? '...' : ''}`);
  } catch {
    // Silently fail if body can't be parsed
  }
}

/**
 * Create request logging wrapper
 */
export function withRequestLogging(handler: (req: Request, state: RequestState) => Promise<Response>) {
  return async (req: Request, state: RequestState): Promise<Response> => {
    const startTime = Date.now();

    // Log incoming request
    logIncomingRequest(req, state);

    try {
      // Handle request
      const response = await handler(req, state);

      // Log response
      const duration = Date.now() - startTime;
      logResponse(req, response, duration, state);

      return response;
    } catch (error) {
      const duration = Date.now() - startTime;
      logError(req, error as Error, state);
      throw error;
    }
  };
}
