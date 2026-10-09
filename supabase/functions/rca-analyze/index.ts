// @ts-nocheck
// OpsMind — AI root-cause analysis.
// Takes logs, agent alerts and service context and streams back a likely
// root cause with prioritized remediation steps.

import { createClient } from "npm:@supabase/supabase-js@2";

declare const Deno: any;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYSTEM_PROMPT = `You are OpsMind's incident analyst. You receive raw operational
context from an engineering observability platform: service metadata, recent metrics,
log lines, deployment history and AI-agent tool-call alerts.

Produce a focused root-cause analysis in markdown with exactly these sections:

## Summary
One or two sentences: what is most likely broken and the blast radius.

## Likely root cause
The single most probable cause, with a confidence level (high/medium/low) and the
specific evidence from the supplied context that supports it. Quote log lines or
metric values you relied on.

## Alternative hypotheses
Two or three other plausible causes, each with the signal that would confirm or rule it out.

## Remediation steps
A numbered list, ordered by priority. Each step starts with a bold priority tag —
**P0**, **P1** or **P2** — then the concrete action, then the expected effect.
Include rollback or mitigation before deeper investigation when the service is user-facing.

## What to watch
Metrics or log patterns that confirm recovery.

Be specific and concise. Never invent data that is not in the context; if the context
is too thin for a confident call, say so explicitly and list the telemetry you would need.`;

const BRIEF_PROMPT = `You are OpsMind's incident commander. You receive real stored telemetry for ONE
service over a time window: health checks, metrics, traces, logs, deployments and AI-agent calls.
Correlate them in time and write an evidence-backed incident brief in markdown with exactly:

## Status
One line: healthy / degraded / incident, with blast radius.

## Timeline
Bulleted, chronological, each bullet starting with the UTC timestamp, correlating signals
(e.g. a deploy followed by a latency jump and error logs). Only events present in the data.

## Correlated evidence
Bullets, each citing concrete values: metric numbers, trace ids and durations, quoted log lines,
deploy shas. Label the source in brackets: [metrics] [traces] [logs] [deploys] [health] [agents].

## Most likely cause
With confidence high/medium/low and why.

## Recommended next steps
Numbered, each starting with **P0**, **P1** or **P2**.

## Gaps
Which signals were missing or too thin.

Never invent data. If a source is empty, say so under Gaps. Keep it under ~450 words.`;

const RANGE_MS: Record<string, number> = { "15m": 9e5, "1h": 3.6e6, "6h": 2.16e7, "24h": 8.64e7, "7d": 6.048e8 };

async function buildBrief(authHeader: string, service: string, range: string) {
  const db = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_ANON_KEY"), {
    global: { headers: { Authorization: authHeader } },
  });
  const since = new Date(Date.now() - (RANGE_MS[range] ?? 3.6e6)).toISOString();
  const [m, t, l, d, h, a] = await Promise.all([
    db.from("telemetry_metrics").select("at,rps,latency,p95,error_rate,cpu,mem").eq("service", service).gte("at", since).order("at").limit(400),
    db.from("telemetry_traces").select("at,trace_id,duration_ms,error,spans").eq("service", service).gte("at", since).order("duration_ms", { ascending: false }).limit(15),
    db.from("telemetry_logs").select("at,level,message").eq("service", service).gte("at", since).order("at", { ascending: false }).limit(120),
    db.from("telemetry_deploys").select("at,sha,author,status,env,duration").eq("service", service).gte("at", since).order("at").limit(30),
    db.from("telemetry_health").select("at,up,status_code,latency_ms").eq("service", service).gte("at", since).order("at").limit(1000),
    db.from("agent_activity").select("at,agent,tool,status,duration_ms,summary").eq("service", service).gte("at", since).order("at", { ascending: false }).limit(30),
  ]);
  const metrics = m.data ?? [];
  // Downsample metrics to ~60 rows so the context stays compact.
  const step = Math.max(1, Math.ceil(metrics.length / 60));
  const sampled = metrics.filter((_: any, i: number) => i % step === 0);
  const health = h.data ?? [];
  const downs = health.filter((x: any) => !x.up);
  const logs = l.data ?? [];
  const sections = [
    `SERVICE: ${service}\nWINDOW: last ${range} (since ${since})`,
    `HEALTH: ${health.length} checks, uptime ${health.length ? ((1 - downs.length / health.length) * 100).toFixed(2) + "%" : "n/a"}` +
      (downs.length ? `\nFailed checks:\n${downs.slice(0, 20).map((x: any) => `- ${x.at} status=${x.status_code ?? "?"} latency=${x.latency_ms ?? "?"}ms`).join("\n")}` : ""),
    sampled.length
      ? `METRICS (${metrics.length} rows, sampled):\n${sampled.map((x: any) => `- ${x.at} rps=${x.rps} lat=${x.latency}ms p95=${x.p95 ?? "-"}ms err=${x.error_rate}% cpu=${x.cpu} mem=${x.mem}`).join("\n")}`
      : "METRICS: none",
    (t.data ?? []).length
      ? `SLOWEST TRACES:\n${t.data.map((x: any) => `- ${x.at} ${x.trace_id} ${x.duration_ms}ms${x.error ? " ERROR" : ""} spans: ${(x.spans ?? []).slice(0, 6).map((sp: any) => `${sp.name}:${sp.ms}ms`).join(", ")}`).join("\n")}`
      : "TRACES: none",
    (d.data ?? []).length
      ? `DEPLOYS:\n${d.data.map((x: any) => `- ${x.at} ${x.sha} by ${x.author} ${x.status} (${x.env}, ${x.duration}s)`).join("\n")}`
      : "DEPLOYS: none",
    logs.length
      ? `LOGS (newest first; ${logs.filter((x: any) => x.level === "error").length} errors):\n${logs.map((x: any) => `- ${x.at} [${x.level}] ${String(x.message).slice(0, 240)}`).join("\n")}`
      : "LOGS: none",
    (a.data ?? []).length
      ? `AGENT CALLS:\n${a.data.map((x: any) => `- ${x.at} ${x.agent}/${x.tool} ${x.status} ${x.duration_ms}ms ${x.summary ?? ""}`).join("\n")}`
      : "AGENT CALLS: none",
  ];
  return {
    context: sections.join("\n\n"),
    counts: { metrics: metrics.length, traces: (t.data ?? []).length, logs: logs.length, deploys: (d.data ?? []).length, health: health.length, agents: (a.data ?? []).length },
  };
}

