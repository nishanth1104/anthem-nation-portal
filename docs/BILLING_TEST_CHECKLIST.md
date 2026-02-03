# Billing flow – manual test checklist

## Prerequisites

1. **Supabase**
   - Run migrations: `supabase db push` or apply `supabase/migrations/20260201_billing_tables.sql` and `20260201_payments_and_subscription_insert.sql`.
   - In Dashboard → Edge Functions → Secrets, set (for TEST mode):
     - `PAYMENT_PROVIDER_TOKEN` (any non-empty value)
     - `PAYMENT_PROVIDER_SECRET_KEY` (any non-empty value)
     - `PAYMENT_PROVIDER_TEST_MODE` = `true`
   - Optional: `PAYMENT_PROVIDER_MERCHANT_ID`, `PAYMENT_PROVIDER_TERMINAL_ID`, `PAYMENT_PROVIDER_BASE_URL`.

2. **Local**
   - `.env` or `.env.local`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (client-only; no payment secrets).

## Run locally

1. Start Edge Functions: `supabase functions serve` (from project root).
2. Start app: `npm run dev` (or `bun run dev`).
3. Log in so the app has a valid session and `profile.accountId`.

## Test steps

| Step | Action | Expected |
|------|--------|----------|
| 1 | Open **Billing / Subscription** (e.g. `/billing/subscription`). | Plan cards (Song, Tune, Anthem) with prices and a **Checkout** button each. |
| 2 | Click **Checkout — $500/mo** (or any plan). | Button shows “Processing…” briefly. |
| 3 | Wait for response. | Green box: “Payment successful” and masked transaction ID (e.g. `test_********1234`). Toast: “Payment successful”. |
| 4 | (Optional) In Supabase → Table Editor → `billing_transactions`. | New row: `account_id` = your account, `status` = `succeeded`, `provider_transaction_id` set, `raw_response_json` without token/secret. |
| 5 | Trigger failure: in Edge Function secrets, remove `PAYMENT_PROVIDER_TOKEN` (or set empty), redeploy/restart functions. Click Checkout again. | Red box or toast: “Payment failed” or “Payment provider not configured”. |
| 6 | Restore secrets; click Checkout again. | Success again. |

## Verify endpoint (optional)

- Call `billing-verify` with POST body `{ "transactionId": "<id from step 4>" }` and `Authorization: Bearer <session access_token>`.
- Expected: `{ "transactionId", "providerTransactionId", "status": "succeeded" }`.

## Security checks

- No `PAYMENT_PROVIDER_*` or `secretKey`/`token` in client bundle or in `VITE_*` env.
- No secrets in `raw_response_json` (adapter redacts before insert).
- RLS: users only see their own rows in `billing_customers` and `billing_transactions`.
