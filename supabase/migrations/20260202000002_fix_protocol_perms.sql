BEGIN;

ALTER TABLE public.protocol_definitions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read protocol_definitions" ON public.protocol_definitions;
CREATE POLICY "Allow authenticated read protocol_definitions" ON public.protocol_definitions FOR SELECT TO authenticated USING (true);

-- Ensure public/anon can't read if we don't want them to (or maybe we do for preview?)
-- For now, authenticated is enough.

-- Grant permissions if necessary (usually handled by default roles, but good to be explicit for new tables)
GRANT SELECT ON public.protocol_definitions TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload config';

COMMIT;
