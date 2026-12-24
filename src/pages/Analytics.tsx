import { useState, useMemo, useEffect, useRef } from "react";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { MetricCard } from "@/components/app/MetricCard";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sparkles,
  GitMerge,
  AlertCircle,
  Timer,
  TrendingUp,
  Send,
  Terminal,
  MessageSquare,
  Bot,
} from "lucide-react";
import { genSeries, getStoredProjects, Project } from "@/lib/mock";
import { cn } from "@/lib/utils";

const successRate = Array.from({ length: 14 }).map((_, i) => ({
  d: `d${i + 1}`,
  success: Math.round(82 + Math.sin(i / 2) * 8 + Math.random() * 6),
  failed: Math.round(8 + Math.random() * 6),
}));

const incidentsTrend = Array.from({ length: 8 }).map((_, i) => ({
  w: `w${i + 1}`,
  sev1: Math.round(Math.random() * 2),
  sev2: Math.round(Math.random() * 4),
  sev3: Math.round(Math.random() * 6),
}));

const latencyDist = [
  { name: "<100ms", value: 62, color: "primary" },
  { name: "100-300ms", value: 26, color: "accent" },
  { name: "300-1s", value: 9, color: "warning" },
  { name: ">1s", value: 3, color: "destructive" },
];

const productivity = genSeries(20, 12, 6).map((p, i) => ({
  ...p,
  prs: p.value,
  reviews: Math.round(p.value * 0.7 + Math.random() * 4),
}));

const PROJECT_INSIGHTS: Record<
  string,
  { title: string; severity: "warn" | "good" | "info"; detail: string }[]
> = {
  all: [
    {
      title: "event-bus error rate spiked 4.2x vs baseline",
      severity: "warn",
      detail: "Started 22m ago. Correlated with deploy a4f8c12.",
    },
    {
      title: "api-core p95 latency drifting up over 7 days",
      severity: "info",
      detail:
        "+18ms since last Tuesday. Likely cause: postgres query plan change.",
    },
    {
      title: "Deploy success rate trending up week-over-week",
      severity: "good",
      detail: "94% → 97% across all environments.",
    },
  ],
  "opsmind-core": [
    {
      title: "postgres-primary memory usage near 88% limit",
      severity: "warn",
      detail:
        "Slow query leak detected in select_active_telemetry. Action: Add index on (at, service).",
    },
    {
      title: "redis-cluster eviction rate is 0%",
      severity: "good",
      detail: "Memory allocation is healthy. Eviction policy is stable.",
    },
    {
      title: "a4f8c12 deploy for auth-service caused 2.1% auth slow-down",
      severity: "info",
      detail:
        "BCrypt hashing rounds increased. Latency increased by 15ms per login.",
    },
  ],
  edge: [
    {
      title: "Edge scale trigger fired: autoscaled +4 Envoy nodes",
      severity: "info",
      detail:
        "Traffic spike detected in ap-south-1 region. Latency remained stable under load.",
    },
    {
      title: "Cloudflare routing errors drop to zero",
      severity: "good",
      detail: "CDN failover route verified. Health check probes are stable.",
    },
    {
      title: "Envoy gateway config reload latency exceeded 800ms",
      severity: "warn",
      detail:
        "Configuration file bloat. Suggest pruning unused route mappings.",
    },
  ],
  insights: [
    {
      title: "anomaly-detector pod status is degraded (down)",
      severity: "warn",
      detail:
        "OOMKilled. Clickhouse connection pool exhaustion. Restarts looping.",
    },
    {
      title: "Kafka broker cluster offset commit latency spiked",
      severity: "warn",
      detail:
        "Partition lag on topic 'telemetry-metrics' increased by 12,000 messages.",
    },
    {
      title: "Clickhouse ingestion rate stable at 440k rec/sec",
      severity: "good",
      detail: "Disk write I/O is normal. Buffer pools flushing correctly.",
    },
  ],
};

