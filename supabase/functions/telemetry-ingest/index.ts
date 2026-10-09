// @ts-nocheck
// OpsMind — telemetry ingest endpoint for configured service integrations.
// Auth: `x-opsmind-token: <ingest token>` from a telemetry_integrations row.
// Body (all arrays optional):
// { metrics: [{ at?, rps, latency, p95?, cpu?, mem?, net?, error_rate }],
//   traces:  [{ at?, trace_id, duration_ms, error?, spans: [{ name, ms, offset }] }],
//   logs:    [{ at?, level: "info"|"warn"|"error", message }] }
// Also accepts OTLP/JSON `resourceSpans` for traces.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";

declare const Deno: any;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-opsmind-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "content-type": "application/json" } });

const ts = z.string().datetime({ offset: true }).optional();
const Body = z.object({
  metrics: z.array(z.object({
    at: ts, rps: z.number().int().nonnegative(), latency: z.number().nonnegative(),
    p95: z.number().nonnegative().optional(), cpu: z.number().min(0).max(100).optional(),
    mem: z.number().min(0).max(100).optional(), net: z.number().nonnegative().optional(),
    error_rate: z.number().min(0).max(100),
  })).max(500).optional(),
  traces: z.array(z.object({
    at: ts, trace_id: z.string().min(1).max(64), duration_ms: z.number().nonnegative(),
    error: z.boolean().optional(),
    spans: z.array(z.object({ name: z.string().max(120), ms: z.number().nonnegative(), offset: z.number().nonnegative() })).max(50),
  })).max(200).optional(),
  logs: z.array(z.object({
    at: ts, level: z.enum(["info", "warn", "error"]), message: z.string().min(1).max(2000),
  })).max(500).optional(),
  health: z.array(z.object({
    at: ts, up: z.boolean(), status_code: z.number().int().min(0).max(999).optional(),
    latency_ms: z.number().nonnegative().optional(),
  })).max(500).optional(),
  resourceSpans: z.array(z.any()).optional(),
});

function fromOtlp(resourceSpans: any[]) {
  const out: any[] = [];
  const byTrace: Record<string, any[]> = {};
  for (const rs of resourceSpans) for (const ss of rs.scopeSpans ?? []) for (const s of ss.spans ?? []) {
    (byTrace[s.traceId] ??= []).push(s);
  }
  for (const [traceId, spans] of Object.entries(byTrace)) {
    const ns = (v: any) => Number(BigInt(v ?? 0) / 1000000n);
    const start = Math.min(...spans.map((s: any) => ns(s.startTimeUnixNano)));
    const end = Math.max(...spans.map((s: any) => ns(s.endTimeUnixNano)));
    out.push({
      at: new Date(start).toISOString(), trace_id: traceId.slice(0, 64), duration_ms: end - start,
      error: spans.some((s: any) => s.status?.code === 2),
      spans: spans.slice(0, 50).map((s: any) => ({
        name: String(s.name).slice(0, 120), ms: ns(s.endTimeUnixNano) - ns(s.startTimeUnixNano),
        offset: ns(s.startTimeUnixNano) - start,
      })),
    });
  }
  return out;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const token = req.headers.get("x-opsmind-token") ?? "";
  if (!/^[a-f0-9]{48}$/.test(token)) return json({ error: "Missing or invalid x-opsmind-token" }, 401);

  const admin = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
  const { data: integ } = await admin.from("telemetry_integrations")
    .select("id,service,enabled,workspace_id").eq("ingest_token", token).maybeSingle();
  if (!integ || !integ.enabled) return json({ error: "Unknown or disabled integration" }, 401);

  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: "Body must be JSON" }, 400); }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
  const b = parsed.data;
  const service = integ.service;
  const now = new Date().toISOString();

  const traces = [...(b.traces ?? []), ...(b.resourceSpans ? fromOtlp(b.resourceSpans) : [])];
  const counts = { metrics: 0, traces: 0, logs: 0, health: 0 };
  const workspace_id = integ.workspace_id ?? null;

  if (b.metrics?.length) {
    const { error } = await admin.from("telemetry_metrics").insert(b.metrics.map((m) => ({
      at: m.at ?? now, service, workspace_id, rps: m.rps, latency: Math.round(m.latency),
      p95: m.p95 != null ? Math.round(m.p95) : null, cpu: Math.round(m.cpu ?? 0),
      mem: Math.round(m.mem ?? 0), net: Math.round(m.net ?? 0), error_rate: m.error_rate,
    })));
    if (error) return json({ error: error.message }, 500);
    counts.metrics = b.metrics.length;
  }
  if (traces.length) {
    const { error } = await admin.from("telemetry_traces").insert(traces.map((t) => ({
      at: t.at ?? now, service, workspace_id, trace_id: t.trace_id, duration_ms: Math.round(t.duration_ms),
      error: !!t.error, spans: t.spans,
    })));
    if (error) return json({ error: error.message }, 500);
    counts.traces = traces.length;
  }
  if (b.logs?.length) {
    const { error } = await admin.from("telemetry_logs").insert(b.logs.map((l) => ({
      at: l.at ?? now, service, workspace_id, level: l.level, message: l.message,
    })));
    if (error) return json({ error: error.message }, 500);
    counts.logs = b.logs.length;
  }

  if (b.health?.length) {
    const { error } = await admin.from("telemetry_health").insert(b.health.map((h) => ({
      at: h.at ?? now, service, workspace_id, up: h.up, status_code: h.status_code ?? null,
      latency_ms: h.latency_ms != null ? Math.round(h.latency_ms) : null,
    })));
    if (error) return json({ error: error.message }, 500);
    counts.health = b.health.length;
  }

  await admin.from("telemetry_integrations").update({ last_seen_at: now }).eq("id", integ.id);
  return json({ ok: true, service, accepted: counts });
});
