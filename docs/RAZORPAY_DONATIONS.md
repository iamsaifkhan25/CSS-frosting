# Razorpay donations

CSS Frosting takes optional contributions through Razorpay Checkout. There is
no database: Razorpay is the ledger, and a small Cloudflare Worker
(`worker/`) does the work a backend would. The design matches Open Study
Deck's donation flow.

## Flow

```
Browser (/support)                    Worker (/api/*)                       Razorpay / Cloudflare
──────────────────                    ───────────────                       ─────────────────────
GET  /api/public-config  ───────────▶ non-secret config (Turnstile site key,
                                      currency, limits, paymentsEnabled)
Turnstile widget (usually invisible) ─────────────────────────────────────▶ token
POST /api/create-order {amount, token}
                         ───────────▶ check Origin, amount, Turnstile ─────▶ siteverify
                                      POST /v1/orders (USD) ───────────────▶ order_…
                         ◀─────────── {orderId, keyId, orderContext}
                                      orderContext = base64url(payload).HMAC
                                      (order id, amount, currency, expiry: 2 h)
Razorpay Checkout opens ──────────────────────────────────────────────────▶ payer pays
handler({payment_id, order_id, signature})
POST /api/verify-payment ───────────▶ verify orderContext, then
                                      HMAC(order_id|payment_id) == signature,
                                      then GET /v1/payments/{id} ──────────▶ status
                         ◀─────────── 200 captured · 202 authorized (retry)
"Thank you" only after 200 captured.

Razorpay ── POST /api/webhook/razorpay ▶ HMAC of the raw body, then one
                                         structured log line. No side effects.
```

Why each step exists:

- **Amount and currency are server-controlled.** The browser sends an amount in
  cents; the Worker checks it against `$1`–`RAZORPAY_MAX_DONATION_CENTS` and
  always creates the order in USD.
- **The order context replaces a database.** It's signed with
  `RAZORPAY_KEY_SECRET` and a domain string, and expires after 2 hours, so
  `/api/verify-payment` can trust the order ID and amount without storing
  them.
- **A Checkout callback is not proof of payment.** Verification checks the
  signature and then asks Razorpay for the payment and requires
  `status = captured`. `authorized` returns 202 and the browser retries
  (0, 1.5 s, 3 s) before telling the payer not to pay again.
- **The webhook is a diagnostic log, not fulfilment.** It verifies
  `X-Razorpay-Signature` over the raw bytes before parsing and logs only IDs,
  amount, currency and status. Duplicate or out-of-order deliveries are
  harmless because nothing else happens.

## Endpoints

| Path | Method | Purpose |
| --- | --- | --- |
| `/api/public-config` | GET | Non-secret config for the support page |
| `/api/create-order` | POST | Turnstile check, then a USD order and signed order context |
| `/api/verify-payment` | POST | Signature check, then Razorpay's captured state |
| `/api/webhook/razorpay` | POST | Signed Razorpay events → Workers Logs |

Anything else under `/api/` is a JSON 404. Every other path is served from the
static export. All responses are `Cache-Control: no-store`.

## Configuration

Set these on the **css-frosting** Worker (Cloudflare dashboard → Workers &
Pages → css-frosting → Settings → Variables and Secrets), or with
`npx wrangler secret put NAME`. `wrangler.jsonc` sets `keep_vars: true`, so
deploys don't remove them.

| Name | Type | Value |
| --- | --- | --- |
| `RAZORPAY_KEY_ID` | Text | Razorpay key ID (`rzp_live_…`, or `rzp_test_…` for testing) |
| `RAZORPAY_KEY_SECRET` | **Secret** | Razorpay key secret |
| `RAZORPAY_WEBHOOK_SECRET` | **Secret** | The secret you type when creating the webhook. Use a different random value from the key secret. |
| `TURNSTILE_SITE_KEY` | Text | Turnstile widget site key |
| `TURNSTILE_SECRET_KEY` | **Secret** | Turnstile widget secret key |
| `ALLOWED_ORIGINS` | Text, optional | Comma-separated exact origins allowed to call the API. When unset, only the request's own origin is accepted, which works for the live site and for preview URLs. |
| `RAZORPAY_MAX_DONATION_CENTS` | Text, optional | Per-payment cap in cents. Default `100000` ($1,000). |

