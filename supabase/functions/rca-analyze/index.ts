// @ts-nocheck
// OpsMind — AI root-cause analysis.
// Takes logs, agent alerts and service context and streams back a likely
// root cause with prioritized remediation steps.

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
      service = "all",
      environment = "prod",
      timeRange = "1h",
      logs = "",
      agentAlerts = [],
      metrics = null,
      deploys = [],
      notes = "",
    } = body ?? {};

    const context = [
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

    const upstream = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
        "X-Lovable-AIG-SDK": "fetch",
      },
      body: JSON.stringify({
        model: "openai/gpt-6-astra",
        instructions: SYSTEM_PROMPT,
        input: context,
        stream: true,
        reasoning: { effort: "medium", summary: "auto" },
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
