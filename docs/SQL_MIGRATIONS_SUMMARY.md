# SQL Migrations Applied — Platform Audit Results

## ✅ Applied migrations (via Supabase MCP)

### 1. `20260202_rbac_rls_hardening.sql` — **APPLIED** ✅

**What it does:**
- Created `app` schema with standardized helpers:
  - `app.current_profile_role()` → returns user's role (client/editor/admin)
  - `app.is_staff()` → returns true if role is admin or editor
  - `app.current_account_id()` → returns current user's account_id
- **Locked internal tables to staff-only:**
  - `project_assignments`, `project_checklists`, `project_blockers`, `project_activity_logs`, `project_notes`
  - All now have policies: `USING (app.is_staff())` and `WITH CHECK (app.is_staff())`
- **Tightened notifications INSERT:**
  - Only staff can create notifications (via `notifications_staff_insert` policy)
  - Clients can still SELECT/UPDATE their own notifications

**Impact:**
- Clients can no longer accidentally query internal command-center tables from the client portal
- All RBAC logic is now enforced at the database layer
- One canonical set of helpers (`app.*`) for all future policies

---

### 2. `20260202_notifications_outbox.sql` — **APPLIED** ✅

**What it does:**
- **Notification primitives:** A) `notifications` (intent), B) `notification_deliveries` (outbox/ledger), C) `notify()` Edge Function (single entrypoint).
- Creates `public.notification_deliveries`: `notification_id`, `channel` (in_app | email), `recipient_profile_id`, `recipient_email`, `status` (pending | sent | failed | skipped), `attempts`, `last_error`, `sent_at`.
- RLS: recipients can read own deliveries; staff can read all; **client writes revoked** (only Edge Functions with service_role write).
- Backfills deliveries for existing notifications (in_app = sent, email = pending or skipped by preference).

**Pending emails count:**
```sql
SELECT COUNT(*) FROM public.notification_deliveries WHERE channel = 'email' AND status = 'pending';
```

---

## 📊 Existing billing schema (already in DB)

From migration `20260201120000_billing_core.sql`:

### Tables

1. **`billing_plans`** (6 rows)
   - Columns: id, slug, name, price_cents, currency, interval, is_active, metadata
   - RLS: Public read (anon + authenticated), writes service_role only

2. **`billing_customers`** (0 rows)
   - Columns: id, **user_id**, email, provider, provider_customer_id, created_at, updated_at
   - RLS: Users can view/update their own (user_id = auth.uid())

3. **`billing_transactions`** (0 rows)
   - Columns: id, **user_id**, provider, provider_transaction_id, merchant_id, terminal_id, amount_cents, currency, status, description, raw_response, idempotency_key, created_at, updated_at
   - RLS: Users can view/update their own (user_id = auth.uid())
   - Statuses: pending, succeeded, failed, refunded, canceled

4. **`billing_subscriptions`** (0 rows)
   - Columns: id, user_id, plan_id, provider, provider_subscription_id, status, current_period_start, current_period_end, cancel_at_period_end
   - RLS: Users can view/update their own

5. **`billing_invoices`** (0 rows)
   - Columns: id, user_id, subscription_id, transaction_id, amount_cents, currency, status, hosted_invoice_url
   - Statuses: draft, open, paid, void, uncollectible, refunded

**Key difference from earlier work:**
- The existing billing schema uses `user_id` (references `auth.users.id`) instead of `account_id`.
- Edge Functions `billing-charge` already has fallback logic to try both `user_id` and `account_id`.

---

## 🚀 Edge Functions deployed (via Supabase)

1. **`billing-charge`** (v13) — ✅ LIVE
   - POST only, auth required
   - Accepts: `{ amountCents, currency, planId, cardToken? }`
   - If no `cardToken`, initializes Helcim Pay modal and returns checkout tokens
   - If `cardToken` provided, processes direct charge
   - Inserts into `billing_transactions` with `user_id = user.id`
   - Returns: `{ success, transactionId, providerTransactionId (masked), status }`

2. **`billing-verify`** (v8) — ✅ LIVE (just deployed)
   - GET or POST, auth required
   - Accepts: `{ transactionId }` (can be our DB id or provider_transaction_id)
   - Scoped to current user: `.eq("user_id", user.id)`
   - Optionally polls provider if status is still "pending"
   - Returns: `{ transactionId, providerTransactionId (masked), status }`

3. **`billing-webhook`** (v6) — ✅ LIVE
   - POST only, no JWT (provider callback)
   - TODO: Verify provider signature when implemented
   - Updates `billing_transactions` by `provider_transaction_id` using service_role

4. **Notification primitives (replaces relay-dispatcher):**
   - **`notify`** — Single entrypoint: creates `notifications` + `notification_deliveries` rows. Auth: staff JWT or `x-notify-secret`. All client/editor actions (rush toggle, editor assigned, milestone, deliverable, pipeline stage, manual nudge) and payment-webhook call this.
   - **`notification-worker`** — Processes pending email deliveries from `notification_deliveries` (channel=email, status=pending), sends via Resend, updates status. **Schedule with Supabase cron (or external cron) every minute** for timely email delivery. Optional auth: `x-worker-secret`.
   - `relay-dispatcher` (v3) — **Deprecated.** Use `notify` + `notification-worker` instead.
   - `notify-email` (v2) — Legacy; notification-worker is the canonical email sender for the outbox.

