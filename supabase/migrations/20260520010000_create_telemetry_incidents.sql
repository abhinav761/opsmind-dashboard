-- Create telemetry_incidents table
CREATE TABLE IF NOT EXISTS public.telemetry_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('sev1', 'sev2', 'sev3')),
    status TEXT NOT NULL CHECK (status IN ('open', 'ack', 'resolved')),
    service TEXT NOT NULL,
    at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Enable Realtime replication for telemetry_incidents
BEGIN;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.telemetry_incidents;
COMMIT;

-- Seed initial incidents matching the original design
INSERT INTO public.telemetry_incidents (title, severity, status, service, at) VALUES
('Elevated error rate on event-bus', 'sev2', 'ack', 'event-bus', now() - interval '22 minutes'),
('anomaly-detector pod crash loop', 'sev1', 'open', 'anomaly-detector', now() - interval '6 minutes'),
('p95 latency regression in api-core', 'sev3', 'resolved', 'api-core', now() - interval '180 minutes');
