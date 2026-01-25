/**
 * Main Server Entry Point
 * Bun-based proxy server with route-based rules system
 * No regex - variables from environment, rules per route
 */

import { Router } from './routes/router';
import { healthHandler, proxyHandler } from './routes/proxy-handler';
import { proxyMiddleware, initializeVariables } from './middleware/proxy';
import { logStartup } from './utils/startup-log';
import { logIncomingRequest, logResponse, log404, logError } from './middleware/request-logger';
import { initializeDatabase } from './services/db';
import { registerAdminRoutes } from './admin/admin-routes';

// Initialize variables from environment at startup
const variables = initializeVariables();

// Initialize database for request/response logging
initializeDatabase();

// Initialize router
const router = new Router();

// Register routes
router.get('/health', healthHandler);
// router.get('/info', infoHandler); // TODO: Temporarily commented out

// Register admin routes first (before proxy routes)
registerAdminRoutes(router);

// Proxy routes - handles both /* and direct paths like /profile, /session, etc.
router.post('/*', proxyHandler);
router.get('/*', proxyHandler);
router.put('/*', proxyHandler);
router.delete('/*', proxyHandler);
router.patch('/*', proxyHandler);

// Server configuration
const PORT = parseInt(Bun.env.PORT || '3000');
const HOST = Bun.env.HOST || 'localhost';

/**
 * Main request handler
 */
async function handleRequest(req: Request): Promise<Response> {
  const startTime = Date.now();

  // Apply proxy middleware
  const state = proxyMiddleware(req, variables);

  // Log incoming request
  logIncomingRequest(req, state);

  try {
    // Route request
    const response = await router.handle(req, state);

    // Log response
    const duration = Date.now() - startTime;

    if (response.status === 404) {
      log404(req);
    } else {
      logResponse(req, response, duration, state);
    }

    return response;
  } catch (error) {
    // Log error
    logError(req, error as Error, state);

    // Return 500 error response
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

/**
 * Start server
 */
Bun.serve({
  port: PORT,
  hostname: HOST,
  fetch: handleRequest,
});

// Log startup information
logStartup({
  host: HOST,
  port: PORT,
}).catch(err => console.error('Error logging startup info:', err));
