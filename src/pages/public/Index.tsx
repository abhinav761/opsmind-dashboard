import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Activity,
  Network,
  Gauge,
  GitBranch,
  Shield,
  Sparkles,
  Github,
  Zap,
  Boxes,
  LineChart,
  Terminal,
  Copy,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/Logo";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { genSeries } from "@/lib/mock";
import { getTelemetryUrl } from "@/hooks/useTelemetryStream";

const mini = genSeries(40, 60, 28);

interface FeatureItem {
  icon: any;
  title: string;
  desc: string;
  renderStatus?: () => React.ReactNode;
}

export default function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-x-hidden pt-20">
      {/* background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="grid-bg-3d opacity-60" />
      </div>
      <div className="absolute inset-0 bg-gradient-radial pointer-events-none" />

      {/* nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/30 bg-background/80 backdrop-blur-md px-4 lg:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-4 md:gap-8 text-xs md:text-sm text-muted-foreground">
            <a
              href="#features"
              className="hover:text-foreground transition-colors"
            >
              Features
            </a>
            <Link
              to="/guides/observability-best-practices"
              className="hidden sm:inline hover:text-foreground transition-colors"
            >
              Guide
            </Link>
            <a
              href="#platform"
              className="hover:text-foreground transition-colors"
            >
              Platform
            </a>
            <a
              href="#architecture"
              className="hover:text-foreground transition-colors"
            >
              Architecture
            </a>
            <a href="#docs" className="hover:text-foreground transition-colors">
              Docs
            </a>
          </div>
          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-muted-foreground text-xs md:text-sm h-8 px-2 sm:px-3"
            >
              <Link to="/login">Sign in</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="bg-gradient-primary text-primary-foreground font-medium shadow-glow hover:opacity-90 text-xs md:text-sm h-8 px-3"
            >
              <Link to="/dashboard">
                Launch console <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* hero */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 pt-16 lg:pt-24 pb-20">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Col 1: Hero copy */}
          <div className="lg:col-span-7">
            <ScrollReveal delay="100ms">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/60 backdrop-blur text-xs text-muted-foreground mb-8">
                <span className="pulse-dot inline-block w-1.5 h-1.5 rounded-full bg-primary text-primary animate-pulse" />
                <span className="font-mono">v0.1 · early access open</span>
              </div>
              <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-bold leading-[0.95] tracking-tight">
                The operations
                <br />
                console for
                <br />
                <span className="glow-text">engineering teams.</span>
              </h1>
              <p className="mt-8 text-lg lg:text-xl text-muted-foreground max-w-2xl leading-relaxed">
                OpsMind unifies realtime infrastructure monitoring, deploy
                intelligence, and workflow analytics into one dark, fast, and
                beautifully designed command surface.
              </p>

              <div className="mt-8">
                <CliCopyBox />
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button
                  asChild
                  size="lg"
                  className="bg-gradient-primary text-primary-foreground hover:opacity-90 shadow-glow font-medium h-12 px-6"
                >
                  <Link to="/dashboard">
                    Open Dashboard <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="h-12 px-6 border-border bg-card/40 backdrop-blur"
                >
                  <a
                    href="https://github.com/opsmind/opsmind"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Github className="w-4 h-4 mr-2" /> Star on GitHub
                  </a>
                </Button>
              </div>

              {/* stats strip */}
              <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl border-t border-border/40 pt-8">
                {[
                  { k: "99.99%", v: "Uptime SLA" },
                  { k: "<80ms", v: "p95 latency" },
                  { k: "1.2M", v: "events / sec" },
                  { k: "24/7", v: "Observability" },
                ].map((s) => (
                  <div key={s.v}>
                    <div className="font-display text-2xl font-bold">{s.k}</div>
                    <div className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">
                      {s.v}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollReveal>
          </div>

          {/* Col 2: Interactive Terminal */}
          <div className="lg:col-span-5 w-full">
            <ScrollReveal delay="200ms">
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-primary to-accent rounded-lg blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200" />
                <TerminalSandbox />
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* product preview */}
        <ScrollReveal delay="250ms" className="mt-28">
          <div id="platform" className="relative perspective-3d">
            <div className="absolute -inset-x-10 -top-10 -bottom-10 bg-gradient-glow opacity-50 blur-3xl pointer-events-none" />
            <div className="relative card-surface rounded-xl overflow-hidden card-3d float-3d">
              <div className="border-b border-border px-4 py-2.5 flex items-center gap-2 bg-muted/30">
                <div className="flex gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-destructive/60" />
                  <span className="w-3 h-3 rounded-full bg-warning/60" />
                  <span className="w-3 h-3 rounded-full bg-primary/60" />
                </div>
                <span className="text-xs text-muted-foreground font-mono ml-3">
                  opsmind.io / dashboard
                </span>
              </div>
              <div className="grid grid-cols-12 gap-px bg-border">
                <div className="col-span-3 bg-sidebar p-4 hidden md:block">
                  {[
                    "Dashboard",
                    "Projects",
                    "Architecture",
                    "Activity",
                    "Analytics",
                  ].map((i, idx) => (
                    <div
                      key={i}
                      className={`text-xs py-2 px-2 rounded ${idx === 0 ? "bg-sidebar-accent text-foreground border-l-2 border-primary" : "text-muted-foreground"}`}
                    >
                      {i}
                    </div>
                  ))}
                </div>
                <div className="col-span-12 md:col-span-9 bg-card p-6">
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    {[
                      { l: "Requests/s", v: "12.4k", c: "text-primary" },
                      { l: "Error rate", v: "0.04%", c: "text-foreground" },
                      { l: "p95 latency", v: "76ms", c: "text-accent" },
                    ].map((m) => (
                      <div
                        key={m.l}
                        className="border border-border rounded-lg p-3 bg-background/50"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          {m.l}
                        </div>
                        <div
                          className={`font-display text-xl font-bold mt-1 ${m.c}`}
                        >
                          {m.v}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="h-44 -mx-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={mini}>
                        <defs>
                          <linearGradient id="hg" x1="0" y1="0" x2="0" y2="1">
                            <stop
                              offset="0%"
                              stopColor="hsl(var(--primary))"
                              stopOpacity={0.5}
                            />
                            <stop
                              offset="100%"
                              stopColor="hsl(var(--primary))"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <Area
                          type="monotone"
                          dataKey="value"
                          stroke="hsl(var(--primary))"
                          strokeWidth={2}
                          fill="url(#hg)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* features */}
      <section
        id="features"
        className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 py-24 border-t border-border"
      >
        <ScrollReveal>
          <div className="max-w-2xl mb-14">
            <div className="text-xs font-mono text-primary uppercase tracking-widest mb-3">
              // the platform
            </div>
            <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight">
              Built for engineers who ship.
            </h2>
            <p className="text-muted-foreground mt-4 text-lg">
              Everything you need to operate modern software — from a single,
              unified surface.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border rounded-xl overflow-hidden border border-border">
            <FeatureCard
              icon={Gauge}
              title="Realtime Metrics"
              desc="Sub-second telemetry pipelines from edge to database, visualized as you breathe."
              renderStatus={() => (
                <div className="flex items-center gap-2 mt-4 text-[10px] font-mono text-primary bg-primary/5 border border-primary/20 px-2 py-1 rounded w-fit">
                  <span className="pulse-dot w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  <span>SLA: 99.998%</span>
                </div>
              )}
            />
            <FeatureCard
              icon={Network}
              title="Service Graph"
              desc="Live dependency map with health propagation and anomaly hotspots."
              renderStatus={() => (
                <div className="flex items-center gap-2 mt-4 text-[10px] font-mono text-accent bg-accent/5 border border-accent/20 px-2 py-1 rounded w-fit">
                  <span className="pulse-dot w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                  <span>Topology: Health OK</span>
                </div>
              )}
            />
            <FeatureCard
              icon={GitBranch}
              title="Deploy Intelligence"
              desc="Correlate deploys with regressions. Catch bad releases before users do."
              renderStatus={() => (
                <div className="flex items-center gap-2 mt-4 text-[10px] font-mono text-foreground bg-muted/30 border border-border px-2 py-1 rounded w-fit">
                  <span>v1.4.0 successfully deployed 3m ago</span>
                </div>
              )}
            />
            <FeatureCard
              icon={Activity}
              title="Event Stream"
              desc="Unified log + event feed across every service in your fleet."
              renderStatus={() => (
                <div className="flex items-center gap-2 mt-4 text-[10px] font-mono text-muted-foreground bg-muted/20 border border-border/50 px-2 py-1 rounded w-full overflow-hidden whitespace-nowrap text-ellipsis">
                  <span className="text-primary font-bold">LOG:</span>
                  <span>
                    [auth-service] user login request authenticated successfully
                  </span>
                </div>
              )}
            />
            <FeatureCard
              icon={Shield}
              title="Incident Response"
              desc="Sev-aware paging with on-call rotations and post-mortems built in."
              renderStatus={() => (
                <div className="flex items-center gap-2 mt-4 text-[10px] font-mono text-warning bg-warning/5 border border-warning/25 px-2 py-1 rounded w-fit">
                  <span>0 active sev-1 events</span>
                </div>
              )}
            />
            <FeatureCard
              icon={Sparkles}
              title="AI Insights"
              desc="Pattern detection and operational suggestions trained on your stack."
              renderStatus={() => (
                <div className="flex items-center gap-2 mt-4 text-[10px] font-mono text-accent bg-accent/5 border border-accent/25 px-2 py-1 rounded w-fit">
                  <Sparkles className="w-3 h-3 animate-pulse text-accent" />
                  <span>AI: Anomaly resolved in auth-service</span>
                </div>
              )}
            />
          </div>
        </ScrollReveal>
      </section>

      {/* architecture preview */}
      <section
        id="architecture"
        className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 py-24 border-t border-border"
      >
        <ScrollReveal>
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="text-xs font-mono text-accent uppercase tracking-widest mb-3">
                // system design
              </div>
              <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight">
                See your stack as one living system.
              </h2>
              <p className="text-muted-foreground mt-5 text-lg leading-relaxed">
                The architecture canvas renders your fleet as a graph of
                services, colored by realtime health. Drill into a node to
                inspect deploys, dependencies, and incident impact in context.
              </p>
              <ul className="mt-8 space-y-3 text-sm">
                {[
                  { i: Boxes, t: "Auto-discovered service topology" },
                  { i: Zap, t: "WebSocket-streamed health updates" },
                  { i: LineChart, t: "Inline latency and error sparklines" },
                  { i: Terminal, t: "One-click drilldown into logs" },
                ].map((x) => (
                  <li
                    key={x.t}
                    className="flex items-center gap-3 text-muted-foreground"
                  >
                    <x.i className="w-4 h-4 text-primary" /> {x.t}
                  </li>
                ))}
              </ul>
              <Button
                asChild
                className="mt-8 bg-gradient-primary text-primary-foreground shadow-glow"
              >
                <Link to="/architecture">
                  Explore the architecture map{" "}
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Link>
              </Button>
            </div>

            <div className="perspective-3d col-span-1">
              <ScrollReveal delay="150ms">
                <div className="relative group">
                  <div className="absolute -inset-1 bg-gradient-to-r from-accent to-primary rounded-xl blur opacity-20 group-hover:opacity-35 transition duration-1000" />
                  <VisualTabsPreview />
                </div>
              </ScrollReveal>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* docs */}
      <section
        id="docs"
        className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 py-24 border-t border-border"
      >
        <ScrollReveal>
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            <div className="max-w-xl">
              <div className="text-xs font-mono text-primary uppercase tracking-widest mb-3">
                // developer guides
              </div>
              <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight">
                API & Integration Docs
              </h2>
              <p className="text-muted-foreground mt-5 text-lg leading-relaxed">
                Integrate your own services with OpsMind's streaming
                architecture. Connect directly to the Edge telemetry stream or
                ingest data directly into PostgreSQL.
              </p>
              <div className="mt-8 space-y-4">
                <div>
                  <h4 className="font-semibold text-sm text-foreground">
                    WebSocket Endpoint
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1 font-mono">
                    {getTelemetryUrl()}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-foreground">
                    Database Ingestion
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    Insert directly into the{" "}
                    <code>public.telemetry_metrics</code> or{" "}
                    <code>public.telemetry_logs</code> tables to broadcast live
                    updates to all open dashboards instantly.
                  </p>
                </div>
              </div>
            </div>
            <div className="card-surface rounded-xl border border-border p-6 font-mono text-xs">
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-border">
                <span className="text-muted-foreground">// Setup Guide</span>
                <span className="text-[10px] bg-muted px-2 py-0.5 rounded text-muted-foreground">
                  sh
                </span>
              </div>
              <div className="space-y-4 text-muted-foreground">
                <div>
                  <span className="text-primary">
                    # 1. Install dependencies
                  </span>
                  <pre className="text-foreground mt-1 bg-muted/40 p-2.5 rounded border border-border/50">
                    npm install
                  </pre>
                </div>
                <div>
                  <span className="text-primary">
                    # 2. Configure environment
                  </span>
                  <pre className="text-foreground mt-1 bg-muted/40 p-2.5 rounded border border-border/50">
                    cp .env.example .env
                  </pre>
                </div>
                <div>
                  <span className="text-primary">
                    # 3. Deploy Supabase DB and Realtime
                  </span>
                  <pre className="text-foreground mt-1 bg-muted/40 p-2.5 rounded border border-border/50">
                    npx supabase db push
                  </pre>
                </div>
                <div>
                  <span className="text-primary">
                    # 4. Start local development server
                  </span>
                  <pre className="text-foreground mt-1 bg-muted/40 p-2.5 rounded border border-border/50">
                    npm run dev
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* CTA */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 py-24 border-t border-border">
        <ScrollReveal>
          <div className="card-surface rounded-2xl p-12 lg:p-16 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-glow opacity-60" />
            <div className="relative">
              <h2 className="font-display text-4xl md:text-6xl font-bold tracking-tight">
                Start operating like
                <br />
                <span className="glow-text">a senior team.</span>
              </h2>
              <p className="text-muted-foreground mt-5 max-w-xl mx-auto">
                Open the OpsMind console and explore a fully simulated
                production stack.
              </p>
              <Button
                asChild
                size="lg"
                className="mt-8 bg-gradient-primary text-primary-foreground shadow-glow h-12 px-8"
              >
                <Link to="/dashboard">
                  Launch console <ArrowRight className="w-4 h-4 ml-1.5" />
                </Link>
              </Button>
            </div>
          </div>
        </ScrollReveal>
      </section>

      <footer className="relative z-10 border-t border-border py-8 px-6 lg:px-10 max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <Logo />
          <span className="ml-2 font-mono">/ © 2026</span>
        </div>
        <div className="flex items-center gap-6 font-mono">
          <Link
            to="/guides/observability-best-practices"
            className="hover:text-primary transition-colors"
          >
            observability guide
          </Link>
          <span>status: operational</span>
          <span>region: us-east-1</span>
        </div>
      </footer>
    </div>
  );
}

function CliCopyBox() {
  const [copied, setCopied] = useState(false);
  const command = "npm i -g @opsmind/cli";

  const handleCopy = () => {
    navigator.clipboard.writeText(command);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-border/80 bg-card/65 font-mono text-xs text-muted-foreground w-fit shadow-inner relative z-20">
      <span className="text-primary">$</span>
      <span>{command}</span>
      <button
        onClick={handleCopy}
        className="ml-3 hover:text-foreground text-muted-foreground/75 transition-colors p-1"
        title="Copy to clipboard"
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-primary" />
        ) : (
          <Copy className="w-3.5 h-3.5" />
        )}
      </button>
    </div>
  );
}

function TerminalSandbox() {
  const [history, setHistory] = useState<string[]>([
    "Welcome to OpsMind CLI v0.1.0",
    "Type 'help' to see available commands.",
    "",
  ]);
  const [input, setInput] = useState("");
  const terminalEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  const handleCommand = (cmdStr: string) => {
    const trimmed = cmdStr.trim();
    if (!trimmed) return;
    const args = trimmed.split(/\s+/);
    const cmd = args[0].toLowerCase();

    let response: string[] = [];
    switch (cmd) {
      case "help":
        response = [
          `> ${trimmed}`,
          "Available commands:",
          "  help           - Show this help menu",
          "  status         - Get current cluster health & latency",
          "  deploy <svc>   - Simulate a deployment rollout pipeline",
          "  logs           - Stream realtime container firehose",
          "  clear          - Clear the terminal screen",
        ];
        break;
      case "clear":
        setHistory([]);
        setInput("");
        return;
      case "status":
        response = [
          `> ${trimmed}`,
          "CLUSTER STATUS: ACTIVE",
          "--------------------------------",
          "  Regions:       us-east-1, eu-central-1, ap-south-1",
          "  Avg Latency:   74.2ms (p95)",
          "  Error Rate:    0.04% (normal)",
          "  Containers:    32 / 32 healthy",
          "  CPU Usage:     42.1% across fleet",
        ];
        break;
      case "deploy": {
        const service = args[1] || "api-core";
        response = [
          `> ${trimmed}`,
          `[STAGE 1/3] Fetching latest commit for ${service}...`,
          `[STAGE 2/3] Compiling Docker layers & running test suites...`,
          `[STAGE 3/3] Deploying to prod (k8s-pod-7a2f9)...`,
          `✓ Service ${service} successfully deployed!`,
        ];
        break;
      }
      case "logs":
        response = [
          `> ${trimmed}`,
          "[LOG] 10:04:12 edge-gateway GET /api/v1/metrics - 200 OK - 12ms",
          "[LOG] 10:04:12 api-core POST /v1/auth/login - 201 Created - 48ms",
          "[LOG] 10:04:13 metrics-ingest POST /ingest - 202 Accepted - 5ms",
          "[LOG] 10:04:13 anomaly-detector analyzing time-series data - OK",
          "[LOG] 10:04:14 edge-gateway GET / - 200 OK - 2ms",
        ];
        break;
      default:
        response = [
          `> ${trimmed}`,
          `Error: command not found: '${cmd}'. Type 'help' for suggestions.`,
        ];
    }
    setHistory((prev) => [...prev, ...response, ""]);
    setInput("");
  };

  return (
    <div className="w-full h-80 rounded-lg bg-black/90 border border-border flex flex-col font-mono text-xs overflow-hidden shadow-2xl relative">
      {/* Title bar */}
      <div className="bg-muted/60 px-4 py-2 border-b border-border/40 flex items-center justify-between select-none">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-destructive/60" />
          <span className="w-2.5 h-2.5 rounded-full bg-warning/60" />
          <span className="w-2.5 h-2.5 rounded-full bg-primary/60" />
        </div>
        <span className="text-[10px] text-muted-foreground">
          opsmind-cli sandbox
        </span>
        <span className="w-8" />
      </div>
      {/* Output */}
      <div className="flex-1 p-4 overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-border">
        {history.map((line, idx) => (
          <div
            key={idx}
            className={
              line.startsWith("> ")
                ? "text-primary font-semibold"
                : line.startsWith("✓")
                  ? "text-primary"
                  : line.startsWith("Error:")
                    ? "text-destructive"
                    : "text-foreground/85"
            }
          >
            {line}
          </div>
        ))}
        <div ref={terminalEndRef} />
      </div>
      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleCommand(input);
        }}
        className="border-t border-border/40 px-4 py-2 bg-black/40 flex items-center gap-2"
      >
        <span className="text-primary font-bold">opsmind$</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 bg-transparent border-none outline-none text-foreground caret-primary"
          placeholder="type 'help'..."
          autoFocus
        />
      </form>
    </div>
  );
}

