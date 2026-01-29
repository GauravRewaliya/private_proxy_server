/**
 * Admin Routes & Handlers
 * All admin panel endpoints and HTML rendering
 */

import type { Router } from '../routes/router';
import type { RequestState } from '../types/index';
import { adminAuthMiddleware } from './admin-middleware';
import { validateCredentials, createSession, destroySession, extractSessionFromCookie } from './admin-auth';
import { getCacheStats, getRecentLogsWithProvider } from '../services/request-logger-db';
import { adminAPIKeysHandler } from './admin-api-keys';

/**
 * Login page HTML
 */
function getLoginPageHTML(error?: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <title>Admin Login</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .login-container {
      background: white;
      padding: 40px;
      border-radius: 8px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
      width: 100%;
      max-width: 400px;
    }
    h1 {
      font-size: 28px;
      margin-bottom: 30px;
      color: #333;
      text-align: center;
    }
    form {
      display: flex;
      flex-direction: column;
      gap: 15px;
    }
    input {
      padding: 12px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 14px;
      font-family: inherit;
    }
    input:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }
    button {
      padding: 12px;
      background: #667eea;
      color: white;
      border: none;
      border-radius: 4px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s;
    }
    button:hover {
      background: #5568d3;
    }
    .error {
      color: #dc3545;
      font-size: 13px;
      padding: 10px;
      background: #f8d7da;
      border: 1px solid #f5c6cb;
      border-radius: 4px;
      margin-bottom: 10px;
    }
  </style>
</head>
<body>
  <div class="login-container">
    <h1>Admin Login</h1>
    ${error ? `<div class="error">${error}</div>` : ''}
    <form method="POST" action="/admin/login">
      <input type="text" name="username" placeholder="Username" required autofocus>
      <input type="password" name="password" placeholder="Password" required>
      <button type="submit">Login</button>
    </form>
  </div>
</body>
</html>`;
}

/**
 * Dashboard page HTML
 */
function getDashboardPageHTML(stats: any): string {
  const totalRequests = stats?.total_requests || 0;
  const uniqueRequests = stats?.unique_requests || 0;
  const cacheHits = stats?.total_cache_hits || 0;
  const cacheHitRate = uniqueRequests > 0 ? ((cacheHits / (totalRequests || 1)) * 100).toFixed(1) : '0';

  return `<!DOCTYPE html>
