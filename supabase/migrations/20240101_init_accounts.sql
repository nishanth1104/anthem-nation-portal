-- Init Accounts Table (and others if missing)
-- Created to fix missing table issue during migration reset.

CREATE TABLE IF NOT EXISTS public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT,
  email TEXT,
  plan TEXT DEFAULT 'song',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  stripe_customer_id TEXT,
  helcim_customer_id TEXT
);

ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