type NodeStatus = "healthy" | "warn" | "error";

interface Host {
  id: string;
  name: string;
  cpu: number;
  status: NodeStatus;
}

interface Region {
  name: string;
  code: string;
  hosts: Host[];
}

function RegionHeatmap() {
  const [regions, setRegions] = useState<Region[]>([
    {
      name: "North America",
      code: "us-east-1",
      hosts: Array.from({ length: 9 }).map((_, i) => ({
        id: `us-${i}`,
        name: `i-0f8c${i}d9e`,
        cpu: 40 + Math.floor(Math.random() * 20),
        status: "healthy",
      })),
    },
    {
      name: "Europe West",
      code: "eu-west-3",
      hosts: Array.from({ length: 9 }).map((_, i) => ({
        id: `eu-${i}`,
        name: `i-0a1b${i}c3d`,
        cpu: 30 + Math.floor(Math.random() * 30),
        status: "healthy",
      })),
    },
    {
      name: "Asia Pacific",
      code: "ap-south-1",
      hosts: Array.from({ length: 9 }).map((_, i) => ({
        id: `ap-${i}`,
        name: `i-0e9f${i}a8b`,
        cpu: 45 + Math.floor(Math.random() * 15),
        status: "healthy",
      })),
    },
    {
      name: "South America",
      code: "sa-east-1",
      hosts: Array.from({ length: 9 }).map((_, i) => ({
        id: `sa-${i}`,
        name: `i-0d7e${i}f5a`,
        cpu: 50 + Math.floor(Math.random() * 25),
        status: "healthy",
      })),
    },
  ]);

  const [hoveredHost, setHoveredHost] = useState<{
    host: Host;
    regionCode: string;
  } | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setRegions((prev) =>
        prev.map((reg) => {
          const updatedHosts = reg.hosts.map((host) => {
            if (Math.random() < 0.15) {
              const newCpu = Math.max(
                10,
                Math.min(99, host.cpu + (Math.random() < 0.5 ? -10 : 10)),
              );
              let status: NodeStatus = "healthy";
              if (newCpu > 85) status = "error";
              else if (newCpu > 70) status = "warn";
              return { ...host, cpu: newCpu, status };
            }
            return host;
          });
          return { ...reg, hosts: updatedHosts };
        }),
      );
    }, 1500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        {regions.map((reg) => (
          <div
            key={reg.code}
            className="border border-border/50 rounded-lg p-3.5 bg-card/45 backdrop-blur-sm"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold tracking-wide uppercase text-foreground">
                {reg.name}
              </span>
              <span className="text-[9px] font-mono text-muted-foreground">
                {reg.code}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {reg.hosts.map((host) => (
                <div
                  key={host.id}
                  className="relative group cursor-crosshair"
                  onMouseEnter={() =>
                    setHoveredHost({ host, regionCode: reg.code })
                  }
                  onMouseLeave={() => setHoveredHost(null)}
                >
                  <div
                    className={`h-4 rounded-sm border transition-all duration-300 ${
                      host.status === "healthy"
                        ? "bg-primary/20 border-primary/50 group-hover:bg-primary/40"
                        : host.status === "warn"
                          ? "bg-warning/20 border-warning/50 group-hover:bg-warning/40"
                          : "bg-destructive/20 border-destructive/50 group-hover:bg-destructive/40"
                    }`}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="h-14 border border-border bg-black/60 rounded-lg p-2.5 font-mono text-[10px] flex items-center justify-between text-muted-foreground relative z-25">
        {hoveredHost ? (
          <>
            <div>
              <span className="text-foreground font-semibold">
                {hoveredHost.host.name}
              </span>
              <span className="text-muted-foreground/60 ml-2">
                ({hoveredHost.regionCode})
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span>
                CPU:{" "}
                <strong
                  className={
                    hoveredHost.host.cpu > 70 ? "text-warning" : "text-primary"
                  }
                >
                  {hoveredHost.host.cpu}%
                </strong>
              </span>
              <span>
                Status:{" "}
                <strong
                  className={
                    hoveredHost.host.status === "healthy"
                      ? "text-primary"
                      : hoveredHost.host.status === "warn"
                        ? "text-warning"
                        : "text-destructive"
                  }
                >
                  {hoveredHost.host.status.toUpperCase()}
                </strong>
              </span>
            </div>
          </>
        ) : (
          <span className="text-muted-foreground/50 italic w-full text-center">
            Hover over nodes in the clusters to fetch status telemetry...
          </span>
        )}
      </div>
    </div>
  );
}

function VisualTabsPreview() {
  const [activeTab, setActiveTab] = useState<"topology" | "heatmap">(
    "topology",
  );

  return (
    <div className="card-surface rounded-xl p-6 relative overflow-hidden h-[420px] flex flex-col">
      <div className="absolute inset-0 grid-bg opacity-20 pointer-events-none" />

      {/* Tab controls */}
      <div className="flex items-center justify-between border-b border-border/40 pb-3 mb-4 relative z-10 shrink-0 select-none">
        <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
          // telemetry visualizer
        </span>
        <div className="flex bg-muted/50 p-0.5 rounded-md border border-border/50">
          <button
            onClick={() => setActiveTab("topology")}
            className={`px-3 py-1 text-[10px] font-mono rounded-sm transition-all ${
              activeTab === "topology"
                ? "bg-background text-primary shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Topology
          </button>
          <button
            onClick={() => setActiveTab("heatmap")}
            className={`px-3 py-1 text-[10px] font-mono rounded-sm transition-all ${
              activeTab === "heatmap"
                ? "bg-background text-primary shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Heatmap
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 min-h-0 relative z-10">
        {activeTab === "topology" ? <ArchPreview /> : <RegionHeatmap />}
      </div>
    </div>
  );
}

function ArchPreview() {
  const nodes = [
    {
      id: "gw",
      x: 50,
      y: 15,
      label: "edge-gateway",
      color: "primary",
      health: "healthy",
    },
    {
      id: "api",
      x: 25,
      y: 45,
      label: "api-core",
      color: "primary",
      health: "healthy",
    },
    {
      id: "auth",
      x: 75,
      y: 45,
      label: "auth-service",
      color: "primary",
      health: "healthy",
    },
    {
      id: "db",
      x: 15,
      y: 80,
      label: "postgres-db",
      color: "accent",
      health: "healthy",
    },
    {
      id: "cache",
      x: 50,
      y: 80,
      label: "redis-cache",
      color: "accent",
      health: "healthy",
    },
    {
      id: "q",
      x: 85,
      y: 80,
      label: "event-bus",
      color: "warning",
      health: "warn",
    },
  ];
  const links = [
    ["gw", "api"],
    ["gw", "auth"],
    ["api", "db"],
    ["api", "cache"],
    ["api", "q"],
    ["auth", "db"],
  ];
  const pos = Object.fromEntries(nodes.map((n) => [n.id, n]));

  const [packetProgress, setPacketProgress] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setPacketProgress((prev) => (prev >= 100 ? 0 : prev + 2));
    }, 40);
    return () => clearInterval(timer);
  }, []);

  return (
    <svg
      viewBox="0 0 100 100"
      className="w-full h-full relative"
      preserveAspectRatio="none"
    >
      {links.map(([a, b], i) => {
        const from = pos[a];
        const to = pos[b];
        const xDiff = to.x - from.x;
        const yDiff = to.y - from.y;
        const packetX = from.x + (xDiff * packetProgress) / 100;
        const packetY = from.y + (yDiff * packetProgress) / 100;
        return (
          <g key={i}>
            <line
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke="hsl(var(--border))"
              strokeWidth="0.3"
              strokeDasharray="1 1"
            />
            {packetProgress > 0 && packetProgress < 100 && (
              <circle
                cx={packetX}
                cy={packetY}
                r="0.6"
                fill="hsl(var(--primary))"
                className="shadow-glow"
              />
            )}
          </g>
        );
      })}
      {nodes.map((n) => (
        <g key={n.id} className="cursor-pointer group">
          <circle
            cx={n.x}
            cy={n.y}
            r="3.5"
            fill={
              n.health === "warn"
                ? "hsl(var(--warning))"
                : `hsl(var(--${n.color}))`
            }
            opacity="0.2"
            className="group-hover:scale-125 transition-transform duration-300"
          />
          <circle
            cx={n.x}
            cy={n.y}
            r="1.6"
            fill={
              n.health === "warn"
                ? "hsl(var(--warning))"
                : `hsl(var(--${n.color}))`
            }
          />
          <text
            x={n.x}
            y={n.y + 6}
            textAnchor="middle"
            fontSize="2.5"
            fill="hsl(var(--muted-foreground))"
            className="font-mono group-hover:fill-foreground transition-colors"
          >
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function FeatureCard({ icon: Icon, title, desc, renderStatus }: FeatureItem) {
  return (
    <div className="bg-card p-7 group hover:bg-card/65 transition-all relative overflow-hidden border-border/40 hover:border-primary/20 flex flex-col justify-between">
      <div>
        <div className="w-10 h-10 rounded-md border border-border bg-muted/40 grid place-items-center mb-5 group-hover:border-primary/40 group-hover:text-primary transition-colors">
          <Icon className="w-4 h-4" />
        </div>
        <h3 className="font-display text-lg font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
          {desc}
        </p>
      </div>
      {renderStatus?.()}
    </div>
  );
}

function ScrollReveal({
  children,
  className = "",
  delay = "0ms",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.05 },
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: delay }}
      className={`${className} transition-all duration-1000 cubic-bezier(0.16, 1, 0.3, 1) ${
        isVisible
          ? "opacity-100 translate-y-0 scale-100"
          : "opacity-0 translate-y-12 scale-[0.98] pointer-events-none"
      }`}
    >
      {children}
    </div>
  );
}
