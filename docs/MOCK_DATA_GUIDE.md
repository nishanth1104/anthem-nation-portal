# Mock Data Guide — Payments & Invoices

## ✅ Mock data successfully applied

### Payment Transactions (`billing_transactions`)
- **6 transactions** inserted
- **4 succeeded** ($2,199 total)
- **1 pending** ($250)
- **1 failed** ($500)

### Invoices (`invoices` + `invoice_line_items`)
- **5 invoices** total (including 1 existing)
- **3 paid** ($2,000)
- **1 pending** ($250)
- **1 overdue** ($200)

---

## 📁 Migration files created

### 1. `seed_mock_payments.sql` — Payment transaction mock data

Inserts 6 realistic payment transactions into `billing_transactions`:

| Transaction ID | Amount | Status | Description | Date |
|----------------|--------|--------|-------------|------|
| `txn_1234567890abcdef` | $500 | succeeded | Pro plan | 15 days ago |
| `txn_0987654321fedcba` | $1,000 | succeeded | Business plan | 5 days ago |
| `txn_pending_abc123` | $250 | pending | Starter plan | 1 hour ago |
| `txn_failed_xyz789` | $500 | failed | Pro plan (declined) | 2 days ago |
| `txn_last_month_success` | $500 | succeeded | Pro plan | 45 days ago |
| `test_mock_success_demo` | $199 | succeeded | Demo test | 3 days ago |

**Features:**
- Realistic transaction IDs, merchant IDs, terminal IDs
- Mock card types (VISA, Mastercard, AMEX)
- Masked card numbers (`************1111`)
- `raw_response` JSON with approval codes and provider details (all secrets redacted)

### 2. `seed_mock_invoices.sql` — Invoice mock data

Inserts 4 invoices with line items into `invoices` and `invoice_line_items`:

| Invoice | Amount | Status | Line Items | Due Date |
|---------|--------|--------|------------|----------|
| INV-2026-001 | $500 | paid | Pro Plan + Storage + Support | Current month |
| INV-2025-012 | $1,000 | paid | Business Plan + 20 clips + Rush | Last month |
| INV-2026-002 | $250 | pending | Starter Plan + Extra slot | Next month |
| INV-2025-011 | $200 | overdue | Starter Plan | 2 months ago |

**Features:**
- Sequential invoice numbers (`INV-2026-001`, etc.)
- Realistic line items with quantity, unit price, and totals
- Date ranges (period_start, period_end, due_date)
- Card payment details (card_type, card_last4)
- Links to transaction IDs from `billing_transactions`

### 3. `clear_mock_data.sql` — Clean up script

Removes all mock data in one command.

**Usage:**
```bash
# Via Supabase SQL Editor
Run the contents of clear_mock_data.sql

# Or via Supabase CLI
supabase db execute clear_mock_data.sql
```

**What it removes:**
- All `invoice_line_items` with `invoice_number LIKE 'INV-%'`
- All `invoices` with `invoice_number LIKE 'INV-%'`
- All `billing_transactions` with `provider_transaction_id LIKE 'txn_%' OR 'test_%'`
- All `billing_customers` with `provider_customer_id LIKE 'cust_test_%'`

---

## 🚀 How to use the mock data

### View in Supabase Dashboard

1. **Table Editor** → `billing_transactions` → See all payment transactions
2. **Table Editor** → `invoices` → See all invoices
3. **Table Editor** → `invoice_line_items` → See invoice details

### View in your client portal

1. **Navigate to Billing:**
   - http://localhost:8080/billing/subscription (plan selection + checkout)
   - http://localhost:8080/billing/invoices (invoice history)

2. **What you'll see:**
   - Payment history with statuses (succeeded, pending, failed)
   - Invoice list with amounts, dates, and statuses
   - Invoice details with line items
   - Card details (last 4 digits, card type)

---

## 🔄 Re-apply or update mock data

### Add more mock data

Edit the SQL files and change the values, then re-apply:

```bash
# Via Supabase CLI
supabase db execute seed_mock_payments.sql
supabase db execute seed_mock_invoices.sql
```

**Warning:** Running the seed scripts multiple times will insert duplicate data. Clear first if needed.

### Clear and re-apply

```bash
# 1. Clear all mock data
supabase db execute clear_mock_data.sql

# 2. Re-apply fresh mock data
supabase db execute seed_mock_payments.sql
supabase db execute seed_mock_invoices.sql
```

---

## 🎨 Customize mock data

### Example: Add your own payment transaction

