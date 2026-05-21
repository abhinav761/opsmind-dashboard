import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { services, type Service } from "@/lib/mock";
import { Badge } from "@/components/ui/badge";
import { StatusDot } from "@/components/app/StatusDot";
import { Boxes, Database, Globe, Layers, Server, Workflow, X } from "lucide-react";
import { cn } from "@/lib/utils";

// Manual positioning for a clean topology
const positions: Record<string, { x: number; y: number }> = {
  gw: { x: 50, y: 12 },
  "api-core": { x: 28, y: 38 },
  auth: { x: 72, y: 38 },
  events: { x: 28, y: 62 },
  ingest: { x: 72, y: 62 },
  postgres: { x: 16, y: 88 },
  redis: { x: 50, y: 88 },
  ml: { x: 84, y: 88 },
};

const kindIcons: Record<string, any> = {
  gateway: Globe,
  api: Server,
  worker: Workflow,
  db: Database,
  cache: Layers,
  queue: Boxes,
};

export default function Architecture() {
  const [selected, setSelected] = useState<Service | null>(null);
  const [filterKind, setFilterKind] = useState<string>("all");
  const [filterRegion, setFilterRegion] = useState<string>("all");

  const isMatch = (s: Service) => {
    const matchKind = filterKind === "all" || s.kind === filterKind;
    const matchRegion = filterRegion === "all" || s.region === filterRegion;
    return matchKind && matchRegion;
  };

  useEffect(() => {
    if (selected && !isMatch(selected)) {
      setSelected(null);
    }
  }, [filterKind, filterRegion, selected]);

  const links: [string, string][] = [];
  services.forEach(s => s.dependsOn?.forEach(d => {
    const target = services.find(x => x.id === d || x.name.includes(d));
    if (target) links.push([s.id, target.id]);
  }));

  const pos = (id: string) => positions[id] ?? positions[services.find(s => s.id === id)?.name ?? ""] ?? { x: 50, y: 50 };

  const linkMatches = (aId: string, bId: string) => {
    const serviceA = services.find(s => s.id === aId);
    const serviceB = services.find(s => s.id === bId);
    return serviceA && serviceB && isMatch(serviceA) && isMatch(serviceB);
  };

  return (
    <DashboardLayout
      title="Architecture"
      subtitle="Live service topology · click any node to inspect"
      actions={
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <select
              value={filterKind}
              onChange={(e) => setFilterKind(e.target.value)}
              className="h-8 px-2.5 rounded-md border border-border bg-muted/40 text-xs font-mono text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="all" className="bg-background text-foreground">All Tiers</option>
              <option value="gateway" className="bg-background text-foreground">Gateway</option>
              <option value="api" className="bg-background text-foreground">API Services</option>
              <option value="worker" className="bg-background text-foreground">Workers</option>
              <option value="db" className="bg-background text-foreground">Databases</option>
              <option value="cache" className="bg-background text-foreground">Cache</option>
              <option value="queue" className="bg-background text-foreground">Queues</option>
            </select>

            <select
              value={filterRegion}
              onChange={(e) => setFilterRegion(e.target.value)}
              className="h-8 px-2.5 rounded-md border border-border bg-muted/40 text-xs font-mono text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="all" className="bg-background text-foreground">All Regions</option>
              <option value="us-east-1" className="bg-background text-foreground">us-east-1</option>
              <option value="us-west-2" className="bg-background text-foreground">us-west-2</option>
              <option value="eu-west-1" className="bg-background text-foreground">eu-west-1</option>
            </select>
          </div>

          <div className="hidden sm:flex items-center gap-3 text-[10px] font-mono text-muted-foreground ml-2">
            <Legend color="primary" label="HEALTHY" />
            <Legend color="warning" label="DEGRADED" />
            <Legend color="destructive" label="DOWN" />
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-9 card-surface rounded-lg relative overflow-hidden" style={{ minHeight: 640 }}>
          <div className="absolute inset-0 grid-bg opacity-40" />
          <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
            {links.map(([a, b], i) => {
              const pa = pos(a), pb = pos(b);
              const sa = services.find(s => s.id === a);
              const sb = services.find(s => s.id === b);
              const stroke = sa?.status === "down" ? "hsl(var(--destructive))" : sa?.status === "degraded" ? "hsl(var(--warning))" : "hsl(var(--primary) / 0.5)";
              
              const matchA = sa ? isMatch(sa) : false;
              const matchB = sb ? isMatch(sb) : false;
              let lineOpacity = "0.08";
              if (matchA && matchB) {
                lineOpacity = "0.7";
              } else if (matchA || matchB) {
                lineOpacity = "0.3";
              }

              return (
                <g key={i}>
                  <line 
                    x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} 
                    stroke={stroke} strokeWidth="0.15" strokeDasharray="0.5 0.6" 
                    opacity={lineOpacity} 
                    className="transition-opacity duration-300"
                  />
                </g>
              );
            })}
          </svg>

          {services.map((s, idx) => {
            const p = positions[s.id] ?? positions[s.name] ?? { x: 50, y: 50 };
            const Icon = kindIcons[s.kind] ?? Server;
            const color = s.status === "down" ? "destructive" : s.status === "degraded" ? "warning" : "primary";
            const activeNode = isMatch(s);
            return (
              <button
                key={s.id}
                onClick={() => setSelected(s)}
                className={cn(
                  "absolute -translate-x-1/2 -translate-y-1/2 group animate-in-up transition-all duration-300",
                  selected?.id === s.id && "z-10",
                  !activeNode && "opacity-20 pointer-events-none scale-95"
                )}
                style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${idx * 50}ms` }}
              >
                <div className="relative">
                  <div className={cn(
                    "absolute inset-0 rounded-full blur-xl opacity-50 group-hover:opacity-100 transition-opacity",
                    `bg-${color}/40`
                  )} style={{ background: `hsl(var(--${color}) / 0.35)` }} />
                  <div className={cn(
                    "relative w-16 h-16 rounded-full border-2 grid place-items-center bg-card transition-all",
                    "group-hover:scale-110",
                    color === "primary" && "border-primary/60",
                    color === "warning" && "border-warning/60",
                    color === "destructive" && "border-destructive/60",
                    selected?.id === s.id && "ring-2 ring-offset-2 ring-offset-background ring-primary"
                  )}>
                    <Icon className={cn("w-5 h-5",
                      color === "primary" && "text-primary",
                      color === "warning" && "text-warning",
                      color === "destructive" && "text-destructive")} />
                    <div className="absolute -top-1 -right-1">
                      <StatusDot status={s.status} />
                    </div>
                  </div>
                </div>
                <div className="mt-2 text-center">
                  <div className="text-xs font-mono font-medium whitespace-nowrap">{s.name}</div>
                  <div className="text-[10px] text-muted-foreground font-mono">{s.latency}ms · {s.errorRate}%</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* inspector */}
        <div className="col-span-12 lg:col-span-3 card-surface rounded-lg p-5">
          {!selected ? (
            <div className="text-center py-12">
              <Boxes className="w-8 h-8 mx-auto text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground mt-3">Select a node to inspect</p>
              <p className="text-xs text-muted-foreground/60 mt-1 font-mono">{services.length} nodes · {links.length} links</p>
            </div>
          ) : (
            <div className="animate-in-up">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <Badge variant="outline" className="text-[10px] uppercase font-mono mb-2">{selected.kind}</Badge>
                  <h3 className="font-display font-semibold">{selected.name}</h3>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">{selected.region}</p>
                </div>
                <button onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex items-center gap-2 py-3 px-3 rounded-md bg-muted/30 border border-border">
                <StatusDot status={selected.status} />
                <span className="text-sm capitalize">{selected.status}</span>
              </div>
              <dl className="mt-4 space-y-3 text-sm">
                {[
                  ["Uptime", `${selected.uptime.toFixed(2)}%`],
                  ["p95 latency", `${selected.latency}ms`],
                  ["Error rate", `${selected.errorRate}%`],
                  ["Region", selected.region],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between py-2 border-b border-border/50 text-xs">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-mono">{v}</dd>
                  </div>
                ))}
              </dl>
              {selected.dependsOn && (
                <div className="mt-4">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Depends on</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.dependsOn.map(d => (
                      <Badge key={d} variant="outline" className="font-mono text-[10px]">{d}</Badge>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[10px] text-muted-foreground/60 font-mono mt-6">// 3d topology view coming soon</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: `hsl(var(--${color}))` }} />
      {label}
    </span>
  );
}