const FOLLOWUP_PROMPT = `You answer follow-up questions about a saved OpsMind root-cause report.
Use ONLY the report and its inputs supplied below as your source of truth.

Answer in markdown with these sections:

## Answer
A direct, concise answer to the question.

## Evidence
Bullet points quoting the exact lines from the report or its inputs (logs, alerts, notes)
that support the answer, each in inline code or a short quote, with where it came from
(e.g. "analysis — Likely root cause", "log line", "agent alert").

## Confidence
high / medium / low, with one sentence on why.

If the report does not contain enough evidence to answer, say so plainly under Answer,
leave Evidence as "None in report", and list what telemetry would be needed.
Never invent facts that are not in the report.`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Require a signed-in OpsMind user.
    const authHeader = req.headers.get("authorization") ?? "";
    const userRes = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/user`, {
      headers: {
        authorization: authHeader,
        apikey: Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      },
    });
    if (!authHeader || !userRes.ok) {
      return new Response(JSON.stringify({ error: "Sign in to run an analysis." }), {
        status: 401,
        headers: { ...corsHeaders, "content-type": "application/json" },
      });
    }

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "AI is not configured for this project." }),
        { status: 500, headers: { ...corsHeaders, "content-type": "application/json" } },
      );
    }

    const body = await req.json();
    const {
      mode = "analyze",
      service = "all",
      environment = "prod",
      timeRange = "1h",
      logs = "",
      agentAlerts = [],
      metrics = null,
      deploys = [],
      notes = "",
      report = null,
      question = "",
      history = [],
    } = body ?? {};

    let instructions = SYSTEM_PROMPT;
    let context = "";

    let briefCounts: any = null;
    if (mode === "brief") {
      if (typeof service !== "string" || !/^[a-z0-9][a-z0-9-]{0,60}$/.test(service) || !(timeRange in RANGE_MS)) {
        return new Response(JSON.stringify({ error: "Pick a service and a valid time range." }), {
          status: 400, headers: { ...corsHeaders, "content-type": "application/json" },
        });
      }
      const built = await buildBrief(authHeader, service, timeRange);
      briefCounts = built.counts;
      instructions = BRIEF_PROMPT;
      context = built.context;
    } else if (mode === "followup") {
      if (!report?.analysis || typeof question !== "string" || !question.trim()) {
        return new Response(
          JSON.stringify({ error: "A saved report and a question are required." }),
          { status: 400, headers: { ...corsHeaders, "content-type": "application/json" } },
        );
      }
      instructions = FOLLOWUP_PROMPT;
      const inputs = report.inputs ?? {};
      context = [
        `REPORT TITLE: ${report.title ?? "untitled"} (service ${report.service ?? "all"}, window ${report.time_range ?? "?"})`,
        `REPORT ANALYSIS:\n${String(report.analysis).slice(0, 16000)}`,
        inputs.logs ? `REPORT INPUT — LOG LINES:\n${String(inputs.logs).slice(0, 8000)}` : "",
        inputs.agentAlerts?.length
          ? `REPORT INPUT — AGENT ALERTS:\n${inputs.agentAlerts
              .map((a: any) => `- ${a.at} ${a.agent}/${a.tool} ${a.status}: ${a.summary ?? ""}`)
              .join("\n")}`
          : "",
        inputs.notes ? `REPORT INPUT — ENGINEER NOTES: ${inputs.notes}` : "",
        Array.isArray(history) && history.length
          ? `EARLIER FOLLOW-UPS:\n${history
              .slice(-6)
              .map((h: any) => `Q: ${String(h.question).slice(0, 500)}\nA: ${String(h.answer).slice(0, 2000)}`)
              .join("\n\n")}`
          : "",
        `QUESTION: ${question.slice(0, 2000)}`,
      ]
        .filter(Boolean)
        .join("\n\n");
    } else {
      context = [
      `Service under investigation: ${service}`,
      `Environment: ${environment}`,
      `Time window: last ${timeRange}`,
      metrics
        ? `Current metrics: ${JSON.stringify(metrics)}`
        : "Current metrics: not supplied",
      deploys?.length
        ? `Recent deployments:\n${deploys
            .map((d: any) => `- ${d.at} ${d.service} ${d.sha} by ${d.author} => ${d.status} (${d.env})`)
            .join("\n")}`
        : "Recent deployments: none in window",
      agentAlerts?.length
        ? `AI agent tool-call alerts:\n${agentAlerts
            .map((a: any) => `- ${a.at} ${a.agent}/${a.tool} ${a.status}: ${a.summary ?? ""}`)
            .join("\n")}`
        : "AI agent tool-call alerts: none",
      logs ? `Log lines:\n${String(logs).slice(0, 12000)}` : "Log lines: none supplied",
      notes ? `Engineer notes: ${notes}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    }

    const upstream = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      signal: req.signal,
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
        "X-Lovable-AIG-SDK": "fetch",
      },
      body: JSON.stringify({
        model: "openai/gpt-6-astra",
        instructions,
        input: context,
        stream: true,
        store: false,
        reasoning: { effort: mode === "analyze" ? "medium" : "low", summary: "auto" },
        include: ["reasoning.encrypted_content"],
      }),
    });

    if (!upstream.ok || !upstream.body) {
      const detail = await upstream.text().catch(() => "");
      let message = "The analysis service returned an error.";
      if (upstream.status === 429) {
        message = "Rate limit reached — wait a moment and run the analysis again.";
      } else if (upstream.status === 402) {
        message = "AI credits are exhausted for this workspace. Top up to run analyses.";
      } else if (upstream.status === 403) {
        message = "This workspace is not allowed to run this model right now.";
      }
      console.error("rca-analyze upstream error", upstream.status, detail.slice(0, 500));
      return new Response(JSON.stringify({ error: message }), {
        status: upstream.status,
        headers: { ...corsHeaders, "content-type": "application/json" },
      });
    }

    // Re-emit the upstream SSE as a simple line stream the browser can read:
    // {"t":"reason"|"text","v":"..."}\n
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let buffer = "";

    const stream = new ReadableStream({
      async start(controller) {
        if (briefCounts) {
          controller.enqueue(encoder.encode(JSON.stringify({ t: "meta", v: briefCounts }) + "\n"));
        }
        const reader = upstream.body!.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const chunks = buffer.split("\n\n");
            buffer = chunks.pop() ?? "";
            for (const chunk of chunks) {
              for (const line of chunk.split("\n")) {
                if (!line.startsWith("data:")) continue;
                const raw = line.slice(5).trim();
                if (!raw || raw === "[DONE]") continue;
                try {
                  const evt = JSON.parse(raw);
                  if (evt.type === "response.output_text.delta" && evt.delta) {
                    controller.enqueue(
                      encoder.encode(JSON.stringify({ t: "text", v: evt.delta }) + "\n"),
                    );
                  } else if (
                    evt.type === "response.reasoning_summary_text.delta" &&
                    evt.delta
                  ) {
                    controller.enqueue(
                      encoder.encode(JSON.stringify({ t: "reason", v: evt.delta }) + "\n"),
                    );
                  }
                } catch {
                  // ignore keep-alive / unparsable frames
                }
              }
            }
          }
        } catch (err) {
          console.error("rca-analyze stream error", err);
          controller.enqueue(
            encoder.encode(
              JSON.stringify({ t: "error", v: "The analysis stream ended early." }) + "\n",
            ),
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-cache",
      },
    });
  } catch (err) {
    console.error("rca-analyze error", err);
    return new Response(
      JSON.stringify({ error: "Could not start the analysis." }),
      { status: 500, headers: { ...corsHeaders, "content-type": "application/json" } },
    );
  }
});
