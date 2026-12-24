import type { ToolContext, ToolDefinition } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "./supabase";

type AnyTool = ToolDefinition<never, never>;

type CtxWithClient = ToolContext & {
  clientInfo?: { name?: string };
  getClientInfo?: () => { name?: string } | undefined;
  getUserId?: () => string | undefined;
};

function agentName(ctx: ToolContext): string {
  const c = ctx as CtxWithClient;
  return c.getClientInfo?.()?.name ?? c.clientInfo?.name ?? "mcp-client";
}

function shortSummary(tool: string, args: unknown, isError: boolean): string {
  let argText = "";
  try {
    if (args && typeof args === "object") {
      const entries = Object.entries(args as Record<string, unknown>)
        .filter(([, v]) => v !== null && v !== undefined)
        .slice(0, 3)
        .map(([k, v]) => `${k}=${String(v).slice(0, 40)}`);
      argText = entries.join(" ");
    }
  } catch {
    argText = "";
  }
  return `${isError ? "failed" : "ran"} ${tool}${argText ? ` (${argText})` : ""}`;
}

/** Explicit service this call targeted: the `service` argument, else the service on the returned record. */
function serviceOf(args: unknown, result: unknown): string | null {
  const a = args as { service?: unknown } | null;
  if (a && typeof a.service === "string" && a.service) return a.service;
  const sc = (
    result as { structuredContent?: Record<string, unknown> } | undefined
  )?.structuredContent;
  const cand =
    sc?.service ?? (sc?.incident as { service?: unknown } | undefined)?.service;
  return typeof cand === "string" && cand ? cand : null;
}

/**
 * Wraps a tool so every agent call is recorded in `agent_activity`.
 * The dashboard and activity feed subscribe to that table in realtime.
 */
export function withAgentActivity<T extends AnyTool>(tool: T): T {
  const original = tool.handler as (args: unknown, ctx: ToolContext) => unknown;

  const handler = async (args: unknown, ctx: ToolContext) => {
    const started = Date.now();
    let isError = false;
    let failure: unknown;
    let result: unknown;
    try {
      result = await original(args, ctx);
      isError = Boolean((result as { isError?: boolean } | undefined)?.isError);
    } catch (e) {
      isError = true;
      failure = e;
    }

    const duration = Date.now() - started;
    try {
      if (ctx.isAuthenticated()) {
        const userId = (ctx as CtxWithClient).getUserId?.() ?? null;
        await supabaseForUser(ctx)
          .from("agent_activity")
          .insert({
            agent: agentName(ctx),
            tool: tool.name,
            status: isError ? "error" : "ok",
            severity: isError ? "error" : "info",
            duration_ms: duration,
            summary:
              failure instanceof Error
                ? `failed ${tool.name}: ${failure.message}`.slice(0, 300)
                : shortSummary(tool.name, args, isError).slice(0, 300),
            user_id: userId,
            service: serviceOf(args, result),
          });
      }
    } catch {
      // Never let telemetry recording break a tool call.
    }

    if (failure) throw failure;
    return result;
  };

  return { ...(tool as object), handler } as T;
}
