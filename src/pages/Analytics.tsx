import { DashboardLayout } from "@/components/app/DashboardLayout";
import { MetricCard } from "@/components/app/MetricCard";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Sparkles, GitMerge, AlertCircle, Timer, TrendingUp } from "lucide-react";
import { genSeries } from "@/lib/mock";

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

const productivity = genSeries(20, 12, 6).map((p, i) => ({ ...p, prs: p.value, reviews: Math.round(p.value * 0.7 + Math.random() * 4) }));

const insights = [
  { title: "event-bus error rate spiked 4.2x vs baseline", severity: "warn", detail: "Started 22m ago. Correlated with deploy a4f8c12." },
  { title: "api-core p95 latency drifting up over 7 days", severity: "info", detail: "+18ms since last Tuesday. Likely cause: postgres query plan change." },
  { title: "Deploy success rate trending up week-over-week", severity: "good", detail: "94% → 97% across all environments." },
];

const tt = { contentStyle: { background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12, fontFamily: "JetBrains Mono, monospace" } };

export default function Analytics() {
  return (
    <DashboardLayout title="Analytics & Intelligence" subtitle="Engineering workflow insights & anomaly detection">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Deploy success" value="96.4%" delta={2.1} icon={GitMerge} sub="Last 30 days" />
        <MetricCard label="MTTR" value="14m" delta={-22} deltaGood="down" icon={Timer} sub="Mean time to recovery" />
        <MetricCard label="Incidents / wk" value="3.2" delta={-12} deltaGood="down" icon={AlertCircle} sub="3-week average" />
        <MetricCard label="Velocity" value="42 PR" delta={8.4} icon={TrendingUp} sub="Merged this week" />
      </div>

      {/* AI insights */}
      <div className="card-surface rounded-lg p-5 mt-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-glow opacity-40 pointer-events-none" />
        <div className="flex items-center justify-between mb-4 relative">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-gradient-primary grid place-items-center shadow-glow">
              <Sparkles className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-display font-semibold">Operational insights</h3>
              <p className="text-xs text-muted-foreground mt-0.5 font-mono">// generated from your event stream</p>
            </div>
          </div>
          <Badge variant="outline" className="border-primary/40 text-primary text-[10px] font-mono">BETA</Badge>
        </div>
        <div className="grid md:grid-cols-3 gap-3 relative">
          {insights.map((ins, i) => (
            <div key={i} className="border border-border rounded-md p-4 bg-card/60 hover:border-primary/40 transition-colors animate-in-up" style={{ animationDelay: `${i * 80}ms` }}>
              <Badge variant="outline" className={`text-[9px] uppercase mb-2 ${
                ins.severity === "warn" ? "border-warning/40 text-warning" :
                ins.severity === "good" ? "border-primary/40 text-primary" : "border-info/40 text-info"
              }`}>{ins.severity}</Badge>
              <p className="text-sm font-medium leading-snug">{ins.title}</p>
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{ins.detail}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4 mt-4">
        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-8">
          <h3 className="font-display font-semibold">Deployment success rate</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Daily · last 14 days</p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={successRate} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="d" stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip {...tt} />
                <Bar dataKey="success" stackId="a" fill="hsl(var(--primary))" radius={[0, 0, 0, 0]} />
                <Bar dataKey="failed" stackId="a" fill="hsl(var(--destructive) / 0.7)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-4">
          <h3 className="font-display font-semibold">Latency distribution</h3>
          <p className="text-xs text-muted-foreground mt-0.5">All requests · 24h</p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={latencyDist} dataKey="value" innerRadius={45} outerRadius={75} paddingAngle={3} stroke="hsl(var(--background))" strokeWidth={2}>
                  {latencyDist.map((d, i) => <Cell key={i} fill={`hsl(var(--${d.color}))`} />)}
                </Pie>
                <Tooltip {...tt} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-2">
            {latencyDist.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-xs font-mono">
                <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-sm" style={{ background: `hsl(var(--${d.color}))` }} /> {d.name}</span>
                <span className="text-muted-foreground">{d.value}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-6">
          <h3 className="font-display font-semibold">Incident frequency</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Weekly trend by severity</p>
          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incidentsTrend} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="w" stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip {...tt} />
                <Bar dataKey="sev1" stackId="i" fill="hsl(var(--destructive))" />
                <Bar dataKey="sev2" stackId="i" fill="hsl(var(--warning))" />
                <Bar dataKey="sev3" stackId="i" fill="hsl(var(--muted-foreground) / 0.5)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-6">
          <h3 className="font-display font-semibold">Engineering velocity</h3>
          <p className="text-xs text-muted-foreground mt-0.5">PRs merged vs reviews</p>
          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={productivity} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="pg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="pg2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="t" stroke="hsl(var(--muted-foreground))" fontSize={9} tickLine={false} axisLine={false} interval={3} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip {...tt} />
                <Area type="monotone" dataKey="prs" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#pg2)" />
                <Area type="monotone" dataKey="reviews" stroke="hsl(var(--accent))" strokeWidth={2} fill="url(#pg)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