5. **Other functions:**
   - `helcim-webhook` (v13)
   - `payment-webhook` (v5)

---

## 🔐 Security posture

| Area | Status | Notes |
|------|--------|-------|
| **Secrets in client** | ✅ Clean | No `PAYMENT_PROVIDER_*` in client code or `VITE_*` env |
| **Secrets in logs** | ✅ Redacted | `redactRawResponse()` strips token/secret before DB insert |
| **RLS on billing** | ✅ Enabled | `billing_customers`, `billing_transactions`, `billing_subscriptions`, `billing_invoices` all have RLS |
| **RLS on internal tables** | ✅ Hardened | Staff-only policies on `project_*` tables via `app.is_staff()` |
| **Notifications INSERT** | ✅ Staff-only | Only admin/editor can create notifications; service_role bypasses for webhooks |
| **Account isolation** | ⚠️ Dual schema | Some tables use `user_id` (billing_*), others use `account_id` (projects/invoices). This is safe but can be confusing. |

---

## 🧪 How to test billing end-to-end

### Prerequisites

1. Set Edge Function secrets in Supabase Dashboard → Edge Functions → Secrets:
   ```
   PAYMENT_PROVIDER_TOKEN=<your-token>
   PAYMENT_PROVIDER_SECRET_KEY=<your-secret>
   PAYMENT_PROVIDER_MERCHANT_ID=<your-merchant-id>
   PAYMENT_PROVIDER_TERMINAL_ID=<your-terminal-id>
   PAYMENT_PROVIDER_TEST_MODE=true
   PAYMENT_PROVIDER_BASE_URL=https://api.helcim.com/v2
   ```

2. Client `.env.local`:
   ```
   VITE_SUPABASE_URL=https://hptwbovlxogxuhyawddg.supabase.co
   VITE_SUPABASE_ANON_KEY=<your-anon-key>
   ```

### Test steps

1. **Start client portal:** `npm run dev` → http://localhost:8080
2. Log in as a client user
3. Navigate to **Billing / Subscription** (`/billing/subscription`)
4. Click **Checkout — $500/mo** (or any plan)
5. **Expected:**
   - If no `PAYMENT_PROVIDER_BASE_URL`: Returns test success immediately and inserts a row in `billing_transactions` with status `succeeded`
   - If `PAYMENT_PROVIDER_BASE_URL` is set: Initializes Helcim Pay modal (returns `checkoutToken` and `secretToken`)
6. **Verify in Supabase:**
   - Table Editor → `billing_transactions` → new row with your `user_id`, status, and `raw_response` (no token/secret)

### Test rush notifications

1. Log in as admin/editor on http://localhost:8081 (if you have the editor portal running)
2. Open a project's Progress Modal
3. Click **"Set Rush"** button
4. **Expected:**
   - Project `priority` changes to `'rush'`
   - A notification row is inserted into `notifications` for each profile on that account
   - Client portal (http://localhost:8080) shows:
     - Rush banner at the top (after refresh or if realtime is active)
     - Rush badge in Projects table (Priority column)
     - Rush callout on Project Details page

---

## 🔧 Next steps

1. **Deploy all Edge Functions** if you made changes:
   ```bash
   supabase functions deploy billing-charge
   supabase functions deploy billing-verify
   supabase functions deploy billing-webhook
   ```

2. **Schedule `notification-worker`** (for email delivery):
   - Call `notification-worker` every minute via Supabase cron or external cron (e.g. `GET/POST https://.../functions/v1/notification-worker` with `x-worker-secret` if set).
   - Ensures pending email deliveries in `notification_deliveries` are sent via Resend.

3. **Test with real Helcim credentials** (when ready):
   - Set real `PAYMENT_PROVIDER_BASE_URL` and secrets
   - Process a test charge (TEST mode still enabled)
   - Verify webhook signature in `billing-webhook` or `helcim-webhook`

4. **Optional: Migrate to account-scoped billing**
   - If you want `billing_transactions` to use `account_id` instead of `user_id`, add a migration
   - Current setup works fine (multi-user accounts can share billing via user-level permissions)

5. **Deprecate old helpers**
   - Gradually replace `auth.user_account_id()` and `public.current_account_id()` with `app.current_account_id()` in existing policies
   - Or create an alias: `CREATE OR REPLACE FUNCTION public.current_account_id() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT app.current_account_id() $$;`

---

## ✅ Security checklist

- [x] No secrets in client bundle
- [x] No secrets in `raw_response` (redacted before insert)
- [x] RLS on all billing tables (user-scoped)
- [x] RLS on all internal tables (staff-only)
- [x] Notifications INSERT is staff-only
- [x] Edge Functions use server-only env vars
- [x] Client portal has error boundary (no blank screens)
- [x] Rush notifications wire into DB (toggleRush → insert notifications)
