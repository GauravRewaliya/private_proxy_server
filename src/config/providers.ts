/**
 * Provider Configuration with Route-Based Rules
 * No regex, no header extraction - just environment variables + route rules
 */

import type { ProviderConfig } from './rules';

/**
 * Provider: OpenAI
 */
export const px_openai: ProviderConfig = {
  name: 'OpenAI',
  base_url: '{openai_base_url}',  // Uses variable substitution
  routes: [
    {
      url: '/v1/chat/completions',
      method: 'POST',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {openai_key}',
          },
        },
      ],
    },
    {
      url: '/v1/models',
      method: 'GET',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {openai_key}',
          },
        },
      ],
    },
    {
      url: '/v1/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {openai_key}',
          },
        },
      ],
    },
  ],
};

/**
 * Provider: Serper (Google Search) - FREE! 100/month
 */
export const px_serper: ProviderConfig = {
  name: 'Serper (Google Search)',
  base_url: '{serper_base_url}',
  routes: [
    {
      url: '/search',
      method: 'POST',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'X-API-KEY',
            value: '{serper_key}',
          },
        },
      ],
    },
    {
      url: '/news',
      method: 'POST',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'X-API-KEY',
            value: '{serper_key}',
          },
        },
      ],
    },
    {
      url: '/images',
      method: 'POST',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'X-API-KEY',
            value: '{serper_key}',
          },
        },
      ],
    },
    {
      url: '/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'X-API-KEY',
            value: '{serper_key}',
          },
        },
      ],
    },
  ],
};

/**
 * Provider: SerpAPI with query param auth
 */
export const px_serpapi: ProviderConfig = {
  name: 'SerpAPI',
  base_url: '{serpapi_base_url}',
  routes: [
    {
      url: '/search',
      method: 'GET',
      config: [
        {
          type: 'replace_query_param',
          data: {
            key: 'api_key',
            value: '{serpapi_key}',
          },
        },
      ],
    },
    {
      url: '/*',
      method: 'ALL',
      config: [
        {
          type: 'replace_query_param',
          data: {
            key: 'api_key',
            value: '{serpapi_key}',
          },
        },
      ],
    },
  ],
};

/**
 * Provider: Gemini
 * Uses x-goog-api-key header for authentication
 */
export const px_gemini: ProviderConfig = {
  name: 'Google Gemini',
  base_url: '{gemini_base_url}',
  routes: [
    {
      url: '/v1beta/models',
      method: 'GET',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'x-goog-api-key',
            value: '{gemini_key}',
          },
        },
      ],
    },
    {
      url: '/v1beta/models/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'x-goog-api-key',
            value: '{gemini_key}',
          },
        },
      ],
    },
    {
      url: '/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'x-goog-api-key',
            value: '{gemini_key}',
          },
        },
      ],
    },
  ],
};

/**
 * Provider: Anthropic Claude
 */
export const px_anthropic: ProviderConfig = {
  name: 'Anthropic Claude',
  base_url: '{anthropic_base_url}',
  routes: [
    {
      url: '/v1/messages',
      method: 'POST',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'x-api-key',
            value: '{anthropic_key}',
          },
        },
        {
          type: 'add_header',
          data: {
            key: 'anthropic-version',
            value: '2023-06-01',
          },
        },
      ],
    },
    {
      url: '/v1/models',
      method: 'GET',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'x-api-key',
            value: '{anthropic_key}',
          },
        },
      ],
    },
    {
      url: '/v1/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'x-api-key',
            value: '{anthropic_key}',
          },
        },
      ],
    },
  ],
};

/**
 * Provider: Grok (X.ai)
 * Uses Bearer token authentication
 */
export const px_grok: ProviderConfig = {
  name: 'Grok',
  base_url: '{grok_base_url}',
  routes: [
    {
      url: '/v1/chat/completions',
      method: 'POST',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {grok_key}',
          },
        },
      ],
    },
    {
      url: '/v1/models',
      method: 'GET',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {grok_key}',
          },
        },
      ],
    },
    {
      url: '/v1/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {grok_key}',
          },
        },
      ],
    },
  ],
};

/**
 * Provider: Apify
 */
export const px_apify: ProviderConfig = {
  name: 'Apify',
  base_url: '{apify_base_url}',
  routes: [
    {
      url: '/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {apify_key}',
          },
        },
      ],
    },
  ],
};

/**
 * Provider: Hyperbrowser (Browser Automation)
 * Uses x-api-key header for authentication
 */
