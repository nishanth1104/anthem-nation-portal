-- Mock Invoice Data for Testing
-- Run this to populate invoices + invoice_line_items with test data
-- WARNING: This uses real account_ids from your database. Only run in DEV/TEST.

BEGIN;

-- Helper: Get first client account_id for mock data
DO $$
DECLARE
  v_account_id uuid;
  v_invoice_id_1 uuid := gen_random_uuid();
  v_invoice_id_2 uuid := gen_random_uuid();
  v_invoice_id_3 uuid := gen_random_uuid();
  v_invoice_id_4 uuid := gen_random_uuid();
BEGIN
  -- Get first client account
  SELECT account_id INTO v_account_id
  FROM profiles
  WHERE role = 'client'
  LIMIT 1;

  IF v_account_id IS NULL THEN
    RAISE EXCEPTION 'No client accounts found. Create a client account first.';
  END IF;

  -- Insert mock invoices
  INSERT INTO invoices (
    id,
    account_id,
    invoice_number,
    period_start,
    period_end,
    due_date,
    subtotal,
    taxes,
    total,
    status,
    paid_at,
    card_type,
    card_last4,
    payment_method,
    helcim_transaction_id,
    created_at,
    updated_at
  ) VALUES
  
  -- Invoice 1: Paid (current month)
  (
    v_invoice_id_1,
    v_account_id,
    'INV-2026-001',
    date_trunc('month', now()),
    date_trunc('month', now()) + interval '1 month' - interval '1 day',
    date_trunc('month', now()) + interval '15 days',
    475.00,
    25.00,
    500.00,
    'paid',
    now() - interval '12 days',
    'visa',
    '1111',
    'card',
    'txn_1234567890abcdef',
    now() - interval '15 days',
    now() - interval '12 days'
  ),
  
  -- Invoice 2: Paid (last month)
  (
    v_invoice_id_2,
    v_account_id,
    'INV-2025-012',
    date_trunc('month', now()) - interval '1 month',
    date_trunc('month', now()) - interval '1 day',
    date_trunc('month', now()) - interval '1 month' + interval '15 days',
    950.00,
    50.00,
    1000.00,
    'paid',
    now() - interval '45 days',
    'mastercard',
    '4444',
    'card',
    'txn_0987654321fedcba',
    now() - interval '50 days',
    now() - interval '45 days'
  ),
  
  -- Invoice 3: Pending (due soon)
  (
    v_invoice_id_3,
    v_account_id,
    'INV-2026-002',
    date_trunc('month', now()) + interval '1 month',
    date_trunc('month', now()) + interval '2 months' - interval '1 day',
    date_trunc('month', now()) + interval '1 month' + interval '15 days',
    237.50,
    12.50,
    250.00,
    'pending',
    NULL,
    NULL,
    NULL,
    'card',
    NULL,
    now() - interval '2 days',
    now() - interval '2 days'
  ),
  
  -- Invoice 4: Overdue
  (
    v_invoice_id_4,
    v_account_id,
    'INV-2025-011',
    date_trunc('month', now()) - interval '2 months',
    date_trunc('month', now()) - interval '1 month' - interval '1 day',
    date_trunc('month', now()) - interval '1 month',
    190.00,
    10.00,
    200.00,
    'overdue',
    NULL,
    NULL,
    NULL,
    'card',
    NULL,
    now() - interval '80 days',
    now() - interval '80 days'
  );

  -- Insert line items for Invoice 1 (Paid - Pro Plan)
  INSERT INTO invoice_line_items (
    invoice_id,
    label,
    quantity,
    unit_price,
    total,
    created_at
  ) VALUES
  (v_invoice_id_1, 'Pro Plan - Monthly Subscription', 1, 399.00, 399.00, now() - interval '15 days'),
  (v_invoice_id_1, 'Additional Storage (50GB)', 1, 50.00, 50.00, now() - interval '15 days'),
  (v_invoice_id_1, 'Priority Support', 1, 26.00, 26.00, now() - interval '15 days');

  -- Insert line items for Invoice 2 (Paid - Business Plan)
  INSERT INTO invoice_line_items (
    invoice_id,
    label,
    quantity,
    unit_price,
    total,
    created_at
  ) VALUES
  (v_invoice_id_2, 'Business Plan - Monthly Subscription', 1, 799.00, 799.00, now() - interval '50 days'),
  (v_invoice_id_2, 'Video Clips Package (20 clips)', 20, 5.00, 100.00, now() - interval '50 days'),
  (v_invoice_id_2, 'Rush Processing (3 clips)', 3, 17.00, 51.00, now() - interval '50 days');

  -- Insert line items for Invoice 3 (Pending - Starter Plan)
  INSERT INTO invoice_line_items (
    invoice_id,
    label,
    quantity,
    unit_price,
    total,
    created_at
  ) VALUES
  (v_invoice_id_3, 'Starter Plan - Monthly Subscription', 1, 199.00, 199.00, now() - interval '2 days'),
  (v_invoice_id_3, 'Extra Delivery Slot', 1, 38.50, 38.50, now() - interval '2 days');

  -- Insert line items for Invoice 4 (Overdue)
  INSERT INTO invoice_line_items (
    invoice_id,
    label,
    quantity,
    unit_price,
    total,
    created_at
  ) VALUES
  (v_invoice_id_4, 'Starter Plan - Monthly Subscription', 1, 190.00, 190.00, now() - interval '80 days');

  RAISE NOTICE 'Inserted 4 mock invoices with line items for account_id: %', v_account_id;
  RAISE NOTICE 'Invoice IDs: %, %, %, %', v_invoice_id_1, v_invoice_id_2, v_invoice_id_3, v_invoice_id_4;

END $$;

COMMIT;
