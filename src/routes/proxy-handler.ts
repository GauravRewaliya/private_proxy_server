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

interface CleanedResponse {
  status: number;
  statusText: string;
  headers: Headers;
  body: string;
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
 * Build a set of headers from client request for comparison
 */
function extractClientHeaders(req: Request): Map<string, string> {
  const clientHeaders = new Map<string, string>();
  req.headers.forEach((value, key) => {
    clientHeaders.set(key.toLowerCase(), value);
  });
  return clientHeaders;
}

/**
 * Build a set of headers from parsed request for comparison
 */
function extractParsedHeaders(parsedRequest: ProcessedRequest): Map<string, string> {
  const parsedHeaders = new Map<string, string>();
  parsedRequest.headers.forEach((value, key) => {
    parsedHeaders.set(key.toLowerCase(), value);
  });
  return parsedHeaders;
}

/**
 * Clean response: Remove proxy-added modifications, restore original client data
 *
 * Logic:
 * final_response = original_response - (parsed_request - client_request)
 *
 * In other words:
 * - Start with original API response (headers, cookies, body)
 * - Identify what was added by proxy: headers/params in parsed_request but not in client_request
 * - Remove those proxy-added items from response
 * - Restore original client data (original auth header, original query params, etc.)
 */
function cleanResponse(
  client_request: Request,
  parsed_request: ProcessedRequest,
  original_response: Response,
  originalResponseBody: string
): CleanedResponse {
  const clientHeaders = extractClientHeaders(client_request);
  const parsedHeaders = extractParsedHeaders(parsed_request);
  const responseHeaders = new Headers(original_response.headers);

  console.log('🧹 Cleaning response: Removing proxy modifications');
  console.log('   ═══════════════════════════════════════════════════');

  // Identify headers that were in parsed_request (sent to API)
  // These should NOT appear in the final response to client
  // because they were internal proxy modifications
  const headersToRemoveFromResponse = new Set<string>();

  parsedHeaders.forEach((value, key) => {
    // These headers were sent by the proxy to the API, not from the original client
    // They should not be echoed back in the response
    headersToRemoveFromResponse.add(key);
  });

  console.log('   Headers sent to API (will remove from response):');
  headersToRemoveFromResponse.forEach((headerName) => {
    const value = parsedHeaders.get(headerName);
    const masked = headerName.includes('auth') ? maskSecret(value) : value;
    console.log(`     - ${headerName}: ${masked}`);
  });

  // Remove headers that were sent to API from the final response
  headersToRemoveFromResponse.forEach((headerName) => {
    if (responseHeaders.has(headerName)) {
      console.log(`     ✓ Removed from response: ${headerName}`);
      responseHeaders.delete(headerName);
    }
  });

  // RESTORE client's original values ONLY for headers that API actually returned
  // formula: final = original_response - parsed_request + client_request
  // This means: if API returned a header that was modified by proxy, restore to client's original value
  // Do NOT add request-only headers (Authorization, User-Agent, Accept, etc.) to response
  console.log('   Checking if any API response headers need value restoration:');

  // Request-only headers that should NEVER be in response
  // NOTE: authorization is kept to echo back client's proxy key (px_*)
  const requestOnlyHeaders = new Set([
    'user-agent',
    'accept',
    'accept-language',
    'accept-encoding',
    'host',
    'origin',
    'referer',
    'cookie',  // request cookies (set-cookie is response)
    'connection',
    'keep-alive',
    'x-api-key',
    'x-pd-environment',
  ]);

  // For each header in the response, check if it was modified by proxy
  // If yes, restore to client's original value
  responseHeaders.forEach((responseValue, key) => {
    const lowerKey = key.toLowerCase();
    const clientValue = clientHeaders.get(lowerKey);
    const parsedValue = parsedHeaders.get(lowerKey);

    // If this header exists in both client and parsed with DIFFERENT values,
    // it means proxy modified it - restore client's original
    if (clientValue && parsedValue && clientValue !== parsedValue) {
      const masked = lowerKey.includes('auth') ? maskSecret(clientValue) : clientValue;
      console.log(`     ↻ Restoring ${key}: ${masked} (was modified by proxy)`);
      responseHeaders.set(key, clientValue);
    }
  });

  console.log('   Removing any request-only headers that leaked into response:');
  requestOnlyHeaders.forEach((headerName) => {
    if (responseHeaders.has(headerName)) {
      console.log(`     ✗ Removed request-only header: ${headerName}`);
      responseHeaders.delete(headerName);
    }
  });

  // IMPORTANT: Remove Content-Encoding header because response.text() already decompresses the body
  // If we keep it, client will try to decompress already-decompressed data → "incorrect header check" error
  if (responseHeaders.has('content-encoding')) {
    console.log('     ✗ Removed content-encoding (body already decompressed by proxy)');
    responseHeaders.delete('content-encoding');
  }
  // Also remove transfer-encoding as we're sending the full body
  if (responseHeaders.has('transfer-encoding')) {
    console.log('     ✗ Removed transfer-encoding');
    responseHeaders.delete('transfer-encoding');
  }

  // Restore client's original Authorization header (echo back their proxy key)
  const clientAuth = clientHeaders.get('authorization');
  if (clientAuth) {
    console.log(`     + Restored authorization: ${maskSecret(clientAuth)}`);
    responseHeaders.set('authorization', clientAuth);
  }

  // Parse query params from client request and parsed request
  console.log('   Query parameters:');
  const clientUrl = new URL(client_request.url);
  const parsedUrl = new URL(parsed_request.targetUrl);

  const clientParams = new Set<string>();
  clientUrl.searchParams.forEach((_, key) => {
    clientParams.add(key.toLowerCase());
  });

  const parsedParams = new Set<string>();
  parsedUrl.searchParams.forEach((_, key) => {
    parsedParams.add(key.toLowerCase());
  });

  // Identify proxy-added query params
  const proxyAddedParams = new Set<string>();
  parsedParams.forEach((param) => {
    if (!clientParams.has(param)) {
      proxyAddedParams.add(param);
    }
  });

  console.log('     Proxy-added query params (noted for info):');
  proxyAddedParams.forEach((param) => {
    const value = parsedUrl.searchParams.get(param);
    console.log(`       - ${param}=${value}`);
  });

  console.log('     Original client query params:');
  clientParams.forEach((param) => {
    const value = clientUrl.searchParams.get(param);
    console.log(`       ✓ ${param}=${value}`);
  });

  console.log('   ═══════════════════════════════════════════════════');
  console.log('   Final cleaned response headers:');
  responseHeaders.forEach((value, key) => {
    const masked = key.includes('auth') ? maskSecret(value) : value;
    console.log(`     ${key}: ${masked}`);
  });

  return {
    status: original_response.status,
    statusText: original_response.statusText,
    headers: responseHeaders,
    body: originalResponseBody,
  };
}

/**
 * Proxy handler - forwards request to provider with rules applied
 *
 * Flow:
 * 1. Parse & transform request (apply rules, substitute vars, modify headers)
 *    → parsed_request
 * 2. Call actual API with parsed_request
 *    → original_response
 * 3. Compare and clean (remove internal modifications)
 *    → clean_response
 * 4. Return to client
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
    // ============================================================
    // STEP 1: Parse & transform request
    // ============================================================
    const parsed_request = await preprocessRequest(req, provider);

    // Log provider to database
    logProvider(provider.proxyKey, provider.name, provider.baseUrl);

    // Log request and check for cache
    const { request_id, request_hash, cached_response_id } = logRequest(
      provider.proxyKey,
      req.method,
      parsed_request.targetUrl,
      parsed_request.body as string | undefined,
      parsed_request.headers
    );

    // If cache hit and response available, return cached response
    if (cached_response_id && !['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
      console.log(`🎯 Cache hit for ${req.method} ${parsed_request.targetUrl}`);
      // For now, still fetch but log would contain cached data in a real implementation
    }

    // Log before sending - with masked secrets
    const headersLog: Record<string, string> = {};
    parsed_request.headers.forEach((value, key) => {
      const lowerKey = key.toLowerCase();
      const isSensitive = lowerKey.includes('auth') || lowerKey.includes('key') || lowerKey.includes('token');
      headersLog[key] = isSensitive ? maskSecret(value) : value;
    });

    const url = new URL(parsed_request.targetUrl);
    const paramsLog: Record<string, string> = {};
    url.searchParams.forEach((value, key) => {
      const isSensitive = key.toLowerCase().includes('key') || key.toLowerCase().includes('token');
      paramsLog[key] = isSensitive ? maskSecret(value) : value;
    });

    let bodyLog: string | null = null;
    if (parsed_request.body) {
      if (typeof parsed_request.body === 'string') {
        try {
          bodyLog = JSON.stringify(JSON.parse(parsed_request.body), null, 2);
        } catch {
          bodyLog = parsed_request.body.substring(0, 100);
        }
      } else {
        bodyLog = String(parsed_request.body).substring(0, 100);
      }
    }

    // Build curl equivalent for debugging
    let curlCmd = `curl -X ${req.method} "${parsed_request.targetUrl}"`;
    parsed_request.headers.forEach((value, key) => {
      const isSensitive = key.toLowerCase().includes('auth') || key.toLowerCase().includes('key') || key.toLowerCase().includes('token');
      const displayValue = isSensitive ? maskSecret(value) : value;
      curlCmd += ` \\\n  -H "${key}: ${displayValue}"`;
    });
    if (parsed_request.body && !['GET', 'HEAD'].includes(req.method)) {
      curlCmd += ` \\\n  -d '${parsed_request.body}'`;
    }

    console.log('→ REQUEST (Preprocessed curl equivalent)');
    console.log(curlCmd);
    console.log('\n→ REQUEST (Parsed details)', {
      provider: provider.name,
      method: req.method,
      url: parsed_request.targetUrl,
      headers: headersLog,
      queryParams: Object.keys(paramsLog).length > 0 ? paramsLog : null,
      body: bodyLog,
    });

    // ============================================================
    // STEP 2: Call actual API with parsed_request
    // ============================================================
    const startTime = Date.now();
    const original_response = await fetch(parsed_request.targetUrl, {
      method: req.method,
      headers: parsed_request.headers,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : parsed_request.body || req.body,
    });
    const responseTimeMs = Date.now() - startTime;

    // Read response body for logging
    const responseBody = await original_response.text();

    // Log response to database
    if (request_id) {
      logResponse(
        request_id,
        request_hash,
        original_response.status,
        responseBody,
        original_response.headers,
        responseTimeMs
      );
    }

    // Log response
    console.log('← RESPONSE', {
      provider: provider.name,
      status: original_response.status,
      statusText: original_response.statusText,
      contentType: original_response.headers.get('content-type'),
      responseTime: `${responseTimeMs}ms`,
    });

    // ============================================================
    // STEP 3: Compare & clean (remove proxy modifications)
    // Logic: remove (parsed_request - client_request) from original_response
    // ============================================================
    const cleaned = cleanResponse(
      req,                  // client_request
      parsed_request,       // parsed_request
      original_response,    // original_response
      responseBody          // originalResponseBody
    );

    // ============================================================
    // STEP 4: Return to client (cleaned response)
    // ============================================================
    return new Response(cleaned.body, {
      status: cleaned.status,
      statusText: cleaned.statusText,
      headers: cleaned.headers,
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
