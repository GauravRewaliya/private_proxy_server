/**
 * Proxy Handler
 * Forwards requests to providers with rule transformations applied
 */

import type { RequestState } from '../types/index';
import { executeRules, getQueryParamRules, applyQueryParamRules } from '../config/rules';
import { substituteVariables } from '../config/variables';
import { logRequest, logResponse, logProvider, checkRequestCache } from '../services/request-logger-db';

/**
 * Mask secrets in strings - show only last 4 characters
 */
function maskSecret(value: string | undefined): string {
  if (!value) return '(empty)';
  if (value.length <= 4) return '****';
  return '*'.repeat(value.length - 4) + value.slice(-4);
}

interface ProcessedRequest {
  targetUrl: string;
  headers: Headers;
  body: BodyInit | undefined;
}

/**
 * Pre-process request: replace headers, transform URL, apply rules
 */
async function preprocessRequest(
  req: Request,
  provider: NonNullable<RequestState['provider']>
): Promise<ProcessedRequest> {
  // Headers that are client-specific and should never be forwarded to target API
  // These are handled automatically by fetch() or are only for proxy selection
  const CLIENT_ONLY_HEADERS = new Set([
    'host',           // Set by fetch based on target URL
    'user-agent',     // Set by fetch
    'content-length', // Calculated by fetch
    'origin',         // Client-specific
    'authorization',  // Used for proxy selection, not forwarded to target
  ]);

  console.log('📥 Incoming request:');
  const incomingHeaders: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    const masked = key.toLowerCase().includes('auth') ? maskSecret(value) : value;
    incomingHeaders[key] = masked;
    console.log(`  ${key}: ${masked}`);
  });

  // Substitute variables in base URL
  const baseUrl = await substituteVariables(provider.baseUrl, provider.variables);

  // Construct target URL
  const url = new URL(req.url);
  const targetPath = url.pathname.replace('/api', '');
  const targetUrl = new URL(targetPath, baseUrl);

  // Copy query params from original request
  url.searchParams.forEach((value, key) => {
    targetUrl.searchParams.append(key, value);
  });

  // Read request body first
  let bodyText = '';
  if (!['GET', 'HEAD'].includes(req.method)) {
    try {
      bodyText = await req.text();
    } catch (error) {
      console.warn('Failed to read request body:', error);
    }
  }

  // Filter headers: keep only ones that should be forwarded
  const filteredHeaders = new Headers();
  req.headers.forEach((value, key) => {
    if (!CLIENT_ONLY_HEADERS.has(key.toLowerCase())) {
      filteredHeaders.set(key, value);
    }
  });

  const reqWithBody = new Request(req.url, {
    method: req.method,
    headers: filteredHeaders,
    body: bodyText || undefined,
  });

  console.log('🔧 Applying rules from config:', provider.route.config?.length || 0, 'rules');

  // Execute rules to add/replace headers dynamically
  const { headers } = await executeRules(
    provider.route.config,
    reqWithBody,
    provider.variables
  );


  console.log('📤 Headers after rules applied:');
  const afterRulesHeaders: Record<string, string> = {};
  headers.forEach((value, key) => {
    const masked = key.toLowerCase().includes('auth') ? maskSecret(value) : value;
    afterRulesHeaders[key] = masked;
    console.log(`  ${key}: ${masked}`);
  });

  // Apply query param rules
  const { replace, add } = getQueryParamRules(provider.route.config);
  await applyQueryParamRules(targetUrl, replace, add, provider.variables);

  // Substitute variables in request body
  let processedBody = bodyText;
  if (processedBody) {
    processedBody = await substituteVariables(processedBody, provider.variables);
  }

  return {
    targetUrl: targetUrl.toString(),
    headers,
    body: processedBody || undefined,
  };
}

/**
 * Proxy handler - forwards request to provider with rules applied
 */
