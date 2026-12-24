import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "recent_deploys",
  title: "Recent deploys",
  description:
    "List recent deployments, optionally filtered by environment, service, or status.",
  inputSchema: {
    env: z
      .enum(["prod", "staging", "dev"])
      .nullable()
      .describe("Filter by environment."),
    service: z
      .string()
      .trim()
      .min(1)
      .nullable()
      .describe("Filter by service name."),
    status: z
      .enum(["success", "failed", "running"])
      .nullable()
      .describe("Filter by deploy status."),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .nullable()
      .describe("Max rows to return (default 20)."),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
  handler: async ({ env, service, status, limit }, ctx) => {
    if (!ctx.isAuthenticated())
      return {
        content: [{ type: "text", text: "Not authenticated" }],
        isError: true,
      };
    let query = supabaseForUser(ctx)
      .from("telemetry_deploys")
      .select("id,service,sha,author,status,env,duration,at")
      .order("at", { ascending: false })
      .limit(limit ?? 20);
    if (env) query = query.eq("env", env);
    if (service) query = query.eq("service", service);
    if (status) query = query.eq("status", status);
    const { data, error } = await query;
    return error
      ? { content: [{ type: "text", text: error.message }], isError: true }
      : {
          content: [{ type: "text", text: JSON.stringify(data) }],
          structuredContent: { deploys: data ?? [] },
        };
  },
});
