# Alshhbaa Brassware AI Agent Kit 🏺✨

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Agent Plugins](https://img.shields.io/badge/Agent_Plugins-1.0.0-blue.svg)](https://agent-plugins.org)
[![OpenAPI](https://img.shields.io/badge/OpenAPI-3.1.0-green.svg)](https://shop.alshhbaa.com/openapi.json)
[![MCP](https://img.shields.io/badge/MCP-streamable--http-orange.svg)](https://shop.alshhbaa.com/.well-known/mcp)
[![npm](https://img.shields.io/npm/v/alshhbaa.svg)](https://www.npmjs.com/package/alshhbaa)
[![Glama](https://img.shields.io/badge/Glama-MCP_connector-blue.svg)](https://glama.ai/mcp/connectors/com.alshhbaa.shop/server)
[![skills.sh](https://img.shields.io/badge/skills.sh-alshhbaa--store-blue.svg)](https://skills.sh/alshhbaa/alshhbaa-agent-kit)

The official AI Agent Integration Kit for **[Alshhbaa Brassware (متجر نحاسيات الشهباء)](https://shop.alshhbaa.com)** — a premier Saudi artisan retailer specializing in handcrafted brass chandeliers, Islamic & heritage lighting, wall sconces, luxury table lamps, Bohemian crystal, and Italian glassware.

This repository provides everything autonomous AI agents, coding assistants, and LLMs (Claude, ChatGPT, Cursor, Google Antigravity, OpenClaw, Cline) need to discover, query, validate, and interact with the Alshhbaa Brassware store safely and efficiently.

---

## 📦 What's Inside

```
alshhbaa-agent-kit/
├── README.md                          # Main documentation and integration overview
├── AGENTS.md                          # Detailed instructions & guidelines for AI agents
├── plugin.json                        # Agent Plugins 1.0.0 manifest
├── mcp.json                           # MCP remote streamable HTTP server configuration
├── LICENSE                            # MIT License
├── .gitignore                         # Standard git ignore rules
├── cli/                               # `alshhbaa` npm package: CLI and JavaScript SDK
└── skills/
    ├── alshhbaa-store/
    │   └── SKILL.md                   # End-to-end store browsing, cart sync & HITL checkout
    ├── alshhbaa-catalog-search/
    │   └── SKILL.md                   # Catalog search, cursor pagination & Markdown twins
    ├── alshhbaa-cart-checkout/
    │   └── SKILL.md                   # Cart validation, 15% VAT, shipping & coupon checks
    ├── alshhbaa-order-tracking/
    │   └── SKILL.md                   # Tokenized order tracking & async PDF invoices
    ├── alshhbaa-mcp-integration/
    │   └── SKILL.md                   # Product & Docs MCP, zero-auth onboarding & sandbox
    └── alshhbaa-lighting-advisor/
        └── SKILL.md                   # Chandelier sizing, guides, installation & custom quotes
```

---

## ⚡ Quickstart

### Command line and JavaScript SDK

```bash
npx alshhbaa search "ثريا كريستال" --limit 5
npx alshhbaa cart ttd-3374 --json
```

No install, account or API key. All commands and the SDK are in [`cli/README.md`](cli/README.md).

### 1. Using with Model Context Protocol (MCP)

Alshhbaa Brassware provides these remote streamable HTTP MCP servers:
- **Store:** `https://shop.alshhbaa.com/.well-known/mcp`
- **Projects and services:** `https://alshhbaa.com/mcp`
- **Developer documentation:** `https://shop.alshhbaa.com/docs/mcp` and `https://alshhbaa.com/docs/mcp`

#### In Claude Code:
```bash
claude mcp add --transport http alshhbaa-store https://shop.alshhbaa.com/.well-known/mcp
claude mcp add --transport http alshhbaa-projects https://alshhbaa.com/mcp
```

#### In Claude Desktop / Cline / Cursor (`claude_desktop_config.json` or `mcp.json`):
```json
{
  "mcpServers": {
    "alshhbaa-store": {
      "type": "streamable-http",
      "url": "https://shop.alshhbaa.com/.well-known/mcp"
    },
    "alshhbaa-projects": {
      "type": "streamable-http",
      "url": "https://alshhbaa.com/mcp"
    }
  }
}
```

The servers provide:
- **Store:** `search_products`, `get_product_details`, `list_categories`, `validate_cart`, `recommend_chandelier_size`, `prepare_whatsapp_message`, plus `ui://alshhbaa/catalog-search.html`
- **Projects and services:** `search_projects`, `get_service_details`, `get_pricing_guidance`, `get_contact_channels`, `get_site_summary`, `list_public_resources`
- **Developer documentation:** `read_docs`, `list_docs`

### 2. Using with Agent Plugins & Skills (`skills.sh`)

Install all 6 skills at once:
```bash
npx skills add Alshhbaa/alshhbaa-agent-kit
```

| Skill | Capability Area | Path |
|---|---|---|
| `alshhbaa-store` | End-to-end store operations & rules | [`skills/alshhbaa-store/SKILL.md`](skills/alshhbaa-store/SKILL.md) |
| `alshhbaa-catalog-search` | Catalog search, cursor pagination & Markdown twins | [`skills/alshhbaa-catalog-search/SKILL.md`](skills/alshhbaa-catalog-search/SKILL.md) |
| `alshhbaa-cart-checkout` | Cart sync, VAT, shipping, coupons & HITL checkout | [`skills/alshhbaa-cart-checkout/SKILL.md`](skills/alshhbaa-cart-checkout/SKILL.md) |
| `alshhbaa-order-tracking` | Order status polling & async 202 PDF invoices | [`skills/alshhbaa-order-tracking/SKILL.md`](skills/alshhbaa-order-tracking/SKILL.md) |
| `alshhbaa-mcp-integration` | Dual MCP servers, zero-auth onboarding & sandbox | [`skills/alshhbaa-mcp-integration/SKILL.md`](skills/alshhbaa-mcp-integration/SKILL.md) |
| `alshhbaa-lighting-advisor` | Chandelier sizing, guides, Jeddah install & custom quotes | [`skills/alshhbaa-lighting-advisor/SKILL.md`](skills/alshhbaa-lighting-advisor/SKILL.md) |

- **Plugin Manifest:** [`plugin.json`](plugin.json)

### 3. Direct REST API & OpenAPI 3.1

The complete OpenAPI specification is accessible at:
```
https://shop.alshhbaa.com/openapi.json
```

Key REST API endpoints:

| Endpoint | Method | Description | Auth |
|---|---|---|---|
| `/api/v1/agents/register` | `GET`, `POST` | Free-tier zero-auth onboarding & sandbox metadata | None (Public) |
| `/api/v1/products` | `GET` | Cursor-paginated catalog listing with filters | None (Public) |
| `/api/v1/search/suggestions` | `GET` | Fast suggestions search by query `?q=` | None (Public) |
| `/api/v1/chandelier-size` | `GET` | Chandelier size for a space, with pieces in stock that fit | None (Public) |
| `/api/v1/whatsapp-message` | `GET` | WhatsApp link with chosen pieces, for the shopper to send | None (Public) |
| `/api/v1/cities` | `GET` | Search supported Saudi cities for shipping | None (Public) |
| `/api/v1/address-suggestions` | `GET` | Address and short-address suggestions | None (Public) |
| `/api/v1/cart/sync` | `POST` | Server-side cart validation, stock & `isFreeShipping` flags | None (`Idempotency-Key`) |
| `/api/v1/coupons/validate` | `POST` | Live coupon discount validation | None (`Idempotency-Key`) |
| `/api/v1/orders/{id}/status` | `GET`, `POST` | Order fulfillment status & shipment tracking | Customer Token |
| `/api/v1/orders/{id}/invoice/jobs` | `POST` | Asynchronous PDF invoice generation (`202` + polling) | Customer Token |

---

## 🛡️ Governance & Human-in-the-Loop (HITL) Guardrails

Alshhbaa Brassware enforces strict agent permissions as defined in `/.well-known/agent-permissions.json`:

1. **Human-in-the-Loop Checkout:** AI agents are allowed to search, browse, estimate shipping, and sync carts. However, **checkout and payment require explicit human confirmation**. Agents must never finalize payment autonomously.
2. **Payment Security:** Agents must **never** capture, store, or transmit credit card details or CVVs. All transactions are securely completed on `https://shop.alshhbaa.com/checkout`.
3. **No Hallucinations:** Product prices, availability, and delivery fees must be fetched from the API.
4. **Data Privacy:** Order tokens and customer information must remain private. Administrative endpoints (`/admin`) are strictly forbidden.

For full rules and agent instructions, see [AGENTS.md](AGENTS.md).

---

## 🌐 Public Discovery Endpoints

- **Storefront:** [shop.alshhbaa.com](https://shop.alshhbaa.com)
- **OpenAPI 3.1:** [shop.alshhbaa.com/openapi.json](https://shop.alshhbaa.com/openapi.json)
- **MCP Server Card:** [shop.alshhbaa.com/.well-known/mcp/server-card.json](https://shop.alshhbaa.com/.well-known/mcp/server-card.json)
- **Agent Skills Index:** [shop.alshhbaa.com/.well-known/agent-skills/index.json](https://shop.alshhbaa.com/.well-known/agent-skills/index.json)
- **Agent Permissions:** [shop.alshhbaa.com/.well-known/agent-permissions.json](https://shop.alshhbaa.com/.well-known/agent-permissions.json)
- **LLMs Briefing:** [shop.alshhbaa.com/llms.txt](https://shop.alshhbaa.com/llms.txt) & [shop.alshhbaa.com/agenticweb.md](https://shop.alshhbaa.com/agenticweb.md)
- **API Documentation:** [shop.alshhbaa.com/docs/api](https://shop.alshhbaa.com/docs/api)
- **Developer Portal:** [shop.alshhbaa.com/developers](https://shop.alshhbaa.com/developers)
- **Sandbox & Test Mode:** [shop.alshhbaa.com/sandbox](https://shop.alshhbaa.com/sandbox)
- **Buying Guides Index:** [shop.alshhbaa.com/articles/llms.txt](https://shop.alshhbaa.com/articles/llms.txt)

---

## 📄 License

This repository is licensed under the [MIT License](LICENSE).
Copyright (c) 2026 Alshhbaa Brassware (متجر نحاسيات الشهباء).
