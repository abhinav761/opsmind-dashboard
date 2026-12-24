import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

export type AgentEvent = {
  id: string;
  at: string;
  agent: string;
  tool: string;
  status: "ok" | "error" | string;
  severity: "info" | "warn" | "error" | string;
  duration_ms: number;
  summary: string | null;
};

export type AgentStats = {
  total: number;
  errors: number;
  errorRate: number;
  avgDuration: number;
  agents: string[];
  topTool: string | null;
  lastAt: string | null;
};

/**
 * Live feed of MCP agent tool calls, stored in `agent_activity` by the MCP server
 * and streamed to the UI over Supabase realtime.
 */
export function useAgentActivity(limit = 100) {
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("agent_activity")
      .select("id,at,agent,tool,status,severity,duration_ms,summary")
      .order("at", { ascending: false })
      .limit(limit);
    setEvents((data ?? []) as AgentEvent[]);
    setLoading(false);
  }, [limit]);

  useEffect(() => {
    void load();
    const channel = supabase
      .channel("agent-activity-feed")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "agent_activity" },
        (payload) => {
          setEvents((prev) =>
            [payload.new as AgentEvent, ...prev].slice(0, limit),
          );
        },
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load, limit]);

  const stats: AgentStats = useMemo(() => {
    const total = events.length;
    const errors = events.filter((e) => e.status === "error").length;
    const counts = new Map<string, number>();
    events.forEach((e) => counts.set(e.tool, (counts.get(e.tool) ?? 0) + 1));
    const topTool =
      [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    return {
      total,
      errors,
      errorRate: total ? Math.round((errors / total) * 1000) / 10 : 0,
      avgDuration: total
        ? Math.round(
            events.reduce((a, e) => a + (e.duration_ms ?? 0), 0) / total,
          )
        : 0,
      agents: [...new Set(events.map((e) => e.agent))],
      topTool,
      lastAt: events[0]?.at ?? null,
    };
  }, [events]);

  const alerts = useMemo(
    () => events.filter((e) => e.status === "error"),
    [events],
  );

  return { events, alerts, stats, loading, live, refresh: load };
}