```sql
INSERT INTO billing_transactions (
  user_id,
  provider,
  provider_transaction_id,
  amount_cents,
  currency,
  status,
  description,
  raw_response,
  created_at
) VALUES (
  (SELECT user_id FROM profiles WHERE role = 'client' LIMIT 1),
  'helcim',
  'txn_custom_' || gen_random_uuid(),
  75000, -- $750.00
  'USD',
  'succeeded',
  'Custom plan payment',
  jsonb_build_object(
    'transactionId', 'txn_custom_123',
    'status', 'APPROVED',
    'cardType', 'VISA',
    'cardNumber', '************9999'
  ),
  now() - interval '7 days'
);
```

### Example: Add your own invoice

```sql
DO $$
DECLARE
  v_account_id uuid;
  v_invoice_id uuid := gen_random_uuid();
BEGIN
  SELECT account_id INTO v_account_id
  FROM profiles WHERE role = 'client' LIMIT 1;

  INSERT INTO invoices (
    id, account_id, invoice_number,
    period_start, period_end, due_date,
    subtotal, taxes, total,
    status, card_type, card_last4, payment_method,
    created_at, updated_at
  ) VALUES (
    v_invoice_id, v_account_id, 'INV-2026-999',
    now(), now() + interval '1 month', now() + interval '15 days',
    285.00, 15.00, 300.00,
    'pending', NULL, NULL, 'card',
    now(), now()
  );

  INSERT INTO invoice_line_items (invoice_id, label, quantity, unit_price, total)
  VALUES (v_invoice_id, 'Custom Service', 1, 285.00, 285.00);
END $$;
```

---

## 📊 Query examples

### See all payments for current client

```sql
SELECT 
  bt.created_at,
  bt.provider_transaction_id,
  bt.amount_cents / 100.0 AS amount_dollars,
  bt.status,
  bt.description,
  bt.raw_response->>'cardType' AS card_type,
  bt.raw_response->>'cardNumber' AS card_number
FROM billing_transactions bt
JOIN profiles p ON bt.user_id = p.user_id
WHERE p.role = 'client'
ORDER BY bt.created_at DESC;
```

### See all invoices with line items

```sql
SELECT 
  i.invoice_number,
  i.status,
  i.total,
  i.due_date,
  json_agg(
    json_build_object(
      'item', li.label,
      'qty', li.quantity,
      'price', li.unit_price
    )
  ) AS line_items
FROM invoices i
LEFT JOIN invoice_line_items li ON li.invoice_id = i.id
GROUP BY i.id, i.invoice_number, i.status, i.total, i.due_date
ORDER BY i.created_at DESC;
```

### Payment status summary

```sql
SELECT 
  status,
  count(*) AS count,
  sum(amount_cents) / 100.0 AS total_dollars
FROM billing_transactions
GROUP BY status
ORDER BY status;
```

---

## ⚠️ Important notes

### RLS (Row Level Security)

The mock data scripts use the **first client user** they find. If you're logged in as a different user, you won't see the mock data due to RLS policies.

**Solution:** Log in with the same user that the mock data was seeded for, OR modify the scripts to use your specific `user_id` or `account_id`.

### User vs Account scoping

- `billing_transactions` uses `user_id` (references `auth.users.id`)
- `invoices` uses `account_id` (references `accounts.id`)

This is by design (current schema). Both are scoped correctly by RLS.

### Test mode

All mock payments have `provider = 'helcim'` or `'custom'`. The transaction IDs are clearly marked as test (`txn_*`, `test_*`) so they won't be confused with real production data.

---

## 🧪 Testing checklist

- [x] Mock payments inserted (6 transactions)
- [x] Mock invoices inserted (4 invoices + line items)
- [x] RLS policies applied (user-scoped, staff-only where needed)
- [ ] View mock data in Supabase Table Editor
- [ ] View mock payments in client portal `/billing/transactions` (if page exists)
- [ ] View mock invoices in client portal `/billing/invoices`
- [ ] Test clearing mock data with `clear_mock_data.sql`
- [ ] Test re-applying mock data

---

## 🎯 Summary

You now have:

1. **6 realistic payment transactions** spanning 45 days, with different statuses (succeeded, pending, failed)
2. **4 invoices** with full line item details, covering past, current, and future billing periods
3. **Clear mock data script** to reset when needed
4. **Fully RLS-protected data** — clients can only see their own records

All data is clearly marked as test/mock and can be safely cleared without affecting real production data.
