-- Email delivery queue for notifications
-- Purpose: make "emails pending" a real number and prevent duplicate sends.
--
-- Notes:
-- - This does NOT send emails by itself. It queues them.
-- - Sending is handled by Edge Function `notify-email` (and a dispatcher you can add next).
-- - Only queues for profiles with email_notifications = true AND profiles.email is not null.

BEGIN;

CREATE SCHEMA IF NOT EXISTS app;

-- Track email deliveries for in-app notifications
CREATE TABLE IF NOT EXISTS public.notification_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('email')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'skipped')),
  attempt_count int NOT NULL DEFAULT 0,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);

-- Prevent duplicates (one email delivery per notification)
CREATE UNIQUE INDEX IF NOT EXISTS notification_deliveries_unique
  ON public.notification_deliveries(notification_id, channel);

CREATE INDEX IF NOT EXISTS idx_notification_deliveries_status_created
  ON public.notification_deliveries(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notification_deliveries_user
  ON public.notification_deliveries(user_id, created_at DESC);

ALTER TABLE public.notification_deliveries ENABLE ROW LEVEL SECURITY;

-- Staff-only visibility/control (service_role bypasses RLS)
DROP POLICY IF EXISTS "notification_deliveries_staff_only" ON public.notification_deliveries;
CREATE POLICY "notification_deliveries_staff_only"
  ON public.notification_deliveries
  FOR ALL
  TO authenticated
  USING (app.is_staff())
  WITH CHECK (app.is_staff());

-- Security definer helper to enqueue email delivery for a notification.
-- This runs as the function owner (migration owner) so it can enqueue even when called by triggers.
CREATE OR REPLACE FUNCTION app.enqueue_notification_email(p_notification_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app
AS $$
DECLARE
  v_user_id uuid;
  v_type text;
  v_email text;
  v_email_notifications boolean;
BEGIN
  SELECT n.user_id, n.type
    INTO v_user_id, v_type
  FROM public.notifications n
  WHERE n.id = p_notification_id;

  IF v_user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT p.email, COALESCE(p.email_notifications, true)
    INTO v_email, v_email_notifications
  FROM public.profiles p
  WHERE p.user_id = v_user_id
  LIMIT 1;

  -- Skip if user doesn't want emails or has no email set
  IF v_email IS NULL OR v_email_notifications IS DISTINCT FROM true THEN
    INSERT INTO public.notification_deliveries(notification_id, user_id, channel, status, last_error)
    VALUES (p_notification_id, v_user_id, 'email', 'skipped', 'No email or email_notifications disabled')
    ON CONFLICT (notification_id, channel) DO NOTHING;
    RETURN;
  END IF;

  -- Only queue for supported email templates right now
  IF v_type NOT IN ('welcome', 'payment_success', 'invoice_created', 'subscription_expiring', 'project_priority') THEN
    INSERT INTO public.notification_deliveries(notification_id, user_id, channel, status, last_error)
    VALUES (p_notification_id, v_user_id, 'email', 'skipped', 'No email template for notification type')
    ON CONFLICT (notification_id, channel) DO NOTHING;
    RETURN;
  END IF;

  INSERT INTO public.notification_deliveries(notification_id, user_id, channel, status)
  VALUES (p_notification_id, v_user_id, 'email', 'pending')
  ON CONFLICT (notification_id, channel) DO NOTHING;
END;
$$;

-- Trigger: after insert on notifications, queue an email delivery (pending or skipped)
CREATE OR REPLACE FUNCTION app.notifications_after_insert_queue_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app
AS $$
BEGIN
  PERFORM app.enqueue_notification_email(NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notifications_queue_email ON public.notifications;
CREATE TRIGGER trg_notifications_queue_email
AFTER INSERT ON public.notifications
FOR EACH ROW
EXECUTE FUNCTION app.notifications_after_insert_queue_email();

-- Backfill for existing notifications (idempotent)
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT n.id
    FROM public.notifications n
    LEFT JOIN public.notification_deliveries d
      ON d.notification_id = n.id AND d.channel = 'email'
    WHERE d.id IS NULL
  LOOP
    PERFORM app.enqueue_notification_email(r.id);
  END LOOP;
END $$;

COMMIT;

NOTIFY pgrst, 'reload config';

