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

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
function emailHtml(title: string, text: string, ws: string, rule: any) {
  const color = rule.severity === "sev1" ? "#dc2626" : rule.severity === "sev2" ? "#d97706" : "#0891b2";
  return `<div style="font-family:Arial,sans-serif;background:#ffffff;padding:24px"><div style="max-width:560px;margin:auto;border:1px solid #e5e7eb;border-radius:8px;padding:20px">
<div style="font-size:12px;color:#6b7280">OpsMind · ${esc(ws)}</div>
<h2 style="margin:8px 0;color:${color};font-size:18px">${esc(title)}</h2>
<p style="color:#111827;font-size:14px;line-height:1.5">${esc(text)}</p>
<p style="color:#6b7280;font-size:12px">Service: ${esc(rule.service)} · Window: ${rule.window_minutes}m</p></div></div>`;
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
  const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : null;
  if (!workspaceId || !/^[0-9a-f-]{36}$/.test(workspaceId)) return json({ error: "workspaceId required" }, 400);

  // Membership check (RLS also enforces it on every read below).
  const { data: me } = await userClient.from("workspace_members").select("role")
    .eq("workspace_id", workspaceId).eq("user_id", u.user.id).maybeSingle();
  if (!me) return json({ error: "Not a member of this workspace." }, 403);

  const { data: rules, error } = await userClient.from("alert_rules").select("*")
    .eq("workspace_id", workspaceId).eq("enabled", true);
  if (error) return json({ error: error.message }, 500);

  const { data: ws } = await admin.from("workspaces").select("name,email_from").eq("id", workspaceId).single();
  const { data: members } = await admin.from("workspace_members").select("user_id,email").eq("workspace_id", workspaceId);

  const results: any[] = [];
  for (const rule of rules ?? []) {
    const since = new Date(Date.now() - (rule.window_minutes || 5) * 60_000).toISOString();
    const svc = rule.service && rule.service !== "all" ? rule.service : null;
    let value: number | null = null;
    let unit = "";

    if (rule.kind === "latency" || rule.kind === "error_rate") {
      let q = admin.from("telemetry_metrics").select("latency,p95,error_rate").eq("workspace_id", workspaceId).gte("at", since);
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
      // Uptime % from health checks sent by the workspace's integrations.
      let q = admin.from("telemetry_health").select("up").eq("workspace_id", workspaceId).gte("at", since);
      q = svc ? q.eq("service", svc) : q;
      const { data } = await q.limit(5000);
      if (data?.length) {
        value = (data.filter((r: any) => r.up).length / data.length) * 100;
      } else {
        // No checks in window: an enabled integration that has gone silent counts as down.
        let iq = admin.from("telemetry_integrations").select("last_seen_at")
          .eq("workspace_id", workspaceId).eq("enabled", true);
        iq = svc ? iq.eq("service", svc) : iq;
        const { data: ints } = await iq;
        if (ints?.some((i: any) => i.last_seen_at)) value = 0;
      }
      unit = "% uptime";
    } else if (rule.kind === "agent_failure") {
      let q = admin.from("agent_activity").select("status").eq("workspace_id", workspaceId).gte("at", since);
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

    const wsName = ws?.name ?? "workspace";
    const title = `[${(rule.severity || "sev3").toUpperCase()}] ${rule.name} · ${wsName}`;
    const text = `${rule.service} ${rule.kind.replace("_", " ")} is ${rounded}${unit} (${rule.comparator === "lt" ? "<" : ">"} ${rule.threshold}${unit}) over the last ${rule.window_minutes}m. Severity: ${SEV_LABEL[rule.severity] ?? rule.severity}. Workspace: ${wsName}.`;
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
            workspace: { id: workspaceId, name: wsName },
            value: rounded, threshold: Number(rule.threshold), at: new Date().toISOString(),
          }),
          signal: AbortSignal.timeout(8000),
        });
        channels.webhook = r.ok ? "delivered" : `failed_${r.status}`;
      } catch (e) {
        channels.webhook = "failed_network";
      }
    }

    // Email — Resend through the connector gateway, one message per recipient.
    let emailError: string | null = null;
    if (rule.notify_email) {
      const to: string[] = (rule.email_recipients?.length ? rule.email_recipients : (members ?? []).map((m: any) => m.email))
        .filter((e: string | null) => e && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)).slice(0, 20);
      if (!Deno.env.get("RESEND_API_KEY") || !Deno.env.get("LOVABLE_API_KEY")) {
        channels.email = "not_configured";
        emailError = "Email provider is not connected.";
      } else if (!to.length) {
        channels.email = "failed_no_recipients";
      } else {
        let sent = 0;
        for (const addr of to) {
          try {
            const r = await fetch("https://connector-gateway.lovable.dev/resend/emails", {
              method: "POST",
              headers: {
                "content-type": "application/json",
                Authorization: `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
                "X-Connection-Api-Key": Deno.env.get("RESEND_API_KEY"),
                "Idempotency-Key": `alert-${rule.id}-${Date.now()}-${addr}`.slice(0, 256),
              },
              body: JSON.stringify({
                from: ws?.email_from || "OpsMind Alerts <onboarding@resend.dev>",
                to: [addr],
                subject: title,
                text: `${text}\n\nWorkspace: ${ws?.name ?? ""}\nRule: ${rule.name}`,
                html: emailHtml(title, text, ws?.name ?? "", rule),
              }),
              signal: AbortSignal.timeout(10000),
            });
            if (r.ok) sent++;
            else {
              const b = await r.text();
              console.error("resend failed", r.status, b.slice(0, 300));
              let msg = b;
              try { msg = JSON.parse(b).message ?? b; } catch { /* raw */ }
              emailError = `${addr}: ${String(msg).slice(0, 200)}`;
              channels.email = `failed_${r.status}`;
            }
          } catch {
            emailError = `${addr}: network error`;
            channels.email = "failed_network";
          }
        }
        if (sent === to.length) channels.email = `sent_${sent}`;
        else if (sent > 0) channels.email = `partial_${sent}_of_${to.length}`;
      }
      if (emailError) channels.email_error = emailError;
    }

    if (rule.notify_in_app) channels.in_app = "delivered";

    // Every workspace member gets the record so delivery status is visible to the team.
    await admin.from("notifications").insert((members ?? []).map((m: any) => ({
      user_id: m.user_id, workspace_id: workspaceId, rule_id: rule.id, title, body: text,
      severity: rule.severity, service: rule.service, channels,
    })));
    await admin.from("alert_rules").update({ last_fired_at: new Date().toISOString() }).eq("id", rule.id);
    results.push({ id: rule.id, state: "fired", value: rounded, channels, workspace: wsName });
  }

  return json({ evaluated: results.length, results });
});