function getInsightsForProject(projectSlug: string, projectName: string) {
  if (PROJECT_INSIGHTS[projectSlug]) {
    return PROJECT_INSIGHTS[projectSlug];
  }
  return [
    {
      title: `Deploy activity for ${projectName} is stable`,
      severity: "good",
      detail:
        "Telemetry streams indicate all target environments are operating within SLA bounds.",
    },
    {
      title: `No active anomalies detected in ${projectName}`,
      severity: "info",
      detail:
        "System health check probes returned 100% success rate over the past 24 hours.",
    },
    {
      title: `Telemetry ingestion for ${projectName} initialized`,
      severity: "good",
      detail: "Logging and metric channels connected to active edge gateway.",
    },
  ];
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const PROJECT_SUGGESTIONS: Record<string, string[]> = {
  all: [
    "Run a cross-project health audit",
    "Identify my bottleneck service",
    "Explain average MTTR improvements",
  ],
  "opsmind-core": [
    "Analyze auth-service deployment slowdown",
    "Is redis-cluster ready for peak load?",
    "Optimize postgres-primary slow queries",
  ],
  edge: [
    "Explain ap-south-1 auto-scale trigger",
    "Prune Envoy route mappings config",
    "Check global CDN failover health",
  ],
  insights: [
    "Troubleshoot anomaly-detector degraded status",
    "Why is Kafka partition lag increasing?",
    "Optimize Clickhouse buffer size",
  ],
};

const SUGGESTED_ANSWERS: Record<string, string> = {
  "run a cross-project health audit":
    "Across all active projects, health averages 92.3%. The main degradation hotspot is `Insights Pipeline` due to the `anomaly-detector` container being offline. All other core projects are operating normally.",
  "identify my bottleneck service":
    "The chief bottleneck is `anomaly-detector` in the `Insights Pipeline` project. It is currently offline, causing Kafka partitions to stack lag. In `OpsMind Core`, `postgres-primary` is also near memory capacity (88%).",
  "explain average mttr improvements":
    "Mean Time To Recovery (MTTR) dropped to 14 minutes, a 22% improvement. This is attributed to the auto-discovery service graph highlighting failing dependencies in real-time, allowing operators to trigger fast rollback pipelines.",
  "analyze auth-service deployment slowdown":
    "Deploy `a4f8c12` for `auth-service` increased BCrypt rounds from 10 to 12. This improved hashing strength but increased p95 login latency to 63ms. Recommend sticking with 12 rounds for security.",
  "is redis-cluster ready for peak load?":
    "Yes. `redis-cluster` has 0% memory eviction rate with 98.4% hit rate. It is utilizing only 41% of allocated RAM.",
  "optimize postgres-primary slow queries":
    "The primary slow query is `select_active_telemetry` taking 180ms. I recommend adding a composite index on `(service, at DESC)`. This will bypass linear sequential table scans.",
  "explain ap-south-1 auto-scale trigger":
    "Edge HTTP ingress traffic surged to 1.8M req/s at 10:02. The auto-scaler provisioned +4 additional Envoy nodes. Average edge response latency remained stable at 12ms.",
  "prune envoy route mappings config":
    "The Envoy configuration currently contains 1,240 route mapping definitions. 18% point to deprecated legacy hosts. Recommend running `opsmind config prune` to shrink gateway load times.",
  "check global cdn failover health":
    "CDN failover paths are operating normally. Ping checks to secondary targets show <40ms response. Failover is hot-standby active.",
  "troubleshoot anomaly-detector degraded status":
    "The `anomaly-detector` container was OOMKilled. It was running clickhouse ingest tasks with an unclosed connection pool, leaking memory. Please set `max_connections` to 20 and raise memory limits in your k8s manifest.",
  "why is kafka partition lag increasing?":
    "Partition lag on topic `telemetry-metrics` is growing (+12k msgs) because its consumer service (`anomaly-detector`) is down. Restarting the consumer will drain the lag in 2.5 minutes.",
  "optimize clickhouse buffer size":
    "Clickhouse buffer is currently 10s or 100k rows. Increasing this to 15s or 150k rows will batch writes larger, lowering filesystem write I/O by ~30%.",
};

function generateMockResponse(
  question: string,
  projectSlug: string,
  projectName: string,
): string {
  const normalized = question.toLowerCase().trim();

  if (SUGGESTED_ANSWERS[normalized]) {
    return SUGGESTED_ANSWERS[normalized];
  }

  if (
    normalized.includes("hello") ||
    normalized.includes("hi ") ||
    normalized.includes("hey")
  ) {
    return `Hello! I am the OpsMind AI Copilot. I have loaded operational context for **${projectName}**. How can I help you analyze your stack today?`;
  }
  if (normalized.includes("health") || normalized.includes("status")) {
    return `Looking at the current state of **${projectName}**, health is rated at stable. Telemetry metrics show normal CPU/memory loads except for active alerts.`;
  }
  if (normalized.includes("incident") || normalized.includes("alert")) {
    return `No severe alerts are currently blocking **${projectName}**. Incident volume has dropped by 12% over the past 7 days.`;
  }
  if (normalized.includes("deploy") || normalized.includes("pipeline")) {
    return `Deployments for **${projectName}** are running through the standard CI pipeline. The average deploy duration is 75 seconds with a success rate of 96.4%.`;
  }

  return `I have analyzed the query "${question}" against **${projectName}**'s configuration. The service metrics appear nominal, and event streams show no warnings. Let me know if you would like me to audit the Kubernetes pods or trigger a network trace.`;
}

const tt = {
  contentStyle: {
    background: "hsl(var(--popover))",
    border: "1px solid hsl(var(--border))",
    borderRadius: 8,
    fontSize: 12,
    fontFamily: "JetBrains Mono, monospace",
  },
};

export default function Analytics() {
  const [projectList] = useState<Project[]>(getStoredProjects);
  const [selectedProjectSlug, setSelectedProjectSlug] = useState<string>("all");

  const selectedProject = useMemo(() => {
    if (selectedProjectSlug === "all") return null;
    return projectList.find((p) => p.slug === selectedProjectSlug) || null;
  }, [projectList, selectedProjectSlug]);

  const projectName = selectedProject ? selectedProject.name : "All Projects";
  const projectInsights = getInsightsForProject(
    selectedProjectSlug,
    projectName,
  );

  // Chat states
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Reset chat when selected project changes
  useEffect(() => {
    setMessages([
      {
        role: "assistant",
        content: `Hello! I am the OpsMind AI Copilot. I've loaded telemetry streams and configurations for **${projectName}**. Select a suggested query below or type your own question.`,
      },
    ]);
  }, [selectedProjectSlug, projectName]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSendMessage = (text: string) => {
    if (!text.trim()) return;

    const userMsg: ChatMessage = { role: "user", content: text };
    setMessages((p) => [...p, userMsg]);
    setInputValue("");
    setIsTyping(true);

    setTimeout(() => {
      const reply = generateMockResponse(
        text,
        selectedProjectSlug,
        projectName,
      );
      setMessages((p) => [...p, { role: "assistant", content: reply }]);
      setIsTyping(false);
    }, 1000);
  };

  const currentSuggestions =
    PROJECT_SUGGESTIONS[selectedProjectSlug] || PROJECT_SUGGESTIONS["all"];

  return (
    <DashboardLayout
      title="Analytics & Intelligence"
      subtitle="Engineering workflow insights & anomaly detection"
      actions={
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider hidden sm:inline">
            Project context:
          </span>
          <select
            value={selectedProjectSlug}
            onChange={(e) => setSelectedProjectSlug(e.target.value)}
            className="h-8 px-2.5 rounded-md border border-border bg-card text-xs font-mono text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="all">All Workspaces</option>
            {projectList.map((p) => (
              <option key={p.id} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Deploy success"
          value="96.4%"
          delta={2.1}
          icon={GitMerge}
          sub="Last 30 days"
        />
        <MetricCard
          label="MTTR"
          value="14m"
          delta={-22}
          deltaGood="down"
          icon={Timer}
          sub="Mean time to recovery"
        />
        <MetricCard
          label="Incidents / wk"
          value="3.2"
          delta={-12}
          deltaGood="down"
          icon={AlertCircle}
          sub="3-week average"
        />
        <MetricCard
          label="Velocity"
          value="42 PR"
          delta={8.4}
          icon={TrendingUp}
          sub="Merged this week"
        />
      </div>

      <div className="grid grid-cols-12 gap-4 mt-4">
        {/* Left: Dynamic Operational Insights */}
        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-7 relative overflow-hidden flex flex-col justify-between min-h-[450px]">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-glow opacity-30 pointer-events-none" />
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-md bg-gradient-primary grid place-items-center shadow-glow">
                  <Sparkles className="w-4 h-4 text-primary-foreground" />
                </div>
                <div>
                  <h3 className="font-display font-semibold">
                    Operational insights: {projectName}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                    // dynamically generated for workspace
                  </p>
                </div>
              </div>
              <Badge
                variant="outline"
                className="border-primary/40 text-primary text-[10px] font-mono"
              >
                LIVE AI
              </Badge>
            </div>

            <div className="space-y-3 mt-4">
              {projectInsights.map((ins, i) => (
                <div
                  key={i}
                  className="border border-border/80 rounded-md p-4 bg-card/45 hover:border-primary/30 transition-all duration-300"
                >
                  <div className="flex items-center justify-between mb-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[9px] uppercase font-mono",
                        ins.severity === "warn"
                          ? "border-warning/40 text-warning"
                          : ins.severity === "good"
                            ? "border-primary/40 text-primary"
                            : "border-info/40 text-info",
                      )}
                    >
                      {ins.severity}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold leading-snug text-foreground/90">
                    {ins.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                    {ins.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: AI Assistant Terminal */}
        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-5 flex flex-col justify-between h-[450px] relative overflow-hidden border border-border/50">
          {/* Header */}
          <div className="border-b border-border/40 pb-3 flex items-center justify-between shrink-0 select-none">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
              <span className="text-xs font-mono font-bold tracking-wide uppercase text-foreground">
                AI Copilot
              </span>
            </div>
            <span className="text-[9px] font-mono text-muted-foreground uppercase tracking-wider bg-muted px-2 py-0.5 rounded border border-border/40">
              connected
            </span>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto py-4 space-y-3.5 pr-1 font-mono text-[11px] scrollbar-thin scrollbar-thumb-border flex flex-col">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={cn(
                  "max-w-[85%] rounded-lg p-3 leading-relaxed",
                  m.role === "user"
                    ? "bg-primary/10 border border-primary/25 text-primary self-end animate-in-up"
                    : "bg-muted/50 border border-border/40 text-foreground/90 self-start animate-in-fade",
                )}
              >
                <div className="flex items-center gap-1.5 mb-1 text-[9px] uppercase tracking-wider text-muted-foreground select-none font-bold">
                  {m.role === "user" ? (
                    <MessageSquare className="w-2.5 h-2.5" />
                  ) : (
                    <Bot className="w-2.5 h-2.5" />
                  )}
                  <span>{m.role === "user" ? "YOU" : "COPILOT"}</span>
                </div>
                <div>{m.content}</div>
              </div>
            ))}
            {isTyping && (
              <div className="bg-muted/30 border border-border/20 text-muted-foreground self-start rounded-lg p-3 max-w-[85%] animate-pulse">
                <span className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider">
                  <Bot className="w-2.5 h-2.5" />
                  <span>COPILOT IS TYPING...</span>
                </span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Prompt Suggestions */}
          <div className="py-2.5 border-t border-border/30 shrink-0 select-none">
            <div className="text-[9px] font-mono text-muted-foreground uppercase tracking-widest mb-1.5">
              // suggested queries
            </div>
            <div className="flex flex-wrap gap-1.5">
              {currentSuggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSendMessage(s)}
                  className="px-2.5 py-1 text-[9px] font-mono rounded-md border border-border hover:border-primary/30 bg-card/85 text-muted-foreground hover:text-foreground transition-all"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputValue);
            }}
            className="flex gap-2 border-t border-border/40 pt-3 shrink-0"
          >
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={`Ask Copilot about ${projectName}...`}
              className="bg-background border-border h-8.5 text-xs font-mono"
            />
            <Button
              type="submit"
              size="icon"
              className="h-8.5 w-8.5 shrink-0 bg-gradient-primary text-primary-foreground"
            >
              <Send className="w-3.5 h-3.5" />
            </Button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4 mt-4">
        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-8">
          <h3 className="font-display font-semibold">
            Deployment success rate
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Daily · last 14 days
          </p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={successRate}
                margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                  vertical={false}
                />
                <XAxis
                  dataKey="d"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip {...tt} />
                <Bar
                  dataKey="success"
                  stackId="a"
                  fill="hsl(var(--primary))"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="failed"
                  stackId="a"
                  fill="hsl(var(--destructive) / 0.7)"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-4">
          <h3 className="font-display font-semibold">Latency distribution</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            All requests · 24h
          </p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={latencyDist}
                  dataKey="value"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={3}
                  stroke="hsl(var(--background))"
                  strokeWidth={2}
                >
                  {latencyDist.map((d, i) => (
                    <Cell key={i} fill={`hsl(var(--${d.color}))`} />
                  ))}
                </Pie>
                <Tooltip {...tt} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-2">
            {latencyDist.map((d) => (
              <div
                key={d.name}
                className="flex items-center justify-between text-xs font-mono"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-sm"
                    style={{ background: `hsl(var(--${d.color}))` }}
                  />{" "}
                  {d.name}
                </span>
                <span className="text-muted-foreground">{d.value}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-6">
          <h3 className="font-display font-semibold">Incident frequency</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Weekly trend by severity
          </p>
          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={incidentsTrend}
                margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                  vertical={false}
                />
                <XAxis
                  dataKey="w"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip {...tt} />
                <Bar
                  dataKey="sev1"
                  stackId="i"
                  fill="hsl(var(--destructive))"
                />
                <Bar dataKey="sev2" stackId="i" fill="hsl(var(--warning))" />
                <Bar
                  dataKey="sev3"
                  stackId="i"
                  fill="hsl(var(--muted-foreground) / 0.5)"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-6">
          <h3 className="font-display font-semibold">Engineering velocity</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            PRs merged vs reviews
          </p>
          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={productivity}
                margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="pg" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="hsl(var(--accent))"
                      stopOpacity={0.4}
                    />
                    <stop
                      offset="100%"
                      stopColor="hsl(var(--accent))"
                      stopOpacity={0}
                    />
                  </linearGradient>
                  <linearGradient id="pg2" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="hsl(var(--primary))"
                      stopOpacity={0.4}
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
                  stroke="hsl(var(--border))"
                  vertical={false}
                />
                <XAxis
                  dataKey="t"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={9}
                  tickLine={false}
                  axisLine={false}
                  interval={3}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip {...tt} />
                <Area
                  type="monotone"
                  dataKey="prs"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  fill="url(#pg2)"
                />
                <Area
                  type="monotone"
                  dataKey="reviews"
                  stroke="hsl(var(--accent))"
                  strokeWidth={2}
                  fill="url(#pg)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
