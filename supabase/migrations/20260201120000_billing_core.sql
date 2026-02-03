-- Anthem Agency — Billing core (RLS, no secrets, no raw card data)
-- Run once via: supabase db push  OR  Supabase SQL Editor

-- =============================================================================
-- ENUMS / CONSTANTS (statuses via CHECK)
-- =============================================================================

-- =============================================================================
-- A) billing_plans
-- =============================================================================
CREATE TABLE IF NOT EXISTS billing_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  price_cents int NOT NULL CHECK (price_cents >= 0),
  currency text NOT NULL DEFAULT 'USD',
  interval text NOT NULL CHECK (interval IN ('one_time', 'month', 'year')),
  is_active boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_billing_plans_slug ON billing_plans(slug);
CREATE INDEX IF NOT EXISTS idx_billing_plans_is_active ON billing_plans(is_active) WHERE is_active = true;

-- =============================================================================
-- B) billing_customers
-- =============================================================================
CREATE TABLE IF NOT EXISTS billing_customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  provider text NOT NULL DEFAULT 'custom',
  provider_customer_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider)
);

CREATE INDEX IF NOT EXISTS idx_billing_customers_user_id ON billing_customers(user_id);
CREATE INDEX IF NOT EXISTS idx_billing_customers_provider ON billing_customers(provider);

-- =============================================================================
-- C) billing_transactions
-- =============================================================================
CREATE TABLE IF NOT EXISTS billing_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'custom',
  provider_transaction_id text,
  merchant_id text,
  terminal_id text,
  amount_cents int NOT NULL CHECK (amount_cents >= 0),
  currency text NOT NULL DEFAULT 'USD',
  status text NOT NULL CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded', 'canceled')),
  description text,
  raw_response jsonb NOT NULL DEFAULT '{}'::jsonb,
  idempotency_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_billing_transactions_idempotency
  ON billing_transactions(idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_billing_transactions_user_created
  ON billing_transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_billing_transactions_provider_tx_id
  ON billing_transactions(provider_transaction_id) WHERE provider_transaction_id IS NOT NULL;

-- =============================================================================
-- D) billing_subscriptions
-- =============================================================================
CREATE TABLE IF NOT EXISTS billing_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES billing_plans(id),
  provider text NOT NULL DEFAULT 'custom',
  provider_subscription_id text,
  status text NOT NULL CHECK (status IN ('active', 'trialing', 'past_due', 'canceled', 'incomplete', 'paused')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_billing_subscriptions_one_live_per_user
  ON billing_subscriptions(user_id) WHERE status IN ('active', 'trialing', 'past_due');
CREATE INDEX IF NOT EXISTS idx_billing_subscriptions_user_id ON billing_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_billing_subscriptions_plan_id ON billing_subscriptions(plan_id);

-- =============================================================================
-- E) billing_invoices
-- =============================================================================
CREATE TABLE IF NOT EXISTS billing_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription_id uuid REFERENCES billing_subscriptions(id) ON DELETE SET NULL,
  transaction_id uuid REFERENCES billing_transactions(id) ON DELETE SET NULL,
  amount_cents int NOT NULL CHECK (amount_cents >= 0),
  currency text NOT NULL DEFAULT 'USD',
  status text NOT NULL CHECK (status IN ('draft', 'open', 'paid', 'void', 'uncollectible', 'refunded')),
  hosted_invoice_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_billing_invoices_user_id ON billing_invoices(user_id);
CREATE INDEX IF NOT EXISTS idx_billing_invoices_subscription_id ON billing_invoices(subscription_id);
CREATE INDEX IF NOT EXISTS idx_billing_invoices_created_at ON billing_invoices(created_at DESC);

-- =============================================================================
-- UPDATED_AT TRIGGER
-- =============================================================================
CREATE OR REPLACE FUNCTION billing_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_billing_plans_updated_at
  BEFORE UPDATE ON billing_plans
  FOR EACH ROW EXECUTE FUNCTION billing_updated_at();

CREATE TRIGGER set_billing_customers_updated_at
  BEFORE UPDATE ON billing_customers
  FOR EACH ROW EXECUTE FUNCTION billing_updated_at();

CREATE TRIGGER set_billing_transactions_updated_at
  BEFORE UPDATE ON billing_transactions
  FOR EACH ROW EXECUTE FUNCTION billing_updated_at();

CREATE TRIGGER set_billing_subscriptions_updated_at
  BEFORE UPDATE ON billing_subscriptions
  FOR EACH ROW EXECUTE FUNCTION billing_updated_at();

CREATE TRIGGER set_billing_invoices_updated_at
  BEFORE UPDATE ON billing_invoices
  FOR EACH ROW EXECUTE FUNCTION billing_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================

-- billing_plans: public read (anon + authenticated), writes only via service_role
ALTER TABLE billing_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "billing_plans_select_anon"
  ON billing_plans FOR SELECT
  TO anon
  USING (is_active = true);

CREATE POLICY "billing_plans_select_authenticated"
  ON billing_plans FOR SELECT
  TO authenticated
  USING (true);

-- No INSERT/UPDATE/DELETE policies for anon/authenticated → only service_role can write

-- billing_customers: user sees only own rows
ALTER TABLE billing_customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "billing_customers_all_own"
  ON billing_customers FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- billing_transactions: user sees only own rows
ALTER TABLE billing_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "billing_transactions_all_own"
  ON billing_transactions FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- billing_subscriptions: user sees only own rows
ALTER TABLE billing_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "billing_subscriptions_all_own"
  ON billing_subscriptions FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- billing_invoices: user sees only own rows
ALTER TABLE billing_invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "billing_invoices_all_own"
  ON billing_invoices FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- =============================================================================
-- SEED: billing_plans (Anthem Agency tiers + generic starter/pro/enterprise)
-- =============================================================================
INSERT INTO billing_plans (slug, name, price_cents, currency, interval, is_active, metadata)
VALUES
  ('song', 'Song', 50000, 'USD', 'month', true, '{"clips_per_week": 7, "source_minutes_per_week": 30}'::jsonb),
  ('tune', 'Tune', 130000, 'USD', 'month', true, '{"clips_per_week": 10, "source_minutes_per_week": 30}'::jsonb),
  ('anthem', 'Anthem', 250000, 'USD', 'month', true, '{"clips_per_week": 20, "source_minutes_per_week": 60}'::jsonb),
  ('starter', 'Starter', 50000, 'USD', 'month', true, '{}'::jsonb),
  ('pro', 'Pro', 130000, 'USD', 'month', true, '{}'::jsonb),
  ('enterprise', 'Enterprise', 250000, 'USD', 'month', true, '{}'::jsonb)
ON CONFLICT (slug) DO NOTHING;
