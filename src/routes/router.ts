/**
 * Route Router
 * Matches incoming requests to defined routes and executes handlers
 */

import type { RequestState } from '../types/index';

export interface RouteHandler {
  (req: Request, state: RequestState): Response | Promise<Response>;
}

export interface Route {
  method: string;
  path: string;
  handler: RouteHandler;
}

export class Router {
  private routes: Route[] = [];

  /**
   * Register a route
   */
  register(method: string, path: string, handler: RouteHandler) {
    this.routes.push({ method, path, handler });
  }

  /**
   * GET shorthand
   */
  get(path: string, handler: RouteHandler) {
    this.register('GET', path, handler);
  }

  /**
   * POST shorthand
   */
  post(path: string, handler: RouteHandler) {
    this.register('POST', path, handler);
  }

  /**
   * PUT shorthand
   */
  put(path: string, handler: RouteHandler) {
    this.register('PUT', path, handler);
  }

  /**
   * DELETE shorthand
   */
  delete(path: string, handler: RouteHandler) {
    this.register('DELETE', path, handler);
  }

  /**
   * PATCH shorthand
   */
  patch(path: string, handler: RouteHandler) {
    this.register('PATCH', path, handler);
  }

  /**
   * Match URL path to route pattern
   * Supports: /exact/path, /path/{param}, /path/*
   */
  private matchPath(pattern: string, url: string): Record<string, string> | null {
    const patternParts = pattern.split('/').filter(Boolean);
    const urlParts = url.split('/').filter(Boolean);

    const params: Record<string, string> = {};
    let patternIdx = 0;

    for (let urlIdx = 0; urlIdx < urlParts.length; urlIdx++) {
      if (patternIdx >= patternParts.length) {
        return null; // URL longer than pattern (unless wildcard)
      }

      const patternPart = patternParts[patternIdx];
      const urlPart = urlParts[urlIdx];

      if (patternPart === '*') {
        // Wildcard matches rest of path
        params['*'] = urlParts.slice(urlIdx).join('/');
        return params;
      }

      if (patternPart.startsWith('{') && patternPart.endsWith('}')) {
        // Parameter capture
        const paramName = patternPart.slice(1, -1);
        params[paramName] = urlPart;
        patternIdx++;
        continue;
      }

      if (patternPart === urlPart) {
        patternIdx++;
        continue;
      }

      return null; // No match
    }

    // Check if pattern has remaining non-wildcard parts
    if (patternIdx < patternParts.length) {
      return null;
    }

    return params;
  }

  /**
   * Handle incoming request
   */
  async handle(req: Request, state: RequestState): Promise<Response> {
    const method = req.method.toUpperCase();
    const url = new URL(req.url);
    const pathname = url.pathname;

    for (const route of this.routes) {
      if (route.method !== method) continue;

      const params = this.matchPath(route.path, pathname);
      if (!params) continue;

      // Attach path params to state
      state.params = params;

      return await route.handler(req, state);
    }

    // No route found
    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'content-type': 'application/json' },
    });
  }
}
