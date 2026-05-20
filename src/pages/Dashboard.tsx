import { useEffect, useMemo, useRef, useState } from "react";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { MetricCard } from "@/components/app/MetricCard";
import { Activity, AlertTriangle, Clock, Cpu, GitCommit, Rocket, ShieldCheck, Zap } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusDot } from "@/components/app/StatusDot";
import { genSeries, incidents, services } from "@/lib/mock";
import { useTelemetryStream, type TelemetryDeploy, type TelemetryLog } from "@/hooks/useTelemetryStream";
import { cn } from "@/lib/utils";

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
  const [requests] = useState(() => genSeries(40, 800, 200));
  const [latency, setLatency] = useState(() => genSeries(40, 78, 28));
  const [resources, setResources] = useState(() => genSeries(24, 50, 20).map((p) => ({ t: p.t, cpu: p.value, mem: 55, net: 25 })));
  const [logs, setLogs] = useState<TelemetryLog[]>([]);
  const [deploys, setDeploys] = useState<TelemetryDeploy[]>([]);
  const [liveMetric, setLiveMetric] = useState<{ rps: number; latency: number; errorRate: number } | null>(null);
  const tickRef = useRef(0);

  const { state: wsState } = useTelemetryStream({
    onMessage: (msg) => {
      const tLabel = new Date(msg.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      if (msg.type === "metric") {
        const m = msg.payload;
        setLiveMetric({ rps: m.rps, latency: m.latency, errorRate: m.errorRate });
        // Throttle chart updates to ~every other tick to keep them readable
        tickRef.current++;
        if (tickRef.current % 1 === 0) {
          setLatency((p) => [...p.slice(1), { t: tLabel, value: m.latency }]);
          setResources((p) => [...p.slice(1), { t: tLabel, cpu: m.cpu, mem: m.mem, net: m.net }]);
        }
      } else if (msg.type === "log") {
        setLogs((p) => [msg.payload, ...p].slice(0, 24));
      } else if (msg.type === "deploy") {
        setDeploys((p) => [msg.payload, ...p].slice(0, 8));
      }
    },
  });

  const errorBars = useMemo(() => Array.from({ length: 14 }).map((_, i) => ({
    d: `d${i + 1}`,
    errors: Math.round(20 + Math.sin(i / 2) * 14 + Math.random() * 20),
  })), []);

  return (
    <DashboardLayout
      title="Operations Overview"
      subtitle="Realtime health across your engineering fleet"
      actions={
        <>
          <Badge variant="outline" className={cn(
            "font-mono text-[10px]",
            wsState === "open" ? "border-primary/40 text-primary bg-primary/5" :
            wsState === "connecting" ? "border-warning/40 text-warning bg-warning/5" :
            "border-destructive/40 text-destructive bg-destructive/5",
          )}>
            <span className={cn("pulse-dot w-1.5 h-1.5 rounded-full mr-1.5",
              wsState === "open" ? "bg-primary text-primary" :
              wsState === "connecting" ? "bg-warning text-warning" : "bg-destructive text-destructive")} />
            {wsState === "open" ? "LIVE · WS" : wsState === "connecting" ? "CONNECTING" : "OFFLINE"}
          </Badge>
          <Button variant="outline" size="sm" className="h-8 font-mono text-xs">Last 1h</Button>
          <Button size="sm" className="h-8 bg-gradient-primary text-primary-foreground"><Rocket className="w-3.5 h-3.5 mr-1.5" />New deploy</Button>
        </>
      }
    >
      {/* metric strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Uptime (30d)" value="99.97%" delta={0.02} icon={ShieldCheck} sub="SLO target 99.9%" />
        <MetricCard label="Active services" value="14" delta={7.7} icon={Cpu} sub="2 degraded · 1 down" />
        <MetricCard label="Requests / sec" value={liveMetric ? `${(liveMetric.rps / 1000).toFixed(1)}k` : "—"} delta={3.2} icon={Activity} sub="live · ws stream" />
        <MetricCard label="p95 latency" value={liveMetric ? `${liveMetric.latency}ms` : "—"} delta={-4.1} deltaGood="down" icon={Clock} sub="api-core · us-east-1" />
      </div>

      {/* main grid */}
      <div className="grid grid-cols-12 gap-4 mt-4">
        {/* Requests chart */}
        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-8">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold">Request volume</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Edge gateway · last 40 minutes</p>
            </div>
            <div className="flex gap-1 text-[10px] font-mono">
              {["1H", "6H", "24H", "7D"].map((p, i) => (
                <button key={p} className={cn("px-2 py-1 rounded border border-transparent", i === 0 && "border-border bg-muted/50 text-foreground", i !== 0 && "text-muted-foreground hover:text-foreground")}>{p}</button>
              ))}
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={requests} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="t" stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip {...chartTooltip} />
                <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#rg)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Incidents */}
        <div className="card-surface rounded-lg p-5 col-span-12 lg:col-span-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold">Active incidents</h3>
            <Badge variant="outline" className="text-xs">{incidents.filter(i => i.status !== "resolved").length} open</Badge>
          </div>
          <div className="space-y-3">
            {incidents.map((inc) => (
              <div key={inc.id} className="border border-border rounded-md p-3 hover:bg-muted/30 transition-colors cursor-pointer">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle className={cn("w-3 h-3 shrink-0",
                        inc.severity === "sev1" ? "text-destructive" : inc.severity === "sev2" ? "text-warning" : "text-muted-foreground")} />
                      <span className="text-[10px] font-mono uppercase text-muted-foreground">{inc.severity}</span>
                    </div>
                    <p className="text-sm mt-1 truncate">{inc.title}</p>
                    <div className="flex items-center gap-2 mt-1.5 text-[10px] text-muted-foreground font-mono">
                      <span>{inc.service}</span>
                      <span>·</span>
                      <span>{Math.round((Date.now() - inc.at.getTime()) / 60000)}m ago</span>
                    </div>
                  </div>
                  <Badge variant={inc.status === "open" ? "destructive" : inc.status === "ack" ? "outline" : "secondary"} className="text-[9px] uppercase">{inc.status}</Badge>
                </div>
              </div>
            ))}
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
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={latency} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="t" stroke="hsl(var(--muted-foreground))" fontSize={9} tickLine={false} axisLine={false} interval={6} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={9} tickLine={false} axisLine={false} />
                <Tooltip {...chartTooltip} />
                <Line type="monotone" dataKey="value" stroke="hsl(var(--accent))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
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
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={resources} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="t" stroke="hsl(var(--muted-foreground))" fontSize={9} tickLine={false} axisLine={false} interval={4} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={9} tickLine={false} axisLine={false} />
                <Tooltip {...chartTooltip} />
                <Area type="monotone" dataKey="cpu" stackId="1" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.2)" strokeWidth={1.5} />
                <Area type="monotone" dataKey="mem" stackId="1" stroke="hsl(var(--accent))" fill="hsl(var(--accent) / 0.2)" strokeWidth={1.5} />
                <Area type="monotone" dataKey="net" stackId="1" stroke="hsl(var(--warning))" fill="hsl(var(--warning) / 0.2)" strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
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
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={errorBars} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="d" stroke="hsl(var(--muted-foreground))" fontSize={9} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={9} tickLine={false} axisLine={false} />
                <Tooltip {...chartTooltip} />
                <Bar dataKey="errors" fill="hsl(var(--destructive) / 0.7)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Services table */}
        <div className="card-surface rounded-lg col-span-12 lg:col-span-7 overflow-hidden">
          <div className="p-5 pb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold">Services</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{services.length} components · click to inspect</p>
            </div>
            <Button variant="ghost" size="sm" className="text-xs">View all</Button>
          </div>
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
                {services.map((s) => (
                  <tr key={s.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-foreground">{s.name}</span>
                        <Badge variant="outline" className="text-[9px] uppercase">{s.kind}</Badge>
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">{s.region}</div>
                    </td>
                    <td className="px-3 py-3"><StatusDot status={s.status} /></td>
                    <td className="px-3 py-3 text-right">{s.uptime.toFixed(2)}%</td>
                    <td className="px-3 py-3 text-right">{s.latency}ms</td>
                    <td className={cn("px-5 py-3 text-right", s.errorRate > 1 && "text-destructive", s.errorRate > 0 && s.errorRate <= 1 && "text-warning")}>{s.errorRate.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live event feed */}
        <div className="card-surface rounded-lg col-span-12 lg:col-span-5 flex flex-col overflow-hidden max-h-[520px]">
          <div className="p-5 pb-3 flex items-center justify-between border-b border-border">
            <div>
              <h3 className="font-display font-semibold">Live event stream</h3>
              <p className="text-xs text-muted-foreground mt-0.5 font-mono">ws · /events/firehose</p>
            </div>
            <Badge variant="outline" className="border-primary/40 text-primary text-[10px] font-mono">
              <span className="pulse-dot inline-block w-1.5 h-1.5 rounded-full bg-primary text-primary mr-1.5" /> streaming
            </Badge>
          </div>
          <div className="flex-1 overflow-auto font-mono text-[11px] divide-y divide-border/40">
            {logs.map((l) => (
              <div key={l.id} className="px-5 py-2 hover:bg-muted/30 transition-colors flex items-start gap-3 animate-in-up">
                <span className="text-muted-foreground/60 shrink-0">{new Date(l.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                <span className={cn("uppercase font-semibold w-10 shrink-0",
                  l.level === "error" && "text-destructive",
                  l.level === "warn" && "text-warning",
                  l.level === "info" && "text-info",
                  l.level === "debug" && "text-muted-foreground")}>{l.level}</span>
                <span className="text-muted-foreground shrink-0">{l.service}</span>
                <span className="text-foreground/90 truncate">{l.message}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent deploys */}
        <div className="card-surface rounded-lg col-span-12 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold flex items-center gap-2"><GitCommit className="w-4 h-4 text-primary" /> Recent deployments</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Across all environments</p>
            </div>
            <Button variant="outline" size="sm" className="h-8 text-xs">View pipeline</Button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {deploys.slice(0, 4).map((d) => (
              <div key={d.id} className="border border-border rounded-md p-3 hover:border-primary/30 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">{d.service}</span>
                  <Badge variant={d.status === "failed" ? "destructive" : d.status === "running" ? "outline" : "secondary"} className="text-[9px] uppercase">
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
                  {Math.max(0, Math.round((Date.now() - new Date(d.at).getTime()) / 60000))}m ago · {d.duration}s
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function Legend({ dot, label }: { dot: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: `hsl(var(--${dot}))` }} />
      {label}
    </span>
  );
}
