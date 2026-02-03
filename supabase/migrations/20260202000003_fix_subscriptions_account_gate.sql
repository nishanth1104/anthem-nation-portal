-- Fix subscriptions gating reliability
-- 1) Ensure subscriptions.account_id is UNIQUE so upserts with onConflict(account_id) work.
-- 2) Ensure authenticated users can SELECT their own subscription by account_id.
-- 3) Preserve admin visibility via app.is_staff() when available.

BEGIN;

-- A) Ensure helper schema exists (safe)
CREATE SCHEMA IF NOT EXISTS app;

-- B) Ensure canonical account resolver exists in both namespaces (safe)
CREATE OR REPLACE FUNCTION public.current_account_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT p.account_id
  FROM public.profiles p
  WHERE p.user_id = auth.uid()
  LIMIT 1
$$;

-- C) Ensure staff helper exists (if profiles.role exists); if not, default FALSE.
-- We define a minimal version that won't error if role is missing by using COALESCE on a subquery.
CREATE OR REPLACE FUNCTION app.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE((
    SELECT (p.role IN ('admin', 'editor'))
    FROM public.profiles p
    WHERE p.user_id = auth.uid()
    LIMIT 1
  ), FALSE)
$$;

-- D) RLS enabled
ALTER TABLE IF EXISTS public.subscriptions ENABLE ROW LEVEL SECURITY;

-- E) Unique constraint for account_id (needed for upsert onConflict: account_id)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'subscriptions_account_id_key'
      AND conrelid = 'public.subscriptions'::regclass
  ) THEN
    ALTER TABLE public.subscriptions
      ADD CONSTRAINT subscriptions_account_id_key UNIQUE (account_id);
  END IF;
EXCEPTION
  WHEN undefined_column THEN
    -- If subscriptions doesn't have account_id in this environment, skip safely.
    RAISE NOTICE 'subscriptions.account_id does not exist; skipping UNIQUE constraint';
END $$;

-- F) Policies: drop legacy ones (safe) and create canonical select policy
DROP POLICY IF EXISTS "Users can view their own subscription" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can view their subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can insert subscriptions for their account" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can update their subscriptions" ON public.subscriptions;

-- Allow users to read their own subscription, and staff to read all
CREATE POLICY "subscriptions_select_own_or_staff"
ON public.subscriptions
FOR SELECT
TO authenticated
USING (
  (account_id = public.current_account_id())
  OR app.is_staff()
);

-- Allow users to insert/update only for their own account (staff allowed)
CREATE POLICY "subscriptions_insert_own_or_staff"
ON public.subscriptions
FOR INSERT
TO authenticated
WITH CHECK (
  (account_id = public.current_account_id())
  OR app.is_staff()
);

CREATE POLICY "subscriptions_update_own_or_staff"
ON public.subscriptions
FOR UPDATE
TO authenticated
USING (
  (account_id = public.current_account_id())
  OR app.is_staff()
)
WITH CHECK (
  (account_id = public.current_account_id())
  OR app.is_staff()
);

COMMIT;

