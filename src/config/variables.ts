/**
 * Global Variables
 * Can be static strings from environment or dynamic functions
 * Loaded from Bun.env at startup
 * Used in route rules for header replacement, URL manipulation, etc.
 */

export type VariableValue = string | undefined | (() => Promise<string | null>);

export interface GlobalVariables {
  [key: string]: VariableValue;
}

/**
 * Load all variables from environment
 * Can include both static strings and dynamic computed functions
 */
export function loadVariables(): GlobalVariables {
  // Import here to avoid circular dependency
  const { cache } = require('../utils/cache');

  return {
    // OpenAI
    openai_key: Bun.env.OPENAI_API_KEY,
    openai_base_url: Bun.env.OPENAI_BASE_URL || 'https://api.openai.com',

    // Gemini
    gemini_key: Bun.env.GEMINI_API_KEY,
    gemini_base_url: Bun.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com',

    // Anthropic
    anthropic_key: Bun.env.ANTHROPIC_API_KEY,
    anthropic_base_url: Bun.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com',

    // Grok (X.ai)
    grok_key: Bun.env.GROK_API_KEY,
    grok_base_url: Bun.env.GROK_BASE_URL || 'https://api.x.ai',

    // Serper (Google Search) - Free tier: 100/month
    serper_key: Bun.env.SERPER_API_KEY,
    serper_base_url: Bun.env.SERPER_BASE_URL || 'https://google.serper.dev',

    // SerpAPI
    serpapi_key: Bun.env.SERPAPI_API_KEY,
    serpapi_base_url: Bun.env.SERPAPI_BASE_URL || 'https://serpapi.com',

    // Apify
    apify_key: Bun.env.APIFY_API_KEY,
    apify_base_url: Bun.env.APIFY_BASE_URL || 'https://api.apify.com',

    // Hyperbrowser (Browser Automation)
    hyperbrowser_key: Bun.env.HYPERBROWSER_API_KEY,
    hyperbrowser_base_url: Bun.env.HYPERBROWSER_BASE_URL || 'https://api.hyperbrowser.ai/api',

    // Pipedream (OAuth-based with dynamic token)
    pipedream_base_url: Bun.env.PIPEDREAM_BASE_URL || 'https://api.pipedream.com',
    pipedream_client_id: Bun.env.PIPEDREAM_CLIENT_ID,
    pipedream_client_secret: Bun.env.PIPEDREAM_CLIENT_SECRET,
    pipedream_project_id: Bun.env.PIPEDREAM_PROJECT_ID,

    // Dynamic: Pipedream OAuth Access Token (auto-fetched and cached)
    pipedream_auth_key: async (): Promise<string | null> => {
      const cacheKey = 'pipedream:oauth_token';
      const ttlBuffer = 15 * 60; // 15 minutes

      // Check cache first
      const cached = cache.get(cacheKey) as string | null;
      if (cached) {
        console.log('🔐 pipedream_auth_key: Using cached token');
        return cached;
      }

      // Fetch new token
      console.log('🔄 pipedream_auth_key: Fetching fresh OAuth token...');
      try {
        const baseUrl = Bun.env.PIPEDREAM_BASE_URL || 'https://api.pipedream.com';
        const clientId = Bun.env.PIPEDREAM_CLIENT_ID;
        const clientSecret = Bun.env.PIPEDREAM_CLIENT_SECRET;

        if (!clientId || !clientSecret) {
          console.error('❌ pipedream_auth_key: Missing PIPEDREAM_CLIENT_ID or PIPEDREAM_CLIENT_SECRET');
          return null;
        }

        const response = await fetch(`${baseUrl}/v1/oauth/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            grant_type: 'client_credentials',
            client_id: clientId,
            client_secret: clientSecret,
          }),
        });

        if (!response.ok) {
          const error = await response.text();
          console.error(`❌ pipedream_auth_key: HTTP ${response.status} - ${error}`);
          return null;
        }

        const data = (await response.json()) as { access_token: string; expires_in: number };
        const token = data.access_token;
        const expiresIn = data.expires_in || 3600;
        const cacheTtl = Math.max(expiresIn - ttlBuffer, 60);

        cache.set(cacheKey, token, cacheTtl);
        console.log(`✅ pipedream_auth_key: Token cached (expires in ${Math.floor(cacheTtl / 60)} min)`);

        return token;
      } catch (error) {
        console.error(`❌ pipedream_auth_key: ${error instanceof Error ? error.message : String(error)}`);
        return null;
      }
    },

    // LinkedIn (Cookie-based authentication)
    linkedin_cookies: Bun.env.LINKEDIN_COOKIES,
    linkedin_base_url: Bun.env.LINKEDIN_BASE_URL || 'https://www.linkedin.com',

    // Generic/Custom
    custom_api_key: Bun.env.CUSTOM_API_KEY,
    custom_base_url: Bun.env.CUSTOM_BASE_URL,
  };
}

/**
 * Substitute variables in a string
 * Supports {variable_name} syntax
 * Handles both static strings and dynamic functions
 */
export async function substituteVariables(
  template: string,
  variables: GlobalVariables
): Promise<string> {
  let result = template;

  for (const [key, valueOrFunc] of Object.entries(variables)) {
    // Skip if variable not found
    if (!valueOrFunc) continue;

    // Handle function variables
    if (typeof valueOrFunc === 'function') {
      try {
        const dynamicValue = await valueOrFunc();
        if (dynamicValue) {
          result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), dynamicValue);
        }
      } catch (error) {
        console.error(`Error computing variable '${key}':`, error);
      }
    } else {
      // Handle static string variables
      result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), valueOrFunc);
    }
  }

  return result;
}

/**
 * TODO: Remain unused // May use in future
 * Get a variable value by key
 */
// export function getVariable(
//   key: string,
//   variables: GlobalVariables
// ): string | undefined {
//   return variables[key];
// }

/**
 * TODO: Remain unused // May use in future
 * Check if variable exists and has a value
 */
// export function hasVariable(
//   key: string,
//   variables: GlobalVariables
// ): boolean {
//   const value = variables[key];
//   return !!value && typeof value === 'string' && value.length > 0;
// }
