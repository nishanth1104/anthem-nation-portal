-- Notifications Outbox (replace relay with notify primitives)
--
-- Primitives:
-- A) notifications (intent)
-- B) notification_deliveries (outbox / ledger) - email + in_app
-- C) notify() Edge Function (single entrypoint) will create both
--
-- This migration replaces the previous email-only notification_deliveries schema.

BEGIN;

CREATE SCHEMA IF NOT EXISTS app;

-- Helper: resolve current profile id (profiles.id) from auth.uid() (auth.users.id)
CREATE OR REPLACE FUNCTION app.current_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT p.id
  FROM public.profiles p
  WHERE p.user_id = auth.uid()
  LIMIT 1
$$;

-- Remove the old trigger-based enqueue system (notify() will own delivery creation)
DROP TRIGGER IF EXISTS trg_notifications_queue_email ON public.notifications;
DROP FUNCTION IF EXISTS app.notifications_after_insert_queue_email();
DROP FUNCTION IF EXISTS app.enqueue_notification_email(uuid);

-- Preserve legacy table if it exists (email-only schema)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'notification_deliveries'
  ) THEN
    -- If the table already matches the new schema, do nothing.
    -- Detect legacy schema by presence of 'user_id' and absence of 'recipient_profile_id'.
    IF EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'notification_deliveries'
        AND column_name = 'user_id'
    ) AND NOT EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'notification_deliveries'
        AND column_name = 'recipient_profile_id'
    ) THEN
      ALTER TABLE public.notification_deliveries RENAME TO notification_deliveries_legacy_20260202;
    END IF;
  END IF;
END $$;

-- Delivery ledger (outbox)
CREATE TABLE IF NOT EXISTS public.notification_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('in_app','email')),
  recipient_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_email text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed','skipped')),
  attempts int NOT NULL DEFAULT 0,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (notification_id, channel, recipient_profile_id)
);

CREATE INDEX IF NOT EXISTS idx_notification_deliveries_status_created
  ON public.notification_deliveries(channel, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notification_deliveries_recipient
  ON public.notification_deliveries(recipient_profile_id, created_at DESC);

ALTER TABLE public.notification_deliveries ENABLE ROW LEVEL SECURITY;

-- Recipients can read their own delivery state (use profile-id resolver)
DROP POLICY IF EXISTS "delivery_read_own" ON public.notification_deliveries;
CREATE POLICY "delivery_read_own"
  ON public.notification_deliveries
  FOR SELECT
  TO authenticated
  USING (recipient_profile_id = app.current_profile_id());

-- Staff can read all deliveries (useful for ops/admin dashboards)
DROP POLICY IF EXISTS "delivery_read_staff" ON public.notification_deliveries;
CREATE POLICY "delivery_read_staff"
  ON public.notification_deliveries
  FOR SELECT
  TO authenticated
  USING (app.is_staff());

-- IMPORTANT: prevent client inserts/updates/deletes.
-- Edge Functions using service_role bypass RLS; authenticated users cannot write.
REVOKE INSERT, UPDATE, DELETE ON public.notification_deliveries FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.notification_deliveries FROM anon;

-- Ensure authenticated users can still select (RLS will filter)
GRANT SELECT ON public.notification_deliveries TO authenticated;

-- Backfill deliveries for existing notifications (idempotent for the new UNIQUE constraint)
-- 1) in_app deliveries: mark as sent immediately
INSERT INTO public.notification_deliveries (
  notification_id,
  channel,
  recipient_profile_id,
  recipient_email,
  status,
  sent_at,
  created_at
)
SELECT
  n.id,
  'in_app',
  p.id,
  p.email,
  'sent',
  n.created_at,
  n.created_at
FROM public.notifications n
JOIN public.profiles p
  ON p.user_id = n.user_id
ON CONFLICT (notification_id, channel, recipient_profile_id) DO NOTHING;

-- 2) email deliveries: queue if the user wants emails and has an email
INSERT INTO public.notification_deliveries (
  notification_id,
  channel,
  recipient_profile_id,
  recipient_email,
  status,
  created_at
)
SELECT
  n.id,
  'email',
  p.id,
  p.email,
  CASE WHEN COALESCE(p.email_notifications, true) = true AND p.email IS NOT NULL THEN 'pending' ELSE 'skipped' END,
  now()
FROM public.notifications n
JOIN public.profiles p
  ON p.user_id = n.user_id
ON CONFLICT (notification_id, channel, recipient_profile_id) DO NOTHING;

COMMIT;

NOTIFY pgrst, 'reload config';

