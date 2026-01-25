/**
 * Admin API Keys Management
 * Generate, manage, and revoke API keys for applications
 * v0.0.2: Dynamic API key management system
 */

import type { RequestState } from '../types/index';
import { generateAPIKey, getAllAPIKeys, revokeAPIKey } from '../services/api-key-manager';
import { providers } from '../config/providers';
import { adminAuthMiddleware } from './admin-middleware';

/**
 * API Keys Management Page HTML
 */
function getAPIKeysPageHTML(): string {
  return `<!DOCTYPE html>
<html>
<head>
  <title>API Keys Management</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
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
    }
    .nav a {
      padding: 10px 16px;
      background: #667eea;
      color: white;
      text-decoration: none;
      border-radius: 4px;
      font-size: 14px;
      transition: background 0.2s;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .nav a i {
      font-size: 14px;
    }
    .nav a:hover {
      background: #5568d3;
    }

    .app-group {
      background: white;
      border-radius: 8px;
      margin-bottom: 15px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
      overflow: hidden;
    }
    .app-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 15px 20px;
      background: #f9f9f9;
      border-bottom: 1px solid #eee;
      cursor: pointer;
      user-select: none;
    }
    .app-header:hover {
      background: #f0f0f0;
    }
    .app-header-left {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: 1;
    }
    .toggle-arrow {
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s;
      width: 24px;
    }
    .toggle-arrow i {
      font-size: 16px;
      color: #667eea;
    }
    .toggle-arrow.collapsed {
      transform: rotate(-90deg);
    }
    .app-name-header {
      font-size: 16px;
      font-weight: 600;
      color: #333;
    }
    .key-count {
      font-size: 12px;
      color: #999;
      margin-left: 10px;
    }
    .app-actions {
      display: flex;
      gap: 10px;
    }
    .btn-add {
      background: #28a745;
      color: white;
      border: none;
      border-radius: 4px;
      width: 32px;
      height: 32px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s;
      padding: 0;
    }
    .btn-add i {
      font-size: 16px;
      color: white;
    }
    .btn-add:hover {
      background: #218838;
    }

    .app-keys {
      padding: 15px 20px;
      display: none;
    }
    .app-keys.open {
      display: block;
    }
    .key-item {
      background: #f9f9f9;
      border: 1px solid #eee;
      border-radius: 6px;
      padding: 12px;
      margin-bottom: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .key-info {
      flex: 1;
    }
    .key-id {
      font-family: monospace;
      background: white;
      padding: 4px 8px;
      border-radius: 3px;
      font-size: 11px;
      color: #667eea;
      font-weight: 600;
      margin-bottom: 4px;
      display: inline-block;
      border: 1px solid #eee;
    }
    .key-meta {
      font-size: 12px;
      color: #666;
      margin-top: 4px;
    }
    .badge {
      display: inline-block;
      padding: 3px 6px;
      border-radius: 3px;
      font-size: 10px;
      font-weight: 600;
    }
    .badge-active {
      background: #d4edda;
      color: #155724;
    }
    .badge-revoked {
      background: #f8d7da;
      color: #721c24;
    }
    .key-actions {
      display: flex;
      gap: 8px;
    }
    .btn-small {
      padding: 6px 10px;
      font-size: 11px;
      border: none;
      border-radius: 3px;
      cursor: pointer;
      font-family: inherit;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .btn-small i {
      flex-shrink: 0;
      font-size: 13px;
    }
    .btn-copy {
      background: #6c757d;
      color: white;
    }
    .btn-copy:hover {
      background: #5a6268;
    }
    .btn-revoke {
      background: #dc3545;
      color: white;
    }
    .btn-revoke:hover {
      background: #c82333;
    }

    .empty {
      text-align: center;
      padding: 40px;
      color: #999;
    }

    .modal {
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      z-index: 1000;
      align-items: center;
      justify-content: center;
    }
    .modal.active {
      display: flex;
    }
    .modal-content {
      background: white;
      padding: 30px;
      border-radius: 8px;
      width: 90%;
      max-width: 500px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
    }
    .modal-content h2 {
      margin-bottom: 20px;
      font-size: 20px;
    }
    .form-group {
      margin-bottom: 15px;
    }
    label {
      display: block;
      margin-bottom: 5px;
      font-weight: 600;
      font-size: 14px;
    }
    input, textarea {
      width: 100%;
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-family: inherit;
      font-size: 14px;
    }
    input:focus, textarea:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }
    .form-actions {
      display: flex;
      gap: 10px;
      margin-top: 20px;
    }
    .btn-submit, .btn-cancel {
      flex: 1;
      padding: 10px;
      border: none;
      border-radius: 4px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
    }
    .btn-submit {
      background: #28a745;
      color: white;
    }
    .btn-submit:hover {
      background: #218838;
    }
    .btn-cancel {
      background: #e9ecef;
      color: #333;
    }
    .btn-cancel:hover {
      background: #dee2e6;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="container">
      <h1>API Keys Management</h1>
      <div class="nav">
        <a href="/admin"><i class="fas fa-arrow-left"></i> Back to Dashboard</a>
      </div>
    </div>
  </div>

  <div class="container">
    <h2 style="font-size: 18px; margin-bottom: 15px;">Providers & API Keys</h2>
    <div id="providersList"></div>
  </div>

  <!-- Generate Key Modal -->
  <div id="generateModal" class="modal">
    <div class="modal-content">
      <h2>Generate New API Key</h2>
      <form onsubmit="handleGenerateKey(event)">
        <div class="form-group">
          <label>Provider *</label>
          <input type="text" id="appName" required placeholder="e.g., px_openai" disabled>
        </div>
        <div class="form-group">
          <label>Key Title *</label>
          <input type="text" id="keyTitle" required placeholder="e.g., Production, Testing, ChatGPT Integration">
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea id="description" placeholder="Optional description of this key's purpose"></textarea>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn-submit">Generate Key</button>
          <button type="button" class="btn-cancel" onclick="closeGenerateModal()">Cancel</button>
        </div>
      </form>
    </div>
  </div>

  <script>
    let currentAppName = null;

    function openGenerateModal(appName) {
      currentAppName = appName;
      document.getElementById('appName').value = appName || '';
      document.getElementById('keyTitle').value = '';
      document.getElementById('description').value = '';
      document.getElementById('generateModal').classList.add('active');
    }

    function closeGenerateModal() {
      document.getElementById('generateModal').classList.remove('active');
      currentAppName = null;
    }

    async function handleGenerateKey(event) {
      event.preventDefault();
      const appName = document.getElementById('appName').value;
      const title = document.getElementById('keyTitle').value;
      const description = document.getElementById('description').value;

      try {
        const response = await fetch('/admin/api-keys', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ appName, title, description: description || null })
        });
        const result = await response.json();
        if (result.success) {
          closeGenerateModal();
          loadProvidersWithKeys();
        } else {
          alert('Error: ' + result.error);
        }
      } catch (error) {
        alert('Error generating key: ' + error.message);
      }
    }

    function toggleProvider(providerKey) {
      const keysContainer = document.getElementById(\`keys-\${providerKey}\`);
      const arrow = document.getElementById(\`arrow-\${providerKey}\`);
      const icon = arrow.querySelector('i');
      keysContainer.classList.toggle('open');
      arrow.classList.toggle('collapsed');
      // Swap chevron icon
      if (icon.classList.contains('fa-chevron-right')) {
        icon.classList.remove('fa-chevron-right');
        icon.classList.add('fa-chevron-down');
      } else {
        icon.classList.remove('fa-chevron-down');
        icon.classList.add('fa-chevron-right');
      }
    }

    async function loadProvidersWithKeys() {
      try {
        // Fetch all API keys
        const response = await fetch('/admin/api-keys', {
          headers: { 'Accept': 'application/json' }
        });
        const result = await response.json();
        const providersList = document.getElementById('providersList');

        // Fetch available providers
        const providersResponse = await fetch('/admin/api-keys?type=providers');
        const providersData = await providersResponse.json();
        const providers = providersData.providers || [];

        // Group keys by provider
        const providerGroups = {};
        if (result.keys && result.keys.length > 0) {
          result.keys.forEach(key => {
            const providerKey = key.app_name;
            if (!providerGroups[providerKey]) {
              providerGroups[providerKey] = [];
            }
            providerGroups[providerKey].push(key);
          });
        }

        // Render ALL providers (even those without keys)
        providersList.innerHTML = providers.map(provider => {
          const providerKey = provider.key;
          const keys = providerGroups[providerKey] || [];
          return \`
            <div class="app-group">
              <div class="app-header" onclick="toggleProvider('\${providerKey}')">
                <div class="app-header-left">
                  <div class="toggle-arrow" id="arrow-\${providerKey}"><i class="fas fa-chevron-\${keys.length > 0 ? 'down' : 'right'}"></i></div>
                  <div class="app-name-header">\${provider.name}</div>
                  <div class="key-count">(\${keys.length} key\${keys.length !== 1 ? 's' : ''})</div>
                </div>
                <div class="app-actions">
                  <button class="btn-add" onclick="event.stopPropagation(); openGenerateModal('\${providerKey}')" title="Add new key for \${provider.name}"><i class="fas fa-plus"></i></button>
                </div>
              </div>
              <div class="app-keys \${keys.length > 0 ? 'open' : ''}" id="keys-\${providerKey}">
                \${keys.length > 0 ? keys.map(key => \`
                  <div class="key-item">
                    <div class="key-info">
                      <div style="font-size: 14px; font-weight: 600; color: #333; margin-bottom: 6px;">\${key.title || 'Unnamed Key'}</div>
                      <div class="key-id" onclick="copyToClipboard(event)" style="cursor: pointer;">\${key.proxy_auth_key}</div>
                      <div class="key-meta">
                        <span class="badge badge-\${key.status}">\${key.status.toUpperCase()}</span>
                        Created: \${new Date(key.created_at).toLocaleString()}
                        \${key.description ? ' | ' + key.description : ''}
                      </div>
                    </div>
                    <div class="key-actions">
                      <button class="btn-small btn-copy" onclick="copyKey('\${key.proxy_auth_key}', event)" title="Copy API key"><i class="fas fa-copy"></i><span>Copy</span></button>
                      <button class="btn-small btn-revoke" onclick="revokeKey('\${key.proxy_auth_key}', event)" title="Revoke this key"><i class="fas fa-trash"></i><span>Revoke</span></button>
                    </div>
                  </div>
                \`).join('') : '<div style="padding: 15px; color: #999; font-size: 13px;">No keys created yet. Click + to add one.</div>'}
              </div>
            </div>
          \`;
        }).join('');
      } catch (error) {
        console.error('Error loading providers:', error);
      }
    }

    function copyToClipboard(event) {
      const keyText = event.target.textContent;
      navigator.clipboard.writeText(keyText).then(() => {
        const original = event.target.textContent;
        event.target.textContent = 'Copied!';
        setTimeout(() => { event.target.textContent = original; }, 2000);
      });
    }

    function copyKey(proxyAuthKey, event) {
      event.stopPropagation();
      navigator.clipboard.writeText(proxyAuthKey).then(() => {
        const button = event.target.closest('button');
        const span = button.querySelector('span');
        const original = span.textContent;
        span.textContent = 'Copied!';
        setTimeout(() => { span.textContent = original; }, 2000);
      });
    }

    async function revokeKey(proxyAuthKey, event) {
      event.stopPropagation();
      if (!confirm('Are you sure you want to revoke this API key? All requests using this key will be rejected.')) {
        return;
      }
      try {
        const response = await fetch('/admin/api-keys?action=revoke', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ proxyAuthKey })
        });
        const result = await response.json();
        if (result.success) {
          alert('API key revoked successfully');
          loadProvidersWithKeys();
        } else {
          alert('Error: ' + result.error);
        }
      } catch (error) {
        alert('Error revoking key: ' + error.message);
      }
    }

    // Load providers and keys on page load
    document.addEventListener('DOMContentLoaded', loadProvidersWithKeys);
  </script>
</body>
</html>`;
}