export const px_hyperbrowser: ProviderConfig = {
  name: 'Hyperbrowser',
  base_url: '{hyperbrowser_base_url}',
  routes: [
    {
      url: '/profile',
      method: 'POST',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'x-api-key',
            value: '{hyperbrowser_key}',
          },
        },
      ],
    },
    {
      url: '/profile/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'x-api-key',
            value: '{hyperbrowser_key}',
          },
        },
      ],
    },
    {
      url: '/session',
      method: 'POST',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'x-api-key',
            value: '{hyperbrowser_key}',
          },
        },
      ],
    },
    {
      url: '/session/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'x-api-key',
            value: '{hyperbrowser_key}',
          },
        },
      ],
    },
    {
      url: '/task/*',
      method: 'POST',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'x-api-key',
            value: '{hyperbrowser_key}',
          },
        },
      ],
    },
    {
      url: '/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'x-api-key',
            value: '{hyperbrowser_key}',
          },
        },
      ],
    },
  ],
};

/**
 * Provider: Pipedream with workspace/project context
 * ✅ DYNAMIC OAUTH TOKEN MANAGEMENT
 * Uses {pipedream_auth_key} variable which automatically:
 *   - Fetches fresh OAuth token via client credentials flow
 *   - Caches token with TTL (expires_in - 15min buffer)
 *   - Refreshes token on expiry
 *   - No user intervention needed - just use px_pipedream!
 */
export const px_pipedream: ProviderConfig = {
  name: 'Pipedream',
  base_url: '{pipedream_base_url}',
  routes: [
    {
      url: '/v1/oauth/token',
      method: 'POST',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Content-Type',
            value: 'application/json',
          },
        },
      ],
    },
    {
      url: '/v1/connect/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {pipedream_auth_key}',
          },
        },
        {
          type: 'set_header',
          data: {
            key: 'X-PD-Environment',
            value: 'development',
          },
        },
      ],
    },
    {
      url: '/v1/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {pipedream_auth_key}',
          },
        },
      ],
    },
    {
      url: '/workspaces/{workspace_id}/projects/{project_id}',
      method: 'GET',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {pipedream_auth_key}',
          },
        },
      ],
    },
    {
      url: '/sources',
      method: 'GET',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {pipedream_auth_key}',
          },
        },
      ],
    },
    {
      url: '/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {pipedream_auth_key}',
          },
        },
      ],
    },
  ],
};

/**
 * Provider: LinkedIn (Cookie-based authentication)
 * Uses session cookies for authentication
 * Cookies should be stored in env as a single string with all session cookies
 */
export const px_linkedin: ProviderConfig = {
  name: 'LinkedIn',
  base_url: '{linkedin_base_url}',
  routes: [
    {
      url: '/litms/api/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Cookie',
            value: '{linkedin_cookies}',
          },
        },
        {
          type: 'set_header',
          data: {
            key: 'Accept-Language',
            value: 'en-US,en;q=0.9',
          },
        },
      ],
    },
    {
      url: '/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Cookie',
            value: '{linkedin_cookies}',
          },
        },
        {
          type: 'set_header',
          data: {
            key: 'Accept-Language',
            value: 'en-US,en;q=0.9',
          },
        },
      ],
    },
  ],
};

/**
 * Provider: JSONPlaceholder (Free public API - no auth needed)
 * Perfect for testing the proxy with real network requests
 */
export const px_test: ProviderConfig = {
  name: 'JSONPlaceholder (Test)',
  base_url: 'https://jsonplaceholder.typicode.com',
  routes: [
    {
      url: '/posts',
      method: 'GET',
      config: [],
    },
    {
      url: '/posts/{id}',
      method: 'GET',
      config: [],
    },
    {
      url: '/comments',
      method: 'GET',
      config: [],
    },
    {
      url: '/users',
      method: 'GET',
      config: [],
    },
    {
      url: '/*',
      method: 'ALL',
      config: [],
    },
  ],
};

/**
 * All providers by proxy key
 */
export const providers: Record<string, ProviderConfig> = {
  px_openai,
  px_serper,
  px_serpapi,
  px_gemini,
  px_anthropic,
  px_grok,
  px_apify,
  px_hyperbrowser,
  px_pipedream,
  px_linkedin,
  px_test,
};

/**
 * Get provider config by proxy key
 */
export function getProviderConfig(proxyKey: string): ProviderConfig | null {
  return providers[proxyKey] || null;
}
