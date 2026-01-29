# Configuration Reference

Complete guide to configuring Self Proxy Server.

## Table of Contents

- [Overview](#overview)
- [Environment Variables](#environment-variables)
- [Server Configuration](#server-configuration)
- [Admin Panel](#admin-panel)
- [Providers](#providers)
  - [Supported Providers](#supported-providers)
  - [Provider Setup](#provider-setup)
- [Advanced Configuration](#advanced-configuration)
- [Variable Substitution](#variable-substitution)

---

## Overview

Configuration is done entirely through environment variables in `.env` file. The server loads them automatically via Bun's built-in `.env` support (no dotenv package needed).

### Quick Setup

```bash
# 1. Copy template
cp .env.example .env

# 2. Edit with your settings
nano .env

# 3. Restart server
bun run dev
```

---

## Environment Variables

### Format

```env
KEY=value
KEY_WITH_SPACES="quoted value"
KEY_WITH_EQUALS=value=with=equals
```

### Special Characters

- Use quotes for values with spaces: `VALUE="my api key"`
- Use URL encoding for special chars: `COOKIES=session%3D123`

---

## API Key Management (v0.0.2+)

### DIRECT_ACCESS

Default: `true` (backward compatible)

Control whether direct provider key access is allowed:

```env
DIRECT_ACCESS=true   # Allow both: px_openai and sk_proxy_... keys work
DIRECT_ACCESS=false  # Require generated keys: only sk_proxy_... works
```

**When to use `DIRECT_ACCESS=false` (recommended for production):**
- Multiple applications using your proxy
- Need to track usage per application
- Want to revoke access to specific apps
- Security-first setup

**Example:**

```env
# Secure production setup
DIRECT_ACCESS=false

# Generate API keys from admin panel
# Only generated keys (sk_proxy_...) will work
# Use one key per application
```

### API_KEY_PREFIX

Default: `sk_proxy_`

Customize the prefix for generated API keys:

```env
API_KEY_PREFIX=sk_proxy_  # Generates: sk_proxy_abc123...
API_KEY_PREFIX=app_key_   # Generates: app_key_abc123...
API_KEY_PREFIX=key_       # Generates: key_abc123...
```

### API_KEY_LENGTH

Default: `32`

Length of the random part of generated keys (not including prefix):

```env
API_KEY_LENGTH=32  # Default: 32 random characters
API_KEY_LENGTH=48  # Longer: 48 random characters
API_KEY_LENGTH=16  # Shorter: 16 random characters
```

---

## Server Configuration

### PORT

Default: `3000`

Set the server listening port:

```env
PORT=3000
```

Usage:
- Development: Set to `3000`
- Production: Use `8080`, `8000`, or your cloud provider's required port
- Docker: Expose the configured port

### HOST

Default: `localhost`

Set the server listening hostname:

```env
HOST=0.0.0.0
```

Options:
- `localhost` - Local connections only
- `127.0.0.1` - IPv4 localhost
- `0.0.0.0` - All interfaces (use in Docker/production)
- `::` - IPv6 all interfaces

---

## Admin Panel

### ADMIN_USERNAME

Default: `admin`

Username for admin panel login:

```env
ADMIN_USERNAME=admin
```

### ADMIN_PASSWORD

Default: None (authentication disabled if not set)

Password for admin panel login:

```env
ADMIN_PASSWORD=super_secret_password_123
```

**Security Tips:**
- Use strong passwords (12+ characters, mixed case, numbers, symbols)
- Change default username/password in production
- Session tokens expire after 24 hours (automatic)
- Sessions stored in-memory (cleared on restart)

### Session Settings

Sessions are automatically managed:

- **TTL**: 24 hours (86400 seconds)
- **Cookie**: `admin_session` (HTTP-only, Strict SameSite)
- **Token Format**: UUID v4 (cryptographically secure)
- **Storage**: In-memory (not persisted to disk)

---

## Providers

### Supported Providers

| Key | Provider | Auth Type | Setup |
|-----|----------|-----------|-------|
| `px_openai` | OpenAI | Bearer Token | [Setup](#openai) |
| `px_gemini` | Google Gemini | API Key Header | [Setup](#google-gemini) |
| `px_anthropic` | Anthropic Claude | API Key Header | [Setup](#anthropic-claude) |
| `px_grok` | Grok (X.ai) | Bearer Token | [Setup](#grok-xai) |
| `px_serper` | Serper (Google Search) | API Key Header | [Setup](#serper-google-search) |
| `px_serpapi` | SerpAPI | Query Param | [Setup](#serpapi) |
| `px_apify` | Apify | Bearer Token | [Setup](#apify) |
| `px_hyperbrowser` | Hyperbrowser | API Key Header | [Setup](#hyperbrowser) |
| `px_pipedream` | Pipedream | OAuth Token | [Setup](#pipedream) |
| `px_linkedin` | LinkedIn | Session Cookies | [Setup](#linkedin) |
| `px_test` | JSONPlaceholder (Test) | None | [Setup](#jsonplaceholder-test) |

### Provider Setup

#### OpenAI

**What it is:** OpenAI API for GPT models (gpt-4, gpt-3.5-turbo, etc.)

**Get credentials:**
1. Go to [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Create new API key
3. Copy the key (starts with `sk-`)

**.env setup:**

```env
OPENAI_BASE_URL=https://api.openai.com
OPENAI_KEY=sk-your-api-key-here
```

**Example request:**

```bash
curl -X POST http://localhost:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer px_openai" \
  -d '{
    "model": "gpt-4",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

---

#### Google Gemini

**What it is:** Google's Generative AI API (Gemini models)

**Get credentials:**
1. Go to [ai.google.dev/](https://ai.google.dev/)
2. Click "Get API Key"
3. Create new API key
4. Copy the key

**.env setup:**

```env
GEMINI_BASE_URL=https://generativelanguage.googleapis.com
GEMINI_KEY=your-gemini-api-key
```

**Example request:**

```bash
curl http://localhost:3000/v1beta/models \
  -H "Authorization: Bearer px_gemini"
```

---

#### Anthropic Claude

**What it is:** Anthropic's Claude API for advanced language models

**Get credentials:**
1. Go to [console.anthropic.com/](https://console.anthropic.com/)
2. Create API key
3. Copy the key

**.env setup:**

```env
ANTHROPIC_BASE_URL=https://api.anthropic.com
ANTHROPIC_KEY=sk-ant-your-api-key
```

**Example request:**

```bash
curl -X POST http://localhost:3000/v1/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer px_anthropic" \
  -d '{
    "model": "claude-3-sonnet-20240229",
    "max_tokens": 1024,
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

---

#### Grok (X.ai)

**What it is:** Grok API from X.ai (Twitter integration)

**Get credentials:**
1. Go to [console.x.ai/](https://console.x.ai/)
2. Create API key
3. Copy the key

**.env setup:**

```env
GROK_BASE_URL=https://api.x.ai
GROK_KEY=your-grok-api-key
```

---

#### Serper (Google Search)

**What it is:** Google Search results via Serper API (100 free/month)

**Get credentials:**
1. Go to [serper.dev/](https://serper.dev/)
2. Sign up (free tier: 100 searches/month)
3. Get API key
4. Copy the key

**.env setup:**

```env
SERPER_BASE_URL=https://google.serper.dev
SERPER_KEY=your-serper-api-key
```

**Example request:**

```bash
curl -X POST http://localhost:3000/search \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer px_serper" \
  -d '{"q": "weather today"}'
```

---

#### SerpAPI

**What it is:** Alternative Google search API with query parameter auth

**Get credentials:**
1. Go to [serpapi.com/](https://serpapi.com/)
2. Sign up
3. Get API key
4. Copy the key

**.env setup:**

```env
SERPAPI_BASE_URL=https://serpapi.com
SERPAPI_KEY=your-serpapi-key
```

**Example request:**

```bash
curl "http://localhost:3000/search?q=weather&engine=google" \
  -H "Authorization: Bearer px_serpapi"
```

---

#### Apify

**What it is:** Web scraping and automation platform

**Get credentials:**
1. Go to [apify.com/](https://apify.com/)
2. Create account
3. Get API key from settings
4. Copy the key

**.env setup:**

```env
APIFY_BASE_URL=https://api.apify.com
APIFY_KEY=your-apify-token
```

---

#### Hyperbrowser

**What it is:** Browser automation and web scraping

**Get credentials:**
1. Go to [hyperbrowser.com/](https://hyperbrowser.com/)
2. Create account
3. Get API key
4. Copy the key

**.env setup:**

```env
HYPERBROWSER_BASE_URL=https://api.hyperbrowser.com
HYPERBROWSER_KEY=your-hyperbrowser-key
```

---

#### Pipedream

**What it is:** Serverless workflow automation platform with OAuth

**Get credentials:**
1. Go to [pipedream.com/](https://pipedream.com/)
2. Create account
3. Generate OAuth credentials
4. Copy client ID and secret

**.env setup:**

```env
PIPEDREAM_BASE_URL=https://api.pipedream.com
PIPEDREAM_CLIENT_ID=your-client-id
PIPEDREAM_CLIENT_SECRET=your-client-secret
PIPEDREAM_WORKSPACE_ID=your-workspace-id
```

**Features:**
- Automatic OAuth token refresh
- Token caching with 15-min buffer
- No manual token management needed

---

#### LinkedIn

**What it is:** LinkedIn API using session cookies (session-based auth)

**Get credentials:**
1. Log into LinkedIn normally
2. Open browser DevTools (F12)
3. Go to Application → Cookies → www.linkedin.com
4. Copy cookie values (especially `JSESSIONID`, `li_a`, etc.)

**.env setup:**

```env
LINKEDIN_BASE_URL=https://www.linkedin.com
LINKEDIN_COOKIES=JSESSIONID=ABC123; li_a=XYZ789; li_rm=AQEN123; AMCVS=1; AMCV=MCID...
```

**Example request:**

```bash
curl http://localhost:3000/litms/api/metadata/user \
  -H "Authorization: Bearer px_linkedin"
```

**Important:**
- Cookies expire over time (days to weeks)
- Update cookies periodically
- LinkedIn may require re-authentication
- Use user-agent header to avoid blocks

---

#### JSONPlaceholder (Test)

**What it is:** Free public API for testing (no authentication)

**No setup needed!** This provider is pre-configured and ready to use.

**.env (already configured):**

```env
# No credentials needed
```

**Example request:**

```bash
curl http://localhost:3000/posts \
  -H "Authorization: Bearer px_test"

curl http://localhost:3000/users \
  -H "Authorization: Bearer px_test"

curl http://localhost:3000/comments \
  -H "Authorization: Bearer px_test"
```

**Perfect for:**
- Testing the proxy setup
- Learning how to use the proxy
- Development and debugging

---

## Advanced Configuration

### Custom Base URLs

Override provider base URLs:

```env
OPENAI_BASE_URL=https://api.openai.com  # Default OpenAI
# OR for Azure OpenAI:
OPENAI_BASE_URL=https://your-resource.openai.azure.com
```

### Custom Headers

Headers are configured in `src/config/providers.ts`. To modify:

1. Edit `src/config/providers.ts`
2. Update the `config` array for the provider
3. Restart server

Example - Add custom header:

```typescript
{
  type: 'set_header',
  data: {
    key: 'X-Custom-Header',
    value: '{custom_env_var}',
  },
}
```

### Environment Variable Substitution

Any `{variable_name}` in provider configs is replaced with environment variables.

Usage:
- `{openai_key}` → `OPENAI_KEY` from `.env`
- `{gemini_base_url}` → `GEMINI_BASE_URL` from `.env`
- `{custom_value}` → `CUSTOM_VALUE` from `.env`

Example:

```typescript
{
  key: 'Authorization',
  value: 'Bearer {my_custom_token}',  // Replaced with MY_CUSTOM_TOKEN env var
}
```

### Disabling Features

**Disable Admin Panel:**
- Don't set `ADMIN_PASSWORD` (authentication disabled)

**Disable Caching:**
- Edit `src/services/request-logger-db.ts` (advanced)

**Disable Logging:**
- Edit `src/middleware/request-logger.ts` (advanced)

---

## Environment File Examples

### Basic Setup (v0.0.1 compatible)

```env
# Server
PORT=3000
HOST=localhost

# Admin Panel
ADMIN_USERNAME=admin
ADMIN_PASSWORD=secure_password_123

# OpenAI
OPENAI_BASE_URL=https://api.openai.com
OPENAI_KEY=sk-your-key
```

### Production Setup with API Keys (v0.0.2+)

```env
# Server
PORT=3000
HOST=0.0.0.0

# Admin Panel
ADMIN_USERNAME=admin
ADMIN_PASSWORD=super_secure_password_123456

# API Key Management (v0.0.2+)
DIRECT_ACCESS=false              # Require generated API keys
API_KEY_PREFIX=sk_proxy_         # Generated key format
API_KEY_LENGTH=32                # Random part length

# Providers
OPENAI_BASE_URL=https://api.openai.com
OPENAI_KEY=sk-your-key
GEMINI_BASE_URL=https://generativelanguage.googleapis.com
GEMINI_KEY=your-key
ANTHROPIC_BASE_URL=https://api.anthropic.com
ANTHROPIC_KEY=sk-ant-your-key
```

### Full Example with All Providers

Complete `.env` example with multiple providers:

```env
# Server
PORT=3000
HOST=localhost

# Admin Panel
ADMIN_USERNAME=admin
ADMIN_PASSWORD=secure_password_123

# OpenAI
OPENAI_BASE_URL=https://api.openai.com
OPENAI_KEY=sk-your-key

# Google Gemini
GEMINI_BASE_URL=https://generativelanguage.googleapis.com
GEMINI_KEY=your-key

# Anthropic
ANTHROPIC_BASE_URL=https://api.anthropic.com
ANTHROPIC_KEY=sk-ant-your-key

# LinkedIn
LINKEDIN_BASE_URL=https://www.linkedin.com
LINKEDIN_COOKIES=JSESSIONID=ABC; li_a=XYZ

# Grok
GROK_BASE_URL=https://api.x.ai
GROK_KEY=your-key

# Serper
SERPER_BASE_URL=https://google.serper.dev
SERPER_KEY=your-key
```

---

## Secrets Management

### Best Practices

1. **Never commit `.env`** - Add to `.gitignore`
2. **Use strong passwords** - 12+ chars, mixed case, numbers, symbols
3. **Rotate keys regularly** - Change API keys every 90 days
4. **Use environment-specific configs** - Different keys for dev/prod
5. **Keep backups** - Store credentials securely

### Production Deployment

For production, use your platform's secret management:

- **Docker**: `docker run -e PORT=8080 -e OPENAI_KEY=sk-...`
- **Heroku**: `heroku config:set OPENAI_KEY=sk-...`
- **AWS**: Use AWS Secrets Manager or SSM Parameter Store
- **Kubernetes**: Use Secrets
- **Railway/Render**: Environment variables in dashboard

---

## Quick Testing with .http Files

Each provider has a ready-to-use `.http` test file in `tests/http_files/`:

| Provider | Test File |
|----------|-----------|
| OpenAI | `openai.http` |
| Google Gemini | `gemini.http` |
| Anthropic Claude | `anthropic.http` |
| Grok | `grok.http` |
| Serper | `serper.http` |
| SerpAPI | `serpapi.http` |
| Apify | `apify.http` |
| Hyperbrowser | `hyperbrowser.http` |
| Pipedream | `pipedream_custom.http` |
| LinkedIn | `linkedin-session.http` |

**To test a provider:**

1. Open the test file in VS Code or your IDE
2. Update variables if needed (API keys should be in `.env`)
3. Click "Send Request" on any request
4. View response in the output panel

**Example - Testing OpenAI:**

```http
@base_url = http://localhost:3000
@apikey = px_openai

### List Models
GET {{base_url}}/v1/models
Authorization: Bearer {{apikey}}
```

---

## Troubleshooting

### Variables Not Working

**Problem:** `{variable_name}` appears literally in requests

**Solution:**
1. Check variable name matches exactly (case-sensitive)
2. Verify variable is in `.env`
3. Restart server after changing `.env`
4. Use `bun env` to verify variables are loaded

### Provider Not Responding

**Problem:** 401 or 403 errors from provider

**Solutions:**
1. Verify API key is correct in `.env`
2. Check base URL is correct
3. Test directly with `curl` to provider
4. Check provider status/documentation
5. Verify account has API access enabled

### Session Expired

**Problem:** Admin panel shows 401 after some time

**Solution:**
- Sessions expire after 24 hours by design
- Log in again with credentials

---

## Performance Tuning

### Cache Optimization

The proxy automatically caches responses. To optimize:

1. Monitor cache hit rate in admin dashboard
2. Higher hit rate = fewer API calls = lower costs
3. Review common requests in logs
4. Consider increasing request similarity

### Rate Limiting

Self Proxy Server doesn't include rate limiting. To add:

1. Use upstream reverse proxy (nginx, Cloudflare)
2. Set provider-specific rate limits
3. Implement in middleware (advanced)

---

## Next Steps

- **[Getting Started](../GETTING_STARTED.md)** - Step-by-step setup
- **[Main README](../../README.md)** - Project overview
- **[Version History](../versions/v0.0.1.md)** - What's new

---

**Need help?** Check the [Getting Started Guide](../GETTING_STARTED.md) or review example `.http` files in `tests/http_files/`.
