---
name: alshhbaa-order-tracking
description: Track Alshhbaa Brassware order and payment status, poll asynchronous PDF invoice jobs (202 Accepted + Location), and download invoices safely using customer-provided order tokens.
---

# Alshhbaa Order Tracking & Invoice Skill

Use this skill when a customer provides an Alshhbaa order ID and order access token (`token`) to check fulfillment progress, sync payment status, or download a VAT invoice PDF.

## Security & Token Rules

- Order status and invoice endpoints require a valid **customer-provided `token`**.
- **Never** guess, brute-force, log, or publish order access tokens.
- Keep all customer names, phone numbers, addresses, and invoice URLs confidential to the active user session.

## Workflows

### 1. Poll Order & Shipment Status

Alshhbaa Brassware does not currently expose public outbound webhooks; poll `GET /api/v1/orders/{id}/status?token={token}` instead:

```bash
curl -s "https://shop.alshhbaa.com/api/v1/orders/123/status?token=ORDER_TOKEN" \
  -H "Accept: application/json"
```

Returns order status (`pending`, `confirmed`, `shipped`, `delivered`), payment status, and carrier tracking details when dispatched.

To trigger a live payment-status sync with the payment gateway (send a unique `Idempotency-Key`):

```bash
curl -s -X POST "https://shop.alshhbaa.com/api/v1/orders/123/status?token=ORDER_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: sync-order-123-20261129" \
  -d '{}'
```

### 2. Generate & Download PDF Invoice (Async `202` + Polling)

Rendering a PDF invoice can take several seconds, so use the asynchronous job pattern:

1. **Start invoice job:**
   ```bash
   curl -i -X POST "https://shop.alshhbaa.com/api/v1/orders/123/invoice/jobs?token=ORDER_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{}'
   ```
   Returns `202 Accepted` with a `Location` header and JSON body containing `jobId`, `status: "queued"`, `statusUrl`, `invoiceUrl`, and `retryAfter` (seconds).

2. **Poll job status** every `retryAfter` seconds (typically 2s) until `status` is `succeeded` (or `failed`):
   ```bash
   curl -s "https://shop.alshhbaa.com/api/v1/orders/123/invoice/jobs/JOB_ID?token=ORDER_TOKEN" \
     -H "Accept: application/json"
   ```

3. **Download the PDF** once `status === "succeeded"` via `downloadUrl` or appending `download=1`:
   ```bash
   curl -L -o invoice-123.pdf \
     "https://shop.alshhbaa.com/api/v1/orders/123/invoice/jobs/JOB_ID?token=ORDER_TOKEN&download=1"
   ```

Direct synchronous download is also available at `GET /api/v1/orders/{id}/invoice?token=ORDER_TOKEN` (`application/pdf`).
