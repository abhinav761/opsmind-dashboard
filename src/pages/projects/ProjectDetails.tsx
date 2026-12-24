import { useState, useEffect, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getStoredProjects, saveSingleProject, Project } from "@/lib/mock";
import {
  ArrowLeft,
  Cpu,
  Globe,
  TrendingUp,
  Laptop,
  FolderKanban,
  Play,
  Pause,
  Terminal,
  ShieldCheck,
  RefreshCw,
  Layers,
  Server,
  Activity,
  AlertCircle,
  HardDrive,
  User,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ServiceInstance {
  name: string;
  type: string;
  status: "healthy" | "degraded" | "incident";
  cpu: number;
  memory: string;
}

function getProjectIcon(slug: string) {
  switch (slug) {
    case "opsmind-core":
      return <Cpu className="w-5 h-5 text-primary" />;
    case "edge":
      return <Globe className="w-5 h-5 text-primary" />;
    case "insights":
      return <TrendingUp className="w-5 h-5 text-primary" />;
    case "web":
      return <Laptop className="w-5 h-5 text-primary" />;
    default:
      return <FolderKanban className="w-5 h-5 text-primary" />;
  }
}

function getProjectServices(slug: string): ServiceInstance[] {
  switch (slug) {
    case "opsmind-core":
      return [
        {
          name: "api-gateway",
          type: "Gateway",
          status: "healthy",
          cpu: 14,
          memory: "256 MB",
        },
        {
          name: "ingest-agent",
          type: "Ingestor",
          status: "healthy",
          cpu: 38,
          memory: "512 MB",
        },
        {
          name: "postgres-primary",
          type: "Database",
          status: "healthy",
          cpu: 8,
          memory: "1.2 GB",
        },
      ];
    case "edge":
      return [
        {
          name: "cdn-router",
          type: "Router",
          status: "healthy",
          cpu: 8,
          memory: "128 MB",
        },
        {
          name: "ssl-terminator",
          type: "Security",
          status: "healthy",
          cpu: 12,
          memory: "192 MB",
        },
        {
          name: "dns-balancer",
          type: "Network",
          status: "healthy",
          cpu: 2,
          memory: "64 MB",
        },
      ];
    case "insights":
      return [
        {
          name: "stream-processor",
          type: "Processor",
          status: "degraded",
          cpu: 84,
          memory: "2.4 GB",
        },
        {
          name: "kafka-broker",
          type: "Queue",
          status: "healthy",
          cpu: 45,
          memory: "4.0 GB",
        },
        {
          name: "clickhouse-store",
          type: "Database",
          status: "healthy",
          cpu: 12,
          memory: "8.2 GB",
        },
      ];
    case "web":
      return [
        {
          name: "frontend-web",
          type: "Web",
          status: "healthy",
          cpu: 5,
          memory: "96 MB",
        },
        {
          name: "auth-handler",
          type: "Identity",
          status: "incident",
          cpu: 98,
          memory: "512 MB",
        },
        {
          name: "session-cache",
          type: "Cache",
          status: "healthy",
          cpu: 15,
          memory: "256 MB",
        },
      ];
    default:
      return [
        {
          name: "web-server",
          type: "Web",
          status: "healthy",
          cpu: 10,
          memory: "128 MB",
        },
        {
          name: "db-replica",
          type: "Database",
          status: "healthy",
          cpu: 5,
          memory: "256 MB",
        },
      ];
  }
}

function getLogTemplates(slug: string): string[] {
  switch (slug) {
    case "opsmind-core":
      return [
        "GET /api/v1/health - 200 OK (2.1ms)",
        "POST /api/v1/metrics/push - 202 Accepted (4.3ms)",
        "Postgres primary: active connections 14/100",
        "ingest-agent: parsed 450 metrics/sec",
        "Garbage collection executed. Reclaimed memory: 54MB",
        "ALERT: Network ingress spike noticed (+15% deviation)",
        "GET /users/session - 200 OK (0.8ms)",
      ];
    case "edge":
      return [
        "cdn-router: Routing request from user-ip 192.168.1.1 to us-east-1",
        "ssl-terminator: TLS handshake succeeded in 12ms",
        "dns-balancer: health-check for backend success",
        "cdn-router: GET /static/bundle.js - 304 Not Modified",
        "ssl-terminator: SSL certificate checked - valid for 84 days",
      ];
    case "insights":
      return [
        "stream-processor: processing window aggregated (240 events)",
        "kafka-broker: Partition offset commit acknowledged on group 'insights-ingest'",
        "clickhouse-store: query executed on 'telemetry' - returned 12 rows (4.2ms)",
        "ALERT: stream-processor partition lag warning (+150 events)",
        "stream-processor: memory utilization warning (84% allocated)",
      ];
    case "web":
      return [
        "frontend-web: GET /dashboard - 200 OK",
        "auth-handler: verified JWT session for user user_0182",
        "session-cache: redis cache hit for user_0182",
        "ALERT: auth-handler: Stripe webhook failure (500 Internal Server Error)",
        "auth-handler: retrying Stripe webhook connection...",
      ];
    default:
      return [
        "web-server: GET / - 200 OK (1.5ms)",
        "db-replica: replication lag 0.1s",
        "web-server: health check OK",
      ];
  }
}

function TerminalLogs({ projectSlug }: { projectSlug: string }) {
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    const initialLogs = [
      `[${new Date().toISOString().split("T")[1].slice(0, 8)}] INFO: Connection to cluster pipeline successfully established.`,
      `[${new Date().toISOString().split("T")[1].slice(0, 8)}] DEBUG: Verified project namespace token matching ${projectSlug}`,
      `[${new Date().toISOString().split("T")[1].slice(0, 8)}] INFO: Monitoring health status of all child container units...`,
      `[${new Date().toISOString().split("T")[1].slice(0, 8)}] INFO: Listening for websocket telemetry events on port :443...`,
    ];
    setLogs(initialLogs);

    const logTemplates = getLogTemplates(projectSlug);

    const timer = setInterval(() => {
      const now = new Date();
      const timeStr = now.toTimeString().split(" ")[0];
      const randLog =
        logTemplates[Math.floor(Math.random() * logTemplates.length)];
      setLogs((prev) => [...prev.slice(-40), `[${timeStr}] ${randLog}`]);
    }, 2500);

    return () => clearInterval(timer);
  }, [projectSlug]);

  return (
    <div className="bg-zinc-950 rounded-lg border border-border/40 p-4 font-mono text-[11px] leading-relaxed text-zinc-300 h-64 overflow-y-auto flex flex-col shadow-inner select-text">
      <div className="flex items-center justify-between text-zinc-500 pb-2 mb-2 border-b border-zinc-800 text-[10px]">
        <div className="flex items-center gap-1.5">
          <Terminal className="w-3.5 h-3.5" />
          <span>LIVE CONSOLE STREAM ({projectSlug})</span>
        </div>
        <span className="pulse-dot w-2 h-2 rounded-full bg-emerald-500" />
      </div>
      <div className="flex-1 flex flex-col justify-end">
        {logs.map((log, i) => {
          let color = "text-zinc-300";
          if (log.includes("200 OK") || log.includes("Accepted"))
            color = "text-emerald-400";
          if (
            log.includes("ALERT") ||
            log.includes("deviation") ||
            log.includes("warning") ||
            log.includes("lag")
          )
            color = "text-amber-400";
          if (
            log.includes("CRITICAL") ||
            log.includes("Error") ||
            log.includes("500") ||
            log.includes("failure")
          )
            color = "text-red-400";

          return (
            <div key={i} className={cn("py-0.5", color)}>
              <span className="text-zinc-600 select-none mr-2 font-bold">
                $
              </span>
              {log}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ProjectDetails() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "overview" | "metrics" | "services" | "logs"
  >("overview");

  // Load project
  useEffect(() => {
    const list = getStoredProjects();
    const found = list.find((p) => p.slug === slug);
    if (found) {
      setProject(found);
    }
    setLoading(false);
  }, [slug]);

  // Synchronize status/telemetry changes back to localStorage
  useEffect(() => {
    if (project) {
      saveSingleProject(project);
    }
  }, [project]);

  // Simulate telemetry fluctuations
  useEffect(() => {
    if (!project) return;
    const timer = setInterval(() => {
      setProject((prev) => {
        if (!prev) return null;
        const deltaHealth =
          Math.random() > 0.8 ? (Math.random() > 0.5 ? 1 : -1) : 0;
        const newHealth = Math.min(
          100,
          Math.max(70, prev.health + deltaHealth),
        );
        const newLatency = [
          ...prev.sparklines.latency.slice(1),
          Math.round(
            prev.sparklines.latency[prev.sparklines.latency.length - 1] +
              (Math.random() - 0.5) * 8,
          ),
        ];
        const newTraffic = [
          ...prev.sparklines.traffic.slice(1),
          Math.round(
            prev.sparklines.traffic[prev.sparklines.traffic.length - 1] +
              (Math.random() - 0.5) * 50,
          ),
        ];
        return {
          ...prev,
          health: newHealth,
          sparklines: {
            ...prev.sparklines,
            latency: newLatency,
            traffic: newTraffic,
          },
        };
      });
    }, 4000);
    return () => clearInterval(timer);
  }, [project]);

  // Generated telemetry history for details chart
  const detailsChartData = useMemo(() => {
    if (!project) return [];

    // Create seed/factors from project metrics to make the chart data unique
    const healthFactor = (100 - project.health) / 100;
    const servicesCount = project.services;

    // Different base values depending on the project type/slug
    let baseCpu = 20 + healthFactor * 50 + servicesCount * 2;
    let baseMemory = 50 + servicesCount * 5;
    let baseIngress = 120;

    if (project.slug === "edge") {
      baseCpu = 15 + healthFactor * 30;
      baseMemory = 30 + servicesCount * 3;
      baseIngress = 1200;
    } else if (project.slug === "insights") {
      baseCpu = 45 + healthFactor * 80;
      baseMemory = 65 + servicesCount * 8;
      baseIngress = 450;
    } else if (project.slug === "web") {
      baseCpu = 25 + healthFactor * 60;
      baseMemory = 40 + servicesCount * 4;
      baseIngress = 200;
    } else if (project.slug === "opsmind-core") {
      baseCpu = 35 + healthFactor * 40;
      baseMemory = 55 + servicesCount * 6;
      baseIngress = 600;
    }

    return Array.from({ length: 15 }).map((_, i) => {
      const sinVal = Math.sin(i / 2 + servicesCount);
      const cosVal = Math.cos(i / 3 - healthFactor);

      return {
        name: `${(14 - i) * 2}m ago`,
        cpu: Math.round(baseCpu + sinVal * 12 + Math.random() * 6),
        memory: Math.round(baseMemory + cosVal * 4 + Math.random() * 2),
        ingress: Math.round(
          baseIngress +
            sinVal * (baseIngress * 0.1) +
            Math.random() * (baseIngress * 0.05),
        ),
      };
    });
  }, [project?.id, project?.slug]);

  // Generated deployment history specific to this project's services
  const recentDeploys = useMemo(() => {
    if (!project) return [];
    const servicesList = getProjectServices(project.slug);
    const seed = project.slug
      .split("")
      .reduce((acc, char) => acc + char.charCodeAt(0), 0);

    return [
      {
        id: `build-${seed}-1`,
        buildNumber: seed + 4829,
        service: servicesList[0]?.name || "service-a",
        status: project.status === "incident" ? "failed" : "success",
        message:
          project.status === "incident"
            ? "Stripe webhook failure"
            : "deploy succeeded",
        time: "12m ago",
      },
      {
        id: `build-${seed}-2`,
        buildNumber: seed + 4828,
        service: servicesList[1]?.name || servicesList[0]?.name || "service-b",
        status: "success",
        message: "deploy succeeded",
        time: "4h ago",
      },
      {
        id: `build-${seed}-3`,
        buildNumber: seed + 4827,
        service: servicesList[2]?.name || servicesList[0]?.name || "service-c",
        status: "success",
        message: "deploy succeeded",
        time: "1d ago",
      },
    ];
  }, [project]);

  const handleToggleMaintenance = () => {
    if (!project) return;
    const nextStatus =
      project.status === "maintenance" ? "healthy" : "maintenance";
    setProject((prev) => (prev ? { ...prev, status: nextStatus } : null));
    toast.success(`Project workspace status changed to ${nextStatus}`);
  };

  const handleTriggerDeploy = () => {
    if (!project) return;
    toast.promise(new Promise((resolve) => setTimeout(resolve, 2000)), {
      loading: "Running deploy script and compiling artifacts...",
      success: "Build compiled. Live containers rolling out!",
      error: "Failed to run build pipeline",
    });
  };

  if (loading) {
    return (
      <DashboardLayout
        title="Loading Project"
        subtitle="Fetching configuration details..."
      >
        <div className="grid place-items-center min-h-[300px]">
          <RefreshCw className="w-8 h-8 text-primary animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!project) {
    return (
      <DashboardLayout
        title="Project Not Found"
        subtitle="Requested workspace could not be located."
      >
        <div className="text-center py-12 max-w-sm mx-auto">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h3 className="font-display font-semibold text-lg">
            Project not found
          </h3>
          <p className="text-sm text-muted-foreground mt-2">
            The workspace slot you requested does not exist or may have been
            removed.
          </p>
          <Button className="mt-6" asChild>
            <Link to="/projects">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to projects
            </Link>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const childServices = getProjectServices(project.slug);

  return (
    <DashboardLayout
      title={project.name}
      subtitle={` DevOps console & telemetry controls for /${project.slug}`}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild className="h-8 text-xs">
            <Link to="/projects">
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleMaintenance}
            className="h-8 text-xs"
          >
            <Pause className="w-3.5 h-3.5 mr-1.5" />
            {project.status === "maintenance" ? "Resume" : "Pause"}
          </Button>
          <Button
            size="sm"
            onClick={handleTriggerDeploy}
            className="h-8 text-xs bg-gradient-primary text-primary-foreground"
          >
            <Play className="w-3.5 h-3.5 mr-1.5" /> Deploy
          </Button>
        </div>
      }
    >
      {/* Top Banner Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <div className="card-surface rounded-lg p-4 border border-border/40 bg-card/40">
          <div className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground flex items-center gap-1.5 mb-1.5">
            <Activity className="w-3.5 h-3.5 text-primary" />
            <span>Health Score</span>
          </div>
          <div className="text-xl font-display font-bold text-foreground">
            {project.health}%
          </div>
        </div>

        <div className="card-surface rounded-lg p-4 border border-border/40 bg-card/40">
          <div className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground flex items-center gap-1.5 mb-1.5">
            <HardDrive className="w-3.5 h-3.5 text-primary" />
            <span>Cloud & Region</span>
          </div>
          <div className="text-sm font-semibold text-foreground truncate flex items-center gap-1">
            <Badge
              variant="outline"
              className="text-[9px] uppercase px-1 bg-primary/5 text-primary border-primary/20"
            >
              {project.cloud}
            </Badge>
            <span>{project.region}</span>
          </div>
        </div>

        <div className="card-surface rounded-lg p-4 border border-border/40 bg-card/40">
          <div className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground flex items-center gap-1.5 mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            <span>Target Uptime</span>
          </div>
          <div className="text-xl font-display font-bold text-foreground">
            {project.uptime}%
          </div>
        </div>

        <div className="card-surface rounded-lg p-4 border border-border/40 bg-card/40">
          <div className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground flex items-center gap-1.5 mb-1.5">
            <Server className="w-3.5 h-3.5 text-primary" />
            <span>Active Services</span>
          </div>
          <div className="text-xl font-display font-bold text-foreground">
            {project.services} units
          </div>
        </div>

        <div className="card-surface rounded-lg p-4 border border-border/40 bg-card/40">
          <div className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground flex items-center gap-1.5 mb-1.5">
            <Layers className="w-3.5 h-3.5 text-primary" />
            <span>Weekly Deploys</span>
          </div>
          <div className="text-xl font-display font-bold text-foreground">
            {project.deploysWeek} builds
          </div>
        </div>

        <div className="card-surface rounded-lg p-4 border border-border/40 bg-card/40">
          <div className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground flex items-center gap-1.5 mb-1.5">
            <User className="w-3.5 h-3.5 text-primary" />
            <span>Owner Squad</span>
          </div>
          <div className="text-sm font-semibold text-foreground truncate">
            {project.owner}
          </div>
        </div>
      </div>

      {/* Workspace Subtabs */}
      <div className="flex border-b border-border mb-6">
        <button
          onClick={() => setActiveTab("overview")}
          className={cn(
            "py-2.5 px-4 text-xs font-mono uppercase border-b-2 -mb-[2px] transition-colors",
            activeTab === "overview"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveTab("metrics")}
          className={cn(
            "py-2.5 px-4 text-xs font-mono uppercase border-b-2 -mb-[2px] transition-colors",
            activeTab === "metrics"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          Detailed Telemetry
        </button>
        <button
          onClick={() => setActiveTab("services")}
          className={cn(
            "py-2.5 px-4 text-xs font-mono uppercase border-b-2 -mb-[2px] transition-colors",
            activeTab === "services"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          Services ({childServices.length})
        </button>
        <button
          onClick={() => setActiveTab("logs")}
          className={cn(
            "py-2.5 px-4 text-xs font-mono uppercase border-b-2 -mb-[2px] transition-colors",
            activeTab === "logs"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          System Console
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Main Grid: Telemetry Plot & Live Log Stream */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 card-surface rounded-lg p-5 border border-border/40 bg-card/60 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-display font-semibold text-sm text-foreground/90">
                  Cluster Ingress & CPU Overview
                </h4>
                <Badge
                  variant="outline"
                  className="font-mono text-[10px] text-muted-foreground"
                >
                  Rolling 30m
                </Badge>
              </div>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={detailsChartData}>
                    <defs>
                      <linearGradient id="cpuGlow" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="0%"
                          stopColor="hsl(var(--primary))"
                          stopOpacity={0.25}
                        />
                        <stop
                          offset="100%"
                          stopColor="hsl(var(--primary))"
                          stopOpacity={0}
                        />
                      </linearGradient>
                      <linearGradient
                        id="ingressGlow"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="hsl(var(--accent))"
                          stopOpacity={0.2}
                        />
                        <stop
                          offset="100%"
                          stopColor="hsl(var(--accent))"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.03)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      stroke="#666"
                      fontSize={9}
                      className="font-mono"
                    />
                    <YAxis stroke="#666" fontSize={9} className="font-mono" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "rgba(10,10,10,0.95)",
                        borderColor: "rgba(255,255,255,0.1)",
                        borderRadius: "6px",
                      }}
                    />
                    <Legend
                      verticalAlign="top"
                      height={36}
                      wrapperStyle={{
                        fontSize: "11px",
                        fontFamily: "monospace",
                      }}
                    />
                    <Area
                      type="monotone"
                      name="CPU Usage (%)"
                      dataKey="cpu"
                      stroke="hsl(var(--primary))"
                      fill="url(#cpuGlow)"
                      strokeWidth={1.5}
                    />
                    <Area
                      type="monotone"
                      name="Network Ingress (MB/s)"
                      dataKey="ingress"
                      stroke="hsl(var(--accent))"
                      fill="url(#ingressGlow)"
                      strokeWidth={1.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card-surface rounded-lg p-5 border border-border/40 bg-card/60 backdrop-blur-sm flex flex-col">
              <h4 className="font-display font-semibold text-sm text-foreground/90 mb-3">
                Live Log Stream
              </h4>
              <TerminalLogs projectSlug={project.slug} />
            </div>
          </div>

          {/* Infrastructure stack list and activity */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card-surface rounded-lg p-5 border border-border/40 bg-card/60 backdrop-blur-sm">
              <h4 className="font-display font-semibold text-sm text-foreground/90 mb-3 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-primary" />
                Infrastructure Components Stack
              </h4>
              <p className="text-xs text-muted-foreground mb-4">
                These container slots are provisioned and synchronized
                dynamically in the active workspace.
              </p>
              <div className="flex flex-col gap-2">
                {project.infra.map((inf, idx) => (
                  <div
                    key={inf}
                    className="flex items-center justify-between p-2 rounded bg-muted/20 border border-border/30 hover:border-primary/20 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-zinc-400">
                        0{idx + 1}.
                      </span>
                      <span className="font-semibold text-xs text-foreground/90 font-mono">
                        {inf}
                      </span>
                    </div>
                    <Badge className="bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 text-[9px] uppercase font-mono">
                      SYNCED
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            <div className="card-surface rounded-lg p-5 border border-border/40 bg-card/60 backdrop-blur-sm flex flex-col justify-between">
              <div>
                <h4 className="font-display font-semibold text-sm text-foreground/90 mb-3 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-primary" />
                  Recent Deployment History
                </h4>
                <p className="text-xs text-muted-foreground mb-4">
                  Showing historical build run outcomes for the last 7 days.
                </p>
                <div className="space-y-3">
                  {recentDeploys.map((dep) => (
                    <div
                      key={dep.id}
                      className="flex items-center justify-between text-xs pb-2 border-b border-border/20 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "w-2 h-2 rounded-full",
                            dep.status === "success"
                              ? "bg-emerald-500"
                              : "bg-red-500 animate-pulse",
                          )}
                        />
                        <span className="font-mono font-medium">
                          Build #{dep.buildNumber} - {dep.service} (
                          {dep.message})
                        </span>
                      </div>
                      <span className="text-muted-foreground font-mono">
                        {dep.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="w-full mt-4"
                asChild
              >
                <Link to="/activity">View Complete Activity Log</Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      {activeTab === "metrics" && (
        <div className="card-surface rounded-lg p-6 border border-border/40 bg-card/60 backdrop-blur-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-display font-semibold text-base text-foreground/90">
                Detailed Telemetry Dashboard
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                Multi-variable monitoring matrices across containers.
              </p>
            </div>
            <Badge className="bg-primary/10 text-primary border-primary/20">
              Live Syncing
            </Badge>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="h-[220px]">
              <h5 className="text-xs font-mono uppercase text-muted-foreground mb-3">
                Resource Allocation: CPU (%)
              </h5>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={detailsChartData}>
                  <defs>
                    <linearGradient id="cpuGlowTab" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="hsl(var(--primary))"
                        stopOpacity={0.2}
                      />
                      <stop
                        offset="100%"
                        stopColor="hsl(var(--primary))"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.03)"
                    vertical={false}
                  />
                  <XAxis dataKey="name" stroke="#666" fontSize={8} />
                  <YAxis stroke="#666" fontSize={8} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(10,10,10,0.9)",
                      borderColor: "rgba(255,255,255,0.1)",
                      borderRadius: "4px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="cpu"
                    stroke="hsl(var(--primary))"
                    fill="url(#cpuGlowTab)"
                    strokeWidth={1.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="h-[220px]">
              <h5 className="text-xs font-mono uppercase text-muted-foreground mb-3">
                Memory Ingress History (GB)
              </h5>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={detailsChartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.03)"
                    vertical={false}
                  />
                  <XAxis dataKey="name" stroke="#666" fontSize={8} />
                  <YAxis stroke="#666" fontSize={8} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(10,10,10,0.9)",
                      borderColor: "rgba(255,255,255,0.1)",
                      borderRadius: "4px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="memory"
                    stroke="hsl(var(--accent))"
                    strokeWidth={1.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === "services" && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {childServices.map((srv) => (
            <div
              key={srv.name}
              className="card-surface rounded-lg p-5 border border-border/40 bg-card/60 backdrop-blur-sm relative group hover:border-primary/20 transition-colors"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded bg-muted/40 grid place-items-center border border-border/30">
                    <Server className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-display font-semibold text-sm text-foreground/90">
                      {srv.name}
                    </h4>
                    <p className="text-[10px] text-muted-foreground font-mono">
                      {srv.type}
                    </p>
                  </div>
                </div>
                <Badge
                  className={cn(
                    "text-[9px] uppercase font-mono border",
                    srv.status === "healthy"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      : srv.status === "degraded"
                        ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        : "bg-red-500/10 text-red-400 border-red-500/20 animate-pulse",
                  )}
                >
                  {srv.status}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center border-t border-border/20 pt-4 mt-2">
                <div>
                  <div className="font-display font-bold text-xs text-foreground">
                    {srv.cpu}%
                  </div>
                  <div className="text-[9px] uppercase text-muted-foreground font-mono">
                    CPU
                  </div>
                </div>
                <div>
                  <div className="font-display font-bold text-xs text-foreground">
                    {srv.memory}
                  </div>
                  <div className="text-[9px] uppercase text-muted-foreground font-mono">
                    RAM
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === "logs" && (
        <div className="card-surface rounded-lg p-5 border border-border/40 bg-card/60 backdrop-blur-sm">
          <TerminalLogs projectSlug={project.slug} />
        </div>
      )}
    </DashboardLayout>
  );
}
