import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { services, type Service } from "@/lib/mock";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusDot } from "@/components/app/StatusDot";
import {
  Boxes,
  Database,
  Globe,
  Layers,
  Server,
  Workflow,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDashboardFilters } from "@/hooks/useDashboardFilters";
import {
  MultiSelect,
  ALL_SERVICES,
  ALL_ENVS,
  type ServiceName,
  type EnvName,
} from "@/components/app/TargetSelector";

// Default positioning for a clean topology
const defaultPositions: Record<string, { x: number; y: number }> = {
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
  const [viewMode, setViewMode] = useState<"2D" | "3D">("2D");

  const {
    selectedServices,
    setSelectedServices,
    selectedEnvs,
    setSelectedEnvs,
  } = useDashboardFilters();

  const nodePositions = defaultPositions;
  const containerRef = useRef<HTMLDivElement>(null);

  const isMatch = (s: Service) => {
    const matchService =
      selectedServices.length === 0 ||
      selectedServices.includes(s.name as ServiceName);
    const matchEnv =
      selectedEnvs.length === 0 ||
      (s.envs && s.envs.some((e) => selectedEnvs.includes(e as EnvName)));
    const matchKind = filterKind === "all" || s.kind === filterKind;
    const matchRegion = filterRegion === "all" || s.region === filterRegion;
    return matchService && matchEnv && matchKind && matchRegion;
  };

  useEffect(() => {
    if (selected && !isMatch(selected)) {
      setSelected(null);
    }
  }, [filterKind, filterRegion, selectedServices, selectedEnvs, selected]);

  const links: [string, string][] = [];
  services.forEach((s) =>
    s.dependsOn?.forEach((d) => {
      const target = services.find((x) => x.id === d || x.name.includes(d));
      if (target) links.push([s.id, target.id]);
    }),
  );

  const pos = (id: string) =>
    nodePositions[id] ??
    nodePositions[services.find((s) => s.id === id)?.name ?? ""] ?? {
      x: 50,
      y: 50,
    };

  const linkMatches = (aId: string, bId: string) => {
    const serviceA = services.find((s) => s.id === aId);
    const serviceB = services.find((s) => s.id === bId);
    return serviceA && serviceB && isMatch(serviceA) && isMatch(serviceB);
  };

  return (
    <DashboardLayout
      title="Architecture"
      subtitle="Live service topology · click any node to inspect"
      actions={
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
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

            {/* View Mode Toggle */}
            <div className="flex items-center bg-muted/40 p-0.5 rounded-lg border border-border h-8 mr-1 ml-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode("2D")}
                className={cn(
                  "h-7 px-3 text-xs font-medium font-sans transition-all rounded-md",
                  viewMode === "2D"
                    ? "bg-background text-foreground shadow-sm hover:bg-background hover:text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-transparent",
                )}
              >
                2D Grid
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode("3D")}
                className={cn(
                  "h-7 px-3 text-xs font-medium font-sans transition-all rounded-md",
                  viewMode === "3D"
                    ? "bg-background text-foreground shadow-sm hover:bg-background hover:text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-transparent",
                )}
              >
                3D Stack
              </Button>
            </div>

            <select
              aria-label="Filter services by type"
              value={filterKind}
              onChange={(e) => setFilterKind(e.target.value)}
              className="h-8 px-2.5 rounded-md border border-border bg-muted/40 text-xs font-mono text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="all" className="bg-background text-foreground">
                All Tiers
              </option>
              <option value="gateway" className="bg-background text-foreground">
                Gateway
              </option>
              <option value="api" className="bg-background text-foreground">
                API Services
              </option>
              <option value="worker" className="bg-background text-foreground">
                Workers
              </option>
              <option value="db" className="bg-background text-foreground">
                Databases
              </option>
              <option value="cache" className="bg-background text-foreground">
                Cache
              </option>
              <option value="queue" className="bg-background text-foreground">
                Queues
              </option>
            </select>

            <select
              aria-label="Filter services by region"
              value={filterRegion}
              onChange={(e) => setFilterRegion(e.target.value)}
              className="h-8 px-2.5 rounded-md border border-border bg-muted/40 text-xs font-mono text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="all" className="bg-background text-foreground">
                All Regions
              </option>
              <option
                value="us-east-1"
                className="bg-background text-foreground"
              >
                us-east-1
              </option>
              <option
                value="us-west-2"
                className="bg-background text-foreground"
              >
                us-west-2
              </option>
              <option
                value="eu-west-1"
                className="bg-background text-foreground"
              >
                eu-west-1
              </option>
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
        <div
          ref={containerRef}
          className="col-span-12 lg:col-span-9 card-surface rounded-lg relative overflow-hidden"
          style={{ minHeight: 640 }}
        >
          {viewMode === "2D" ? (
            <>
              <div className="absolute inset-0 grid-bg opacity-40" />
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 w-full h-full"
                preserveAspectRatio="none"
              >
                {links.map(([a, b], i) => {
                  const pa = pos(a),
                    pb = pos(b);
                  const sa = services.find((s) => s.id === a);
                  const sb = services.find((s) => s.id === b);
                  const stroke =
                    sa?.status === "down"
                      ? "hsl(var(--destructive))"
                      : sa?.status === "degraded"
                        ? "hsl(var(--warning))"
                        : "hsl(var(--primary) / 0.5)";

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
                        x1={pa.x}
                        y1={pa.y}
                        x2={pb.x}
                        y2={pb.y}
                        stroke={stroke}
                        strokeWidth="0.15"
                        strokeDasharray="0.5 0.6"
                        opacity={lineOpacity}
                        className="transition-opacity duration-300"
                      />
                    </g>
                  );
                })}
              </svg>

              {services.map((s, idx) => {
                const p = pos(s.id);
                const Icon = kindIcons[s.kind] ?? Server;
                const color =
                  s.status === "down"
                    ? "destructive"
                    : s.status === "degraded"
                      ? "warning"
                      : "primary";
                const activeNode = isMatch(s);
                return (
                  <button
                    key={s.id}
                    onClick={() => setSelected(s)}
                    className={cn(
                      "absolute -translate-x-1/2 -translate-y-1/2 group animate-in-up transition-all duration-300",
                      selected?.id === s.id && "z-10",
                      !activeNode && "opacity-20 pointer-events-none scale-95",
                    )}
                    style={{
                      left: `${p.x}%`,
                      top: `${p.y}%`,
                      animationDelay: `${idx * 50}ms`,
                    }}
                  >
                    <div className="relative">
                      <div
                        className={cn(
                          "absolute inset-0 rounded-full blur-xl opacity-50 group-hover:opacity-100 transition-opacity",
                          `bg-${color}/40`,
                        )}
                        style={{ background: `hsl(var(--${color}) / 0.35)` }}
                      />
                      <div
                        className={cn(
                          "relative w-16 h-16 rounded-full border-2 grid place-items-center bg-card transition-all",
                          "group-hover:scale-110",
                          color === "primary" && "border-primary/60",
                          color === "warning" && "border-warning/60",
                          color === "destructive" && "border-destructive/60",
                          selected?.id === s.id &&
                            "ring-2 ring-offset-2 ring-offset-background ring-primary",
                        )}
                      >
                        <Icon
                          className={cn(
                            "w-5 h-5",
                            color === "primary" && "text-primary",
                            color === "warning" && "text-warning",
                            color === "destructive" && "text-destructive",
                          )}
                        />
                        <div className="absolute -top-1 -right-1">
                          <StatusDot status={s.status} />
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 text-center">
                      <div className="text-xs font-mono font-medium whitespace-nowrap">
                        {s.name}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono">
                        {s.latency}ms · {s.errorRate}%
                      </div>
                    </div>
                  </button>
                );
              })}
            </>
          ) : (
            <Topology3D
              services={services}
              nodePositions={nodePositions}
              selected={selected}
              setSelected={setSelected}
              filterKind={filterKind}
              filterRegion={filterRegion}
              selectedServices={selectedServices}
              selectedEnvs={selectedEnvs}
            />
          )}
        </div>

        {/* inspector */}
        <div className="col-span-12 lg:col-span-3 card-surface rounded-lg p-5">
          {!selected ? (
            <div className="text-center py-12">
              <Boxes className="w-8 h-8 mx-auto text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground mt-3">
                Select a node to inspect
              </p>
              <p className="text-xs text-muted-foreground/60 mt-1 font-mono">
                {services.length} nodes · {links.length} links
              </p>
            </div>
          ) : (
            <div className="animate-in-up">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <Badge
                    variant="outline"
                    className="text-[10px] uppercase font-mono mb-2"
                  >
                    {selected.kind}
                  </Badge>
                  <h3 className="font-display font-semibold">
                    {selected.name}
                  </h3>
                  <Link
                    to={`/services/${selected.name}`}
                    className="text-[11px] text-primary hover:underline"
                  >
                    Open service details →
                  </Link>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    {selected.region}
                  </p>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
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
                  <div
                    key={k}
                    className="flex items-center justify-between py-2 border-b border-border/50 text-xs"
                  >
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-mono">{v}</dd>
                  </div>
                ))}
              </dl>
              {selected.dependsOn && (
                <div className="mt-4">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">
                    Depends on
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.dependsOn.map((d) => (
                      <Badge
                        key={d}
                        variant="outline"
                        className="font-mono text-[10px]"
                      >
                        {d}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[10px] text-muted-foreground/60 font-mono mt-6">
                // Click & drag mouse to rotate 3D camera
              </p>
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
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ background: `hsl(var(--${color}))` }}
      />
      {label}
    </span>
  );
}

