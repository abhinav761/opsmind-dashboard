import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { StatusDot } from "@/components/app/StatusDot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { services as staticServices } from "@/lib/mock";
import { supabase } from "@/lib/supabase";
import { useAgentActivity } from "@/hooks/useAgentActivity";
import { cn } from "@/lib/utils";
import { ArrowLeft, Bot, GitCommit, ScrollText, Wand2, Waypoints } from "lucide-react";

const RANGES = {
  "15m": 15 * 60_000,
  "1h": 60 * 60_000,
  "6h": 6 * 3_600_000,
  "24h": 24 * 3_600_000,
  "7d": 7 * 24 * 3_600_000,
} as const;
type Range = keyof typeof RANGES;

type LogRow = { id: string; at: string; level: string; message: string };
type DeployRow = { id: string; at: string; sha: string; author: string; status: string; env: string };

/** Deterministic pseudo-random so a service/range renders a stable series. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function hash(str: string) {
  return str.split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
}

export default function ServiceDetail() {
  const { name = "" } = useParams();
  const svc = staticServices.find((s) => s.name === name);
  const [range, setRange] = useState<Range>("1h");
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [deploys, setDeploys] = useState<DeployRow[]>([]);
  const { events: agentEvents } = useAgentActivity(200);

  const since = useMemo(() => Date.now() - RANGES[range], [range]);

  useEffect(() => {
    const iso = new Date(since).toISOString();
    void supabase
      .from("telemetry_logs")
      .select("id,at,level,message")
      .eq("service", name)
      .gte("at", iso)
      .order("at", { ascending: false })
      .limit(100)
      .then(({ data }) => setLogs((data ?? []) as LogRow[]));
    void supabase
      .from("telemetry_deploys")
      .select("id,at,sha,author,status,env")
      .eq("service", name)
      .gte("at", iso)
      .order("at", { ascending: false })
      .limit(30)
      .then(({ data }) => setDeploys((data ?? []) as DeployRow[]));
  }, [name, since]);

  const series = useMemo(() => {
    const points = 40;
    const step = RANGES[range] / points;
    const rand = seeded(hash(name + range));
    const baseLat = svc?.latency || 50;
    const baseErr = svc?.errorRate ?? 0.1;
    return Array.from({ length: points }, (_, i) => {
      const t = since + i * step;
      const spike = i > points * 0.65 && i < points * 0.78 ? 1.8 : 1;
      return {
        t,
        label: new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        latency: Math.round(baseLat * (0.8 + rand() * 0.5) * spike),
        errors: +(baseErr * (0.6 + rand() * 0.9) * spike).toFixed(2),
        rps: Math.round(400 + rand() * 300),
      };
    });
  }, [name, range, since, svc]);

  const traces = useMemo(() => {
    const rand = seeded(hash(name + "traces" + range));
    const deps = svc?.dependsOn ?? [];
    return Array.from({ length: 6 }, (_, i) => {
      const total = Math.round((svc?.latency || 40) * (0.7 + rand() * 1.4));
      const spans = [
        { name: name, ms: total, offset: 0 },
        ...deps.slice(0, 3).map((d, j) => ({
          name: d,
          ms: Math.round(total * (0.15 + rand() * 0.35)),
          offset: Math.round(total * (0.1 + j * 0.2)),
        })),
      ];
      return {
        id: `tr-${hash(name + i).toString(16).slice(0, 8)}`,
        total,
        error: rand() < (svc?.errorRate ?? 0) / 20,
        spans,
      };
    });
  }, [name, range, svc]);

  const agentForService = useMemo(
    () =>
      agentEvents.filter(
        (e) =>
          new Date(e.at).getTime() >= since &&
          (e.summary?.includes(name) || e.tool.includes("incident") || e.tool.includes("log"))
      ),
    [agentEvents, name, since]
  );

  if (!svc) {
    return (
      <DashboardLayout title="Service not found">
        <p className="text-sm text-muted-foreground">
          No service named “{name}”.{" "}
          <Link to="/dashboard" className="text-primary underline">
            Back to dashboard
          </Link>
        </p>
      </DashboardLayout>
    );
  }

  const deployMarkers = deploys.map((d) => new Date(d.at).getTime());

  return (
    <DashboardLayout
      title={svc.name}
      subtitle={`${svc.kind} · ${svc.region} · depends on ${(svc.dependsOn ?? []).join(", ") || "nothing"}`}
      actions={
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border border-border p-0.5">
            {(Object.keys(RANGES) as Range[]).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={cn(
                  "rounded px-2.5 py-1 font-mono text-xs",
                  range === r ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {r}
              </button>
            ))}
          </div>
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link to="/rca">
              <Wand2 className="h-3.5 w-3.5" /> Analyze
            </Link>
          </Button>
        </div>
      }
    >
      <Link to="/architecture" className="mb-4 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> Service map
      </Link>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { k: "Status", v: <span className="flex items-center gap-2"><StatusDot status={svc.status} />{svc.status}</span> },
          { k: "Uptime", v: `${svc.uptime}%` },
          { k: "p95 latency", v: `${svc.latency}ms` },
          { k: "Error rate", v: `${svc.errorRate}%` },
        ].map((m) => (
          <div key={m.k} className="card-surface rounded-xl p-4">
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{m.k}</div>
            <div className="mt-1 font-mono text-lg capitalize">{m.v}</div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-12 gap-4">
        {(
          [
            { key: "latency", label: "Latency (ms)", color: "hsl(var(--accent))" },
            { key: "errors", label: "Error rate (%)", color: "hsl(var(--destructive))" },
          ] as const
        ).map((c) => (
          <div key={c.key} className="card-surface col-span-12 rounded-xl p-4 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold">{c.label}</h3>
              <span className="text-[11px] text-muted-foreground">dashed lines = deploys</span>
            </div>
            <div className="mt-3 h-48">
              <ResponsiveContainer>
                <AreaChart data={series}>
                  <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} tickFormatter={(t) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} stroke="hsl(var(--muted-foreground))" fontSize={10} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} width={36} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", fontSize: 12 }}
                    labelFormatter={(t) => new Date(t as number).toLocaleString()}
                  />
                  {deployMarkers.map((t) => (
                    <ReferenceLine key={t} x={t} stroke="hsl(var(--primary))" strokeDasharray="4 3" />
                  ))}
                  <Area dataKey={c.key} stroke={c.color} fill={c.color} fillOpacity={0.15} strokeWidth={1.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}

        <div className="card-surface col-span-12 rounded-xl p-4 lg:col-span-7">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
            <Waypoints className="h-4 w-4 text-accent" /> Sample traces
          </h3>
          <div className="mt-3 space-y-3">
            {traces.map((tr) => (
              <div key={tr.id} className="space-y-1">
                <div className="flex justify-between font-mono text-[11px]">
                  <span className={tr.error ? "text-destructive" : "text-muted-foreground"}>
                    {tr.id} {tr.error && "· error"}
                  </span>
                  <span>{tr.total}ms</span>
                </div>
                {tr.spans.map((s, i) => (
                  <div key={i} className="relative h-4 rounded bg-muted/30">
                    <div
                      className={cn("absolute h-4 rounded", i === 0 ? "bg-primary/40" : "bg-accent/40")}
                      style={{ left: `${(s.offset / tr.total) * 100}%`, width: `${Math.max(3, (s.ms / tr.total) * 100)}%` }}
                    />
                    <span className="absolute left-1 top-0 font-mono text-[10px] leading-4">{s.name} · {s.ms}ms</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="card-surface col-span-12 rounded-xl p-4 lg:col-span-5">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
            <GitCommit className="h-4 w-4 text-primary" /> Deployments
          </h3>
          <div className="mt-3 space-y-2">
            {deploys.length === 0 && <p className="text-xs text-muted-foreground">No deploys in this window.</p>}
            {deploys.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2 text-xs">
                <span className="font-mono">{d.sha.slice(0, 7)} · {d.author}</span>
                <span className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px]">{d.env}</Badge>
                  <span className={d.status === "failed" ? "text-destructive" : d.status === "success" ? "text-primary" : "text-warning"}>{d.status}</span>
                  <span className="text-muted-foreground">{new Date(d.at).toLocaleTimeString()}</span>
                </span>
              </div>
            ))}
          </div>

          <h3 className="mt-5 flex items-center gap-2 font-display text-sm font-semibold">
            <Bot className="h-4 w-4 text-accent" /> Agent activity
          </h3>
          <div className="mt-3 space-y-2">
            {agentForService.length === 0 && <p className="text-xs text-muted-foreground">No agent calls in this window.</p>}
            {agentForService.slice(0, 8).map((e) => (
              <div key={e.id} className="flex justify-between text-xs">
                <span className={cn("font-mono", e.status === "error" && "text-destructive")}>{e.agent}/{e.tool}</span>
                <span className="text-muted-foreground">{e.duration_ms}ms · {new Date(e.at).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-surface col-span-12 rounded-xl p-4">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
            <ScrollText className="h-4 w-4" /> Logs
          </h3>
          <div className="mt-3 max-h-80 overflow-auto font-mono text-xs">
            {logs.length === 0 && <p className="text-muted-foreground">No logs stored for this service in this window.</p>}
            {logs.map((l) => (
              <div key={l.id} className="flex gap-3 border-b border-border/40 py-1">
                <span className="text-muted-foreground">{new Date(l.at).toLocaleTimeString()}</span>
                <span className={cn("w-12 uppercase", l.level === "error" ? "text-destructive" : l.level === "warn" ? "text-warning" : "text-muted-foreground")}>{l.level}</span>
                <span>{l.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
