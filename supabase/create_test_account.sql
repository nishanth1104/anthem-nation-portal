-- Create test account for info@theagsm.com
-- Run this in Supabase SQL Editor
-- Profile will be auto-created when user signs in (via trigger)

-- Create account
INSERT INTO accounts (id, company_name, email, plan, created_at)
VALUES (
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  'The AGSM',
  'info@theagsm.com',
  'anthem',
  NOW()
)
ON CONFLICT (email) DO NOTHING;

-- Create subscription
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
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  'anthem',
  'active',
  DATE_TRUNC('month', NOW()),
  DATE_TRUNC('month', NOW()) + INTERVAL '1 month',
  2500,
  'helcim'
)
ON CONFLICT DO NOTHING;

-- Note: Profile will be automatically created when the user signs in
-- via the handle_new_user() trigger (see auto_create_profile.sql)