// ----------------------------------------------------
// 3D Topology View Component using HTML5 Canvas & projection
// ----------------------------------------------------
interface Topology3DProps {
  services: Service[];
  nodePositions: Record<string, { x: number; y: number }>;
  selected: Service | null;
  setSelected: (s: Service | null) => void;
  filterKind: string;
  filterRegion: string;
  selectedServices: ServiceName[];
  selectedEnvs: EnvName[];
}

function Topology3D({
  services,
  nodePositions,
  selected,
  setSelected,
  filterKind,
  filterRegion,
  selectedServices,
  selectedEnvs,
}: Topology3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const yawRef = useRef<number>(-0.6);
  const pitchRef = useRef<number>(-0.45);
  const isDraggingRef = useRef<boolean>(false);
  const dragStartRef = useRef<{
    x: number;
    y: number;
    yaw: number;
    pitch: number;
    time: number;
  }>({
    x: 0,
    y: 0,
    yaw: 0,
    pitch: 0,
    time: 0,
  });
  const clickStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const lastPointerRef = useRef<{ x: number; y: number; time: number }>({
    x: 0,
    y: 0,
    time: 0,
  });
  const yawVelocityRef = useRef<number>(0);
  const pitchVelocityRef = useRef<number>(0);
  const hoveredNodeIdRef = useRef<string | null>(null);
  const mouseRef = useRef<{ x: number; y: number }>({ x: -1000, y: -1000 });

  const servicesRef = useRef(services);
  const nodePositionsRef = useRef(nodePositions);
  const selectedRef = useRef(selected);
  const filterKindRef = useRef(filterKind);
  const filterRegionRef = useRef(filterRegion);
  const selectedServicesRef = useRef(selectedServices);
  const selectedEnvsRef = useRef(selectedEnvs);

  useEffect(() => {
    servicesRef.current = services;
    nodePositionsRef.current = nodePositions;
    selectedRef.current = selected;
    filterKindRef.current = filterKind;
    filterRegionRef.current = filterRegion;
    selectedServicesRef.current = selectedServices;
    selectedEnvsRef.current = selectedEnvs;
  }, [
    services,
    nodePositions,
    selected,
    filterKind,
    filterRegion,
    selectedServices,
    selectedEnvs,
  ]);

  const project = (
    x3d: number,
    y3d: number,
    z3d: number,
    yaw: number,
    pitch: number,
    width: number,
    height: number,
  ) => {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const x1 = x3d * cosY - y3d * sinY;
    const y1 = x3d * sinY + y3d * cosY;
    const z1 = z3d;

    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const xr = x1;
    const yr = y1 * cosP - z1 * sinP;
    const zr = y1 * sinP + z1 * cosP;

    const D = 600;
    const F = 480;

    const scale = F / Math.max(100, yr + D);
    const screenX = width / 2 + xr * scale;
    const screenY = height / 2 - zr * scale;

    return { screenX, screenY, scale, depth: yr };
  };

  const getTierHeight = (kind: string): number => {
    switch (kind) {
      case "gateway":
        return 140;
      case "api":
        return 60;
      case "queue":
        return 0;
      case "worker":
        return -50;
      case "cache":
        return -100;
      case "db":
        return -150;
      default:
        return 0;
    }
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case "healthy":
        return "hsl(160, 84%, 52%)";
      case "degraded":
        return "hsl(38, 95%, 58%)";
      case "down":
        return "hsl(0, 84%, 60%)";
      default:
        return "hsl(215, 14%, 55%)";
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let animationId: number;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
    };

    window.addEventListener("resize", handleResize);
    handleResize();

    const loop = (timestamp: number) => {
      if (!canvas || !ctx) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const width = rect.width;
      const height = rect.height;

      // Update camera rotation dynamics
      if (isDraggingRef.current) {
        // Updated on pointermove
      } else {
        // Slow constant drift when idle
        yawRef.current += 0.0012;

        // Apply inertial velocity
        yawRef.current += yawVelocityRef.current;
        pitchRef.current = Math.max(
          -1.4,
          Math.min(1.4, pitchRef.current + pitchVelocityRef.current),
        );

        // Decay velocity
        yawVelocityRef.current *= 0.92;
        pitchVelocityRef.current *= 0.92;

        // Easing back to standard pitch viewpoint
        const targetPitch = -0.4;
        pitchRef.current += (targetPitch - pitchRef.current) * 0.01;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(dpr, dpr);

      const yaw = yawRef.current;
      const pitch = pitchRef.current;

      // 1. Draw 3D Grid floor (at bottom DB layer -190)
      ctx.strokeStyle = "rgba(148, 163, 184, 0.04)";
      ctx.lineWidth = 1;
      const gridZ = -190;
      for (let g = -300; g <= 300; g += 50) {
        const p1 = project(g, -300, gridZ, yaw, pitch, width, height);
        const p2 = project(g, 300, gridZ, yaw, pitch, width, height);
        ctx.beginPath();
        ctx.moveTo(p1.screenX, p1.screenY);
        ctx.lineTo(p2.screenX, p2.screenY);
        ctx.stroke();

        const p3 = project(-300, g, gridZ, yaw, pitch, width, height);
        const p4 = project(300, g, gridZ, yaw, pitch, width, height);
        ctx.beginPath();
        ctx.moveTo(p3.screenX, p3.screenY);
        ctx.lineTo(p4.screenX, p4.screenY);
        ctx.stroke();
      }

      // 2. Draw vertical guide lines at boundary corners
      const corners = [
        [-250, -250],
        [250, -250],
        [250, 250],
        [-250, 250],
      ];
      ctx.strokeStyle = "rgba(160, 100, 255, 0.05)";
      ctx.setLineDash([4, 6]);
      corners.forEach(([cx, cy]) => {
        const top = project(cx, cy, 170, yaw, pitch, width, height);
        const bottom = project(cx, cy, -190, yaw, pitch, width, height);
        ctx.beginPath();
        ctx.moveTo(top.screenX, top.screenY);
        ctx.lineTo(bottom.screenX, bottom.screenY);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // 3. Draw faint platform bounds for layers
      const uniqueTiers = [140, 60, 0, -50, -100, -150];
      ctx.strokeStyle = "rgba(6, 182, 212, 0.02)";
      ctx.fillStyle = "rgba(6, 182, 212, 0.004)";
      uniqueTiers.forEach((tz) => {
        ctx.beginPath();
        const segments = 32;
        for (let i = 0; i <= segments; i++) {
          const angle = (i * Math.PI * 2) / segments;
          const px = Math.cos(angle) * 230;
          const py = Math.sin(angle) * 230;
          const p = project(px, py, tz, yaw, pitch, width, height);
          if (i === 0) ctx.moveTo(p.screenX, p.screenY);
          else ctx.lineTo(p.screenX, p.screenY);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      const currentServices = servicesRef.current;
      const currentPositions = nodePositionsRef.current;
      const currentSelected = selectedRef.current;
      const currentFilterKind = filterKindRef.current;
      const currentFilterRegion = filterRegionRef.current;
      const currentSelectedServices = selectedServicesRef.current;
      const currentSelectedEnvs = selectedEnvsRef.current;

      const currentIsMatch = (s: Service) => {
        const matchService =
          currentSelectedServices.length === 0 ||
          currentSelectedServices.includes(s.name as ServiceName);
        const matchEnv =
          currentSelectedEnvs.length === 0 ||
          (s.envs &&
            s.envs.some((e) => currentSelectedEnvs.includes(e as EnvName)));
        const matchKind =
          currentFilterKind === "all" || s.kind === currentFilterKind;
        const matchRegion =
          currentFilterRegion === "all" || s.region === currentFilterRegion;
        return matchService && matchEnv && matchKind && matchRegion;
      };

      // Project all nodes
      const nodesWithProj = currentServices.map((s) => {
        const p2d = currentPositions[s.id] ??
          defaultPositions[s.id] ?? { x: 50, y: 50 };
        const x3d = (p2d.x - 50) * 4.8;
        const y3d = (p2d.y - 50) * 4.8;
        const z3d = getTierHeight(s.kind);

        const proj = project(x3d, y3d, z3d, yaw, pitch, width, height);
        const radius = 24 * proj.scale;

        return {
          ...s,
          x3d,
          y3d,
          z3d,
          screenX: proj.screenX,
          screenY: proj.screenY,
          scale: proj.scale,
          depth: proj.depth,
          radius,
          isActive: currentIsMatch(s),
        };
      });

      // Hover interaction testing (closest front node hovered)
      const mouse = mouseRef.current;
      let newHoveredId: string | null = null;
      const interactionSorted = [...nodesWithProj].sort(
        (a, b) => a.depth - b.depth,
      );
      for (const node of interactionSorted) {
        if (!node.isActive) continue;
        const dx = mouse.x - node.screenX;
        const dy = mouse.y - node.screenY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < node.radius + 8) {
          newHoveredId = node.id;
          break;
        }
      }
      hoveredNodeIdRef.current = newHoveredId;

      // Update pointer cursor style
      if (newHoveredId) {
        canvas.style.cursor = "pointer";
      } else {
        canvas.style.cursor = isDraggingRef.current ? "grabbing" : "grab";
      }

      // 4. Draw dependencies (links)
      const linksList: [string, string][] = [];
      currentServices.forEach((s) =>
        s.dependsOn?.forEach((d) => {
          const target = currentServices.find(
            (x) => x.id === d || x.name.includes(d),
          );
          if (target) linksList.push([s.id, target.id]);
        }),
      );

      linksList.forEach(([aId, bId]) => {
        const na = nodesWithProj.find((n) => n.id === aId);
        const nb = nodesWithProj.find((n) => n.id === bId);
        if (!na || !nb) return;

        const isMatchA = na.isActive;
        const isMatchB = nb.isActive;

        let lineAlpha = 0.06;
        if (isMatchA && isMatchB) {
          lineAlpha = 0.45;
        } else if (isMatchA || isMatchB) {
          lineAlpha = 0.18;
        }

        const avgScale = (na.scale + nb.scale) / 2;
        ctx.save();
        ctx.strokeStyle = `rgba(148, 163, 184, ${lineAlpha})`;
        ctx.lineWidth = 1.0 * avgScale;

        // Add glow gradients for matching connections
        if (isMatchA && isMatchB) {
          const colorA = getStatusColor(na.status);
          const colorB = getStatusColor(nb.status);

          try {
            const grad = ctx.createLinearGradient(
              na.screenX,
              na.screenY,
              nb.screenX,
              nb.screenY,
            );
            grad.addColorStop(
              0,
              colorA.replace(")", ", 0.4)").replace("hsl", "hsla"),
            );
            grad.addColorStop(
              1,
              colorB.replace(")", ", 0.4)").replace("hsl", "hsla"),
            );
            ctx.strokeStyle = grad;
          } catch (e) {
            ctx.strokeStyle = `rgba(6, 182, 212, ${lineAlpha})`;
          }

          ctx.shadowBlur = 4 * avgScale;
          ctx.shadowColor = colorA;
        }

        ctx.beginPath();
        ctx.moveTo(na.screenX, na.screenY);
        ctx.lineTo(nb.screenX, nb.screenY);
        ctx.stroke();
        ctx.restore();

        // Data telemetry packet flow (only if connected path is fully active/online)
        if (isMatchA && isMatchB && na.status !== "down") {
          const speed = 0.00035;
          const packetOffsets = [0, 0.5];
          packetOffsets.forEach((offset) => {
            const progress =
              (timestamp * speed + offset + na.id.charCodeAt(0) * 0.07) % 1;

            // Interpolate coordinates in 3D for perfect perspective acceleration
            const px3d = na.x3d + progress * (nb.x3d - na.x3d);
            const py3d = na.y3d + progress * (nb.y3d - na.y3d);
            const pz3d = na.z3d + progress * (nb.z3d - na.z3d);

            const pProj = project(px3d, py3d, pz3d, yaw, pitch, width, height);

            ctx.save();
            const pColor = getStatusColor(na.status);
            ctx.fillStyle = pColor;
            ctx.shadowBlur = 8 * pProj.scale;
            ctx.shadowColor = pColor;
            ctx.beginPath();
            ctx.arc(
              pProj.screenX,
              pProj.screenY,
              2.5 * pProj.scale,
              0,
              Math.PI * 2,
            );
            ctx.fill();
            ctx.restore();
          });
        }
      });

      // 5. Draw nodes (sorted back-to-front so layering is correct)
      const sortedNodes = [...nodesWithProj].sort((a, b) => b.depth - a.depth);

      sortedNodes.forEach((node) => {
        const isHovered = node.id === newHoveredId;
        const isSelected = currentSelected?.id === node.id;

        ctx.save();
        if (!node.isActive) {
          ctx.globalAlpha = 0.15;
        }

        const borderCol = getStatusColor(node.status);
        const radius = node.radius;

        // Glow behind card
        ctx.save();
        ctx.shadowBlur = (isHovered ? 25 : isSelected ? 18 : 8) * node.scale;
        ctx.shadowColor = borderCol;

        ctx.fillStyle = "rgb(15, 17, 23)";
        ctx.beginPath();
        ctx.arc(node.screenX, node.screenY, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Border outline ring
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = (isSelected ? 3 : 1.5) * node.scale;
        ctx.beginPath();
        ctx.arc(node.screenX, node.screenY, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Outer focus selection ring
        if (isSelected) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
          ctx.lineWidth = 1 * node.scale;
          ctx.beginPath();
          ctx.arc(
            node.screenX,
            node.screenY,
            radius + 4 * node.scale,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }

        // Draw node type icon
        drawIcon(
          ctx,
          node.screenX,
          node.screenY,
          18 * node.scale,
          node.kind,
          borderCol,
        );

        // Small pulse health status dot in the upper-right corner
        const dotAngle = -Math.PI / 4;
        const dotX = node.screenX + Math.cos(dotAngle) * radius;
        const dotY = node.screenY + Math.sin(dotAngle) * radius;
        ctx.fillStyle = borderCol;
        ctx.beginPath();
        ctx.arc(dotX, dotY, 4 * node.scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Node labels
        ctx.save();
        if (!node.isActive) {
          ctx.globalAlpha = 0.15;
        }
        ctx.fillStyle = "rgb(241, 245, 249)";
        ctx.textAlign = "center";
        ctx.font = `600 ${Math.max(9, Math.round(11 * node.scale))}px JetBrains Mono, monospace`;
        ctx.fillText(
          node.name,
          node.screenX,
          node.screenY + radius + 15 * node.scale,
        );

        if (node.status !== "down") {
          ctx.fillStyle = "rgb(148, 163, 184)";
          ctx.font = `500 ${Math.max(8, Math.round(9 * node.scale))}px JetBrains Mono, monospace`;
          ctx.fillText(
            `${node.latency}ms · ${node.errorRate}%`,
            node.screenX,
            node.screenY + radius + 27 * node.scale,
          );
        } else {
          ctx.fillStyle = "rgb(239, 68, 68)";
          ctx.font = `600 ${Math.max(8, Math.round(9 * node.scale))}px JetBrains Mono, monospace`;
          ctx.fillText(
            `OFFLINE`,
            node.screenX,
            node.screenY + radius + 27 * node.scale,
          );
        }
        ctx.restore();
      });

      // 6. Draw floating tooltip details
      if (newHoveredId) {
        const hoveredNode = nodesWithProj.find((n) => n.id === newHoveredId);
        if (hoveredNode) {
          ctx.save();
          const tw = 165;
          const th = 70;
          const tx = hoveredNode.screenX - tw / 2;
          const ty = hoveredNode.screenY - hoveredNode.radius - th - 12;

          ctx.fillStyle = "rgba(10, 11, 15, 0.96)";
          ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
          ctx.lineWidth = 1;
          ctx.shadowBlur = 15;
          ctx.shadowColor = "rgba(0, 0, 0, 0.5)";

          const r = 6;
          ctx.beginPath();
          ctx.moveTo(tx + r, ty);
          ctx.lineTo(tx + tw - r, ty);
          ctx.quadraticCurveTo(tx + tw, ty, tx + tw, ty + r);
          ctx.lineTo(tx + tw, ty + th - r);
          ctx.quadraticCurveTo(tx + tw, ty + th, tx + tw - r, ty + th);
          ctx.lineTo(tx + tw / 2 + 6, ty + th);
          ctx.lineTo(tx + tw / 2, ty + th + 6);
          ctx.lineTo(tx + tw / 2 - 6, ty + th);
          ctx.lineTo(tx + r, ty + th);
          ctx.quadraticCurveTo(tx, ty + th, tx, ty + th - r);
          ctx.lineTo(tx, ty + r);
          ctx.quadraticCurveTo(tx, ty, tx + r, ty);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.shadowBlur = 0;
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 11px Inter, sans-serif";
          ctx.textAlign = "left";
          ctx.fillText(hoveredNode.name, tx + 12, ty + 18);

          ctx.fillStyle = "rgb(156, 163, 175)";
          ctx.font = "bold 8px JetBrains Mono, monospace";
          ctx.fillText(
            `${hoveredNode.kind.toUpperCase()} · ${hoveredNode.region}`,
            tx + 12,
            ty + 31,
          );

          ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
          ctx.beginPath();
          ctx.moveTo(tx + 10, ty + 38);
          ctx.lineTo(tx + tw - 10, ty + 38);
          ctx.stroke();

          const hColor = getStatusColor(hoveredNode.status);
          ctx.fillStyle = hColor;
          ctx.beginPath();
          ctx.arc(tx + 14, ty + 50, 3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "rgb(209, 213, 219)";
          ctx.font = "500 9px JetBrains Mono, monospace";
          ctx.fillText(
            hoveredNode.status === "down"
              ? `OFFLINE (err: 100%)`
              : `${hoveredNode.latency}ms · err: ${hoveredNode.errorRate}% · up: ${hoveredNode.uptime}%`,
            tx + 22,
            ty + 53,
          );

          ctx.restore();
        }
      }

      ctx.restore();
      animationId = requestAnimationFrame(loop);
    };

    animationId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.setPointerCapture(e.pointerId);
    isDraggingRef.current = true;

    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      yaw: yawRef.current,
      pitch: pitchRef.current,
      time: performance.now(),
    };

    clickStartRef.current = {
      x: e.clientX,
      y: e.clientY,
    };

    lastPointerRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    };

    yawVelocityRef.current = 0;
    pitchVelocityRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    mouseRef.current = { x: mx, y: my };

    if (!isDraggingRef.current) return;

    const now = performance.now();

    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;

    yawVelocityRef.current = -dx * 0.0025;
    pitchVelocityRef.current = dy * 0.0025;

    yawRef.current -= dx * 0.005;
    pitchRef.current = Math.max(
      -1.4,
      Math.min(1.4, pitchRef.current + dy * 0.005),
    );

    lastPointerRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: now,
    };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.releasePointerCapture(e.pointerId);
    }
    isDraggingRef.current = false;

    const drag = clickStartRef.current;
    const dist = Math.sqrt(
      Math.pow(e.clientX - drag.x, 2) + Math.pow(e.clientY - drag.y, 2),
    );

    if (dist < 4) {
      if (hoveredNodeIdRef.current) {
        const found = services.find((s) => s.id === hoveredNodeIdRef.current);
        if (found) setSelected(found);
      } else {
        setSelected(null);
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="w-full h-full block cursor-grab active:cursor-grabbing touch-none absolute inset-0 bg-transparent animate-in-up"
    />
  );
}

const drawIcon = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  kind: string,
  color: string,
) => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (kind === "gateway") {
    const r = size / 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.4, r, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.stroke();
  } else if (kind === "api") {
    const w = size * 0.9;
    const h = size * 0.24;
    const gap = size * 0.08;
    for (let i = 0; i < 3; i++) {
      const sy = y - size / 2 + i * (h + gap) + h / 2;
      ctx.strokeRect(x - w / 2, sy - h / 2, w, h);
      ctx.beginPath();
      ctx.arc(x - w / 2 + 4, sy, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === "db") {
    const w = size * 0.7;
    const h = size * 0.22;
    const gap = size * 0.08;
    for (let i = 0; i < 3; i++) {
      const sy = y - size / 2 + i * (h + gap) + h / 2;
      ctx.beginPath();
      ctx.ellipse(x, sy, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (i < 2) {
        ctx.beginPath();
        ctx.moveTo(x - w / 2, sy);
        ctx.lineTo(x - w / 2, sy + h + gap);
        ctx.moveTo(x + w / 2, sy);
        ctx.lineTo(x + w / 2, sy + h + gap);
        ctx.stroke();
      }
    }
  } else if (kind === "cache") {
    const w = size * 0.8;
    const h = size * 0.22;
    const gap = size * 0.12;
    for (let i = 0; i < 3; i++) {
      const sy = y + size / 2 - i * (h + gap) - h / 2;
      ctx.beginPath();
      ctx.moveTo(x, sy - h / 2);
      ctx.lineTo(x + w / 2, sy);
      ctx.lineTo(x, sy + h / 2);
      ctx.lineTo(x - w / 2, sy);
      ctx.closePath();
      ctx.fillStyle = "rgba(15, 17, 23, 0.9)";
      ctx.fill();
      ctx.fillStyle = color;
      ctx.stroke();
    }
  } else if (kind === "worker") {
    const r = size * 0.45;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.35, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      ctx.beginPath();
      ctx.moveTo(x + cos * r * 0.35, y + sin * r * 0.35);
      ctx.lineTo(x + cos * r, y + sin * r);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + cos * r, y + sin * r, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Queue
    const w = size * 0.7;
    const h = size * 0.7;
    const offset = 3;
    ctx.strokeRect(
      x - w / 2 + offset,
      y - h / 2 - offset,
      w - offset,
      h - offset,
    );
    ctx.fillStyle = "rgba(15, 17, 23, 0.9)";
    ctx.fillRect(x - w / 2, y - h / 2, w - offset, h - offset);
    ctx.strokeRect(x - w / 2, y - h / 2, w - offset, h - offset);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h / 2);
    ctx.lineTo(x - w / 2 + offset, y - h / 2 - offset);
    ctx.moveTo(x + w / 2 - offset, y - h / 2);
    ctx.lineTo(x + w / 2, y - h / 2 - offset);
    ctx.moveTo(x - w / 2, y + h / 2 - offset);
    ctx.lineTo(x - w / 2 + offset, y + h / 2 - 2 * offset);
    ctx.stroke();
  }

  ctx.restore();
};
