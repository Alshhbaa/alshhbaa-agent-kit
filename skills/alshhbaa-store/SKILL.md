---
name: alshhbaa-store
description: Search Alshhbaa Brassware luxury lighting catalog, check real-time stock and VAT-inclusive SAR prices, calculate shipping fees across Saudi cities, validate coupons and shopper carts, and track orders.
---

# Alshhbaa Brassware Store Skill

Use this skill when an AI agent needs an end-to-end overview to browse, search, validate carts, or retrieve store information for **Alshhbaa Brassware** (متجر نحاسيات الشهباء), an authentic Saudi retailer specializing in handcrafted brass chandeliers, wall sconces, luxury table lamps, Bohemian crystal, and Italian glassware.

## Base URLs and Authentication

- **Production Storefront & API:** `https://shop.alshhbaa.com`
- **API v1 Root & Self-Serve Onboarding:** `https://shop.alshhbaa.com/api/v1` and `https://shop.alshhbaa.com/api/v1/agents/register`
- **Product MCP Server (Streamable HTTP):** `https://shop.alshhbaa.com/.well-known/mcp`
- **Documentation MCP Server (Streamable HTTP):** `https://shop.alshhbaa.com/docs/mcp`
- **OpenAPI 3.1 Specification:** `https://shop.alshhbaa.com/openapi.json`
- **API Documentation & Developer Portal:** `https://shop.alshhbaa.com/docs/api` and `https://shop.alshhbaa.com/developers`
- **Sandbox & Test Environment:** `https://shop.alshhbaa.com/sandbox`
- **Agent Governance:** `https://shop.alshhbaa.com/.well-known/agent-permissions.json`
- **Authentication:** Free tier with zero-auth anonymous access for public browsing, search, catalog, city/address lookups, coupon validation, and cart sync. Order status and PDF invoices require a customer-provided order access token.

## Capabilities

1. **Catalog Search & Suggestions:** Fast auto-complete and full product listing with cursor-based pagination.
2. **Real-Time Price & Stock Verification:** Verify current stock levels and VAT-inclusive SAR prices directly from the API.
3. **Cart Synchronization & Shipping Calculation:** `POST /api/v1/cart/sync` returns verified line prices and per-item `isFreeShipping` flags (standard items: 25 SAR per unit; free-shipping items: 0 SAR).
4. **Coupon & City Lookup:** Validate coupon codes via `POST /api/v1/coupons/validate` and search supported Saudi cities via `GET /api/v1/cities`.
5. **Order Tracking & Async PDF Invoices:** Retrieve shipment progress and generate PDF invoices using customer order tokens.
6. **Dual MCP Server Integration:** Connect to Product MCP (`search_products`, `get_product_details`, `list_categories`, `validate_cart`, `recommend_chandelier_size`, `prepare_whatsapp_message`) and Documentation MCP (`read_docs`, `list_docs`) over streamable HTTP.

---

## API Operations & curl Examples

All endpoints accept standard HTTP requests. Versioned endpoints (`/api/v1/...`) are recommended for stability.

### 1. Zero-Auth Onboarding Check

Confirm free-tier anonymous access and live sandbox endpoints without credentials.

```bash
curl -s -X GET "https://shop.alshhbaa.com/api/v1/agents/register" \
  -H "Accept: application/json"
```

### 2. Fast Product Search Suggestions

Search products with Arabic or English terms without querying the entire catalog.

```bash
curl -s -X GET "https://shop.alshhbaa.com/api/v1/search/suggestions?q=%D8%AB%D8%B1%D9%8A%D8%A7" \
  -H "Accept: application/json"
```

### 3. Product Catalog Listing & Cursor Pagination

List published products with opaque cursor-based pagination (`nextCursor`).

```bash
# First page
curl -s -X GET "https://shop.alshhbaa.com/api/v1/products?limit=10" \
  -H "Accept: application/json"

# Subsequent page using nextCursor
curl -s -X GET "https://shop.alshhbaa.com/api/v1/products?limit=10&cursor=YOUR_NEXT_CURSOR" \
  -H "Accept: application/json"
```

Response includes `products`, `total`, and `pagination` (`limit`, `nextCursor`, `hasMore`). Prices are in SAR and include 15% VAT (`priceIncludesVat: true`).

### 4. City & Address Search

Search supported Saudi Arabian cities and short addresses for delivery preparation.

```bash
curl -s -X GET "https://shop.alshhbaa.com/api/v1/cities?q=%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D8%B6" \
  -H "Accept: application/json"
```

### 5. Cart Synchronization & Shipping Calculation

Synchronize cart items to calculate verified prices, check stock, and read each item's `isFreeShipping` flag. Standard-shipping units incur 25 SAR per unit; free-shipping units incur 0 SAR. Always send an `Idempotency-Key` header on write requests.

```bash
curl -s -X POST "https://shop.alshhbaa.com/api/v1/cart/sync" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \
  -d '{
    "items": [
      {
        "productId": 42,
        "quantity": 1
      }
    ]
  }'
```

### 6. Coupon Validation

Check whether a discount code applies to the current cart subtotal before checkout.

```bash
curl -s -X POST "https://shop.alshhbaa.com/api/v1/coupons/validate" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 7c2f9c2a-1e8b-4a7e-9c12-4a8e2c91b101" \
  -d '{
    "code": "WELCOME10",
    "amount": 1150
  }'
```

### 7. Order Status & Tracking

Retrieve order status, fulfillment status, and carrier tracking links using the customer-provided order ID and access token.

```bash
curl -s -X GET "https://shop.alshhbaa.com/api/v1/orders/101/status?token=CUSTOMER_ACCESS_TOKEN" \
  -H "Accept: application/json"
```

### 8. MCP Streamable HTTP JSON-RPC Requests

Interact with Product MCP (`/.well-known/mcp`) or Documentation MCP (`/docs/mcp`) over HTTP JSON-RPC 2.0.

```bash
# List Product MCP tools
curl -s -X POST "https://shop.alshhbaa.com/.well-known/mcp" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/list"
  }'

# List Documentation MCP tools
curl -s -X POST "https://shop.alshhbaa.com/docs/mcp" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/list"
  }'
```

---

## Agent Decision & Operational Rules

1. **Product Data Authority:** Always treat data returned by `/api/v1/products` or live product pages under `https://shop.alshhbaa.com/products/{slug}` as authoritative. Never infer or guess stock availability, discounts, or delivery fees.
2. **Arabic-First Storefront:** Preserve Arabic names and titles for items, categories, and options (e.g. "ثريا نحاس كلاسيك", "أباجورة بوهيمي") when presenting choices to users.
3. **Strict Human-in-the-Loop Checkout:**
   - AI agents **MUST NOT** complete payment or charge payment methods autonomously.
   - AI agents **MUST NOT** collect, store, or transmit payment credentials (card numbers, CVVs).
   - Checkout is completed by the shopper in their browser at `https://shop.alshhbaa.com/checkout`.
   - Provide the customer with an itemized summary (products, quantities, shipping fee, total in SAR with 15% VAT) and direct them to the checkout page.
4. **Rate Limiting & Retries:**
   - Respect `RateLimit-Limit`, `RateLimit-Remaining`, and `RateLimit-Reset` headers.
   - On HTTP 429 responses, pause execution for the duration specified in the `Retry-After` header before retrying.
5. **Private Data Protection:** Order tokens and customer delivery information are private. Never publish customer tokens or attempt unauthorized access.
