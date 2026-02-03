-- ==============================================================================
-- ANTHEM NATION PORTAL - ONE CLICK SETUP (Permissive Mode)
-- Run this ENTIRE script in the Supabase SQL Editor.
-- This fixes the missing schema AND the "Profile Error" by allowing anon access.
-- ==============================================================================

-- 1. Enable Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create Tables (Idempotent)
CREATE TABLE IF NOT EXISTS accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  plan TEXT NOT NULL CHECK (plan IN ('song', 'tune', 'anthem')),
  helcim_customer_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL UNIQUE, -- Changed to TEXT to store Logto IDs
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  plan TEXT NOT NULL CHECK (plan IN ('song', 'tune', 'anthem')),
  status TEXT NOT NULL CHECK (status IN ('active', 'past_due', 'canceled')),
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  price_monthly INTEGER NOT NULL,
  provider TEXT NOT NULL DEFAULT 'helcim',
  helcim_subscription_id TEXT,
  payment_link_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'video',
  frequency TEXT NOT NULL DEFAULT 'monthly',
  primary_format TEXT NOT NULL DEFAULT 'horizontal',
  topic TEXT NOT NULL DEFAULT 'general',
  primary_goal TEXT NOT NULL DEFAULT 'awareness',
  audience TEXT,
  hook_style TEXT,
  ingestion_method TEXT NOT NULL DEFAULT 'upload',
  drive_link TEXT,
  deliverables_dest TEXT,
  has_archive BOOLEAN DEFAULT FALSE,
  archive_hours INTEGER,
  est_minutes_per_week INTEGER NOT NULL DEFAULT 60,
  avg_session_length INTEGER,
  rush_short_enabled BOOLEAN DEFAULT FALSE,
  rush_long_enabled BOOLEAN DEFAULT FALSE,
  dist_mode TEXT NOT NULL DEFAULT 'self',
  dist_platforms TEXT[] DEFAULT '{}',
  distribution_status TEXT,
  oauth_connected BOOLEAN DEFAULT FALSE,
  pending_access BOOLEAN DEFAULT FALSE,
  calendar_enabled BOOLEAN DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_sources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_type TEXT,
  duration_seconds INTEGER,
  size_bytes BIGINT,
  status TEXT NOT NULL DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_deliverables (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  source_id UUID REFERENCES media_sources(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  thumbnail_path TEXT,
  caption TEXT,
  duration_seconds INTEGER,
  status TEXT NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usage_ledger (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  qty INTEGER NOT NULL DEFAULT 1,
  unit_price INTEGER NOT NULL,
  total INTEGER NOT NULL,
  meta JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL UNIQUE,
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  due_date TIMESTAMPTZ NOT NULL,
  subtotal INTEGER NOT NULL,
  taxes INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'due',
  paid_at TIMESTAMPTZ,
  helcim_transaction_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoice_line_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  notes TEXT,
  qty INTEGER NOT NULL,
  unit_price INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Enable RLS (and apply permissive policies for Anon access)
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_line_items ENABLE ROW LEVEL SECURITY;

-- 4. PERMISSIVE POLICIES (Fixes "Profile Error" for Logto users)
-- Since we are not passing Logto tokens to Supabase, all requests are "anon".
-- We allow anon to read/write for now to make the app functional.

-- ACCOUNTS
DROP POLICY IF EXISTS "Enable all access for accounts" ON accounts;
CREATE POLICY "Enable all access for accounts" ON accounts FOR ALL USING (true) WITH CHECK (true);

-- PROFILES
DROP POLICY IF EXISTS "Enable all access for profiles" ON profiles;
CREATE POLICY "Enable all access for profiles" ON profiles FOR ALL USING (true) WITH CHECK (true);

-- SUBSCRIPTIONS
DROP POLICY IF EXISTS "Enable all access for subscriptions" ON subscriptions;
CREATE POLICY "Enable all access for subscriptions" ON subscriptions FOR ALL USING (true) WITH CHECK (true);

-- PROJECTS
DROP POLICY IF EXISTS "Enable all access for projects" ON projects;
CREATE POLICY "Enable all access for projects" ON projects FOR ALL USING (true) WITH CHECK (true);

-- MEDIA SOURCES
DROP POLICY IF EXISTS "Enable all access for media_sources" ON media_sources;
CREATE POLICY "Enable all access for media_sources" ON media_sources FOR ALL USING (true) WITH CHECK (true);

-- MEDIA DELIVERABLES
DROP POLICY IF EXISTS "Enable all access for media_deliverables" ON media_deliverables;
CREATE POLICY "Enable all access for media_deliverables" ON media_deliverables FOR ALL USING (true) WITH CHECK (true);

-- USAGE LEDGER
DROP POLICY IF EXISTS "Enable all access for usage_ledger" ON usage_ledger;
CREATE POLICY "Enable all access for usage_ledger" ON usage_ledger FOR ALL USING (true) WITH CHECK (true);

-- INVOICES
DROP POLICY IF EXISTS "Enable all access for invoices" ON invoices;
CREATE POLICY "Enable all access for invoices" ON invoices FOR ALL USING (true) WITH CHECK (true);

-- INVOICE LINE ITEMS
DROP POLICY IF EXISTS "Enable all access for invoice_line_items" ON invoice_line_items;
CREATE POLICY "Enable all access for invoice_line_items" ON invoice_line_items FOR ALL USING (true) WITH CHECK (true);

-- 5. Grant Permissions
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;

-- 6. Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_accounts_updated_at ON accounts;
CREATE TRIGGER update_accounts_updated_at BEFORE UPDATE ON accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Done!
