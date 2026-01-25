# Self Proxy Server

> A high-performance, Bun-based proxy server with intelligent request routing, caching, and provider management.

[![Bun](https://img.shields.io/badge/bun->=1.0-f471b6)](https://bun.sh) [![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## 📋 Table of Contents

- [What is This?](#what-is-this)
- [Why Use This?](#why-use-this)
- [Key Features](#key-features)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Documentation](#documentation)
- [Providers](#providers)
- [Testing](#testing)
- [Version History](#version-history)

---

## What is This?

Self Proxy Server is a self-hosted API proxy that acts as an intelligent middleman between your applications and external APIs. It provides centralized request routing, credential management, automatic caching, and comprehensive logging—all without storing sensitive information in logs.

Think of it as a controlled gateway for all your API calls with built-in observability and security.

---

## Why Use This?

✅ **Centralized API Management** - Route all API calls through a single proxy
✅ **Secure Credential Handling** - Store and inject API keys/tokens without logging them
✅ **Automatic Caching** - Deduplicate identical requests and cache responses
✅ **Request Deduplication** - Same request? Get cached response without hitting the API again
✅ **Admin Dashboard** - Monitor all requests, responses, and cache statistics in real-time
✅ **Session Management** - Secure admin panel with HTTP-only session cookies
✅ **Provider Support** - Built-in configuration for 11+ popular APIs
✅ **Route-Based Rules** - Define per-route behavior (headers, query params, etc.)
✅ **No Regex Complexity** - Simple, maintainable configuration without regex
✅ **Bun-Powered** - Ultra-fast runtime with built-in SQLite and tooling

---

## Key Features

### 🚀 Core Features

- **Multi-Provider Support**: OpenAI, Google Gemini, Anthropic Claude, LinkedIn, Pipedream, and more
- **Smart Routing**: Route requests to different providers based on URL patterns
- **Credential Injection**: Store credentials as environment variables, inject automatically
- **Request Caching**: Automatic deduplication and response caching with hit tracking
- **Sensitive Data Protection**: Automatically strips auth headers/cookies from logs
- **Admin Dashboard**: Web UI for monitoring requests, responses, and statistics
- **Session Authentication**: Secure admin area with session token validation
- **SQLite Persistence**: All logs, metrics, and cache stored locally
- **Dynamic API Keys** (v0.0.2): Generate keys per application, track usage by app, revoke instantly

### 📊 Logging & Observability

- **Request Logging**: Method, URL, headers (sanitized), body
- **Response Logging**: Status code, headers (sanitized), body preview, response time
- **Cache Hit Tracking**: Monitor cache effectiveness and hit counts
- **Provider Metrics**: Track requests per provider and performance
- **Admin Dashboard**: Real-time statistics and request history

### 🔐 Security

- **No Credential Logging**: Sensitive headers never stored in logs
- **Session-Based Auth**: HTTP-only cookies for admin panel
- **Variable Substitution**: Keep credentials out of config files
- **Route-Based Control**: Define what headers/params per endpoint

---

## Quick Start

### Prerequisites

- [Bun](https://bun.sh) (v1.0+)
- Node.js 18+ (for development)

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd self_proxy_server

# Install dependencies
bun install

# Create .env file (see docs/config/SETUP.md)
cp .env.example .env
```

### Running the Server

**Development (with hot reload):**
```bash
bun run dev
```

**Production:**
```bash
bun run start
```

The server will start on `http://localhost:3000` (configurable via `PORT` env var).

### First Request

```bash
# Test the proxy
curl http://localhost:3000/health

# Access admin panel
# Open: http://localhost:3000/admin
# Login with credentials from .env (ADMIN_USERNAME, ADMIN_PASSWORD)
```

---

## Project Structure

```
self_proxy_server/
├── src/
│   ├── index.ts                 # Main server entry point
│   ├── config/
│   │   ├── providers.ts         # Provider configurations
│   │   ├── rules.ts            # Route-based rules system
│   │   ├── variables.ts         # Environment variable management
│   │   └── test                 # Test curl commands
│   ├── routes/
│   │   ├── router.ts           # HTTP router
│   │   └── proxy-handler.ts    # Proxy request handler
│   ├── middleware/
│   │   ├── proxy.ts            # Proxy middleware
│   │   └── request-logger.ts   # Request logging middleware
│   ├── services/
│   │   ├── db.ts               # SQLite database
│   │   ├── request-logger-db.ts # Request/response logging
│   │   └── token-manager.ts    # Token/credential management
│   ├── admin/
│   │   ├── admin-auth.ts       # Session management
│   │   ├── admin-middleware.ts # Auth middleware
│   │   └── admin-routes.ts     # Admin endpoints
│   ├── types/
│   │   └── index.ts            # TypeScript types
│   └── utils/
│       ├── startup-log.ts      # Startup logging
│       └── cache.ts            # Cache utilities
├── tests/
│   └── http_files/
│       ├── grok.http
│       ├── linkedin-session.http
│       └── ...
├── docs/
│   ├── GETTING_STARTED.md      # Getting started guide
│   ├── config/
│   │   └── SETUP.md            # Configuration reference
│   └── versions/
│       └── v0.0.1.md           # v0.0.1 release notes
├── package.json
└── README.md
```

---

## Documentation

- **[Getting Started Guide](./docs/GETTING_STARTED.md)** - Step-by-step setup instructions
- **[Configuration Reference](./docs/config/SETUP.md)** - Complete config options and provider setup
- **[v0.0.2 Release Notes](./docs/versions/v0.0.2.md)** - Latest version with API key management (IN DEV)
- **[v0.0.1 Release Notes](./docs/versions/v0.0.1.md)** - Initial release

---

## Providers

The proxy supports multiple providers out of the box:

| Provider | Auth Method | Status |
|----------|------------|--------|
| OpenAI | Bearer Token | ✅ Ready |
| Google Gemini | API Key Header | ✅ Ready |
| Anthropic Claude | API Key Header | ✅ Ready |
| Grok (X.ai) | Bearer Token | ✅ Ready |
| Serper | API Key Header | ✅ Ready |
| SerpAPI | Query Param | ✅ Ready |
| Apify | Bearer Token | ✅ Ready |
| Hyperbrowser | API Key Header | ✅ Ready |
| Pipedream | OAuth Token | ✅ Ready |
| LinkedIn | Session Cookies | ✅ Ready |
| JSONPlaceholder | None (Public) | ✅ Ready |

---

## Testing

### Run Tests

```bash
bun test
```

### HTTP Testing with `.http` Files

Test files are located in `tests/http_files/`:

**Available test files:**
- `openai.http` - OpenAI API examples
- `gemini.http` - Google Gemini examples
- `grok.http` - Grok API examples
- `anthropic.http` - Anthropic Claude examples
- `serper.http` - Serper search examples
- `serpapi.http` - SerpAPI examples
- `apify.http` - Apify examples
- `hyperbrowser.http` - Hyperbrowser examples
- `pipedream_custom.http` - Pipedream examples
- `linkedin-session.http` - LinkedIn with session cookies

**Using REST Client Tools:**

1. **VS Code REST Client Extension:**
   ```
   Open: tests/http_files/openai.http
   Click "Send Request" to test endpoints
   ```

2. **JetBrains IDEs (IntelliJ, WebStorm, etc.):**
   ```
   Right-click on .http file → Run
   ```

3. **Other tools:** Postman, Thunder Client, Insomnia

### Testing with curl

**Example: OpenAI API**
```bash
curl -X POST http://localhost:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer px_openai" \
  -d '{
    "model": "gpt-4",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

**Example: Test API (JSONPlaceholder)**
```bash
curl http://localhost:3000/posts \
  -H "Authorization: Bearer px_test"
```

**Example: LinkedIn with Cookies**
```bash
curl http://localhost:3000/litms/api/metadata/user \
  -H "Authorization: Bearer px_linkedin"
```

### Direct Testing

Use the `.http` files as templates for your own requests. Each file contains:
- Variables (`@base_url`, `@apikey`, etc.)
- Example requests
- Headers and body

Copy examples and modify for your needs.

---

## API Endpoints

### Health Check

```bash
GET /health
```

### Proxy Requests

Format:
```bash
METHOD /path/to/endpoint
Authorization: Bearer {provider-key}
```

Examples:
```bash
# OpenAI
POST /v1/chat/completions
Authorization: Bearer px_openai

# Google Gemini
GET /v1beta/models
Authorization: Bearer px_gemini

# LinkedIn
GET /litms/api/metadata/user
Authorization: Bearer px_linkedin

# Test API (no auth needed)
GET /posts
```

### Admin Panel

```
GET  /admin           # Dashboard (auth required)
GET  /admin/login     # Login page
POST /admin/login     # Login handler
POST /admin/logout    # Logout
GET  /admin/logs      # Request logs (auth required)
```

---

## Environment Variables

See [Configuration Reference](./docs/config/SETUP.md) for complete list.

```bash
PORT=3000
HOST=localhost
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_secure_password
```

---

## How It Works

### Request Flow

```
Client Request → Router → Middleware → Cache Check
  ├─ Hit? → Return cached response
  └─ Miss? → Apply Rules → Forward to API → Log → Cache → Return
```

### Caching Strategy

- **Deduplication**: Requests hashed by (method + base URL + body)
- **Hit Tracking**: Identical requests increment counter
- **Smart Lookup**: Same request returns latest cached response
- **Metrics**: Track total, unique, and hit count

### Security

- **Credential Isolation**: API keys stored only in environment
- **Sanitized Logging**: Auth headers never logged
- **Session Tokens**: Cryptographically secure UUIDs
- **HTTP-Only Cookies**: Cannot be accessed by JavaScript

---

## Version History

- **[v0.0.2](./docs/versions/v0.0.2.md)** - API Key Management (IN DEVELOPMENT)
  - Dynamic API key generation per application
  - DIRECT_ACCESS restriction setting
  - Request tracking by API key
  - Logs grouped by app and key
  - Better security and auditability

- **[v0.0.1](./docs/versions/v0.0.1.md)** - Initial Release (Jan 2025)
  - Core proxy functionality
  - Multi-provider support
  - Request caching and deduplication
  - Admin dashboard with authentication

---

## Contributing

Contributions welcome! Please:

1. Create a feature branch
2. Write tests
3. Follow code style
4. Submit PR

---

## License

MIT License

---

**Built with ❤️ using [Bun](https://bun.sh)**