If any of the first five are missing, `/api/public-config` reports
`paymentsEnabled: false`, the support page shows "payments are switched off",
and the payment endpoints fail closed with a 503.

The old SaaS build used `NEXT_PUBLIC_RAZORPAY_KEY_ID`. The Worker reads
`RAZORPAY_KEY_ID` instead; the two secrets keep their names.

## Setup

### 1. Razorpay

1. **International payments.** Settings → Payment methods (or Account &
   Settings → International payments): make sure international card payments
   are enabled and USD is allowed. Without it, order creation fails and the
   page shows "Razorpay could not be reached".
2. **Automatic capture.** Account & Settings → Payment capture: set it to
   automatic so payments move from `authorized` to `captured` on their own.
3. **API keys.** Account & Settings → API Keys: generate a key pair. Put the key
   ID in `RAZORPAY_KEY_ID` and the secret in `RAZORPAY_KEY_SECRET`.
4. **Webhook.** Account & Settings → Webhooks → Add (or edit the existing one):
   - URL: `https://cssfrosting.com/api/webhook/razorpay`
   - Secret: a new random string, also saved as `RAZORPAY_WEBHOOK_SECRET`
   - Active events: `payment.authorized`, `payment.captured`, `payment.failed`,
     `order.paid`

   Test-mode and live-mode webhooks are configured separately.

### 2. Cloudflare Turnstile

Cloudflare dashboard → Turnstile → Add widget:

- Hostnames: `cssfrosting.com`, `www.cssfrosting.com`. Add `localhost` only on a
  separate test widget.
- Widget mode: **Managed**. The page renders it with
  `appearance: 'interaction-only'`, so most visitors never see it.
- Copy the site key to `TURNSTILE_SITE_KEY` and the secret key to
  `TURNSTILE_SECRET_KEY`.

### 3. Deploy

Workers Builds deploys on push to `main`. Manually: `npm run deploy`.

Then check:

```bash
curl -s https://cssfrosting.com/api/public-config
```

It should show `"paymentsEnabled":true` and your Turnstile site key.

## Testing

**Unit tests** (`worker/__tests__/payments.test.ts`) cover the HMAC helpers,
order-context tamper and expiry, origin checks, body limits, every endpoint
with Razorpay and Turnstile mocked, raw-byte webhook signatures, and that
payer details never reach the logs.

**Browser tests** (`e2e/smoke.spec.ts`) run the support page against stubbed
Turnstile, Checkout and API responses.

**Locally with the real Worker:**

```bash
cp .dev.vars.example .dev.vars   # Razorpay TEST keys + Turnstile test keys
npm run dev:worker               # http://localhost:8787/support
```

Use Razorpay [test cards](https://razorpay.com/docs/payments/payments/test-card-details/)
for international payments. To try the webhook locally, expose port 8787 with
a tunnel and point a test-mode webhook at it.

## Logs

Workers Logs is enabled in `wrangler.jsonc`. Filter for
`"scope":"razorpay-donations"`. Events: `order_created`, `payment_confirmed`,
`payment_pending_capture`, `webhook_received`, `webhook_ignored`, and
`result` values such as `signature_invalid`, `provider_error` or
`configuration_error`. Logs never include names, emails, phone numbers, card
data, signatures, tokens or secrets.

## Limitations

| Limitation | Why it's acceptable | Fix if it matters later |
| --- | --- | --- |
| No payment history on the site | Razorpay is the ledger; Workers Logs are diagnostic | Add D1 or KV only if an in-site ledger is needed |
| No webhook de-duplication | The webhook has no side effects | Store `X-Razorpay-Event-Id` in D1/KV before adding email, refunds or other effects |
| The optional note is sent with `mailto:` | Nothing to store or secure on the server | Add a transactional email service with abuse controls |
| USD only | One currency keeps verification exact | Change currency end-to-end: `src/lib/donation-config.ts`, the Worker, tests and policy copy |
| Refunds are manual | Rare for voluntary contributions | Use the Razorpay dashboard |
