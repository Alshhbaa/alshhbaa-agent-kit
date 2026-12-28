---
name: alshhbaa-catalog-search
description: Search and browse Alshhbaa Brassware's Arabic-first chandelier, wall sconce, lamp, and spare-parts catalog using REST API v1, cursor pagination, Markdown twins, and Product MCP tools.
---

# Alshhbaa Catalog Search Skill

Use this skill when an agent needs to discover products, filter by category, read full product specifications, or inspect live stock and VAT-inclusive SAR pricing on **Alshhbaa Brassware** (`https://shop.alshhbaa.com`).

## Discovery & Search Interfaces

| Surface | Endpoint | Best For |
|---|---|---|
| **Quick Suggestions** | `GET /api/v1/search/suggestions?q=...&category=...&limit=...` | Autocomplete and fast keyword matching |
| **Paginated Catalog** | `GET /api/v1/products?q=...&category=...&limit=...&cursor=...` | Full product records, options, and pricing |
| **Product MCP** | `POST /.well-known/mcp` (`search_products`, `get_product_details`, `list_categories`) | Native tool calling from MCP clients |
| **Markdown Indexes** | `/products/llms.txt`, `/categories/llms.txt`, `/products/{slug}.md` | Lightweight LLM-friendly browsing |

All catalog read endpoints and Markdown twin pages are free and require zero authentication.

## REST API Workflows

### 1. Fast Keyword Suggestions

Use Arabic or English terms (`ثريا`, `أباجورة`, `أبليك`, `كاسات`, `chandelier`):

```bash
curl -s "https://shop.alshhbaa.com/api/v1/search/suggestions?q=%D8%AB%D8%B1%D9%8A%D8%A7&limit=5" \
  -H "Accept: application/json"
```

### 2. Cursor-Paginated Product Listing

Request up to 50 items per page and follow `pagination.nextCursor` until `pagination.hasMore` is `false`. Treat `nextCursor` as an opaque token.

```bash
# Page 1 filtered by category slug
curl -s "https://shop.alshhbaa.com/api/v1/products?category=chandeliers&limit=20" \
  -H "Accept: application/json"

# Next page
curl -s "https://shop.alshhbaa.com/api/v1/products?category=chandeliers&limit=20&cursor=OPAQUE_CURSOR" \
  -H "Accept: application/json"
```

### 3. Reading Markdown Product Twins

Any HTML storefront route supports `.md` suffixes or `Accept: text/markdown` content negotiation:

- Full catalog index: `https://shop.alshhbaa.com/products/llms.txt`
- Category index: `https://shop.alshhbaa.com/categories/llms.txt`
- Single product Markdown: `https://shop.alshhbaa.com/products/{slug}.md`

## Product MCP Tools

Connect to `https://shop.alshhbaa.com/.well-known/mcp` (Streamable HTTP) and invoke:

- `search_products`: Search published products by words (`query`), department (`category`) or budget with VAT (`maxPrice`). `inStockOnly` leaves out sold-out pieces.
- `get_product_details`: Fetch full specifications, option groups, SKU, stock, and live SAR price by `slug`, `id`, or `name`.
- `list_categories`: List active store categories and storefront URLs.
- `recommend_chandelier_size`: Chandelier size and number for a room, majlis, dining table, stairwell, dome or hall, in metres, with pieces in stock that fit.
- `prepare_whatsapp_message`: A WhatsApp link with the chosen pieces written in. Give it to the shopper; nothing is sent.

## Rules for Presenting Catalog Results

1. **Authoritative Live Data:** Never invent product SKUs, dimensions, finishes, stock quantities, or discounts; always quote values returned by the API, MCP tool, or `.md` page.
2. **VAT-Inclusive SAR Pricing:** Listed `price` and `salePrice` values are in Saudi Riyals (`SAR`) and already include 15% VAT (`priceIncludesVat: true`).
3. **Preserve Arabic Titles:** Always keep the authoritative Arabic product and option names when presenting selections to the shopper, adding English glosses only for clarity.
