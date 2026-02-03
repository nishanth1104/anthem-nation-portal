-- Billing tables: customers, transactions (provider-agnostic; no raw card data)
-- RLS: users see only their account's records via public.current_account_id()

-- billing_customers: link account to provider customer id (for tokenization / saved methods)

CREATE TABLE IF NOT EXISTS public.billing_customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  provider_customer_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(account_id)
);

CREATE INDEX IF NOT EXISTS idx_billing_customers_account_id ON public.billing_customers(account_id);

ALTER TABLE public.billing_customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own billing_customers"
  ON public.billing_customers FOR SELECT
  USING (account_id = public.current_account_id());

CREATE POLICY "Users can insert own billing_customers"
  ON public.billing_customers FOR INSERT
  WITH CHECK (account_id = public.current_account_id());

CREATE POLICY "Users can update own billing_customers"
  ON public.billing_customers FOR UPDATE
  USING (account_id = public.current_account_id());

-- billing_transactions: store each charge (provider_transaction_id, amount, status; no card data)
CREATE TABLE IF NOT EXISTS public.billing_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  provider_transaction_id TEXT,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('succeeded', 'failed', 'pending', 'refunded')),
  raw_response_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_billing_transactions_account_id ON public.billing_transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_billing_transactions_provider_id ON public.billing_transactions(provider_transaction_id);
CREATE INDEX IF NOT EXISTS idx_billing_transactions_created_at ON public.billing_transactions(created_at DESC);

ALTER TABLE public.billing_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own billing_transactions"
  ON public.billing_transactions FOR SELECT
  USING (account_id = public.current_account_id());

-- Insert: app/Edge Function with user JWT can insert only for own account
CREATE POLICY "Users can insert own billing_transactions"
  ON public.billing_transactions FOR INSERT
  WITH CHECK (account_id = public.current_account_id());

-- Update: only own rows (e.g. client polling); webhook uses service_role and bypasses RLS
CREATE POLICY "Users can update own billing_transactions"
  ON public.billing_transactions FOR UPDATE
  USING (account_id = public.current_account_id());
