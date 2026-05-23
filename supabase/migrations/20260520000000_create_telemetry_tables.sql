-- Create telemetry_metrics table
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

-- Create telemetry_logs table
CREATE TABLE IF NOT EXISTS public.telemetry_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level TEXT NOT NULL CHECK (level IN ('info', 'warn', 'error', 'debug')),
    service TEXT NOT NULL,
    message TEXT NOT NULL,
    at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create telemetry_deploys table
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

-- Enable Realtime replication for these tables
BEGIN;
  -- Try adding to public publication if exists (Supabase default)
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime FOR TABLE 
    public.telemetry_metrics, 
    public.telemetry_logs, 
    public.telemetry_deploys;
COMMIT;

-- Seed some initial bootstrap data for logs and deploys to make the dashboard look populated immediately
INSERT INTO public.telemetry_logs (level, service, message) VALUES
('info', 'api-core', 'initial telemetry database connection established'),
('info', 'auth-service', 'auth migration completed'),
('info', 'redis-cluster', 'connected to cache node redis-01.local');

INSERT INTO public.telemetry_deploys (service, sha, author, status, env, duration) VALUES
('api-core', 'a8b3f2c', 'a.lin', 'success', 'prod', 120),
('edge-gateway', 'f4e2c91', 'kshah', 'success', 'staging', 85);
