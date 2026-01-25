/**
 * Main Server Entry Point
 * Bun-based proxy server with route-based rules system
 * No regex - variables from environment, rules per route
 */

import { Router } from './routes/router';
import { healthHandler, proxyHandler } from './routes/proxy-handler';
import { proxyMiddleware, initializeVariables } from './middleware/proxy';
import { logStartup } from './utils/startup-log';
import { registerAdminRoutes } from './admin/admin-routes';

// Initialize variables from environment at startup
const variables = initializeVariables();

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

  try {
    // Route request
    const response = await router.handle(req, state);

    return response;
  } catch (error) {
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
