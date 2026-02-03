-- Anthem Nation Portal - Supabase Database Schema
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- ACCOUNTS TABLE
-- =====================================================
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  plan TEXT NOT NULL CHECK (plan IN ('song', 'tune', 'anthem')),
  helcim_customer_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- PROFILES TABLE (maps auth.users to accounts)
-- =====================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- SUBSCRIPTIONS TABLE
-- =====================================================
CREATE TABLE subscriptions (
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

-- =====================================================
-- PROJECTS TABLE
-- =====================================================
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  content_type TEXT NOT NULL,
  frequency TEXT NOT NULL,
  primary_format TEXT NOT NULL,
  topic TEXT NOT NULL,
  primary_goal TEXT NOT NULL,
  audience TEXT,
  hook_style TEXT,
  ingestion_method TEXT NOT NULL CHECK (ingestion_method IN ('drive', 'upload')),
  drive_link TEXT,
  deliverables_dest TEXT,
  has_archive BOOLEAN DEFAULT FALSE,
  archive_hours INTEGER,
  est_minutes_per_week INTEGER NOT NULL,
  avg_session_length INTEGER,
  rush_short_enabled BOOLEAN DEFAULT FALSE,
  rush_long_enabled BOOLEAN DEFAULT FALSE,
  dist_mode TEXT NOT NULL CHECK (dist_mode IN ('self', 'managed')),
  dist_platforms TEXT[] DEFAULT '{}',
  distribution_status TEXT,
  oauth_connected BOOLEAN DEFAULT FALSE,
  pending_access BOOLEAN DEFAULT FALSE,
  calendar_enabled BOOLEAN DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- MEDIA SOURCES TABLE
-- =====================================================
CREATE TABLE media_sources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_type TEXT,
  duration_seconds INTEGER,
  size_bytes BIGINT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'ready', 'error')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- MEDIA DELIVERABLES TABLE
-- =====================================================
CREATE TABLE media_deliverables (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  source_id UUID REFERENCES media_sources(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('clip', 'montage', 'longform')),
  storage_path TEXT NOT NULL,
  thumbnail_path TEXT,
  caption TEXT,
  duration_seconds INTEGER,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'approved', 'published')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- USAGE LEDGER TABLE
-- =====================================================
CREATE TABLE usage_ledger (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  qty INTEGER NOT NULL DEFAULT 1,
  unit_price INTEGER NOT NULL,
  total INTEGER NOT NULL,
  meta JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- INVOICES TABLE
-- =====================================================
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL UNIQUE,
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  due_date TIMESTAMPTZ NOT NULL,
  subtotal INTEGER NOT NULL,
  taxes INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'due' CHECK (status IN ('due', 'paid', 'overdue', 'void')),
  paid_at TIMESTAMPTZ,
  helcim_transaction_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- INVOICE LINE ITEMS TABLE
-- =====================================================
CREATE TABLE invoice_line_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  notes TEXT,
  qty INTEGER NOT NULL,
  unit_price INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- INDEXES
-- =====================================================
CREATE INDEX idx_profiles_user_id ON profiles(user_id);
CREATE INDEX idx_profiles_account_id ON profiles(account_id);
CREATE INDEX idx_subscriptions_account_id ON subscriptions(account_id);
CREATE INDEX idx_projects_account_id ON projects(account_id);
CREATE INDEX idx_media_sources_account_id ON media_sources(account_id);
CREATE INDEX idx_media_sources_project_id ON media_sources(project_id);
CREATE INDEX idx_media_deliverables_account_id ON media_deliverables(account_id);
CREATE INDEX idx_media_deliverables_project_id ON media_deliverables(project_id);
CREATE INDEX idx_usage_ledger_account_id ON usage_ledger(account_id);
CREATE INDEX idx_invoices_account_id ON invoices(account_id);
CREATE INDEX idx_invoice_line_items_invoice_id ON invoice_line_items(invoice_id);

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_line_items ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user's account_id
CREATE OR REPLACE FUNCTION auth.user_account_id()
RETURNS UUID AS $$
  SELECT account_id FROM profiles WHERE user_id = auth.uid()
$$ LANGUAGE SQL STABLE;

-- ACCOUNTS policies
CREATE POLICY "Users can view their own account"
  ON accounts FOR SELECT
  USING (id = auth.user_account_id());

CREATE POLICY "Users can update their own account"
  ON accounts FOR UPDATE
  USING (id = auth.user_account_id());

-- PROFILES policies
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- SUBSCRIPTIONS policies
CREATE POLICY "Users can view their subscriptions"
  ON subscriptions FOR SELECT
  USING (account_id = auth.user_account_id());

-- PROJECTS policies
CREATE POLICY "Users can view their projects"
  ON projects FOR SELECT
  USING (account_id = auth.user_account_id());

CREATE POLICY "Users can insert their projects"
  ON projects FOR INSERT
  WITH CHECK (account_id = auth.user_account_id());

CREATE POLICY "Users can update their projects"
  ON projects FOR UPDATE
  USING (account_id = auth.user_account_id());

CREATE POLICY "Users can delete their projects"
  ON projects FOR DELETE
  USING (account_id = auth.user_account_id());

-- MEDIA SOURCES policies
CREATE POLICY "Users can view their media sources"
  ON media_sources FOR SELECT
  USING (account_id = auth.user_account_id());

CREATE POLICY "Users can insert their media sources"
  ON media_sources FOR INSERT
  WITH CHECK (account_id = auth.user_account_id());

CREATE POLICY "Users can update their media sources"
  ON media_sources FOR UPDATE
  USING (account_id = auth.user_account_id());

CREATE POLICY "Users can delete their media sources"
  ON media_sources FOR DELETE
  USING (account_id = auth.user_account_id());

-- MEDIA DELIVERABLES policies
CREATE POLICY "Users can view their media deliverables"
  ON media_deliverables FOR SELECT
  USING (account_id = auth.user_account_id());

CREATE POLICY "Users can insert their media deliverables"
  ON media_deliverables FOR INSERT
  WITH CHECK (account_id = auth.user_account_id());

CREATE POLICY "Users can update their media deliverables"
  ON media_deliverables FOR UPDATE
  USING (account_id = auth.user_account_id());

-- USAGE LEDGER policies
CREATE POLICY "Users can view their usage ledger"
  ON usage_ledger FOR SELECT
  USING (account_id = auth.user_account_id());

-- INVOICES policies
CREATE POLICY "Users can view their invoices"
  ON invoices FOR SELECT
  USING (account_id = auth.user_account_id());

-- INVOICE LINE ITEMS policies
CREATE POLICY "Users can view their invoice line items"
  ON invoice_line_items FOR SELECT
  USING (invoice_id IN (
    SELECT id FROM invoices WHERE account_id = auth.user_account_id()
  ));

-- =====================================================
-- TRIGGERS FOR updated_at
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_accounts_updated_at BEFORE UPDATE ON accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_media_sources_updated_at BEFORE UPDATE ON media_sources
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_media_deliverables_updated_at BEFORE UPDATE ON media_deliverables
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
