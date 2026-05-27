import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Activity, Network, Gauge, GitBranch, Shield, Sparkles, Github, Zap, Boxes, LineChart, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/Logo";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { genSeries } from "@/lib/mock";
import { getTelemetryUrl } from "@/hooks/useTelemetryStream";

const mini = genSeries(40, 60, 28);

const features = [
  { icon: Gauge, title: "Realtime Metrics", desc: "Sub-second telemetry pipelines from edge to database, visualized as you breathe." },
  { icon: Network, title: "Service Graph", desc: "Live dependency map with health propagation and anomaly hotspots." },
  { icon: GitBranch, title: "Deploy Intelligence", desc: "Correlate deploys with regressions. Catch bad releases before users do." },
  { icon: Activity, title: "Event Stream", desc: "Unified log + event feed across every service in your fleet." },
  { icon: Shield, title: "Incident Response", desc: "Sev-aware paging with on-call rotations and post-mortems built in." },
  { icon: Sparkles, title: "AI Insights", desc: "Pattern detection and operational suggestions trained on your stack." },
];

export default function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-x-hidden pt-20">
      {/* background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="grid-bg-3d" />
      </div>
      <div className="absolute inset-0 bg-gradient-radial pointer-events-none" />

      {/* nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/30 bg-background/80 backdrop-blur-md px-4 lg:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-4 md:gap-8 text-xs md:text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#platform" className="hover:text-foreground transition-colors">Platform</a>
            <a href="#architecture" className="hover:text-foreground transition-colors">Architecture</a>
            <a href="#docs" className="hover:text-foreground transition-colors">Docs</a>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="text-muted-foreground text-xs md:text-sm h-8 px-2 sm:px-3">
              <Link to="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm" className="bg-gradient-primary text-primary-foreground font-medium shadow-glow hover:opacity-90 text-xs md:text-sm h-8 px-3">
              <Link to="/dashboard">Launch console <ArrowRight className="w-3.5 h-3.5 ml-1" /></Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* hero */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 pt-16 lg:pt-24 pb-20">
        <ScrollReveal delay="100ms">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/60 backdrop-blur text-xs text-muted-foreground mb-8">
              <span className="pulse-dot inline-block w-1.5 h-1.5 rounded-full bg-primary text-primary" />
              <span className="font-mono">v0.1 · early access open</span>
            </div>
            <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-bold leading-[0.95] tracking-tight">
              The operations<br />
              console for<br />
              <span className="glow-text">engineering teams.</span>
            </h1>
            <p className="mt-8 text-lg lg:text-xl text-muted-foreground max-w-2xl leading-relaxed">
              OpsMind unifies realtime infrastructure monitoring, deploy intelligence,
              and workflow analytics into one dark, fast, and beautifully designed
              command surface.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="bg-gradient-primary text-primary-foreground hover:opacity-90 shadow-glow font-medium h-12 px-6">
                <Link to="/dashboard">Open Dashboard <ArrowRight className="w-4 h-4 ml-1.5" /></Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 px-6 border-border bg-card/40 backdrop-blur">
                <a href="https://github.com/opsmind/opsmind" target="_blank" rel="noopener noreferrer">
                  <Github className="w-4 h-4 mr-2" /> Star on GitHub
                </a>
              </Button>
            </div>

            {/* stats strip */}
            <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl">
              {[
                { k: "99.99%", v: "Uptime SLA" },
                { k: "<80ms", v: "p95 latency" },
                { k: "1.2M", v: "events / sec" },
                { k: "24/7", v: "Observability" },
              ].map((s) => (
                <div key={s.v}>
                  <div className="font-display text-2xl font-bold">{s.k}</div>
                  <div className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">{s.v}</div>
                </div>
              ))}
            </div>
          </div>
        </ScrollReveal>

        {/* product preview */}
        <ScrollReveal delay="250ms" className="mt-24">
          <div id="platform" className="relative perspective-3d">
            <div className="absolute -inset-x-10 -top-10 -bottom-10 bg-gradient-glow opacity-50 blur-3xl pointer-events-none" />
            <div className="relative card-surface rounded-xl overflow-hidden card-3d float-3d">
              <div className="border-b border-border px-4 py-2.5 flex items-center gap-2 bg-muted/30">
                <div className="flex gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-destructive/60" />
                  <span className="w-3 h-3 rounded-full bg-warning/60" />
                  <span className="w-3 h-3 rounded-full bg-primary/60" />
                </div>
                <span className="text-xs text-muted-foreground font-mono ml-3">opsmind.io / dashboard</span>
              </div>
              <div className="grid grid-cols-12 gap-px bg-border">
                <div className="col-span-3 bg-sidebar p-4 hidden md:block">
                  {["Dashboard", "Projects", "Architecture", "Activity", "Analytics"].map((i, idx) => (
                    <div key={i} className={`text-xs py-2 px-2 rounded ${idx === 0 ? "bg-sidebar-accent text-foreground border-l-2 border-primary" : "text-muted-foreground"}`}>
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
                      <div key={m.l} className="border border-border rounded-lg p-3">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{m.l}</div>
                        <div className={`font-display text-xl font-bold mt-1 ${m.c}`}>{m.v}</div>
                      </div>
                    ))}
                  </div>
                  <div className="h-44 -mx-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={mini}>
                        <defs>
                          <linearGradient id="hg" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.5} />
                            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#hg)" />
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
      <section id="features" className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 py-24 border-t border-border">
        <ScrollReveal>
          <div className="max-w-2xl mb-14">
            <div className="text-xs font-mono text-primary uppercase tracking-widest mb-3">// the platform</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight">Built for engineers who ship.</h2>
            <p className="text-muted-foreground mt-4 text-lg">
              Everything you need to operate modern software — from a single, unified surface.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border rounded-xl overflow-hidden border border-border">
            {features.map((f) => (
              <div key={f.title} className="bg-card p-7 group hover:bg-card/60 transition-colors">
                <div className="w-10 h-10 rounded-md border border-border bg-muted/40 grid place-items-center mb-5 group-hover:border-primary/40 group-hover:text-primary transition-colors">
                  <f.icon className="w-4 h-4" />
                </div>
                <h3 className="font-display text-lg font-semibold">{f.title}</h3>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* architecture preview */}
      <section id="architecture" className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 py-24 border-t border-border">
        <ScrollReveal>
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="text-xs font-mono text-accent uppercase tracking-widest mb-3">// system design</div>
              <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight">See your stack as one living system.</h2>
              <p className="text-muted-foreground mt-5 text-lg leading-relaxed">
                The architecture canvas renders your fleet as a graph of services,
                colored by realtime health. Drill into a node to inspect deploys,
                dependencies, and incident impact in context.
              </p>
              <ul className="mt-8 space-y-3 text-sm">
                {[
                  { i: Boxes, t: "Auto-discovered service topology" },
                  { i: Zap, t: "WebSocket-streamed health updates" },
                  { i: LineChart, t: "Inline latency and error sparklines" },
                  { i: Terminal, t: "One-click drilldown into logs" },
                ].map((x) => (
                  <li key={x.t} className="flex items-center gap-3 text-muted-foreground">
                    <x.i className="w-4 h-4 text-primary" /> {x.t}
                  </li>
                ))}
              </ul>
              <Button asChild className="mt-8 bg-gradient-primary text-primary-foreground shadow-glow">
                <Link to="/architecture">Explore the architecture map <ArrowRight className="w-4 h-4 ml-1.5" /></Link>
              </Button>
            </div>
            <div className="perspective-3d col-span-1">
              <div className="card-surface rounded-xl p-8 relative overflow-hidden h-[420px] card-3d float-3d" style={{ animationDelay: "1s" }}>
                <div className="absolute inset-0 grid-bg opacity-30" />
                <ArchPreview />
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* docs */}
      <section id="docs" className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 py-24 border-t border-border">
        <ScrollReveal>
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            <div className="max-w-xl">
              <div className="text-xs font-mono text-primary uppercase tracking-widest mb-3">// developer guides</div>
              <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight">API & Integration Docs</h2>
              <p className="text-muted-foreground mt-5 text-lg leading-relaxed">
                Integrate your own services with OpsMind's streaming architecture. Connect directly to the Edge telemetry stream or ingest data directly into PostgreSQL.
              </p>
              <div className="mt-8 space-y-4">
                <div>
                  <h4 className="font-semibold text-sm text-foreground">WebSocket Endpoint</h4>
                  <p className="text-xs text-muted-foreground mt-1 font-mono">{getTelemetryUrl()}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-foreground">Database Ingestion</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    Insert directly into the <code>public.telemetry_metrics</code> or <code>public.telemetry_logs</code> tables to broadcast live updates to all open dashboards instantly.
                  </p>
                </div>
              </div>
            </div>
            <div className="card-surface rounded-xl border border-border p-6 font-mono text-xs">
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-border">
                <span className="text-muted-foreground">// Setup Guide</span>
                <span className="text-[10px] bg-muted px-2 py-0.5 rounded text-muted-foreground">sh</span>
              </div>
              <div className="space-y-4 text-muted-foreground">
                <div>
                  <span className="text-primary"># 1. Install dependencies</span>
                  <pre className="text-foreground mt-1 bg-muted/40 p-2.5 rounded border border-border/50">npm install</pre>
                </div>
                <div>
                  <span className="text-primary"># 2. Configure environment</span>
                  <pre className="text-foreground mt-1 bg-muted/40 p-2.5 rounded border border-border/50">cp .env.example .env</pre>
                </div>
                <div>
                  <span className="text-primary"># 3. Deploy Supabase DB and Realtime</span>
                  <pre className="text-foreground mt-1 bg-muted/40 p-2.5 rounded border border-border/50">npx supabase db push</pre>
                </div>
                <div>
                  <span className="text-primary"># 4. Start local development server</span>
                  <pre className="text-foreground mt-1 bg-muted/40 p-2.5 rounded border border-border/50">npm run dev</pre>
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
                Start operating like<br /><span className="glow-text">a senior team.</span>
              </h2>
              <p className="text-muted-foreground mt-5 max-w-xl mx-auto">
                Open the OpsMind console and explore a fully simulated production stack.
              </p>
              <Button asChild size="lg" className="mt-8 bg-gradient-primary text-primary-foreground shadow-glow h-12 px-8">
                <Link to="/dashboard">Launch console <ArrowRight className="w-4 h-4 ml-1.5" /></Link>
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
          <span>status: operational</span>
          <span>region: us-east-1</span>
        </div>
      </footer>
    </div>
  );
}

