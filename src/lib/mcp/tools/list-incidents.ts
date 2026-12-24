import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_incidents",
  title: "List incidents",
  description:
    "List OpsMind incidents, newest first, optionally filtered by status or severity.",
  inputSchema: {
    status: z
      .enum(["open", "ack", "resolved"])
      .nullable()
      .describe("Filter by incident status."),
    severity: z
      .enum(["sev1", "sev2", "sev3"])
      .nullable()
      .describe("Filter by severity."),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .nullable()
      .describe("Max rows to return (default 20)."),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
  handler: async ({ status, severity, limit }, ctx) => {
    if (!ctx.isAuthenticated())
      return {
        content: [{ type: "text", text: "Not authenticated" }],
        isError: true,
      };
    let query = supabaseForUser(ctx)
      .from("telemetry_incidents")
      .select("id,title,severity,status,service,at")
      .order("at", { ascending: false })
      .limit(limit ?? 20);
    if (status) query = query.eq("status", status);
    if (severity) query = query.eq("severity", severity);
    const { data, error } = await query;
    return error
      ? { content: [{ type: "text", text: error.message }], isError: true }
      : {
          content: [{ type: "text", text: JSON.stringify(data) }],
          structuredContent: { incidents: data ?? [] },
        };
  },
});