/**
 * List all API keys
 */
export async function adminAPIKeysHandler(req: Request, state: RequestState): Promise<Response> {
  // Check authentication first
  adminAuthMiddleware(req, state);

  if (!state.admin?.authenticated) {
    return new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const url = new URL(req.url);
  const action = url.searchParams.get('action');
  const type = url.searchParams.get('type');
  const acceptHeader = req.headers.get('accept') || '';

  if (req.method === 'GET') {
    // Return providers list
    if (type === 'providers') {
      try {
        const providersList = Object.entries(providers).map(([key, config]) => ({
          key,
          name: config.name,
        }));
        return new Response(JSON.stringify({ success: true, providers: providersList }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (error) {
        return new Response(JSON.stringify({ success: false, error: (error as Error).message }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    // Return JSON if requested (from JavaScript fetch or Accept header includes json)
    if (acceptHeader.includes('application/json') || action === 'list') {
      try {
        const keys = getAllAPIKeys();
        return new Response(JSON.stringify({ success: true, keys }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (error) {
        return new Response(JSON.stringify({ success: false, error: (error as Error).message }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    // Default: Serve HTML page (for browser navigation)
    return new Response(getAPIKeysPageHTML(), {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    });
  }

  if (req.method === 'POST') {
    // Handle revoke action
    if (action === 'revoke') {
      try {
        const body = await req.json();
        const { proxyAuthKey } = body as { proxyAuthKey: string };

        if (!proxyAuthKey) {
          return new Response(JSON.stringify({ success: false, error: 'API key required' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        const success = revokeAPIKey(proxyAuthKey);

        return new Response(
          JSON.stringify({
            success,
            message: success ? 'API key revoked successfully' : 'Failed to revoke key',
          }),
          {
            status: success ? 200 : 400,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      } catch (error) {
        return new Response(JSON.stringify({ success: false, error: (error as Error).message }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    // Generate new API key (default POST action)
    try {
      const body = await req.json();
      const { appName, title, description } = body as {
        appName: string;
        title?: string;
        description?: string;
      };

      if (!appName) {
        return new Response(JSON.stringify({ success: false, error: 'Provider name required' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (!title) {
        return new Response(JSON.stringify({ success: false, error: 'Key title required' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const result = generateAPIKey(appName, title, description);

      return new Response(JSON.stringify({ success: true, ...result }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (error) {
      return new Response(JSON.stringify({ success: false, error: (error as Error).message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  return new Response('Method not allowed', { status: 405 });
}
