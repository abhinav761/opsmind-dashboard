import { useMemo, useState, useEffect } from "react";
import { useDashboardFilters } from "@/hooks/useDashboardFilters";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useTelemetryStream } from "@/hooks/useTelemetryStream";
import type { TelemetryLog, TelemetryDeploy } from "@/types/telemetry";
import {
  Activity,
  AlertTriangle,
  Download,
  Filter,
  GitCommit,
  Pause,
  Play,
  Search,
  ServerCrash,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ConnectionStatus } from "@/components/app/ConnectionStatus";
import {
  MultiSelect,
  ALL_SERVICES,
  ALL_ENVS,
  type ServiceName,
  type EnvName,
} from "@/components/app/TargetSelector";
import { useAgentActivity, type AgentEvent } from "@/hooks/useAgentActivity";
import { Bot } from "lucide-react";

type Entry =
  | ({ kind: "log" } & TelemetryLog)
  | ({ kind: "deploy" } & TelemetryDeploy)
  | ({ kind: "agent" } & AgentEvent);

export default function ActivityPage() {
  const {
    selectedServices,
    setSelectedServices,
    selectedEnvs,
    setSelectedEnvs,
    paused,
    setPaused,
  } = useDashboardFilters();

  const [filter, setFilter] = useState<
    "all" | "error" | "deploy" | "warn" | "agent"
  >("all");
  const [search, setSearch] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);

  const {
    state: wsState,
    nextRetryAt,
    retryCount,
    reconnect,
  } = useTelemetryStream({
    paused,
    onMessage: (msg) => {
      if (msg.type === "log") {
        setEntries((p) =>
          [{ kind: "log" as const, ...msg.payload }, ...p].slice(0, 200),
        );
      } else if (msg.type === "deploy") {
        setEntries((p) =>
          [{ kind: "deploy" as const, ...msg.payload }, ...p].slice(0, 200),
        );
      }
    },
  });

  const { events: agentEvents, alerts: agentAlerts } = useAgentActivity(80);

  const matchesService = (svc: string) =>
    selectedServices.length === 0 ||
    (selectedServices as string[]).includes(svc);
  const matchesEnv = (env: string) =>
    selectedEnvs.length === 0 || (selectedEnvs as string[]).includes(env);

  const merged = useMemo<Entry[]>(() => {
    const agents: Entry[] = agentEvents.map((e) => ({
      kind: "agent" as const,
      ...e,
    }));
    return [...entries, ...agents].sort(
      (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
    );
  }, [entries, agentEvents]);

  const filtered = useMemo(
    () =>
      merged.filter((e) => {
        if (e.kind !== "agent" && !matchesService(e.service)) return false;
        if (e.kind === "deploy" && !matchesEnv(e.env)) return false;
        if (
          filter === "error" &&
          !(
            (e.kind === "log" && e.level === "error") ||
            (e.kind === "agent" && e.status === "error")
          )
        )
          return false;
        if (filter === "warn" && !(e.kind === "log" && e.level === "warn"))
          return false;
        if (filter === "deploy" && e.kind !== "deploy") return false;
        if (filter === "agent" && e.kind !== "agent") return false;
        if (search) {
          const hay =
            e.kind === "log"
              ? `${e.service} ${e.message}`
              : e.kind === "deploy"
                ? `${e.service} ${e.sha} ${e.author}`
                : `${e.agent} ${e.tool} ${e.summary ?? ""}`;
          if (!hay.toLowerCase().includes(search.toLowerCase())) return false;
        }
        return true;
      }),
    [merged, filter, search, selectedServices, selectedEnvs],
  );

  const handleExport = () => {
    if (filtered.length === 0) {
      toast.error("No events to export with current filters.");
      return;
    }

    try {
      const headers = [
        "Timestamp",
        "Type",
        "Level/Status",
        "Service",
        "Message/Details",
        "Environment",
        "Author",
      ];
      const rows = filtered.map((e) => {
        const time = new Date(e.at).toISOString();
        if (e.kind === "deploy") {
          return [
            time,
            "DEPLOY",
            e.status || "",
            e.service || "",
            `Commit ${e.sha || ""}`,
            e.env || "",
            e.author || "",
          ];
        } else if (e.kind === "agent") {
          return [
            time,
            "AGENT",
            e.status || "",
            e.agent || "",
            e.summary || e.tool || "",
            "",
            `${e.duration_ms}ms`,
          ];
        } else {
          return [
            time,
            "LOG",
            e.level || "",
            e.service || "",
            e.message || "",
            "",
            "",
          ];
        }
      });

      const csvContent = [
        headers.join(","),
        ...rows.map((row) =>
          row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(","),
        ),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      const timestamp = new Date()
        .toISOString()
        .slice(0, 19)
        .replace(/:/g, "-");
      link.setAttribute("download", `opsmind-activity-${timestamp}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Successfully exported ${filtered.length} events to CSV.`);
    } catch (error) {
      console.error("Export failed:", error);
      toast.error("Failed to export activity logs.");
    }
  };

  return (
    <DashboardLayout
      title="Activity"
      subtitle="Realtime log + event timeline streamed over WebSocket"
      actions={
        <>
          <MultiSelect<ServiceName>
            label="Services"
            icon="service"
            allLabel="All services"
            options={ALL_SERVICES}
            values={selectedServices}
            onChange={setSelectedServices}
          />
          <MultiSelect<EnvName>
            label="Environments"
            icon="env"
            allLabel="All envs"
            options={ALL_ENVS}
            values={selectedEnvs}
            onChange={setSelectedEnvs}
          />
          <ConnectionStatus
            state={wsState}
            nextRetryAt={nextRetryAt}
            retryCount={retryCount}
            onReconnect={reconnect}
            paused={paused}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPaused(!paused)}
            className="h-8 text-xs"
          >
            {paused ? (
              <>
                <Play className="w-3.5 h-3.5 mr-1.5" />
                Resume
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 mr-1.5" />
                Pause
              </>
            )}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="h-8 text-xs"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export
          </Button>
        </>
      }
    >
      {agentAlerts.length > 0 && (
        <div className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 flex items-start gap-3">
          <Bot className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
          <div className="text-xs font-mono">
            <p className="text-destructive font-semibold">
              {agentAlerts.length} failed agent tool call
              {agentAlerts.length > 1 ? "s" : ""}
            </p>
            <p className="text-muted-foreground mt-0.5">
              latest: {agentAlerts[0].summary ?? agentAlerts[0].tool} ·{" "}
              {agentAlerts[0].agent}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto h-7 text-[10px] font-mono"
            onClick={() => setFilter("agent")}
          >
            View agent events
          </Button>
        </div>
      )}

      <div className="card-surface rounded-lg p-4 mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events, services, messages..."
            className="pl-9 h-9 bg-muted/30 font-mono text-xs"
          />
        </div>

        <div className="flex gap-1 p-1 rounded-md bg-muted/30 border border-border">
          {(["all", "error", "warn", "deploy", "agent"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "px-3 py-1 rounded text-xs font-mono uppercase transition-colors",
                filter === f
                  ? "bg-card text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="card-surface rounded-lg overflow-hidden">
        <div className="border-b border-border px-5 py-3 flex items-center justify-between">
          <div className="text-xs font-mono text-muted-foreground">
            {filtered.length} events · ws{" "}
            <span
              className={cn(
                wsState === "open"
                  ? "text-primary"
                  : wsState === "connecting"
                    ? "text-warning"
                    : "text-destructive",
              )}
            >
              {wsState}
            </span>
            {(selectedServices.length > 0 || selectedEnvs.length > 0) && (
              <span className="ml-2 text-foreground/60">
                · filtered to
                {selectedServices.length > 0 && (
                  <span className="text-primary">
                    {" "}
                    {selectedServices.length} svc
                  </span>
                )}
                {selectedServices.length > 0 && selectedEnvs.length > 0 && " /"}
                {selectedEnvs.length > 0 && (
                  <span className="text-primary">
                    {" "}
                    {selectedEnvs.join(",")}
                  </span>
                )}
              </span>
            )}
          </div>
          <Badge
            variant="outline"
            className={cn(
              "text-[10px] font-mono",
              !paused && wsState === "open" && "border-primary/40 text-primary",
            )}
          >
            {!paused && wsState === "open" && (
              <span className="pulse-dot w-1.5 h-1.5 rounded-full bg-primary text-primary mr-1.5 inline-block" />
            )}
            {paused
              ? "PAUSED"
              : wsState === "open"
                ? "STREAMING"
                : wsState.toUpperCase()}
          </Badge>
        </div>
        <div className="divide-y divide-border/40 max-h-[60vh] overflow-auto">
          {filtered.length === 0 && (
            <div className="px-5 py-12 flex flex-col items-center justify-center text-center">
              {entries.length === 0 ? (
                <>
                  <Activity className="w-8 h-8 text-muted-foreground/40 mb-2 animate-pulse" />
                  <div className="text-xs text-muted-foreground font-mono">
                    {wsState === "open"
                      ? "waiting for events…"
                      : "establishing websocket connection…"}
                  </div>
                </>
              ) : (
                <>
                  <Filter className="w-8 h-8 text-muted-foreground/40 mb-2" />
                  <p className="text-xs font-mono font-medium text-foreground">
                    All events filtered out
                  </p>
                  <p className="text-[11px] text-muted-foreground font-mono mt-1 max-w-md">
                    There are {entries.length} total events in memory, but none
                    match your current search query, service, environment, or
                    event-type filters.
                  </p>
                  <div className="flex gap-2 mt-4">
                    {(selectedServices.length > 0 ||
                      selectedEnvs.length > 0) && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[10px] font-mono"
                        onClick={() => {
                          setSelectedServices([]);
                          setSelectedEnvs([]);
                        }}
                      >
                        Clear Filters
                      </Button>
                    )}
                    {search && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[10px] font-mono"
                        onClick={() => setSearch("")}
                      >
                        Clear Search
                      </Button>
                    )}
                    {filter !== "all" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[10px] font-mono"
                        onClick={() => setFilter("all")}
                      >
                        Show All Levels
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
          {filtered.map((e) => (
            <TimelineRow key={e.id} entry={e} />
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}

function TimelineRow({ entry }: { entry: Entry }) {
  const time = new Date(entry.at).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  if (entry.kind === "agent") {
    return (
      <div className="px-5 py-3 flex items-start gap-4 hover:bg-muted/20 font-mono text-xs animate-in-up">
        <span className="text-muted-foreground/60 w-20 shrink-0">{time}</span>
        <Bot
          className={cn(
            "w-3.5 h-3.5 mt-0.5 shrink-0",
            entry.status === "error" ? "text-destructive" : "text-accent",
          )}
        />
        <span
          className={cn(
            "w-12 shrink-0 uppercase text-[10px] font-semibold",
            entry.status === "error" ? "text-destructive" : "text-accent",
          )}
        >
          AGENT
        </span>
        <span className="text-foreground shrink-0">{entry.agent}</span>
        <span className="text-primary shrink-0">{entry.tool}</span>
        <span className="text-muted-foreground truncate">
          {entry.summary ?? ""}
        </span>
        <span className="ml-auto text-muted-foreground/70 shrink-0">
          {entry.duration_ms}ms
        </span>
      </div>
    );
  }
  if (entry.kind === "deploy") {
    return (
      <div className="px-5 py-3 flex items-start gap-4 hover:bg-muted/20 font-mono text-xs animate-in-up">
        <span className="text-muted-foreground/60 w-20 shrink-0">{time}</span>
        <GitCommit
          className={cn(
            "w-3.5 h-3.5 mt-0.5 shrink-0",
            entry.status === "failed"
              ? "text-destructive"
              : entry.status === "running"
                ? "text-accent"
                : "text-primary",
          )}
        />
        <span className="w-12 shrink-0 uppercase text-[10px] font-semibold text-muted-foreground">
          DEPLOY
        </span>
        <span className="text-foreground shrink-0">{entry.service}</span>
        <span className="text-primary">{entry.sha}</span>
        <span className="text-muted-foreground">by {entry.author}</span>
        <span className="text-muted-foreground">→ {entry.env}</span>
        <span className="ml-auto">
          <Badge
            variant={
              entry.status === "failed"
                ? "destructive"
                : entry.status === "running"
                  ? "outline"
                  : "secondary"
            }
            className="text-[9px] uppercase"
          >
            {entry.status}
          </Badge>
        </span>
      </div>
    );
  }
  if (entry.kind !== "log") return null;
  return (
    <div className="px-5 py-3 flex items-start gap-4 hover:bg-muted/20 font-mono text-xs animate-in-up">
      <span className="text-muted-foreground/60 w-20 shrink-0">{time}</span>
      {entry.level === "error" ? (
        <ServerCrash className="w-3.5 h-3.5 mt-0.5 text-destructive shrink-0" />
      ) : entry.level === "warn" ? (
        <AlertTriangle className="w-3.5 h-3.5 mt-0.5 text-warning shrink-0" />
      ) : (
        <span className="w-3.5 h-3.5 mt-0.5 shrink-0" />
      )}
      <span
        className={cn(
          "w-12 shrink-0 uppercase text-[10px] font-semibold",
          entry.level === "error" && "text-destructive",
          entry.level === "warn" && "text-warning",
          entry.level === "info" && "text-info",
          entry.level === "debug" && "text-muted-foreground",
        )}
      >
        {entry.level}
      </span>
      <span className="text-foreground shrink-0">{entry.service}</span>
      <span className="text-muted-foreground truncate">{entry.message}</span>
    </div>
  );
}
