# API Testing with REST Client Files

This directory contains `.http` files for testing all available proxy providers using REST Client extensions (VS Code REST Client, IntelliJ, etc.).

## Available Providers

### LLM Providers
- **`openai.http`** - OpenAI GPT models (Chat Completion, List Models)
- **`gemini.http`** - Google Gemini (Generate Content, List Models)
- **`anthropic.http`** - Anthropic Claude (Messages, List Models)
- **`grok.http`** - Grok/X.ai (Chat Completion)

### Search Providers
- **`serper.http`** - Serper (Google Search, News, Images) - FREE: 100/month
- **`serpapi.http`** - SerpAPI (Google Search with location/language)

### Automation & Tools
- **`hyperbrowser.http`** - Hyperbrowser (Browser automation, session management)
- **`apify.http`** - Apify (Web scraping, actor management)
- **`pipedream_custom.http`** - Pipedream (Workflow automation with OAuth token management)

## How to Use

### Option 1: VS Code REST Client Extension
1. Install: [REST Client](https://marketplace.visualstudio.com/items?itemName=humao.rest-client)
2. Open any `.http` file
3. Click "Send Request" above each request block

### Option 2: IntelliJ IDEA / WebStorm
1. Built-in support for `.http` files
2. Open file and use right-click menu or shortcut to send requests

## Configuration

Before using these files:

1. **Copy environment template:**
   ```bash
   cp .env.example .env
   ```

2. **Add your credentials** to `.env`:
   ```
   OPENAI_API_KEY=your_key_here
   GEMINI_API_KEY=your_key_here
   ANTHROPIC_API_KEY=your_key_here
   GROK_API_KEY=your_key_here
   SERPER_API_KEY=your_key_here (free)
   SERPAPI_API_KEY=your_key_here
   HYPERBROWSER_API_KEY=your_key_here
   APIFY_API_KEY=your_key_here
   PIPEDREAM_CLIENT_ID=your_id_here
   PIPEDREAM_CLIENT_SECRET=your_secret_here
   ```

3. **Start the proxy server:**
   ```bash
   bun run dev
   ```

4. **Test requests** in the `.http` files using proxy keys:
   - `px_openai`
   - `px_gemini`
   - `px_anthropic`
   - `px_grok`
   - `px_serper`
   - `px_serpapi`
   - `px_hyperbrowser`
   - `px_apify`
   - `px_pipedream`

## Special Features

### Dynamic Token Management
**Pipedream** (`pipedream_custom.http`) automatically:
- Fetches OAuth token via client credentials
- Caches token with TTL
- Refreshes on expiry
- No manual token management needed!

### Request Variables
Each file can define variables using `@variable_name = value` syntax.

Example:
```http
@base_url = http://localhost:3000
@proxy_key = px_openai
@model = gpt-4o-mini

GET {{base_url}}/api/v1/models
Authorization: Bearer {{proxy_key}}
```

## Tips

- **Copy & Paste**: Each `.http` file can be run independently
- **Credentials**: Keep `.env` in `.gitignore` - never commit secrets
- **Testing**: Start with `/health` to verify server is running
- **Logs**: Check server console for detailed request/response logs
- **Debugging**: Use `x-api-key: px_xxx` header format for direct proxy key passing

## Links to API Documentation

- [OpenAI Docs](https://platform.openai.com/docs/api-reference)
- [Google Gemini Docs](https://ai.google.dev/docs)
- [Anthropic Docs](https://docs.anthropic.com)
- [Grok API Docs](https://docs.x.ai)
- [Serper Docs](https://serper.dev/docs)
- [SerpAPI Docs](https://serpapi.com/docs)
- [Hyperbrowser Docs](https://docs.hyperbrowser.ai)
- [Apify Docs](https://docs.apify.com)
- [Pipedream Docs](https://docs.pipedream.com)
