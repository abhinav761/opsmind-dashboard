CREATE TABLE IF NOT EXISTS public.agent_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  at timestamptz NOT NULL DEFAULT now(),
  agent text NOT NULL DEFAULT 'mcp-client',
  tool text NOT NULL,
  status text NOT NULL DEFAULT 'ok',
  severity text NOT NULL DEFAULT 'info',
  duration_ms integer NOT NULL DEFAULT 0,
  summary text,
  user_id uuid
);

CREATE INDEX IF NOT EXISTS agent_activity_at_idx ON public.agent_activity (at DESC);

GRANT SELECT ON public.agent_activity TO anon;
GRANT SELECT, INSERT ON public.agent_activity TO authenticated;
GRANT ALL ON public.agent_activity TO service_role;

ALTER TABLE public.agent_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "agent_activity readable" ON public.agent_activity;
CREATE POLICY "agent_activity readable" ON public.agent_activity FOR SELECT USING (true);

DROP POLICY IF EXISTS "agent_activity insert by authenticated" ON public.agent_activity;
CREATE POLICY "agent_activity insert by authenticated" ON public.agent_activity FOR INSERT TO authenticated WITH CHECK (true);

ALTER TABLE public.agent_activity REPLICA IDENTITY FULL;
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.agent_activity;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;