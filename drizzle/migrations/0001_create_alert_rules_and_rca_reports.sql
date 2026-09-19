-- Alert rules ------------------------------------------------------------
CREATE TABLE public.alert_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid(),
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('service_health','agent_failure','latency','error_rate')),
  service TEXT NOT NULL DEFAULT 'all',
  comparator TEXT NOT NULL DEFAULT 'gt' CHECK (comparator IN ('gt','lt')),
  threshold NUMERIC NOT NULL DEFAULT 0,
  window_minutes INTEGER NOT NULL DEFAULT 5,
  severity TEXT NOT NULL DEFAULT 'sev2' CHECK (severity IN ('sev1','sev2','sev3')),
  enabled BOOLEAN NOT NULL DEFAULT true,
  mute_until TIMESTAMPTZ,
  mute_days TEXT[] NOT NULL DEFAULT '{}',
  mute_start TEXT,
  mute_end TEXT,
  notify_in_app BOOLEAN NOT NULL DEFAULT true,
  notify_email BOOLEAN NOT NULL DEFAULT false,
  notify_webhook TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.alert_rules TO authenticated;
GRANT ALL ON public.alert_rules TO service_role;

ALTER TABLE public.alert_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own rules select" ON public.alert_rules FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own rules insert" ON public.alert_rules FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own rules update" ON public.alert_rules FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own rules delete" ON public.alert_rules FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Saved root-cause analyses ------------------------------------------------
CREATE TABLE public.rca_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid(),
  title TEXT NOT NULL,
  service TEXT NOT NULL DEFAULT 'all',
  time_range TEXT NOT NULL DEFAULT '1h',
  inputs JSONB NOT NULL DEFAULT '{}'::jsonb,
  analysis TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.rca_reports TO authenticated;
GRANT ALL ON public.rca_reports TO service_role;

ALTER TABLE public.rca_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own reports select" ON public.rca_reports FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own reports insert" ON public.rca_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own reports delete" ON public.rca_reports FOR DELETE TO authenticated USING (auth.uid() = user_id);