function ArchPreview() {
  const nodes = [
    { id: "gw", x: 50, y: 15, label: "gateway", color: "primary" },
    { id: "api", x: 25, y: 45, label: "api-core", color: "primary" },
    { id: "auth", x: 75, y: 45, label: "auth", color: "primary" },
    { id: "db", x: 15, y: 80, label: "postgres", color: "accent" },
    { id: "cache", x: 50, y: 80, label: "redis", color: "accent" },
    { id: "q", x: 85, y: 80, label: "events", color: "warning" },
  ];
  const links = [["gw", "api"], ["gw", "auth"], ["api", "db"], ["api", "cache"], ["api", "q"], ["auth", "db"]];
  const pos = Object.fromEntries(nodes.map(n => [n.id, n]));
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full relative" preserveAspectRatio="none">
      {links.map(([a, b], i) => (
        <line key={i} x1={pos[a].x} y1={pos[a].y} x2={pos[b].x} y2={pos[b].y}
          stroke="hsl(var(--border))" strokeWidth="0.3" strokeDasharray="1 1" />
      ))}
      {nodes.map((n) => (
        <g key={n.id}>
          <circle cx={n.x} cy={n.y} r="3.5" fill={`hsl(var(--${n.color}))`} opacity="0.2" />
          <circle cx={n.x} cy={n.y} r="1.6" fill={`hsl(var(--${n.color}))`} />
          <text x={n.x} y={n.y + 6} textAnchor="middle" fontSize="2.2" fill="hsl(var(--muted-foreground))" className="font-mono">{n.label}</text>
        </g>
      ))}
    </svg>
  );
}

function ScrollReveal({ children, className = "", delay = "0ms" }: { children: React.ReactNode; className?: string; delay?: string }) {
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
      { threshold: 0.05 }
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
        isVisible ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-12 scale-[0.98] pointer-events-none"
      }`}
    >
      {children}
    </div>
  );
}
