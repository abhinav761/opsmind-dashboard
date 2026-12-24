import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "update_incident_status",
  title: "Update incident status",
  description: "Acknowledge or resolve an existing OpsMind incident by its id.",
  inputSchema: {
    id: z.string().uuid().describe("Incident id."),
    status: z.enum(["open", "ack", "resolved"]).describe("New status."),
  },
  annotations: { readOnlyHint: false, destructiveHint: true },
  handler: async ({ id, status }, ctx) => {
    if (!ctx.isAuthenticated())
      return {
        content: [{ type: "text", text: "Not authenticated" }],
        isError: true,
      };
    const { data, error } = await supabaseForUser(ctx)
      .from("telemetry_incidents")
      .update({ status })
      .eq("id", id)
      .select()
      .maybeSingle();
    if (error)
      return {
        content: [{ type: "text", text: error.message }],
        isError: true,
      };
    if (!data) throw new ToolError(`No incident found with id ${id}`);
    return {
      content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: { incident: data },
    };
  },
});