export async function proxyHandler(
  req: Request,
  state: RequestState
): Promise<Response> {
  const { provider } = state;

  if (!provider) {
    return new Response(JSON.stringify({ error: 'No provider configured' }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    });
  }

  try {
    // Pre-process request
    const processed = await preprocessRequest(req, provider);

    // Log provider to database
    logProvider(provider.proxyKey, provider.name, provider.baseUrl);

    // Log request and check for cache
    const { request_id, request_hash, cached_response_id } = logRequest(
      provider.proxyKey,
      req.method,
      processed.targetUrl,
      processed.body as string | undefined,
      processed.headers
    );

    // If cache hit and response available, return cached response
    if (cached_response_id && !['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
      console.log(`🎯 Cache hit for ${req.method} ${processed.targetUrl}`);
      // For now, still fetch but log would contain cached data in a real implementation
    }

    // Log before sending - with masked secrets
    const headersLog: Record<string, string> = {};
    processed.headers.forEach((value, key) => {
      const lowerKey = key.toLowerCase();
      const isSensitive = lowerKey.includes('auth') || lowerKey.includes('key') || lowerKey.includes('token');
      headersLog[key] = isSensitive ? maskSecret(value) : value;
    });

    const url = new URL(processed.targetUrl);
    const paramsLog: Record<string, string> = {};
    url.searchParams.forEach((value, key) => {
      const isSensitive = key.toLowerCase().includes('key') || key.toLowerCase().includes('token');
      paramsLog[key] = isSensitive ? maskSecret(value) : value;
    });

    let bodyLog: string | null = null;
    if (processed.body) {
      if (typeof processed.body === 'string') {
        try {
          bodyLog = JSON.stringify(JSON.parse(processed.body), null, 2);
        } catch {
          bodyLog = processed.body.substring(0, 100);
        }
      } else {
        bodyLog = String(processed.body).substring(0, 100);
      }
    }

    // Build curl equivalent for debugging
    let curlCmd = `curl -X ${req.method} "${processed.targetUrl}"`;
    processed.headers.forEach((value, key) => {
      const isSensitive = key.toLowerCase().includes('auth') || key.toLowerCase().includes('key') || key.toLowerCase().includes('token');
      const displayValue = isSensitive ? maskSecret(value) : value;
      curlCmd += ` \\\n  -H "${key}: ${displayValue}"`;
    });
    if (processed.body && !['GET', 'HEAD'].includes(req.method)) {
      curlCmd += ` \\\n  -d '${processed.body}'`;
    }

    console.log('→ REQUEST (Preprocessed curl equivalent)');
    console.log(curlCmd);
    console.log('\n→ REQUEST (Parsed details)', {
      provider: provider.name,
      method: req.method,
      url: processed.targetUrl,
      headers: headersLog,
      queryParams: Object.keys(paramsLog).length > 0 ? paramsLog : null,
      body: bodyLog,
    });

    // Forward request
    const startTime = Date.now();
    const response = await fetch(processed.targetUrl, {
      method: req.method,
      headers: processed.headers,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : processed.body || req.body,
    });
    const responseTimeMs = Date.now() - startTime;

    // Read response body for logging
    const responseBody = await response.text();

    // Log response to database
    if (request_id) {
      logResponse(
        request_id,
        request_hash,
        response.status,
        responseBody,
        response.headers,
        responseTimeMs
      );
    }

    // Log response
    console.log('← RESPONSE', {
      provider: provider.name,
      status: response.status,
      statusText: response.statusText,
      contentType: response.headers.get('content-type'),
      responseTime: `${responseTimeMs}ms`,
    });

    // Return response
    const responseHeaders = new Headers(response.headers);
    return new Response(responseBody, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('✗ PROXY ERROR', {
      provider: provider.name,
      error: errorMessage,
      stack: error instanceof Error ? error.stack : undefined,
    });
    return new Response(
      JSON.stringify({ error: 'Failed to forward request', message: errorMessage }),
      { status: 502, headers: { 'content-type': 'application/json' } }
    );
  }
}

/**
 * Health check endpoint
 */
export async function healthHandler(): Promise<Response> {
  return new Response(
    JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }),
    {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }
  );
}

/**
 * Info endpoint - returns current provider info
 */
export async function infoHandler(
  _req: Request,
  state: RequestState
): Promise<Response> {
  const { provider } = state;

  if (!provider) {
    return new Response(JSON.stringify({ error: 'No provider configured' }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    });
  }

  // Resolve variables in base URL
  const resolvedBaseUrl = await substituteVariables(provider.baseUrl, provider.variables);

  return new Response(
    JSON.stringify({
      provider: provider.name,
      proxyKey: provider.proxyKey,
      baseUrl: resolvedBaseUrl,
      route: {
        url: provider.route.url,
        method: provider.route.method,
      },
      pathParams: provider.pathParams,
    }),
    {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }
  );
}
