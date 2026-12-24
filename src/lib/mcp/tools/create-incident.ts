import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "create_incident",
  title: "Create incident",
  description: "Open a new incident in OpsMind for a given service.",
  inputSchema: {
    title: z.string().trim().min(1).describe("Short incident title."),
    service: z
      .string()
      .trim()
      .min(1)
      .describe("Affected service name, e.g. api-core."),
    severity: z.enum(["sev1", "sev2", "sev3"]).describe("Incident severity."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false },
  handler: async ({ title, service, severity }, ctx) => {
    if (!ctx.isAuthenticated())
      return {
        content: [{ type: "text", text: "Not authenticated" }],
        isError: true,
      };
    const { data, error } = await supabaseForUser(ctx)
      .from("telemetry_incidents")
      .insert({ title, service, severity, status: "open" })
      .select()
      .single();
    return error
      ? { content: [{ type: "text", text: error.message }], isError: true }
      : {
          content: [{ type: "text", text: JSON.stringify(data) }],
          structuredContent: { incident: data },
        };
  },
});
