import { Badge } from "@/components/ui/badge";
import { Bot, CircleAlert, Timer, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAgentActivity } from "@/hooks/useAgentActivity";

function timeAgo(iso: string | null) {
  if (!iso) return "—";
  const s = Math.max(
    0,
    Math.round((Date.now() - new Date(iso).getTime()) / 1000),
  );
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  return `${Math.round(s / 3600)}h ago`;
}

/** Live metrics for AI agents connected over MCP. */
export function AgentActivityPanel() {
  const { events, stats, loading, live } = useAgentActivity(60);

  return (
    <div className="card-surface rounded-lg overflow-hidden">
      <div className="border-b border-border px-5 py-3 flex items-center justify-between">
        <h3 className="font-display font-semibold flex items-center gap-2">
          <Bot className="w-4 h-4 text-accent" /> Agent activity
        </h3>
        <Badge
          variant="outline"
          className={cn(
            "text-[10px] font-mono",
            live && "border-primary/40 text-primary",
          )}
        >
          {live && (
            <span className="pulse-dot w-1.5 h-1.5 rounded-full bg-primary text-primary mr-1.5 inline-block" />
          )}
          {live ? "LIVE" : "MCP"}
        </Badge>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-border/40 border-b border-border/40">
        <Stat label="calls" value={String(stats.total)} icon={Wrench} />
        <Stat
          label="errors"
          value={`${stats.errors} · ${stats.errorRate}%`}
          icon={CircleAlert}
          tone={stats.errors > 0 ? "bad" : undefined}
        />
        <Stat
          label="avg latency"
          value={`${stats.avgDuration}ms`}
          icon={Timer}
        />
        <Stat label="agents" value={String(stats.agents.length)} icon={Bot} />
      </div>

      <div className="divide-y divide-border/40 max-h-[260px] overflow-auto">
        {loading && (
          <div className="px-5 py-8 text-center text-xs font-mono text-muted-foreground">
            loading agent calls…
          </div>
        )}
        {!loading && events.length === 0 && (
          <div className="px-5 py-8 text-center space-y-1">
            <p className="text-xs font-medium">No agent calls yet</p>
            <p className="text-[11px] text-muted-foreground font-mono max-w-sm mx-auto">
              Connect an AI assistant to OpsMind over MCP — every tool call it
              makes appears here with latency and errors.
            </p>
          </div>
        )}
        {events.map((e) => (
          <div
            key={e.id}
            className="px-5 py-2.5 flex items-center gap-3 font-mono text-xs hover:bg-muted/20 animate-in-up"
          >
            <span className="text-muted-foreground/60 w-16 shrink-0">
              {timeAgo(e.at)}
            </span>
            <span
              className={cn(
                "w-12 shrink-0 uppercase text-[10px] font-semibold",
                e.status === "error" ? "text-destructive" : "text-primary",
              )}
            >
              {e.status}
            </span>
            <span className="text-foreground shrink-0">{e.tool}</span>
            <span className="text-muted-foreground truncate">
              {e.summary ?? e.agent}
            </span>
            <span className="ml-auto text-muted-foreground/70 shrink-0">
              {e.duration_ms}ms
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: typeof Bot;
  tone?: "bad";
}) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-muted-foreground">
        <Icon className="w-3 h-3" /> {label}
      </div>
      <div
        className={cn(
          "font-mono text-lg mt-0.5",
          tone === "bad" ? "text-destructive" : "text-foreground",
        )}
      >
        {value}
      </div>
    </div>
  );
}
