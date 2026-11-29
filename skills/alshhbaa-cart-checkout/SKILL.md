---
name: alshhbaa-cart-checkout
description: Validate Alshhbaa Brassware shopping carts, compute 15% Saudi VAT and per-unit shipping fees, validate discount coupons, look up Saudi cities/addresses, and hand off safely to human checkout.
---

# Alshhbaa Cart & Checkout Preparation Skill

Use this skill when preparing an order on **Alshhbaa Brassware** (`https://shop.alshhbaa.com`): verifying item prices and inventory, computing shipping fees, validating coupon codes, and preparing a confirmed summary for human checkout.

## Core Pricing & Shipping Rules

- **Currency:** Saudi Riyal (`SAR`).
- **VAT:** All shelf prices include **15% Saudi VAT**. Cart sync itemizes the VAT component (`subtotal` + `vat` breakdown).
- **Shipping Fees:**
  - Standard-shipping items: **25 SAR per unit** (`25 × quantity`).
  - Free-shipping items (`isFreeShipping: true` from `/api/v1/cart/sync`): **0 SAR**.
  - Mixed carts charge 25 SAR only on standard-shipping units.
- **Payment:** Online card payment (Stream gateway) or bank transfer under manual review on `https://shop.alshhbaa.com/checkout`. No subscriptions or recurring charges.

## Step-by-Step Workflow

### 1. Validate Cart & Shipping Eligibility (`POST /api/v1/cart/sync`)

Always pass an `Idempotency-Key` header (8–200 chars). The server verifies option IDs, stock bounds, live SAR prices, and each line's `isFreeShipping` flag.

```bash
curl -s -X POST "https://shop.alshhbaa.com/api/v1/cart/sync" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: cart-sync-9b1deb4d-3b7d" \
  -d '{
    "items": [
      { "productId": 42, "quantity": 2 }
    ]
  }'
```

You can also invoke the **`validate_cart`** tool on the Product MCP server (`https://shop.alshhbaa.com/.well-known/mcp`).

### 2. Validate Coupon Code (`POST /api/v1/coupons/validate`)

One coupon per order (percentage or fixed SAR discount). Always validate against the live cart amount before checkout:

```bash
curl -s -X POST "https://shop.alshhbaa.com/api/v1/coupons/validate" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: coupon-val-7c2f9c2a-1e8b" \
  -d '{
    "code": "RAMADAN15",
    "amount": 1150
  }'
```

### 3. Look Up Saudi Cities & Address Suggestions

Verify delivery city spelling and optional short-address suggestions:

```bash
curl -s "https://shop.alshhbaa.com/api/v1/cities?q=%D8%AC%D8%AF%D8%A9"
curl -s "https://shop.alshhbaa.com/api/v1/address-suggestions?q=JED1234&limit=5"
```

## Worked Example

Two standard-shipping units at 575 SAR each (500 SAR before VAT), no coupon:
- Listed product amount: **1,150 SAR** (includes **150 SAR** VAT)
- Shipping: **50 SAR** (`25 × 2`)
- Final total: **1,200 SAR**

## Strict Human-in-the-Loop (HITL) Guardrails

1. **Explicit User Confirmation Required:** Confirm exact items, options, quantities, recipient name, city/address, shipping fee, and final SAR total with the human before calling `POST /api/v1/checkout` or directing them to pay.
2. **Never Collect Payment Secrets:** Never ask for, store, or transmit credit/debit card numbers, CVVs, or banking credentials.
3. **Browser Checkout Handoff:** Direct the customer to complete payment at `https://shop.alshhbaa.com/checkout`.
