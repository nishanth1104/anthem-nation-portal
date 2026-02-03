-- Payments table: store each payment to the correct account for audit and reconciliation
-- Ensures payments are always tied to account_id (from authenticated user / webhook context)

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  provider TEXT NOT NULL DEFAULT 'helcim',
  provider_transaction_id TEXT,
  invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'succeeded' CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
  meta JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_account_id ON payments(account_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at DESC);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Users can only see payments for their own account
CREATE POLICY "Users can view their payments"
  ON payments FOR SELECT
  USING (account_id = auth.user_account_id());

-- Insert: only allow inserting payments for the current user's account (e.g. from app after checkout)
CREATE POLICY "Users can insert payments for their account"
  ON payments FOR INSERT
  WITH CHECK (account_id = auth.user_account_id());

-- Subscriptions: allow insert so app can create subscription for own account after payment
CREATE POLICY "Users can insert subscriptions for their account"
  ON subscriptions FOR INSERT
  WITH CHECK (account_id = auth.user_account_id());

-- Subscriptions: allow update (e.g. update payment method, cancel)
CREATE POLICY "Users can update their subscriptions"
  ON subscriptions FOR UPDATE
  USING (account_id = auth.user_account_id());
