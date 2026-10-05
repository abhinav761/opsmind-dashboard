// @ts-nocheck
// OpsMind — evaluate the signed-in user's alert rules against stored telemetry and
// dispatch notifications (in-app row, webhook POST, email) for rules that fire.
// Honors severity, mute_until, quiet hours (in the caller's time zone) and a per-rule cooldown.
import { createClient } from "npm:@supabase/supabase-js@2";

declare const Deno: any;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "content-type": "application/json" } });

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function localParts(tz: string) {
  try {
    const f = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false,
    }).formatToParts(new Date());
    const g = (t: string) => f.find((p) => p.type === t)?.value ?? "";
    return { day: g("weekday"), hm: `${g("hour")}:${g("minute")}`.replace(/^24/, "00") };
  } catch {
    const d = new Date();
    return { day: DAYS[(d.getUTCDay() + 6) % 7], hm: d.toISOString().slice(11, 16) };
  }
}

function muteReason(rule: any, tz: string): string | null {
  if (rule.mute_until && new Date(rule.mute_until) > new Date()) return "muted";
  if (rule.mute_days?.length && rule.mute_start && rule.mute_end) {
    const { day, hm } = localParts(tz);
    if (rule.mute_days.includes(day)) {
      const inside = rule.mute_start <= rule.mute_end
        ? hm >= rule.mute_start && hm <= rule.mute_end
        : hm >= rule.mute_start || hm <= rule.mute_end;
      if (inside) return "quiet_hours";
    }
  }
  return null;
}

const SEV_LABEL: Record<string, string> = { sev1: "SEV1 critical", sev2: "SEV2 major", sev3: "SEV3 minor" };

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const authHeader = req.headers.get("authorization") ?? "";
  const url = Deno.env.get("SUPABASE_URL");
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY"), {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: u } = await userClient.auth.getUser();
  if (!u?.user) return json({ error: "Sign in to evaluate alerts." }, 401);
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));

  let body: any = {};
  try { body = await req.json(); } catch { /* empty */ }
  const tz = typeof body.timeZone === "string" ? body.timeZone.slice(0, 64) : "UTC";
  const dryRun = body.dryRun === true;

  const { data: rules, error } = await userClient.from("alert_rules").select("*").eq("enabled", true);
  if (error) return json({ error: error.message }, 500);

  const results: any[] = [];
  for (const rule of rules ?? []) {
    const since = new Date(Date.now() - (rule.window_minutes || 5) * 60_000).toISOString();
    const svc = rule.service && rule.service !== "all" ? rule.service : null;
    let value: number | null = null;
    let unit = "";

    if (rule.kind === "latency" || rule.kind === "error_rate") {
      let q = admin.from("telemetry_metrics").select("latency,p95,error_rate").gte("at", since);
      q = svc ? q.eq("service", svc) : q;
      const { data } = await q.limit(1000);
      if (data?.length) {
        if (rule.kind === "latency") {
          value = Math.max(...data.map((r: any) => r.p95 ?? r.latency ?? 0));
          unit = "ms";
        } else {
          value = data.reduce((a: number, r: any) => a + Number(r.error_rate ?? 0), 0) / data.length;
          unit = "%";
        }
      }
    } else if (rule.kind === "service_health") {
      let q = admin.from("telemetry_logs").select("id", { count: "exact", head: true })
        .eq("level", "error").gte("at", since);
      q = svc ? q.eq("service", svc) : q;
      const { count } = await q;
      value = count ?? 0;
      unit = " error logs";
    } else if (rule.kind === "agent_failure") {
      let q = admin.from("agent_activity").select("status").gte("at", since);
      q = svc ? q.eq("service", svc) : q;
      const { data } = await q.limit(1000);
      if (data?.length) {
        value = (data.filter((r: any) => r.status === "error").length / data.length) * 100;
        unit = "%";
      }
    }

    if (value === null) { results.push({ id: rule.id, state: "no_data" }); continue; }
    const firing = rule.comparator === "lt" ? value < Number(rule.threshold) : value > Number(rule.threshold);
    const rounded = Math.round(value * 100) / 100;
    if (!firing) { results.push({ id: rule.id, state: "ok", value: rounded }); continue; }

    const muted = muteReason(rule, tz);
    if (muted) { results.push({ id: rule.id, state: muted, value: rounded }); continue; }
    const cooldown = (rule.cooldown_minutes ?? 15) * 60_000;
    if (rule.last_fired_at && Date.now() - new Date(rule.last_fired_at).getTime() < cooldown) {
      results.push({ id: rule.id, state: "cooldown", value: rounded }); continue;
    }
    if (dryRun) { results.push({ id: rule.id, state: "firing", value: rounded }); continue; }

    const title = `[${(rule.severity || "sev3").toUpperCase()}] ${rule.name}`;
    const text = `${rule.service} ${rule.kind.replace("_", " ")} is ${rounded}${unit} (${rule.comparator === "lt" ? "<" : ">"} ${rule.threshold}${unit}) over the last ${rule.window_minutes}m. Severity: ${SEV_LABEL[rule.severity] ?? rule.severity}.`;
    const channels: Record<string, string> = {};

    // Webhook — real HTTP POST.
    if (rule.notify_webhook) {
      try {
        const r = await fetch(rule.notify_webhook, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            text: `${title}\n${text}`, // Slack/Discord-compatible
            content: `${title}\n${text}`,
            rule: { id: rule.id, name: rule.name, kind: rule.kind, severity: rule.severity, service: rule.service },
            value: rounded, threshold: Number(rule.threshold), at: new Date().toISOString(),
          }),
          signal: AbortSignal.timeout(8000),
        });
        channels.webhook = r.ok ? "delivered" : `failed_${r.status}`;
      } catch (e) {
        channels.webhook = "failed_network";
      }
    }

    // Email — needs a verified sender domain; reported honestly when missing.
    if (rule.notify_email) {
      channels.email = "not_configured";
    }

    if (rule.notify_in_app) channels.in_app = "delivered";

    await admin.from("notifications").insert({
      user_id: u.user.id, rule_id: rule.id, title, body: text,
      severity: rule.severity, service: rule.service, channels,
    });
    await admin.from("alert_rules").update({ last_fired_at: new Date().toISOString() }).eq("id", rule.id);
    results.push({ id: rule.id, state: "fired", value: rounded, channels });
  }

  return json({ evaluated: results.length, results });
});
