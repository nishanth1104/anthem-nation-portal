-- Mock Payment Data for Testing
-- Run this to populate billing_transactions with test data
-- WARNING: This uses real user_ids from your database. Only run in DEV/TEST.

BEGIN;

-- Helper: Get first client user_id for mock data
DO $$
DECLARE
  v_user_id uuid;
  v_account_id uuid;
BEGIN
  -- Get first client user
  SELECT user_id, account_id INTO v_user_id, v_account_id
  FROM profiles
  WHERE role = 'client'
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No client users found. Create a client account first.';
  END IF;

  -- Insert mock billing transactions (payments)
  INSERT INTO billing_transactions (
    user_id,
    provider,
    provider_transaction_id,
    merchant_id,
    terminal_id,
    amount_cents,
    currency,
    status,
    description,
    raw_response,
    idempotency_key,
    created_at
  ) VALUES
  -- Successful payment for Pro plan
  (
    v_user_id,
    'helcim',
    'txn_1234567890abcdef',
    '1000001',
    '2000001',
    50000, -- $500.00
    'USD',
    'succeeded',
    'Plan: pro_monthly',
    jsonb_build_object(
      'transactionId', 'txn_1234567890abcdef',
      'status', 'APPROVED',
      'approvalCode', '123456',
      'cardType', 'VISA',
      'cardNumber', '************1111',
      'amount', 500.00,
      'currency', 'USD'
    ),
    'plan_pro_monthly_' || extract(epoch from now())::bigint,
    now() - interval '15 days'
  ),
  
  -- Successful payment for Business plan
  (
    v_user_id,
    'helcim',
    'txn_0987654321fedcba',
    '1000001',
    '2000001',
    100000, -- $1000.00
    'USD',
    'succeeded',
    'Plan: business_monthly',
    jsonb_build_object(
      'transactionId', 'txn_0987654321fedcba',
      'status', 'APPROVED',
      'approvalCode', '789012',
      'cardType', 'MASTERCARD',
      'cardNumber', '************4444',
      'amount', 1000.00,
      'currency', 'USD'
    ),
    'plan_business_monthly_' || (extract(epoch from now())::bigint + 1),
    now() - interval '5 days'
  ),
  
  -- Pending payment (waiting for webhook)
  (
    v_user_id,
    'helcim',
    'txn_pending_abc123',
    '1000001',
    '2000001',
    25000, -- $250.00
    'USD',
    'pending',
    'Plan: starter_monthly',
    jsonb_build_object(
      'transactionId', 'txn_pending_abc123',
      'status', 'PENDING'
    ),
    NULL,
    now() - interval '1 hour'
  ),
  
  -- Failed payment (declined card)
  (
    v_user_id,
    'helcim',
    'txn_failed_xyz789',
    '1000001',
    '2000001',
    50000, -- $500.00
    'USD',
    'failed',
    'Plan: pro_monthly',
    jsonb_build_object(
      'transactionId', 'txn_failed_xyz789',
      'status', 'DECLINED',
      'responseMessage', 'Insufficient funds'
    ),
    NULL,
    now() - interval '2 days'
  ),
  
  -- Another successful payment from last month
  (
    v_user_id,
    'helcim',
    'txn_last_month_success',
    '1000001',
    '2000001',
    50000, -- $500.00
    'USD',
    'succeeded',
    'Plan: pro_monthly',
    jsonb_build_object(
      'transactionId', 'txn_last_month_success',
      'status', 'APPROVED',
      'approvalCode', '345678',
      'cardType', 'AMEX',
      'cardNumber', '************8005',
      'amount', 500.00,
      'currency', 'USD'
    ),
    'plan_pro_monthly_' || (extract(epoch from now())::bigint - 100000),
    now() - interval '45 days'
  ),
  
  -- Test mode payment (for demo)
  (
    v_user_id,
    'custom',
    'test_mock_success_demo',
    NULL,
    NULL,
    19900, -- $199.00
    'USD',
    'succeeded',
    'Demo test payment',
    jsonb_build_object(
      'test', true,
      'note', 'Mock transaction for testing UI'
    ),
    NULL,
    now() - interval '3 days'
  );

  RAISE NOTICE 'Inserted 6 mock payment transactions for user_id: %', v_user_id;

END $$;

COMMIT;