<html>
<head>
  <title>Admin Dashboard</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f5f5f5;
      color: #333;
    }
    .header {
      background: white;
      border-bottom: 1px solid #ddd;
      padding: 20px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
    }
    h1 {
      font-size: 28px;
      margin-bottom: 20px;
    }
    .nav {
      display: flex;
      gap: 15px;
      align-items: center;
      margin-bottom: 30px;
    }
    .nav a, .nav button {
      padding: 10px 16px;
      background: #667eea;
      color: white;
      text-decoration: none;
      border-radius: 4px;
      border: none;
      cursor: pointer;
      font-size: 14px;
      font-family: inherit;
      transition: background 0.2s;
    }
    .nav a:hover, .nav button:hover {
      background: #5568d3;
    }
    .nav button {
      margin-left: auto;
      background: #dc3545;
    }
    .nav button:hover {
      background: #c82333;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      margin-top: 20px;
    }
    .stat-card {
      background: white;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    }
    .stat-label {
      color: #999;
      font-size: 13px;
      font-weight: 600;
      text-transform: uppercase;
      margin-bottom: 10px;
      letter-spacing: 0.5px;
    }
    .stat-value {
      font-size: 32px;
      font-weight: 700;
      color: #667eea;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="container">
      <h1>Admin Dashboard</h1>
      <div class="nav">
        <a href="/admin/logs">View Logs</a>
        <a href="/admin/api-keys">API Keys</a>
        <form method="POST" action="/admin/logout" style="margin: 0; display: inline; margin-left: auto;">
          <button type="submit">Logout</button>
        </form>
      </div>
    </div>
  </div>

  <div class="container">
    <h2>Statistics</h2>
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Total Requests</div>
        <div class="stat-value">${totalRequests}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Unique Requests</div>
        <div class="stat-value">${uniqueRequests}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Cache Hits</div>
        <div class="stat-value">${cacheHits}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Cache Hit Rate</div>
        <div class="stat-value">${cacheHitRate}%</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Logs page HTML
 */
function getLogsPageHTML(logs: any[]): string {
  const logsHTML = logs.map(log => {
    const statusClass = log.status_code < 400 ? 'status-2xx' : log.status_code < 500 ? 'status-4xx' : 'status-5xx';
    const requestTime = new Date(log.request_time).toLocaleString();

    return `<tr>
      <td>${requestTime}</td>
      <td>${log.provider_name || 'N/A'}</td>
      <td>${log.method}</td>
      <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${log.url}">${log.url}</td>
      <td class="${statusClass}">${log.status_code || 'N/A'}</td>
      <td>${log.response_time_ms || 0}ms</td>
      <td>${log.hit_count || 0}</td>
      <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${log.body_preview || ''}">${log.body_preview || '-'}</td>
    </tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html>
<head>
  <title>Request Logs</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f5f5f5;
      color: #333;
    }
    .header {
      background: white;
      border-bottom: 1px solid #ddd;
      padding: 20px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    }
    .container {
      max-width: 1400px;
      margin: 0 auto;
      padding: 20px;
    }
    h1 {
      font-size: 28px;
      margin-bottom: 20px;
    }
    .nav {
      display: flex;
      gap: 15px;
      margin-bottom: 20px;
    }
    .nav a {
      padding: 10px 16px;
      background: #667eea;
      color: white;
      text-decoration: none;
      border-radius: 4px;
      font-size: 14px;
      transition: background 0.2s;
    }
    .nav a:hover {
      background: #5568d3;
    }
    .logs-container {
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
      overflow: hidden;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th {
      background: #f9f9f9;
      padding: 12px 15px;
      text-align: left;
      font-weight: 600;
      font-size: 13px;
      color: #666;
      border-bottom: 2px solid #ddd;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    td {
      padding: 12px 15px;
      border-bottom: 1px solid #eee;
      font-size: 13px;
    }
    tr:hover {
      background: #f9f9f9;
    }
    .status-2xx {
      color: #28a745;
      font-weight: 600;
    }
    .status-4xx {
      color: #ffc107;
      font-weight: 600;
    }
    .status-5xx {
      color: #dc3545;
      font-weight: 600;
    }
    .empty-message {
      padding: 40px;
      text-align: center;
      color: #999;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="container">
      <h1>Request Logs</h1>
      <div class="nav">
        <a href="/admin">← Back to Dashboard</a>
      </div>
    </div>
  </div>

  <div class="container">
    <div class="logs-container">
      ${logs.length === 0 ? '<div class="empty-message">No logs found</div>' : `
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Provider</th>
              <th>Method</th>
              <th>URL</th>
              <th>Status</th>
              <th>Response Time</th>
              <th>Cache Hits</th>
              <th>Preview</th>
            </tr>
          </thead>
          <tbody>
            ${logsHTML}
          </tbody>
        </table>
      `}
    </div>
  </div>
</body>
</html>`;
}


/**
 * Main dashboard handler
 */
export async function adminDashboardHandler(req: Request, state: RequestState): Promise<Response> {
  adminAuthMiddleware(req, state);

  if (!state.admin?.authenticated) {
    return new Response(getLoginPageHTML(), {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    });
  }

  const stats = getCacheStats();

  return new Response(getDashboardPageHTML(stats), {
    status: 200,
    headers: { 'Content-Type': 'text/html' },
  });
}

/**
 * Login page handler
 */
export async function adminLoginPageHandler(req: Request, state: RequestState): Promise<Response> {
  return new Response(getLoginPageHTML(), {
    status: 200,
    headers: { 'Content-Type': 'text/html' },
  });
}

/**
 * Login POST handler
 */
export async function adminLoginHandler(req: Request, state: RequestState): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(getLoginPageHTML(), {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    });
  }

  const formData = await req.formData();
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;

  if (!validateCredentials(username, password)) {
    return new Response(getLoginPageHTML('Invalid username or password'), {
      status: 401,
      headers: { 'Content-Type': 'text/html' },
    });
  }

  // Create session
  const token = createSession();

  // Redirect to dashboard with session cookie
  return new Response(null, {
    status: 302,
    headers: {
      'Location': '/admin',
      'Set-Cookie': `admin_session=${token}; Path=/admin; HttpOnly; Max-Age=86400; SameSite=Strict`,
    },
  });
}

/**
 * Logout POST handler
 */
export async function adminLogoutHandler(req: Request, state: RequestState): Promise<Response> {
  // Extract and destroy session
  const cookieHeader = req.headers.get('cookie');
  const sessionToken = extractSessionFromCookie(cookieHeader);

  if (sessionToken) {
    destroySession(sessionToken);
  }

  // Clear cookie and redirect to login
  return new Response(null, {
    status: 302,
    headers: {
      'Location': '/admin/login',
      'Set-Cookie': 'admin_session=; Path=/admin; HttpOnly; Max-Age=0; SameSite=Strict',
    },
  });
}

/**
 * View logs handler
 */
export async function adminLogsHandler(req: Request, state: RequestState): Promise<Response> {
  adminAuthMiddleware(req, state);

  if (!state.admin?.authenticated) {
    return new Response(getLoginPageHTML(), {
      status: 401,
      headers: { 'Content-Type': 'text/html' },
    });
  }

  const logs = getRecentLogsWithProvider(50);

  return new Response(getLogsPageHTML(logs), {
    status: 200,
    headers: { 'Content-Type': 'text/html' },
  });
}

/**
 * Register all admin routes
 */
export function registerAdminRoutes(router: Router): void {
  // Dashboard & Auth
  router.get('/admin', adminDashboardHandler);
  router.get('/admin/login', adminLoginPageHandler);
  router.post('/admin/login', adminLoginHandler);
  router.post('/admin/logout', adminLogoutHandler);

  // Logs
  router.get('/admin/logs', adminLogsHandler);

  // API Keys Management (v0.0.2+)
  router.get('/admin/api-keys', adminAPIKeysHandler);
  router.post('/admin/api-keys', adminAPIKeysHandler);

  // API Keys - Single key operations
  // Using query params for simplicity: /admin/api-keys?action=get&id=sk_proxy_xxx
  // Or direct routes if router supports path params
}
