CREATE TABLE IF NOT EXISTS public.telemetry_metrics (
    id BIGSERIAL PRIMARY KEY,
    at TIMESTAMPTZ DEFAULT now() NOT NULL,
    rps INTEGER NOT NULL,
    latency INTEGER NOT NULL,
    cpu INTEGER NOT NULL,
    mem INTEGER NOT NULL,
    net INTEGER NOT NULL,
    error_rate NUMERIC(5,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.telemetry_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level TEXT NOT NULL CHECK (level IN ('info', 'warn', 'error', 'debug')),
    service TEXT NOT NULL,
    message TEXT NOT NULL,
    at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.telemetry_deploys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service TEXT NOT NULL,
    sha TEXT NOT NULL,
    author TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'running')),
    env TEXT NOT NULL CHECK (env IN ('prod', 'staging', 'dev')),
    duration INTEGER NOT NULL,
    at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.telemetry_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('sev1', 'sev2', 'sev3')),
    status TEXT NOT NULL CHECK (status IN ('open', 'ack', 'resolved')),
    service TEXT NOT NULL,
    at TIMESTAMPTZ DEFAULT now() NOT NULL
);

GRANT SELECT ON public.telemetry_metrics TO anon;
GRANT SELECT ON public.telemetry_logs TO anon;
GRANT SELECT ON public.telemetry_deploys TO anon;
GRANT SELECT ON public.telemetry_incidents TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.telemetry_metrics TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.telemetry_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.telemetry_deploys TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.telemetry_incidents TO authenticated;

GRANT USAGE, SELECT ON SEQUENCE public.telemetry_metrics_id_seq TO authenticated;

GRANT ALL ON public.telemetry_metrics TO service_role;
GRANT ALL ON public.telemetry_logs TO service_role;
GRANT ALL ON public.telemetry_deploys TO service_role;
GRANT ALL ON public.telemetry_incidents TO service_role;
GRANT ALL ON SEQUENCE public.telemetry_metrics_id_seq TO service_role;

ALTER TABLE public.telemetry_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telemetry_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telemetry_deploys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telemetry_incidents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Telemetry metrics are viewable by everyone" ON public.telemetry_metrics FOR SELECT USING (true);
CREATE POLICY "Telemetry logs are viewable by everyone" ON public.telemetry_logs FOR SELECT USING (true);
CREATE POLICY "Telemetry deploys are viewable by everyone" ON public.telemetry_deploys FOR SELECT USING (true);
CREATE POLICY "Telemetry incidents are viewable by everyone" ON public.telemetry_incidents FOR SELECT USING (true);

CREATE POLICY "Signed-in users can write metrics" ON public.telemetry_metrics FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Signed-in users can write logs" ON public.telemetry_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Signed-in users can write deploys" ON public.telemetry_deploys FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Signed-in users can write incidents" ON public.telemetry_incidents FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.telemetry_metrics;
ALTER PUBLICATION supabase_realtime ADD TABLE public.telemetry_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.telemetry_deploys;
ALTER PUBLICATION supabase_realtime ADD TABLE public.telemetry_incidents;

INSERT INTO public.telemetry_logs (level, service, message) VALUES
('info', 'api-core', 'initial telemetry database connection established'),
('info', 'auth-service', 'auth migration completed'),
('info', 'redis-cluster', 'connected to cache node redis-01.local');

INSERT INTO public.telemetry_deploys (service, sha, author, status, env, duration) VALUES
('api-core', 'a8b3f2c', 'a.lin', 'success', 'prod', 120),
('edge-gateway', 'f4e2c91', 'kshah', 'success', 'staging', 85);

INSERT INTO public.telemetry_incidents (title, severity, status, service, at) VALUES
('Elevated error rate on event-bus', 'sev2', 'ack', 'event-bus', now() - interval '22 minutes'),
('anomaly-detector pod crash loop', 'sev1', 'open', 'anomaly-detector', now() - interval '6 minutes'),
('p95 latency regression in api-core', 'sev3', 'resolved', 'api-core', now() - interval '180 minutes');