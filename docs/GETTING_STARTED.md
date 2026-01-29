# Getting Started Guide

Welcome to Self Proxy Server! This guide will help you set up and run the proxy in minutes.

## Table of Contents

- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Server](#running-the-server)
- [First Request](#first-request)
- [Admin Panel](#admin-panel)
- [API Keys (v0.0.2+)](#api-keys)
- [Common Tasks](#common-tasks)
- [Troubleshooting](#troubleshooting)

---

## Installation

### Prerequisites

- **Bun** 1.0+ - [Install Bun](https://bun.sh)
- **Node.js** 18+ (optional, for development)
- **Git** (to clone the repo)

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd self_proxy_server
```

### Step 2: Install Dependencies

```bash
bun install
```

This installs all required packages including Bun types and TypeScript.

### Step 3: Create Environment File

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```bash
# Server Configuration
PORT=3000
HOST=localhost

# Admin Panel
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_secure_password

# API Keys (add as needed)
OPENAI_KEY=sk-...
GEMINI_KEY=...
```

See [Configuration Reference](./config/SETUP.md) for all available options.

---

## Configuration

### Minimal Setup

At minimum, you need:

```env
PORT=3000
ADMIN_USERNAME=admin
ADMIN_PASSWORD=password123
```

### Add API Providers

To use a provider (e.g., OpenAI), add its credentials:

```env
OPENAI_KEY=sk-your-openai-key
OPENAI_BASE_URL=https://api.openai.com
```

### LinkedIn with Cookies

For LinkedIn session-based auth:

```env
LINKEDIN_BASE_URL=https://www.linkedin.com
LINKEDIN_COOKIES=JSESSIONID=ABC123; li_a=XYZ789; ...
```

See [Configuration Reference](./config/SETUP.md) for provider-specific setup.

---

## Running the Server

### Development Mode (Hot Reload)

Perfect for development and testing:

```bash
bun run dev
```

The server will start on `http://localhost:3000` and automatically reload when you change files.

### Production Mode

For production deployments:

```bash
bun run start
```

Or directly:

```bash
bun run src/index.ts
```

### Verify Server is Running

```bash
curl http://localhost:3000/health
```

Expected response:

```json
{
  "status": "ok",
  "timestamp": "2025-01-25T10:30:00Z"
}
```

---

## First Request

### 1. Make a Proxy Request

Using a configured provider (e.g., `px_test` - JSONPlaceholder):

```bash
curl http://localhost:3000/posts \
  -H "Authorization: Bearer px_test"
```

This proxies the request to `https://jsonplaceholder.typicode.com/posts`.

### 2. Try OpenAI (if configured)

```bash
curl -X POST http://localhost:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer px_openai" \
  -d '{
    "model": "gpt-4",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

The proxy will:
- Recognize `px_openai` from Authorization header
- Inject your `OPENAI_KEY` automatically
- Forward to OpenAI API
- Log the request/response (sanitized)
- Cache the response for identical future requests

### 3. Check Admin Dashboard

Open `http://localhost:3000/admin` in your browser and log in with:
- Username: `admin`
- Password: `password123` (or your configured password)

You'll see:
- Total requests
- Unique requests
- Cache hits
- Cache hit rate

---

## Admin Panel

### Login

1. Go to `http://localhost:3000/admin/login`
2. Enter credentials from `.env` (default: `admin` / `password123`)
3. Your session token is stored in an HTTP-only cookie

### Dashboard

View real-time statistics:

- **Total Requests** - All requests made through the proxy
- **Unique Requests** - Deduplicated requests (same method + URL + body)
- **Cache Hits** - Responses served from cache
- **Cache Hit Rate** - Percentage of requests served from cache

### View Logs

Click "View Logs" to see detailed request/response history:

- Request timestamp
- Provider name
- HTTP method
- URL
- Response status code
- Response time
- Cache hits for that request
- Response body preview

### Logout

Click "Logout" to destroy your session and clear the cookie.

---

## API Keys (v0.0.2+)

> ✨ **New in v0.0.2:** Generate unique API keys per application for better tracking and security.

### Why Use API Keys?

```
Without API Keys:
- Can't tell which app made the request
- Hard to revoke access per app
- No application-level tracking

With API Keys:
- Know exactly which app made each request
- Revoke access to specific app instantly
- Track usage per application
- Better security and auditability
```

### Generate Your First API Key

**Step 1: Go to API Keys Section**

```
Admin Dashboard → API Keys tab
```

**Step 2: Click "Generate New Key"**

```
Form fields:
- App Name: "My Chat App"
- Description: "ChatGPT-like app for customers"
- Allowed Providers: [select or leave blank for all]

Click: "Generate Key"
```

**Step 3: Copy the Key**

```
⚠️ SAVE THIS IMMEDIATELY - You won't see it again!

API Key: sk_proxy_abc123def456ghi789jkl012mno
Key ID: sk_proxy_abc123def456
Created: 2025-01-25 10:30 UTC
```

**Step 4: Use in Requests**

```bash
curl -X POST http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer sk_proxy_abc123def456ghi789jkl012mno" \
  -H "Content-Type: application/json" \
  -d '{...}'
```

### Restrict Direct Provider Access (Optional)

To require API keys and block direct provider key access:

```env
DIRECT_ACCESS=false
```

With this setting:
- ✅ Generated API keys work
- ❌ Direct provider keys (px_openai, etc.) don't work
- ✅ Better security and tracking

### View Usage by API Key

**Admin Dashboard:**

```
Logs tab → Filter by "API Key ID"

See:
- Which app made the request
- When it was made
- Which provider was used
- Response time and status
```

### Revoke an API Key

If an app is compromised or no longer needed:

```
Admin Dashboard → API Keys
Find the key → Click "Revoke"
Confirm deletion

Immediately:
- All requests with that key get 401
- That app loses access
- Generate new key when ready
```

### More Details on API Keys

For complete information on API keys, see **[v0.0.2 Release Notes](./versions/v0.0.2.md)** which covers:
- Generating keys via admin API
- Using keys in code
- Key rotation strategies
- Zero-downtime key updates
- Monitoring usage
- Multi-app setup
- Security best practices

---

## Common Tasks

### Adding a New Provider

1. Define provider config in `src/config/providers.ts`
2. Add environment variables to `.env`
3. Restart the server
4. Start using the provider key in requests

Example - Add a custom API:

```env
# .env
MY_CUSTOM_API_KEY=secret123
MY_CUSTOM_API_URL=https://api.example.com
```

```typescript
// src/config/providers.ts
export const px_custom: ProviderConfig = {
  name: 'My Custom API',
  base_url: '{my_custom_api_url}',
  routes: [
    {
      url: '/*',
      method: 'ALL',
      config: [
        {
          type: 'set_header',
          data: {
            key: 'Authorization',
            value: 'Bearer {my_custom_api_key}',
          },
        },
      ],
    },
  ],
};
```

### Testing with .http Files

The project includes ready-to-use `.http` test files for all providers!

**Location:** `tests/http_files/`

**Available files:**
- `openai.http` - OpenAI examples
- `gemini.http` - Google Gemini
- `grok.http` - Grok API
- `anthropic.http` - Anthropic Claude
- `serper.http` - Serper search
- `serpapi.http` - SerpAPI
- `apify.http` - Apify
- `hyperbrowser.http` - Hyperbrowser
- `pipedream_custom.http` - Pipedream
- `linkedin-session.http` - LinkedIn with cookies

**How to use:**

1. **VS Code:** Install "REST Client" extension
   - Open `tests/http_files/grok.http`
   - Click "Send Request" above any request

2. **JetBrains IDEs:** Built-in support
   - Right-click file → Run
   - Or click the play icon

3. **Other tools:** Copy/paste into Postman, Insomnia, etc.

**Example from openai.http:**
```http
@base_url = http://localhost:3000
@apikey = px_openai

### Chat Completion
POST {{base_url}}/v1/chat/completions
Content-Type: application/json
Authorization: Bearer {{apikey}}

{
  "model": "gpt-4",
  "messages": [{"role": "user", "content": "Hello!"}]
}
```

### Debugging Requests

1. Check the admin panel logs
2. Look for sanitized headers (sensitive headers are stripped)
3. Review response status codes and times
4. Check cache hit rate to optimize repeated requests

---

## Troubleshooting

### Server Won't Start

**Error:** `Failed to start server`

Solution:
1. Check if port 3000 is already in use: `lsof -i :3000`
2. Change `PORT` in `.env` to a different port
3. Restart with `bun run dev`

### 404 on Requests

**Error:** `Cannot GET /provider-key/...`

Solutions:
- Verify provider key is correct (e.g., `px_openai` not `openai`)
- Check that environment variables are set
- Restart server after changing `.env`

### Credentials Not Working

**Error:** `401 Unauthorized` from provider API

Solutions:
1. Verify API key is correct in `.env`
2. Check provider base URL is correct
3. Verify header/param format matches provider requirements
4. Check admin panel logs for what headers are being sent

### Session Cookie Issues

**Error:** `401 Unauthorized` on admin dashboard

Solutions:
1. Clear browser cookies: Settings → Privacy → Clear cookies
2. Delete session and log in again
3. Check `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `.env`
4. Session expires after 24 hours, log in again

### Database Errors

**Error:** `Error writing to database`

Solutions:
1. Check disk space: `df -h`
2. Verify write permissions: `ls -l proxy.db`
3. Delete old database and restart: `rm proxy.db && bun run dev`
4. Check Bun version: `bun --version` (should be 1.0+)

---

## Next Steps

- **[Configuration Reference](./config/SETUP.md)** - Deep dive into all configuration options
- **[Version History](./versions/v0.0.1.md)** - See what's in v0.0.1
- **[Main README](../README.md)** - Full project documentation

---

## Performance Tips

1. **Use Provider Base URLs** - Set correct base URLs to minimize redirects
2. **Monitor Cache Hit Rate** - Optimize by caching frequent requests
3. **Check Response Times** - Identify slow provider APIs
4. **Clear Old Logs** - Periodically delete old database entries to maintain performance

---

## Getting Help

- Check the [Configuration Reference](./config/SETUP.md)
- Review example `.http` files in `tests/http_files/`
- Check server logs in console for errors
- Review request history in admin panel

**Happy proxying! 🚀**
