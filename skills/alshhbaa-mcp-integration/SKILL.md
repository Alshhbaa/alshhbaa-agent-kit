---
name: alshhbaa-mcp-integration
description: Connect AI clients and agents to Alshhbaa Brassware's Product MCP and Documentation MCP servers, verify zero-auth self-serve onboarding, test in the live sandbox, and inspect OpenAPI 3.1 & ARD metadata.
---

# Alshhbaa MCP, API & Sandbox Integration Skill

Use this skill when wiring an AI coding assistant, MCP client, or autonomous agent to **Alshhbaa Brassware** (`https://shop.alshhbaa.com`).

## 1. Dual Remote MCP Servers (Streamable HTTP)

Alshhbaa operates two dedicated MCP servers (no API key required):

| Server | Endpoint | Server Card | Tools |
|---|---|---|---|
| **Product & Commerce MCP** | `https://shop.alshhbaa.com/.well-known/mcp` | `/.well-known/mcp/server-card.json` | `search_products`, `get_product_details`, `list_categories`, `validate_cart` |
| **Documentation MCP** | `https://shop.alshhbaa.com/docs/mcp` | `/docs/mcp/server-card.json` | `read_docs`, `list_docs` |

### Client Configuration (`mcp.json` / Cursor / Claude Desktop)

```json
{
  "mcpServers": {
    "alshhbaa-store": {
      "type": "streamable-http",
      "url": "https://shop.alshhbaa.com/.well-known/mcp"
    },
    "alshhbaa-docs": {
      "type": "streamable-http",
      "url": "https://shop.alshhbaa.com/docs/mcp"
    }
  }
}
```

Interactive MCP App UI resources:
- `ui://alshhbaa/catalog-search.html` (Product MCP)
- `ui://alshhbaa/developer-portal.html` (Documentation MCP)

## 2. Free Tier, Zero-Auth Onboarding & Sandbox

- **Free Tier & Zero-Auth:** All public catalog, search, cart sync, and MCP tools are permanently free with no API key or human signup.
- **Self-Serve Agent Registration Check:**
  ```bash
  curl -s "https://shop.alshhbaa.com/api/v1/agents/register"
  # or POST with Content-Type: application/json
  curl -s -X POST "https://shop.alshhbaa.com/api/v1/agents/register" \
    -H "Content-Type: application/json" -d '{}'
  ```
- **Sandbox & Staging Origin:**
  - Sandbox guide & JSON descriptor: `https://shop.alshhbaa.com/sandbox`
  - Staging sandbox host: `https://dev-shop.alshhbaa.com` (mirrored `/api/v1/*` and MCP endpoints for safe integration testing)

## 3. Machine-Readable Discovery Map

- **API v1 Directory:** `https://shop.alshhbaa.com/api/v1`
- **API Documentation (HTML / Markdown):** `https://shop.alshhbaa.com/docs/api` and `/docs/api.md`
- **Developer Portal:** `https://shop.alshhbaa.com/developers`
- **OpenAPI 3.1 Schema:** `https://shop.alshhbaa.com/openapi.json`
- **ARD / AI Catalog:** `https://shop.alshhbaa.com/.well-known/ard.json` and `/.well-known/ai-catalog.json`
- **OAuth / Auth Discovery:** `https://shop.alshhbaa.com/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`, and `/auth.md`
- **LLMs Index:** `https://shop.alshhbaa.com/llms.txt` (navigation index) and `/llms-full.txt`

## 4. Client Resilience Conventions

1. **Idempotency:** Always send `Idempotency-Key` (8–200 chars) on retryable `POST` requests (`/api/v1/cart/sync`, `/api/v1/coupons/validate`, `/api/v1/checkout`).
2. **Rate Limits:** Read `RateLimit-Limit`, `RateLimit-Remaining`, and `RateLimit-Reset`. Back off for `Retry-After` seconds on `429`.
3. **Structured Errors:** Parse `{ "error": { "code", "message", "hint" } }`.
4. **Admin Isolation:** `/admin` and `/api/admin/*` are strictly for staff sessions and forbidden to agents.
