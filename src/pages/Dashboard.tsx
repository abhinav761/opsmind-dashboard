import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { MetricCard } from "@/components/app/MetricCard";
import {
  Activity,
  AlertTriangle,
  Clock,
  Cpu,
  GitCommit,
  Pause,
  Play,
  Rocket,
  ShieldCheck,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusDot } from "@/components/app/StatusDot";
import { genSeries, services } from "@/lib/mock";
import { useTelemetryStream } from "@/hooks/useTelemetryStream";
import type { TelemetryIncident, TelemetryLog, TelemetryDeploy } from "@/types/telemetry";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { ConnectionStatus } from "@/components/app/ConnectionStatus";
import { AgentActivityPanel } from "@/components/app/AgentActivityPanel";
import {
  MultiSelect,
  ALL_SERVICES,
  ALL_ENVS,
  type ServiceName,
  type EnvName,
} from "@/components/app/TargetSelector";
import { useDashboardFilters } from "@/hooks/useDashboardFilters";

const chartTooltip = {
  contentStyle: {
    background: "hsl(var(--popover))",
    border: "1px solid hsl(var(--border))",
    borderRadius: 8,
    fontSize: 12,
    fontFamily: "JetBrains Mono, monospace",
  },
  labelStyle: { color: "hsl(var(--muted-foreground))" },
};

