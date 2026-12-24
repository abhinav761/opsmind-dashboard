import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "recent_logs",
  title: "Recent logs",
  description:
    "Read the most recent OpsMind log lines, optionally filtered by level or service.",
  inputSchema: {
    level: z
      .enum(["info", "warn", "error", "debug"])
      .nullable()
      .describe("Filter by log level."),
    service: z
      .string()
      .trim()
      .min(1)
      .nullable()
      .describe("Filter by service name."),
    limit: z
      .number()
      .int()
      .min(1)
      .max(200)
      .nullable()
      .describe("Max rows to return (default 50)."),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
  handler: async ({ level, service, limit }, ctx) => {
    if (!ctx.isAuthenticated())
      return {
        content: [{ type: "text", text: "Not authenticated" }],
        isError: true,
      };
    let query = supabaseForUser(ctx)
      .from("telemetry_logs")
      .select("id,level,service,message,at")
      .order("at", { ascending: false })
      .limit(limit ?? 50);
    if (level) query = query.eq("level", level);
    if (service) query = query.eq("service", service);
    const { data, error } = await query;
    return error
      ? { content: [{ type: "text", text: error.message }], isError: true }
      : {
          content: [{ type: "text", text: JSON.stringify(data) }],
          structuredContent: { logs: data ?? [] },
        };
  },
});
