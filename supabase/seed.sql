-- Anthem Nation Portal - Seed Data for Development
-- Run this AFTER schema.sql to populate test data

-- =====================================================
-- SEED ACCOUNT
-- =====================================================
INSERT INTO accounts (id, company_name, email, plan, created_at)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Demo Company',
  'demo@anthemnation.com',
  'tune',
  NOW()
);

-- =====================================================
-- SEED SUBSCRIPTION
-- =====================================================
INSERT INTO subscriptions (
  account_id,
  plan,
  status,
  current_period_start,
  current_period_end,
  price_monthly,
  provider
)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'tune',
  'active',
  DATE_TRUNC('month', NOW()),
  DATE_TRUNC('month', NOW()) + INTERVAL '1 month',
  1300,
  'helcim'
);

-- =====================================================
-- SEED INVOICE
-- =====================================================
INSERT INTO invoices (
  account_id,
  invoice_number,
  period_start,
  period_end,
  due_date,
  subtotal,
  taxes,
  total,
  status,
  created_at
)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'INV-2024-01',
  DATE_TRUNC('month', NOW() - INTERVAL '1 month'),
  DATE_TRUNC('month', NOW()),
  NOW() + INTERVAL '14 days',
  1300,
  48,
  1348,
  'paid',
  NOW()
);

-- Get the invoice ID for line items
DO $$
DECLARE
  invoice_id UUID;
BEGIN
  SELECT id INTO invoice_id FROM invoices WHERE invoice_number = 'INV-2024-01';
  
  -- SEED INVOICE LINE ITEMS
  INSERT INTO invoice_line_items (invoice_id, label, notes, qty, unit_price, amount)
  VALUES
    (invoice_id, 'Tune Plan - Monthly Subscription', 'Base plan: 30m/wk included', 1, 1300, 1300);
END $$;

-- =====================================================
-- SEED USAGE LEDGER
-- =====================================================
INSERT INTO usage_ledger (account_id, event_type, qty, unit_price, total, meta, created_at)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'subscription_base', 1, 1300, 1300, '{"plan": "tune"}', NOW() - INTERVAL '1 month');

-- =====================================================
-- NOTE: To create a test user profile
-- =====================================================
-- After a user signs in via magic link, you'll need to manually create their profile:
--
-- INSERT INTO profiles (user_id, account_id)
-- VALUES (
--   '<user_id_from_auth.users>',
--   '00000000-0000-0000-0000-000000000001'
-- );
--
-- Or create a trigger to auto-create profiles on first sign-in.
