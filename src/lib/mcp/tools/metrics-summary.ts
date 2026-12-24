import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

type MetricRow = {
  at: string;
  rps: number;
  latency: number;
  cpu: number;
  mem: number;
  net: number;
  error_rate: number;
};

const avg = (values: number[]) =>
  values.length
    ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) /
      100
    : 0;

export default defineTool({
  name: "metrics_summary",
  title: "Metrics summary",
  description:
    "Summarize the latest infrastructure metrics (requests/sec, latency, CPU, memory, error rate).",
  inputSchema: {
    samples: z
      .number()
      .int()
      .min(1)
      .max(500)
      .nullable()
      .describe("How many recent samples to average (default 60)."),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
  handler: async ({ samples }, ctx) => {
    if (!ctx.isAuthenticated())
      return {
        content: [{ type: "text", text: "Not authenticated" }],
        isError: true,
      };
    const { data, error } = await supabaseForUser(ctx)
      .from("telemetry_metrics")
      .select("at,rps,latency,cpu,mem,net,error_rate")
      .order("at", { ascending: false })
      .limit(samples ?? 60);
    if (error)
      return {
        content: [{ type: "text", text: error.message }],
        isError: true,
      };
    const rows = (data ?? []) as MetricRow[];
    if (rows.length === 0)
      return { content: [{ type: "text", text: "No metrics recorded yet." }] };
    const summary = {
      samples: rows.length,
      window_start: rows[rows.length - 1].at,
      window_end: rows[0].at,
      latest: rows[0],
      averages: {
        rps: avg(rows.map((r) => r.rps)),
        latency: avg(rows.map((r) => r.latency)),
        cpu: avg(rows.map((r) => r.cpu)),
        mem: avg(rows.map((r) => r.mem)),
        net: avg(rows.map((r) => r.net)),
        error_rate: avg(rows.map((r) => Number(r.error_rate))),
      },
    };
    return {
      content: [{ type: "text", text: JSON.stringify(summary) }],
      structuredContent: summary,
    };
  },
});