export default function Dashboard() {
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get("highlightIncident");

  // Clear the URL hash that Supabase OAuth appends after redirect (e.g. #access_token=...).
  // Without this, the browser tries to scroll to a non-existent element and ends up at
  // the bottom of the page every time the user logs in via Google / GitHub.
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  const [timeRange, setTimeRange] = useState<"15m" | "1h" | "6h" | "24h" | "7d">("1h");
  const [latencyData, setLatencyData] = useState<any[]>([]);
  const [resourcesData, setResourcesData] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);

  const xAxisInterval = useMemo(() => {
    if (timeRange === "15m") return 2;
    if (timeRange === "1h") return 9;
    if (timeRange === "6h") return 9;
    if (timeRange === "24h") return 3;
    if (timeRange === "7d") return 0;
    return "preserveEnd";
  }, [timeRange]);

  // Fetch real chart data from Supabase whenever timeRange changes.
  // Falls back to mock genSeries only if the table has no rows yet.
  useEffect(() => {
    async function fetchChartData() {
      const msMap: Record<string, number> = {
        "15m": 15 * 60 * 1000,
        "1h": 60 * 60 * 1000,
        "6h": 6 * 60 * 60 * 1000,
        "24h": 24 * 60 * 60 * 1000,
        "7d": 7 * 24 * 60 * 60 * 1000,
      };
      const cutoff = new Date(Date.now() - msMap[timeRange]).toISOString();

      const { data } = await supabase
        .from("telemetry_metrics")
        .select("at, rps, latency, cpu, mem, net")
        .gte("at", cutoff)
        .order("at", { ascending: true });

      if (data && data.length > 0) {
        const fmtOpts: Intl.DateTimeFormatOptions =
          timeRange === "7d"
            ? { weekday: "short" }
            : { hour: "2-digit", minute: "2-digit" };

        const formatted = data.map((row: any) => ({
          t:
            timeRange === "7d"
              ? new Date(row.at).toLocaleDateString([], fmtOpts)
              : new Date(row.at).toLocaleTimeString([], fmtOpts),
          value: row.rps,
          latency: row.latency,
          cpu: row.cpu,
          mem: row.mem,
          net: row.net,
        }));

        setRequests(formatted);
        setLatencyData(formatted.map((p) => ({ t: p.t, value: p.latency })));
        setResourcesData(formatted.map((p) => ({ t: p.t, cpu: p.cpu, mem: p.mem, net: p.net })));
      } else {
        // Fallback to generated data when Supabase table is empty
        const pointsMap: Record<string, number> = { "15m": 15, "1h": 60, "6h": 60, "24h": 24, "7d": 7 };
        const baseMap: Record<string, number> = { "15m": 780, "1h": 800, "6h": 820, "24h": 900, "7d": 1200 };
        const jitterMap: Record<string, number> = { "15m": 150, "1h": 200, "6h": 250, "24h": 300, "7d": 400 };
        const pts = pointsMap[timeRange];
        const base = baseMap[timeRange];
        const jitter = jitterMap[timeRange];
        const fallback = genSeries(pts, base, jitter, timeRange);
        setRequests(fallback);
        setLatencyData(genSeries(pts, 78, 28, timeRange));
        setResourcesData(
          genSeries(pts, 50, 20, timeRange).map((p) => ({ t: p.t, cpu: p.value, mem: 55, net: 25 }))
        );
      }
    }
    fetchChartData();
  }, [timeRange]);



  useEffect(() => {
    if (highlightId) {
      setTimeout(() => {
        const el = document.getElementById(`incident-${highlightId}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.classList.add("ring-2", "ring-primary", "animate-pulse");
          setTimeout(() => {
            el.classList.remove("ring-2", "ring-primary", "animate-pulse");
          }, 3000);
        }
      }, 500);
    }
  }, [highlightId]);

  const [logs, setLogs] = useState<TelemetryLog[]>([]);
  const [deploys, setDeploys] = useState<TelemetryDeploy[]>([]);
  const [incidents, setIncidents] = useState<TelemetryIncident[]>([]);
  const [liveMetric, setLiveMetric] = useState<{
    rps: number;
    latency: number;
    errorRate: number;
  } | null>(null);
  const tickRef = useRef(0);

  // Seed the dashboard with the most recent data from Supabase on first load.
  // Without this, all feeds start empty and only populate on the next WS tick
  // (which can take 3-60 seconds), causing a blank dashboard on every page load.
  useEffect(() => {
    async function seedInitialData() {
      try {
        const [logsRes, deploysRes, incidentsRes, metricRes] = await Promise.all([
          supabase
            .from("telemetry_logs")
            .select("*")
            .order("at", { ascending: false })
            .limit(24),
          supabase
            .from("telemetry_deploys")
            .select("*")
            .order("at", { ascending: false })
            .limit(8),
          supabase
            .from("telemetry_incidents")
            .select("*")
            .order("at", { ascending: false })
            .limit(20),
          supabase
            .from("telemetry_metrics")
            .select("*")
            .order("at", { ascending: false })
            .limit(1)
            .maybeSingle(),
        ]);

        if (logsRes.data && logsRes.data.length > 0) {
          setLogs(logsRes.data as TelemetryLog[]);
        }
        if (deploysRes.data && deploysRes.data.length > 0) {
          setDeploys(deploysRes.data as TelemetryDeploy[]);
        }
        if (incidentsRes.data && incidentsRes.data.length > 0) {
          setIncidents(incidentsRes.data as TelemetryIncident[]);
        }
        if (metricRes.data) {
          const m = metricRes.data as any;
          setLiveMetric({
            rps: m.rps ?? 0,
            latency: m.latency ?? 0,
            errorRate: m.error_rate ?? 0,
          });
        }
      } catch (err) {
        console.warn("[Dashboard] Initial data seed failed:", err);
      }
    }
    seedInitialData();
  }, []);



  // Target selection — restricts which services/envs flow into charts & feeds
  const {
    selectedServices,
    setSelectedServices,
    selectedEnvs,
    setSelectedEnvs,
    paused,
    setPaused,
  } = useDashboardFilters();

  const matchesService = (svc: string) =>
    selectedServices.length === 0 || (selectedServices as string[]).includes(svc);
  const matchesEnv = (env: string) =>
    selectedEnvs.length === 0 || (selectedEnvs as string[]).includes(env);

  const [deployOpen, setDeployOpen] = useState(false);
  const [deployService, setDeployService] = useState("api-core");
  const [deployEnv, setDeployEnv] = useState<"prod" | "staging" | "dev">("prod");
  const [isDeploying, setIsDeploying] = useState(false);

  const [pipelineOpen, setPipelineOpen] = useState(false);
  const [selectedPipelineDeployId, setSelectedPipelineDeployId] = useState<string | null>(null);
  const [, setRerenderTrigger] = useState(0);

  useEffect(() => {
    if (!pipelineOpen) return;
    const interval = setInterval(() => {
      setRerenderTrigger((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [pipelineOpen]);

  const handleDeploySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsDeploying(true);
    try {
      const sha = Math.random().toString(16).slice(2, 9);
      // Insert new deployment row in running status
      const { data, error } = await supabase
        .from("telemetry_deploys")
        .insert({
          service: deployService,
          sha,
          author: "bot/console",
          status: "running",
          env: deployEnv,
          duration: 0,
        })
        .select()
        .single();

      if (error) throw error;

      toast.success(`Deployment started for ${deployService} (${sha})`);
      setDeployOpen(false);

      // Simulate build/deploy completion after 4 seconds
      setTimeout(async () => {
        const finalStatus = Math.random() < 0.08 ? "failed" : "success";
        const finalDuration = Math.round(40 + Math.random() * 180);
        await supabase
          .from("telemetry_deploys")
          .update({
            status: finalStatus,
            duration: finalDuration,
          })
          .eq("id", data.id);

        if (finalStatus === "success") {
          toast.success(`Deployment of ${deployService} (${sha}) succeeded!`);
        } else {
          toast.error(`Deployment of ${deployService} (${sha}) failed.`);
        }
      }, 4000);
    } catch (err: any) {
      toast.error(err.message || "Failed to launch deploy");
    } finally {
      setIsDeploying(false);
    }
  };

  const {
    state: wsState,
    nextRetryAt,
    retryCount,
    reconnect,
  } = useTelemetryStream({
    paused,
    onMessage: (msg) => {
      if (msg.type === "metric") {
        const m = msg.payload;
        setLiveMetric({ rps: m.rps, latency: m.latency, errorRate: m.errorRate });
        tickRef.current++;
        if (tickRef.current % 1 === 0) {
          const maxPoints =
            timeRange === "15m"
              ? 15
              : timeRange === "6h"
                ? 60
                : timeRange === "24h"
                  ? 24
                  : timeRange === "7d"
                    ? 7
                    : 60;

          const label =
            timeRange === "7d"
              ? new Date(msg.at).toLocaleDateString([], { weekday: "short" })
              : new Date(msg.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

          if (timeRange === "15m" || timeRange === "1h") {
            setRequests((p) => [...p, { t: label, value: m.rps }].slice(-maxPoints));
            setLatencyData((p) => [...p, { t: label, value: m.latency }].slice(-maxPoints));
            setResourcesData((p) =>
              [...p, { t: label, cpu: m.cpu, mem: m.mem, net: m.net }].slice(-maxPoints)
            );
          } else {
            setRequests((p) => {
              if (p.length === 0) return p;
              const next = [...p];
              next[next.length - 1] = { ...next[next.length - 1], value: m.rps };
              return next;
            });
            setLatencyData((p) => {
              if (p.length === 0) return p;
              const next = [...p];
              next[next.length - 1] = { ...next[next.length - 1], value: m.latency };
              return next;
            });
            setResourcesData((p) => {
              if (p.length === 0) return p;
              const next = [...p];
              next[next.length - 1] = {
                ...next[next.length - 1],
                cpu: m.cpu,
                mem: m.mem,
                net: m.net,
              };
              return next;
            });
          }
        }
      } else if (msg.type === "log") {
        setLogs((p) => [msg.payload, ...p].slice(0, 24));
      } else if (msg.type === "deploy") {
        setDeploys((p) => [msg.payload, ...p].slice(0, 8));
      } else if (msg.type === "incident") {
        const newInc = msg.payload;
        setIncidents((p) => {
          const idx = p.findIndex((i) => i.id === newInc.id);
          if (idx > -1) {
            const next = [...p];
            next[idx] = newInc;
            return next;
          }
          return [newInc, ...p];
        });
      }
    },
  });

  const errorBars = useMemo(
    () =>
      Array.from({ length: 14 }).map((_, i) => ({
        d: `d${i + 1}`,
        errors: Math.round(20 + Math.sin(i / 2) * 14 + Math.random() * 20),
      })),
    []
  );

  const visibleIncidents = useMemo(
    () => incidents.filter((i) => matchesService(i.service)),
    [incidents, selectedServices]
  );
  const visibleDeploys = useMemo(
    () => deploys.filter((d) => matchesService(d.service) && matchesEnv(d.env)),
    [deploys, selectedServices, selectedEnvs]
  );
  const visibleLogs = useMemo(
    () => logs.filter((l) => matchesService(l.service)),
    [logs, selectedServices]
  );
  const visibleServices = useMemo(
    () => services.filter((s) => matchesService(s.name)),
    [selectedServices]
  );

  const hasRequestVolumeTelemetry = matchesService("edge-gateway");
  const hasLatencyTelemetry = matchesService("api-core");
  const hasResourcesTelemetry = visibleServices.length > 0;
  const hasErrorsTelemetry = visibleServices.length > 0;

  return (
    <DashboardLayout
      title="Operations Overview"
      subtitle="Realtime health across your engineering fleet"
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

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 font-mono text-xs gap-1.5 min-w-[90px]"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Last {timeRange}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-36 bg-card/90 backdrop-blur-md border-border"
            >
              {(["15m", "1h", "6h", "24h", "7d"] as const).map((r) => (
                <DropdownMenuItem
                  key={r}
                  onClick={() => setTimeRange(r)}
                  className={cn(
                    "font-mono text-xs cursor-pointer",
                    timeRange === r &&
                      "bg-primary/10 text-primary focus:bg-primary/10 focus:text-primary"
                  )}
                >
                  Last {r}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Dialog open={deployOpen} onOpenChange={setDeployOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-8 bg-gradient-primary text-primary-foreground">
                <Rocket className="w-3.5 h-3.5 mr-1.5" />
                New deploy
              </Button>
            </DialogTrigger>
            <DialogContent className="border-border bg-card/95 backdrop-blur-md max-w-sm">
              <DialogHeader>
                <DialogTitle className="font-display text-lg">Trigger Deployment</DialogTitle>
                <DialogDescription>
                  Start a new rolling deployment on your active cluster.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleDeploySubmit} className="space-y-4 mt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase text-muted-foreground">
                    Service
                  </label>
                  <select
                    aria-label="Service to deploy"
                    value={deployService}
                    onChange={(e) => setDeployService(e.target.value)}
                    className="w-full h-9 rounded-md border border-border bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="api-core">api-core</option>
                    <option value="edge-gateway">edge-gateway</option>
                    <option value="auth-service">auth-service</option>
                    <option value="event-bus">event-bus</option>
                    <option value="metrics-ingest">metrics-ingest</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase text-muted-foreground">
                    Environment
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["prod", "staging", "dev"] as const).map((e) => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => setDeployEnv(e)}
                        className={cn(
                          "py-1.5 rounded-md border text-xs font-mono uppercase transition-all",
                          deployEnv === e
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:bg-muted text-muted-foreground"
                        )}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeployOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    className="bg-gradient-primary text-primary-foreground"
                    disabled={isDeploying}
                  >
                    {isDeploying ? "Deploying..." : "Launch"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </>
      }
    >
      {/* metric strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Uptime (30d)"
          value="99.97%"
          delta={0.02}
          icon={ShieldCheck}
          sub="SLO target 99.9%"
        />
        <MetricCard
          label="Active services"
          value="14"
          delta={7.7}
          icon={Cpu}
          sub="2 degraded · 1 down"
        />
        <MetricCard
          label="Requests / sec"
          value={liveMetric ? `${(liveMetric.rps / 1000).toFixed(1)}k` : "—"}
          delta={3.2}
          icon={Activity}
          sub="live · ws stream"
        />
        <MetricCard
          label="p95 latency"
          value={liveMetric ? `${liveMetric.latency}ms` : "—"}
          delta={-4.1}
          deltaGood="down"
          icon={Clock}
          sub="api-core · us-east-1"
        />
      </div>

      {/* main grid */}
      <div className="grid grid-cols-12 gap-4 mt-4">
        {/* Requests chart */}
        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-8">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold">Request volume</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Edge gateway · last{" "}
                {timeRange === "15m"
                  ? "15 minutes"
                  : timeRange === "1h"
                    ? "60 minutes"
                    : timeRange === "6h"
                      ? "6 hours"
                      : timeRange === "24h"
                        ? "24 hours"
                        : "7 days"}
              </p>
            </div>
            <div className="flex gap-1 text-[10px] font-mono">
              {(["15m", "1h", "6h", "24h", "7d"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setTimeRange(r)}
                  className={cn(
                    "px-2 py-1 rounded border transition-all uppercase",
                    timeRange === r
                      ? "border-primary/30 bg-primary/10 text-primary font-semibold"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="h-56">
            {hasRequestVolumeTelemetry ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={requests} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="t"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    interval={xAxisInterval}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip {...chartTooltip} />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fill="url(#rg)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-6 border border-dashed border-border rounded-md bg-muted/10">
                <Activity className="w-8 h-8 text-muted-foreground/60 mb-2" />
                <p className="text-sm font-medium">No request volume telemetry</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                  "edge-gateway" is not in your selected services filter. Select "edge-gateway" or
                  clear the filter to see request volume.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 h-8 text-xs font-mono"
                  onClick={() => setSelectedServices([])}
                >
                  Clear services filter
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Connected AI agents (MCP) */}
        <div className="col-span-12 lg:col-span-8">
          <AgentActivityPanel />
        </div>

        {/* Incidents */}
        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold">Active incidents</h3>
            <Badge variant="outline" className="text-xs">
              {visibleIncidents.filter((i) => i.status !== "resolved").length} open
            </Badge>
          </div>
          <div className="space-y-3">
            {visibleIncidents.length > 0 ? (
              visibleIncidents.map((inc) => (
                <div
                  key={inc.id}
                  id={`incident-${inc.id}`}
                  className="border border-border rounded-md p-3 hover:bg-muted/30 transition-colors cursor-pointer transition-all duration-300"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <AlertTriangle
                          className={cn(
                            "w-3 h-3 shrink-0",
                            inc.severity === "sev1"
                              ? "text-destructive"
                              : inc.severity === "sev2"
                                ? "text-warning"
                                : "text-muted-foreground"
                          )}
                        />
                        <span className="text-[10px] font-mono uppercase text-muted-foreground">
                          {inc.severity}
                        </span>
                      </div>
                      <p className="text-sm mt-1 truncate">{inc.title}</p>
                      <div className="flex items-center gap-2 mt-1.5 text-[10px] text-muted-foreground font-mono">
                        <span>{inc.service}</span>
                        <span>·</span>
                        <span>
                          {Math.max(
                            0,
                            Math.round((Date.now() - new Date(inc.at).getTime()) / 60000)
                          )}
                          m ago
                        </span>
                      </div>
                    </div>
                    <Badge
                      variant={
                        inc.status === "open"
                          ? "destructive"
                          : inc.status === "ack"
                            ? "outline"
                            : "secondary"
                      }
                      className="text-[9px] uppercase"
                    >
                      {inc.status}
                    </Badge>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center border border-dashed border-border rounded-md bg-muted/5">
                <AlertTriangle className="w-6 h-6 text-muted-foreground/50 mb-2" />
                <p className="text-xs font-medium">No active incidents</p>
                <p className="text-[10px] text-muted-foreground mt-1 max-w-[180px]">
                  {incidents.length === 0
                    ? "Everything is running smoothly!"
                    : "No incidents match your selected filters."}
                </p>
                {selectedServices.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2.5 h-7 text-[9px] font-mono"
                    onClick={() => setSelectedServices([])}
                  >
                    Clear filter
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Latency */}
        <div className="card-surface rounded-lg p-5 col-span-12 md:col-span-6 lg:col-span-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold">p95 Latency</h3>
              <p className="text-xs text-muted-foreground mt-0.5">api-core</p>
            </div>
            <span className="font-mono text-xs text-primary">live</span>
          </div>
          <div className="h-40">
            {hasLatencyTelemetry ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={latencyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="t"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={9}
                    tickLine={false}
                    axisLine={false}
                    interval={xAxisInterval}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={9}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip {...chartTooltip} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="hsl(var(--accent))"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-4 border border-dashed border-border rounded-md bg-muted/10">
                <Clock className="w-7 h-7 text-muted-foreground/60 mb-2" />
                <p className="text-xs font-medium">No latency telemetry</p>
                <p className="text-[11px] text-muted-foreground mt-1 max-w-[200px]">
                  "api-core" is not in your selected services.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2.5 h-7 text-[10px] font-mono"
                  onClick={() => setSelectedServices([])}
                >
                  Clear filter
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Resources */}
        <div className="card-surface rounded-lg p-5 col-span-12 md:col-span-6 lg:col-span-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold">Resource utilization</h3>
            <div className="flex items-center gap-3 text-[10px] font-mono text-muted-foreground">
              <Legend dot="primary" label="CPU" />
              <Legend dot="accent" label="MEM" />
              <Legend dot="warning" label="NET" />
            </div>
          </div>
          <div className="h-40">
            {hasResourcesTelemetry ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={resourcesData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="t"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={9}
                    tickLine={false}
                    axisLine={false}
                    interval={xAxisInterval}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={9}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip {...chartTooltip} />
                  <Area
                    type="monotone"
                    dataKey="cpu"
                    stackId="1"
                    stroke="hsl(var(--primary))"
                    fill="hsl(var(--primary) / 0.2)"
                    strokeWidth={1.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="mem"
                    stackId="1"
                    stroke="hsl(var(--accent))"
                    fill="hsl(var(--accent) / 0.2)"
                    strokeWidth={1.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="net"
                    stackId="1"
                    stroke="hsl(var(--warning))"
                    fill="hsl(var(--warning) / 0.2)"
                    strokeWidth={1.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-4 border border-dashed border-border rounded-md bg-muted/10">
                <Cpu className="w-7 h-7 text-muted-foreground/60 mb-2" />
                <p className="text-xs font-medium">No resource telemetry</p>
                <p className="text-[11px] text-muted-foreground mt-1 max-w-[200px]">
                  No active services match your current filters.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2.5 h-7 text-[10px] font-mono"
                  onClick={() => {
                    setSelectedServices([]);
                    setSelectedEnvs([]);
                  }}
                >
                  Reset filters
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Error trend */}
        <div className="card-surface rounded-lg p-5 col-span-12 md:col-span-12 lg:col-span-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold">Errors (14d)</h3>
              <p className="text-xs text-muted-foreground mt-0.5">All services</p>
            </div>
            <Zap className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="h-40">
            {hasErrorsTelemetry ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={errorBars} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="d"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={9}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={9}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip {...chartTooltip} />
                  <Bar
                    dataKey="errors"
                    fill="hsl(var(--destructive) / 0.7)"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-4 border border-dashed border-border rounded-md bg-muted/10">
                <Zap className="w-7 h-7 text-muted-foreground/60 mb-2" />
                <p className="text-xs font-medium">No error telemetry</p>
                <p className="text-[11px] text-muted-foreground mt-1 max-w-[200px]">
                  No services match your active filters.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2.5 h-7 text-[10px] font-mono"
                  onClick={() => setSelectedServices([])}
                >
                  Reset filters
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Services table */}
        <div className="card-surface rounded-lg col-span-12 lg:col-span-7 overflow-hidden">
          <div className="p-5 pb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold">Services</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {visibleServices.length} components · click to inspect
              </p>
            </div>
            <Button variant="ghost" size="sm" className="text-xs">
              View all
            </Button>
          </div>
          {visibleServices.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] uppercase tracking-wider text-muted-foreground border-y border-border">
                  <tr>
                    <th className="text-left font-medium px-5 py-2">Service</th>
                    <th className="text-left font-medium px-3 py-2">Status</th>
                    <th className="text-right font-medium px-3 py-2">Uptime</th>
                    <th className="text-right font-medium px-3 py-2">Latency</th>
                    <th className="text-right font-medium px-5 py-2">Errors</th>
                  </tr>
                </thead>
                <tbody className="font-mono text-xs">
                  {visibleServices.map((s) => (
                    <tr
                      key={s.id}
                      className="border-b border-border/50 hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-foreground">{s.name}</span>
                          <Badge variant="outline" className="text-[9px] uppercase">
                            {s.kind}
                          </Badge>
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">{s.region}</div>
                      </td>
                      <td className="px-3 py-3">
                        <StatusDot status={s.status} />
                      </td>
                      <td className="px-3 py-3 text-right">{s.uptime.toFixed(2)}%</td>
                      <td className="px-3 py-3 text-right">{s.latency}ms</td>
                      <td
                        className={cn(
                          "px-5 py-3 text-right",
                          s.errorRate > 1 && "text-destructive",
                          s.errorRate > 0 && s.errorRate <= 1 && "text-warning"
                        )}
                      >
                        {s.errorRate.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-border rounded-md bg-muted/5 m-4">
              <Cpu className="w-8 h-8 text-muted-foreground/50 mb-2" />
              <p className="text-xs font-medium">No matching services</p>
              <p className="text-[10px] text-muted-foreground mt-1 max-w-[220px]">
                No services match your service selection filters.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3 h-8 text-[10px] font-mono"
                onClick={() => setSelectedServices([])}
              >
                Reset services filter
              </Button>
            </div>
          )}
        </div>

        {/* Live event feed */}
        <div className="card-surface rounded-lg col-span-12 lg:col-span-5 flex flex-col overflow-hidden max-h-[520px]">
          <div className="p-5 pb-3 flex items-center justify-between border-b border-border">
            <div>
              <h3 className="font-display font-semibold">Live event stream</h3>
              <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                ws · /events/firehose
              </p>
            </div>
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] font-mono",
                !paused && wsState === "open" && "border-primary/40 text-primary"
              )}
            >
              {!paused && wsState === "open" && (
                <span className="pulse-dot inline-block w-1.5 h-1.5 rounded-full bg-primary text-primary mr-1.5" />
              )}
              {paused ? "PAUSED" : wsState === "open" ? "STREAMING" : wsState.toUpperCase()}
            </Badge>
          </div>
          {visibleLogs.length > 0 ? (
            <div className="flex-1 overflow-auto font-mono text-[11px] divide-y divide-border/40">
              {visibleLogs.map((l) => (
                <div
                  key={l.id}
                  className="px-5 py-2 hover:bg-muted/30 transition-colors flex items-start gap-3 animate-in-up"
                >
                  <span className="text-muted-foreground/60 shrink-0">
                    {new Date(l.at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </span>
                  <span
                    className={cn(
                      "uppercase font-semibold w-10 shrink-0",
                      l.level === "error" && "text-destructive",
                      l.level === "warn" && "text-warning",
                      l.level === "info" && "text-info",
                      l.level === "debug" && "text-muted-foreground"
                    )}
                  >
                    {l.level}
                  </span>
                  <span className="text-muted-foreground shrink-0">{l.service}</span>
                  <span className="text-foreground/90 truncate">{l.message}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center border border-dashed border-border rounded-md bg-muted/5 m-4">
              <Activity className="w-7 h-7 text-muted-foreground/50 mb-2" />
              <p className="text-xs font-medium">No logs streamed</p>
              <p className="text-[10px] text-muted-foreground mt-1 max-w-[220px]">
                {logs.length === 0
                  ? "Waiting for WebSocket events..."
                  : "No logs match your selected service filter."}
              </p>
              {selectedServices.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 h-7 text-[10px] font-mono"
                  onClick={() => setSelectedServices([])}
                >
                  Clear filter
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Recent deploys */}
        <div className="card-surface rounded-lg col-span-12 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold flex items-center gap-2">
                <GitCommit className="w-4 h-4 text-primary" /> Recent deployments
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">Across all environments</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs font-mono"
              onClick={() => {
                setSelectedPipelineDeployId(deploys[0]?.id || null);
                setPipelineOpen(true);
              }}
            >
              View pipeline
            </Button>
          </div>
          {visibleDeploys.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {visibleDeploys.slice(0, 4).map((d) => (
                <div
                  key={d.id}
                  className="border border-border rounded-md p-3 hover:border-primary/40 cursor-pointer transition-colors"
                  onClick={() => {
                    setSelectedPipelineDeployId(d.id);
                    setPipelineOpen(true);
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">{d.service}</span>
                    <Badge
                      variant={
                        d.status === "failed"
                          ? "destructive"
                          : d.status === "running"
                            ? "outline"
                            : "secondary"
                      }
                      className="text-[9px] uppercase"
                    >
                      {d.status}
                    </Badge>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground">
                    <code className="text-primary">{d.sha}</code>
                    <span>·</span>
                    <span>{d.env}</span>
                    <span>·</span>
                    <span>{d.author}</span>
                  </div>
                  <div className="mt-1 text-[10px] text-muted-foreground font-mono">
                    {Math.max(0, Math.round((Date.now() - new Date(d.at).getTime()) / 60000))}m ago
                    · {d.duration}s
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center border border-dashed border-border rounded-md bg-muted/5">
              <GitCommit className="w-6 h-6 text-muted-foreground/50 mb-2" />
              <p className="text-xs font-medium">No recent deployments</p>
              <p className="text-[10px] text-muted-foreground mt-1 max-w-[240px]">
                {deploys.length === 0
                  ? "No deployments have been recorded yet."
                  : "No deployments match your selected service/environment filters."}
              </p>
              {(selectedServices.length > 0 || selectedEnvs.length > 0) && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 h-7 text-[9px] font-mono"
                  onClick={() => {
                    setSelectedServices([]);
                    setSelectedEnvs([]);
                  }}
                >
                  Clear filters
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Pipeline Visualizer Dialog */}
      <Dialog open={pipelineOpen} onOpenChange={setPipelineOpen}>
        <DialogContent className="border-border bg-card/95 backdrop-blur-md max-w-2xl">
          {(() => {
            const selectedDeploy =
              deploys.find((d) => d.id === selectedPipelineDeployId) || deploys[0];
            if (!selectedDeploy) {
              return (
                <div className="text-center py-8 font-mono text-xs text-muted-foreground">
                  No active deployments found. Launch a deployment first.
                </div>
              );
            }

            let buildState: "pending" | "running" | "success" | "failed" = "pending";
            let testState: "pending" | "running" | "success" | "failed" = "pending";
            let deployState: "pending" | "running" | "success" | "failed" = "pending";

            const elapsedMs = Date.now() - new Date(selectedDeploy.at).getTime();
            const elapsedSec = Math.max(0, Math.round(elapsedMs / 1000));

            if (selectedDeploy.status === "running") {
              if (elapsedSec < 2) {
                buildState = "running";
              } else if (elapsedSec < 4) {
                buildState = "success";
                testState = "running";
              } else {
                buildState = "success";
                testState = "success";
                deployState = "running";
              }
            } else if (selectedDeploy.status === "success") {
              buildState = "success";
              testState = "success";
              deployState = "success";
            } else if (selectedDeploy.status === "failed") {
              // Deterministically decide if the build step or test step failed
              const isBuildFailure = selectedDeploy.duration % 2 === 0;
              if (isBuildFailure) {
                buildState = "failed";
                testState = "pending";
                deployState = "failed";
              } else {
                buildState = "success";
                testState = "failed";
                deployState = "failed";
              }
            }

            const pLogs = getPipelineLogs(selectedDeploy);

            return (
              <>
                <DialogHeader>
                  <div className="flex items-center justify-between gap-4 mr-6">
                    <DialogTitle className="font-display text-lg flex items-center gap-2">
                      <GitCommit className="w-5 h-5 text-primary" />
                      Pipeline: {selectedDeploy.service}
                    </DialogTitle>
                    <Badge
                      variant={
                        selectedDeploy.status === "failed"
                          ? "destructive"
                          : selectedDeploy.status === "running"
                            ? "outline"
                            : "secondary"
                      }
                      className="uppercase text-[9px] font-mono"
                    >
                      {selectedDeploy.status}
                    </Badge>
                  </div>
                  <DialogDescription className="text-xs font-mono">
                    SHA: <span className="text-primary">{selectedDeploy.sha}</span> · Env:{" "}
                    <span className="text-foreground">{selectedDeploy.env}</span> · Triggered by:{" "}
                    <span className="text-foreground">{selectedDeploy.author}</span>
                  </DialogDescription>
                </DialogHeader>

                <div className="grid md:grid-cols-5 gap-6 mt-4">
                  {/* Visual timeline */}
                  <div className="md:col-span-2 space-y-5 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[2px] before:bg-border/60">
                    {/* Stage 1: Checkout */}
                    <div className="flex items-start gap-3 relative z-10">
                      <div className="w-6 h-6 rounded-full bg-primary/20 border border-primary text-primary flex items-center justify-center text-[10px] font-bold shrink-0">
                        ✓
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-foreground/90">
                          Source & Checkout
                        </p>
                        <p className="text-[10px] text-muted-foreground font-mono">
                          Git checkout successful
                        </p>
                      </div>
                    </div>

                    {/* Stage 2: Docker Build */}
                    <div className="flex items-start gap-3 relative z-10">
                      <div
                        className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border shrink-0 transition-colors duration-300",
                          buildState === "success" && "bg-primary/20 border-primary text-primary",
                          buildState === "running" &&
                            "bg-warning/20 border-warning text-warning animate-pulse",
                          buildState === "failed" &&
                            "bg-destructive/20 border-destructive text-destructive",
                          buildState === "pending" && "bg-muted border-border text-muted-foreground"
                        )}
                      >
                        {buildState === "success"
                          ? "✓"
                          : buildState === "running"
                            ? "●"
                            : buildState === "failed"
                              ? "✗"
                              : "2"}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-foreground/90">
                          Docker Container Build
                        </p>
                        <p className="text-[10px] text-muted-foreground font-mono">
                          {buildState === "success"
                            ? "Image compiled & pushed"
                            : buildState === "running"
                              ? "Compiling image..."
                              : buildState === "failed"
                                ? "Compilation failed"
                                : "Pending build"}
                        </p>
                      </div>
                    </div>

                    {/* Stage 3: Integration Tests */}
                    <div className="flex items-start gap-3 relative z-10">
                      <div
                        className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border shrink-0 transition-colors duration-300",
                          testState === "success" && "bg-primary/20 border-primary text-primary",
                          testState === "running" &&
                            "bg-warning/20 border-warning text-warning animate-pulse",
                          testState === "failed" &&
                            "bg-destructive/20 border-destructive text-destructive",
                          testState === "pending" && "bg-muted border-border text-muted-foreground"
                        )}
                      >
                        {testState === "success"
                          ? "✓"
                          : testState === "running"
                            ? "●"
                            : testState === "failed"
                              ? "✗"
                              : "3"}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-foreground/90">
                          Integration Testing
                        </p>
                        <p className="text-[10px] text-muted-foreground font-mono">
                          {testState === "success"
                            ? "All test suites passed"
                            : testState === "running"
                              ? "Running vitest suites..."
                              : testState === "failed"
                                ? "Failed auth controllers"
                                : "Pending test run"}
                        </p>
                      </div>
                    </div>

                    {/* Stage 4: Rollout Deploy */}
                    <div className="flex items-start gap-3 relative z-10">
                      <div
                        className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border shrink-0 transition-colors duration-300",
                          deployState === "success" && "bg-primary/20 border-primary text-primary",
                          deployState === "running" &&
                            "bg-warning/20 border-warning text-warning animate-pulse",
                          deployState === "failed" &&
                            "bg-destructive/20 border-destructive text-destructive",
                          deployState === "pending" &&
                            "bg-muted border-border text-muted-foreground"
                        )}
                      >
                        {deployState === "success"
                          ? "✓"
                          : deployState === "running"
                            ? "●"
                            : deployState === "failed"
                              ? "✗"
                              : "4"}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-foreground/90">Rollout Release</p>
                        <p className="text-[10px] text-muted-foreground font-mono">
                          {deployState === "success"
                            ? `Rollout complete to ${selectedDeploy.env}`
                            : deployState === "running"
                              ? `Promoting to ${selectedDeploy.env}...`
                              : deployState === "failed"
                                ? "Release aborted"
                                : "Pending deployment"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Terminal console */}
                  <div className="md:col-span-3 bg-black/90 rounded-md border border-border p-3 font-mono text-[10px] text-slate-300 h-64 overflow-y-auto flex flex-col gap-1 shadow-inner select-text">
                    <div className="text-[9px] text-muted-foreground border-b border-border/40 pb-1 mb-1.5 flex justify-between uppercase">
                      <span>Console output</span>
                      <span>{selectedDeploy.status}</span>
                    </div>
                    {pLogs.map((logLine, idx) => {
                      let lineClass = "text-slate-300";
                      if (logLine.includes("[STAGE:") || logLine.includes("[SYSTEM]")) {
                        lineClass = "text-primary/95 font-semibold";
                      } else if (
                        logLine.includes("Error:") ||
                        logLine.includes("FAIL") ||
                        logLine.includes("failed")
                      ) {
                        lineClass = "text-destructive font-semibold";
                      } else if (
                        logLine.includes("PASS") ||
                        logLine.includes("passed") ||
                        logLine.includes("successfully!")
                      ) {
                        lineClass = "text-emerald-400 font-semibold";
                      } else if (
                        logLine.includes("[BUILD]") ||
                        logLine.includes("[TEST]") ||
                        logLine.includes("[DEPLOY]")
                      ) {
                        lineClass = "text-slate-400";
                      }
                      return (
                        <div key={idx} className={cn("leading-tight shrink-0", lineClass)}>
                          {logLine}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

function getPipelineLogs(deploy: TelemetryDeploy) {
  const logs = [];
  logs.push(`[SYSTEM] Initializing pipeline run for ${deploy.service}...`);
  logs.push(`[SYSTEM] Cloning repository state for commit ${deploy.sha}...`);
  logs.push(`[SYSTEM] Triggered by author: ${deploy.author}`);
  logs.push(`[STAGE: SOURCE] Git checkout successful. Branch: main.`);

  const elapsedMs = Date.now() - new Date(deploy.at).getTime();
  const elapsedSec = Math.max(0, Math.round(elapsedMs / 1000));

  const isBuildFailure = deploy.status === "failed" && deploy.duration % 2 === 0;

  if (deploy.status === "running") {
    if (elapsedSec < 2) {
      logs.push(`[STAGE: BUILD] Starting docker image compilation...`);
      logs.push(`[BUILD] npm install --frozen-lockfile`);
      logs.push(`[BUILD] > vite build`);
      logs.push(`[BUILD] transforming modules (45%)...`);
    } else if (elapsedSec < 4) {
      logs.push(`[STAGE: BUILD] Starting docker image compilation...`);
      logs.push(`[BUILD] npm install --frozen-lockfile`);
      logs.push(`[BUILD] > vite build`);
      logs.push(`[BUILD] built in 1.48s.`);
      logs.push(`[STAGE: BUILD] Docker image pushed successfully to ECR.`);
      logs.push(`[STAGE: TEST] Running test suites (vitest)...`);
      logs.push(`[TEST] PASS  src/pages/__tests__/Dashboard.test.tsx`);
      logs.push(`[TEST] PASS  src/components/__tests__/Layout.test.tsx`);
      logs.push(`[TEST] Running regression checklist...`);
    } else {
      logs.push(`[STAGE: BUILD] Starting docker image compilation...`);
      logs.push(`[BUILD] npm install --frozen-lockfile`);
      logs.push(`[BUILD] > vite build`);
      logs.push(`[BUILD] built in 1.48s.`);
      logs.push(`[STAGE: BUILD] Docker image pushed successfully to ECR.`);
      logs.push(`[STAGE: TEST] Running test suites (vitest)...`);
      logs.push(`[TEST] PASS  src/pages/__tests__/Dashboard.test.tsx`);
      logs.push(`[TEST] PASS  src/components/__tests__/Layout.test.tsx`);
      logs.push(`[TEST] All 42 unit tests passed successfully.`);
      logs.push(`[STAGE: DEPLOY] Promoting container rollout to staging/production clusters...`);
      logs.push(`[DEPLOY] K8s rolling update initiated. Replicas: 3.`);
    }
  } else if (deploy.status === "success") {
    logs.push(`[STAGE: BUILD] Starting docker image compilation...`);
    logs.push(`[BUILD] npm install --frozen-lockfile`);
    logs.push(`[BUILD] > vite build`);
    logs.push(`[BUILD] built in 1.48s.`);
    logs.push(`[STAGE: BUILD] Docker image pushed successfully to ECR.`);
    logs.push(`[STAGE: TEST] Running test suites (vitest)...`);
    logs.push(`[TEST] PASS  src/pages/__tests__/Dashboard.test.tsx`);
    logs.push(`[TEST] PASS  src/components/__tests__/Layout.test.tsx`);
    logs.push(`[TEST] All 42 unit tests passed successfully.`);
    logs.push(`[STAGE: DEPLOY] Promoting container rollout to staging/production clusters...`);
    logs.push(`[DEPLOY] K8s rolling update initiated. Replicas: 3.`);
    logs.push(`[DEPLOY] Health check passed for pod opsmind-${deploy.service}-7f6d.`);
    logs.push(`[DEPLOY] Rollout completed successfully in ${deploy.duration}s!`);
  } else if (deploy.status === "failed") {
    if (isBuildFailure) {
      logs.push(`[STAGE: BUILD] Starting docker image compilation...`);
      logs.push(`[BUILD] npm install --frozen-lockfile`);
      logs.push(`[BUILD] > vite build`);
      logs.push(`[BUILD] Error: Command failed with exit code 1: tsc`);
      logs.push(
        `[BUILD] src/pages/Dashboard.tsx:554:13 - error TS2367: This comparison appears to be unintentional.`
      );
      logs.push(`[STAGE: BUILD] Docker image compilation failed. Aborting pipeline.`);
      logs.push(`[STAGE: DEPLOY] Release aborted.`);
    } else {
      logs.push(`[STAGE: BUILD] Starting docker image compilation...`);
      logs.push(`[BUILD] npm install --frozen-lockfile`);
      logs.push(`[BUILD] > vite build`);
      logs.push(`[BUILD] built in 1.48s.`);
      logs.push(`[STAGE: BUILD] Docker image pushed successfully to ECR.`);
      logs.push(`[STAGE: TEST] Running test suites (vitest)...`);
      logs.push(`[TEST] FAIL  src/pages/__tests__/Dashboard.test.tsx`);
      logs.push(`[TEST]   • Dashboard > new-deploy > should require credentials`);
      logs.push(`[TEST]   Error: expected 200, got 500 server error.`);
      logs.push(`[STAGE: TEST] Test run failed. Aborting pipeline rollout.`);
      logs.push(`[STAGE: DEPLOY] Rollback initiated. Deploy aborted.`);
    }
  }

  return logs;
}

function Legend({ dot, label }: { dot: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: `hsl(var(--${dot}))` }} />
      {label}
    </span>
  );
}
