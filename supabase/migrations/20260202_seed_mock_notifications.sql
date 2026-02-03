-- Seed mock notifications (DEV/TEST only)
-- Creates a few notifications for the first client profile so the UI (bell + alerts)
-- can be verified end-to-end with RLS + Realtime.

BEGIN;

DO $$
DECLARE
  v_client_user_id uuid;
  v_client_account_id uuid;
  v_project_id uuid;
BEGIN
  SELECT user_id, account_id
  INTO v_client_user_id, v_client_account_id
  FROM public.profiles
  WHERE role = 'client'
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_client_user_id IS NULL THEN
    RAISE EXCEPTION 'No client profile found. Create a client user first.';
  END IF;

  SELECT p.id
  INTO v_project_id
  FROM public.projects p
  WHERE p.account_id = v_client_account_id
  ORDER BY p.created_at DESC
  LIMIT 1;

  INSERT INTO public.notifications (user_id, type, title, message, metadata, created_at)
  VALUES
    (
      v_client_user_id,
      'welcome',
      'Welcome to Anthem',
      'Your portal is ready. This is a sample notification.',
      jsonb_build_object('seed', true),
      now() - interval '2 days'
    ),
    (
      v_client_user_id,
      'project_priority',
      'Rush activated',
      'A project was marked as Rush priority.',
      CASE
        WHEN v_project_id IS NULL THEN jsonb_build_object('seed', true, 'priority', 'rush')
        ELSE jsonb_build_object('seed', true, 'priority', 'rush', 'projectId', v_project_id)
      END,
      now() - interval '3 hours'
    ),
    (
      v_client_user_id,
      'payment_success',
      'Payment successful',
      'Your payment was received successfully.',
      jsonb_build_object('seed', true),
      now() - interval '30 minutes'
    );

  RAISE NOTICE 'Seeded mock notifications for user_id=% (account_id=%)', v_client_user_id, v_client_account_id;
END $$;

COMMIT;

