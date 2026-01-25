/**
 * Startup Logging Utility
 * Displays provider base URLs
 */

import { providers } from '../config/providers';
import { loadVariables, substituteVariables } from '../config/variables';

interface StartupConfig {
  host: string;
  port: number;
}

/**
 * Generate startup log with provider base URLs and routes
 */
export async function logStartup(config: StartupConfig): Promise<void> {
  const { host, port } = config;
  const baseUrl = `http://${host}:${port}`;
  const variables = loadVariables();

  const providerLogs = await Promise.all(
    Object.entries(providers).map(async ([proxyKey, provider]) => {
      const resolvedUrl = await substituteVariables(provider.base_url, variables);
      const routes = provider.routes
        .map((route) => `      ${String(route.method).padEnd(8)} ${route.url}`)
        .join('\n');
      return `  ${proxyKey.padEnd(15)} ${resolvedUrl}\n${routes}`;
    })
  );

  console.log(`
Server: ${baseUrl}

Providers:
${providerLogs.join('\n\n')}
`);
}
