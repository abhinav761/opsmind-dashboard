-- Disable Row-Level Security (RLS) on all telemetry tables
-- to allow the frontend dashboard client to read and write metrics, logs, deploys, and incidents.

ALTER TABLE public.telemetry_deploys DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.telemetry_incidents DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.telemetry_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.telemetry_metrics DISABLE ROW LEVEL SECURITY;
