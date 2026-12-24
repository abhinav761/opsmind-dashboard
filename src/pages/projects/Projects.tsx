import { useState, useMemo, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getStoredProjects, saveStoredProjects, Project } from "@/lib/mock";
import {
  ArrowUpRight,
  FolderKanban,
  Plus,
  MoreVertical,
  ExternalLink,
  Play,
  Pause,
  Activity,
  Cpu,
  Globe,
  TrendingUp,
  Laptop,
  Search,
  ShieldAlert,
  Award,
  User,
  HardDrive,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { AreaChart, Area, ResponsiveContainer } from "recharts";

function getProjectIcon(slug: string) {
  switch (slug) {
    case "opsmind-core":
      return <Cpu className="w-4 h-4 text-primary" />;
    case "edge":
      return <Globe className="w-4 h-4 text-primary" />;
    case "insights":
      return <TrendingUp className="w-4 h-4 text-primary" />;
    case "web":
      return <Laptop className="w-4 h-4 text-primary" />;
    default:
      return <FolderKanban className="w-4 h-4 text-primary" />;
  }
}

function renderStatusBadge(status: Project["status"]) {
  switch (status) {
    case "healthy":
      return (
        <Badge className="bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 flex items-center gap-1.5 py-0.5 px-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          Healthy
        </Badge>
      );
    case "degraded":
      return (
        <Badge className="bg-amber-500/10 hover:bg-amber-500/15 text-amber-400 border border-amber-500/25 flex items-center gap-1.5 py-0.5 px-2">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          Degraded
        </Badge>
      );
    case "incident":
      return (
        <Badge className="bg-red-500/10 hover:bg-red-500/15 text-red-400 border border-red-500/25 flex items-center gap-1.5 py-0.5 px-2 animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
          Incident
        </Badge>
      );
    case "scaling":
      return (
        <Badge className="bg-teal-500/10 hover:bg-teal-500/15 text-teal-400 border border-teal-500/25 flex items-center gap-1.5 py-0.5 px-2 animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
          Scaling
        </Badge>
      );
    case "maintenance":
      return (
        <Badge className="bg-purple-500/10 hover:bg-purple-500/15 text-purple-400 border border-purple-500/25 flex items-center gap-1.5 py-0.5 px-2">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
          Maintenance
        </Badge>
      );
  }
}

function Sparkline({ data, status }: { data: number[]; status: string }) {
  const chartData = data.map((v, i) => ({ id: i, value: v }));
  let strokeColor = "hsl(var(--primary))";
  let fillColor = "url(#primaryGlow)";

  if (status === "incident") {
    strokeColor = "hsl(var(--destructive))";
    fillColor = "url(#destructiveGlow)";
  } else if (status === "degraded") {
    strokeColor = "hsl(var(--warning))";
    fillColor = "url(#warningGlow)";
  } else if (status === "scaling") {
    strokeColor = "hsl(var(--accent))";
    fillColor = "url(#accentGlow)";
  }

  return (
    <div className="h-8 w-full mt-2 opacity-80 group-hover:opacity-100 transition-opacity">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chartData}
          margin={{ top: 1, right: 1, left: 1, bottom: 1 }}
        >
          <defs>
            <linearGradient id="primaryGlow" x1="0" y1="0" x2="0" y2="1">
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
            <linearGradient id="destructiveGlow" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="hsl(var(--destructive))"
                stopOpacity={0.2}
              />
              <stop
                offset="100%"
                stopColor="hsl(var(--destructive))"
                stopOpacity={0}
              />
            </linearGradient>
            <linearGradient id="warningGlow" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="hsl(var(--warning))"
                stopOpacity={0.2}
              />
              <stop
                offset="100%"
                stopColor="hsl(var(--warning))"
                stopOpacity={0}
              />
            </linearGradient>
            <linearGradient id="accentGlow" x1="0" y1="0" x2="0" y2="1">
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
          <Area
            type="monotone"
            dataKey="value"
            stroke={strokeColor}
            fill={fillColor}
            strokeWidth={1.2}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function Projects() {
  const navigate = useNavigate();
  const [projectList, setProjectList] = useState<Project[]>(getStoredProjects);
  const [open, setOpen] = useState(false);

  // Synchronize state changes to localStorage
  useEffect(() => {
    saveStoredProjects(projectList);
  }, [projectList]);

  // New project states
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [envs, setEnvs] = useState<("prod" | "staging" | "dev")[]>(["dev"]);
  const [servicesCount, setServicesCount] = useState(1);
  const [deploysCount, setDeploysCount] = useState(0);
  const [owner, setOwner] = useState("Platform Team");
  const [region, setRegion] = useState("us-east-1");
  const [cloud, setCloud] = useState<"AWS" | "GCP" | "Azure">("AWS");
  const [infraInput, setInfraInput] = useState("Docker, Kubernetes");
  const [uptime, setUptime] = useState(99.99);

  // Search/Filter states
  const [search, setSearch] = useState("");
  const [envFilter, setEnvFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [cloudFilter, setCloudFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<
    "name" | "health" | "services" | "deploys"
  >("health");

  // Simulated metrics updates to make it feel alive!
  useEffect(() => {
    const timer = setInterval(() => {
      setProjectList((prev) => {
        if (prev.length === 0) return prev;
        const idx = Math.floor(Math.random() * prev.length);
        const next = [...prev];
        const proj = next[idx];

        const deltaHealth =
          Math.random() > 0.85 ? (Math.random() > 0.5 ? 1 : -1) : 0;
        const newHealth = Math.min(
          100,
          Math.max(70, proj.health + deltaHealth),
        );

        const newLatency = [
          ...proj.sparklines.latency.slice(1),
          Math.round(
            proj.sparklines.latency[proj.sparklines.latency.length - 1] +
              (Math.random() - 0.5) * 8,
          ),
        ];
        const newTraffic = [
          ...proj.sparklines.traffic.slice(1),
          Math.round(
            proj.sparklines.traffic[proj.sparklines.traffic.length - 1] +
              (Math.random() - 0.5) * 40,
          ),
        ];

        next[idx] = {
          ...proj,
          health: newHealth,
          sparklines: {
            ...proj.sparklines,
            latency: newLatency,
            traffic: newTraffic,
          },
        };
        return next;
      });
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleNameChange = (val: string) => {
    setName(val);
    setSlug(
      val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, ""),
    );
  };

  const toggleEnv = (env: "prod" | "staging" | "dev") => {
    setEnvs((prev) =>
      prev.includes(env) ? prev.filter((e) => e !== env) : [...prev, env],
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Project name is required");
      return;
    }
    if (envs.length === 0) {
      toast.error("Select at least one environment");
      return;
    }

    const newProject: Project = {
      id: Math.random().toString(36).substring(2, 9),
      name,
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      description,
      env: envs,
      services: servicesCount,
      deploysWeek: deploysCount,
      health: 100,
      status: "healthy",
      owner,
      region,
      cloud,
      uptime,
      infra: infraInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      latestActivity: {
        description: "project workspace created",
        time: "1m ago",
        status: "success",
      },
      sparklines: {
        latency: Array.from({ length: 11 }).map(() =>
          Math.round(30 + Math.random() * 80),
        ),
        deploys: Array.from({ length: 11 }).map(() =>
          Math.round(Math.random() * 5),
        ),
        traffic: Array.from({ length: 11 }).map(() =>
          Math.round(400 + Math.random() * 600),
        ),
        errorRate: Array.from({ length: 11 }).map(() => Math.random() * 1.5),
      },
    };

    setProjectList((prev) => [...prev, newProject]);
    toast.success(`Project "${name}" created successfully`);
    setOpen(false);

    // Reset form
    setName("");
    setSlug("");
    setDescription("");
    setEnvs(["dev"]);
    setServicesCount(1);
    setDeploysCount(0);
    setOwner("Platform Team");
    setRegion("us-east-1");
    setCloud("AWS");
    setInfraInput("Docker, Kubernetes");
    setUptime(99.99);
  };

  const handleToggleMaintenance = (projectId: string) => {
    setProjectList((prev) =>
      prev.map((p) => {
        if (p.id === projectId) {
          const nextStatus =
            p.status === "maintenance" ? "healthy" : "maintenance";
          toast.success(`Project "${p.name}" status updated to ${nextStatus}`);
          return { ...p, status: nextStatus };
        }
        return p;
      }),
    );
  };

  const handleTriggerDeploy = (projectId: string) => {
    const proj = projectList.find((p) => p.id === projectId);
    if (!proj) return;
    toast.promise(new Promise((resolve) => setTimeout(resolve, 1500)), {
      loading: `Triggering deployment for ${proj.name}...`,
      success: `Deployment pipeline triggered for ${proj.name}!`,
      error: "Failed to trigger deployment",
    });
  };

  const filteredProjects = useMemo(() => {
    return projectList
      .filter((p) => {
        const matchesSearch =
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.slug.toLowerCase().includes(search.toLowerCase()) ||
          p.description.toLowerCase().includes(search.toLowerCase());
        const matchesEnv =
          envFilter === "all" || p.env.includes(envFilter as any);
        const matchesStatus =
          statusFilter === "all" || p.status === statusFilter;
        const matchesCloud = cloudFilter === "all" || p.cloud === cloudFilter;
        return matchesSearch && matchesEnv && matchesStatus && matchesCloud;
      })
      .sort((a, b) => {
        if (sortBy === "name") return a.name.localeCompare(b.name);
        if (sortBy === "health") return b.health - a.health;
        if (sortBy === "services") return b.services - a.services;
        if (sortBy === "deploys") return b.deploysWeek - a.deploysWeek;
        return 0;
      });
  }, [projectList, search, envFilter, statusFilter, cloudFilter, sortBy]);

  return (
    <DashboardLayout
      title="Projects"
      subtitle="Workspaces for your services, environments, and deploys"
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button
              size="sm"
              className="h-8 bg-gradient-primary text-primary-foreground"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              New project
            </Button>
          </DialogTrigger>
          <DialogContent className="border-border bg-card/95 backdrop-blur-md max-w-sm max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display text-lg">
                Create New Project
              </DialogTitle>
              <DialogDescription>
                Create a static workspace locally.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 mt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase text-muted-foreground">
                  Project Name
                </label>
                <Input
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Auth Service"
                  className="bg-background border-border"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase text-muted-foreground">
                  Slug
                </label>
                <Input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. auth-service"
                  className="bg-background border-border"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase text-muted-foreground">
                  Description
                </label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your workspace project..."
                  className="bg-background border-border min-h-[60px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase text-muted-foreground">
                    Cloud
                  </label>
                  <select
                    aria-label="Cloud provider"
                    value={cloud}
                    onChange={(e) => setCloud(e.target.value as any)}
                    className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="AWS">AWS</option>
                    <option value="GCP">GCP</option>
                    <option value="Azure">Azure</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase text-muted-foreground">
                    Region
                  </label>
                  <Input
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="us-east-1"
                    className="bg-background border-border"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase text-muted-foreground">
                    Owner Team
                  </label>
                  <Input
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    placeholder="Platform Eng"
                    className="bg-background border-border"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase text-muted-foreground">
                    Target Uptime %
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min={90}
                    max={100}
                    value={uptime}
                    onChange={(e) =>
                      setUptime(parseFloat(e.target.value) || 99.99)
                    }
                    className="bg-background border-border"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase text-muted-foreground">
                  Infrastructure Stack (comma separated)
                </label>
                <Input
                  value={infraInput}
                  onChange={(e) => setInfraInput(e.target.value)}
                  placeholder="Docker, Kubernetes, Redis, Kafka"
                  className="bg-background border-border"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase text-muted-foreground">
                  Environments
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["prod", "staging", "dev"] as const).map((e) => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => toggleEnv(e)}
                      className={cn(
                        "py-1.5 rounded-md border text-xs font-mono uppercase transition-all",
                        envs.includes(e)
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:bg-muted text-muted-foreground",
                      )}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase text-muted-foreground">
                    Services
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={servicesCount}
                    onChange={(e) =>
                      setServicesCount(parseInt(e.target.value) || 1)
                    }
                    className="bg-background border-border"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase text-muted-foreground">
                    Deploys / wk
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={deploysCount}
                    onChange={(e) =>
                      setDeploysCount(parseInt(e.target.value) || 0)
                    }
                    className="bg-background border-border"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  className="bg-gradient-primary text-primary-foreground"
                >
                  Create Project
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      }
    >
      {/* Filtering and Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-card/40 border-border"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by environment"
            value={envFilter}
            onChange={(e) => setEnvFilter(e.target.value)}
            className="h-8 px-2.5 rounded-md border border-border bg-card/40 text-xs font-mono text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="all" className="bg-background">
              All Environments
            </option>
            <option value="prod" className="bg-background">
              Production (prod)
            </option>
            <option value="staging" className="bg-background">
              Staging (staging)
            </option>
            <option value="dev" className="bg-background">
              Development (dev)
            </option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 px-2.5 rounded-md border border-border bg-card/40 text-xs font-mono text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="all" className="bg-background">
              All Statuses
            </option>
            <option value="healthy" className="bg-background">
              Healthy
            </option>
            <option value="degraded" className="bg-background">
              Degraded
            </option>
            <option value="incident" className="bg-background">
              Incident
            </option>
            <option value="scaling" className="bg-background">
              Scaling
            </option>
            <option value="maintenance" className="bg-background">
              Maintenance
            </option>
          </select>

          <select
            aria-label="Filter by cloud provider"
            value={cloudFilter}
            onChange={(e) => setCloudFilter(e.target.value)}
            className="h-8 px-2.5 rounded-md border border-border bg-card/40 text-xs font-mono text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="all" className="bg-background">
              All Clouds
            </option>
            <option value="AWS" className="bg-background">
              AWS
            </option>
            <option value="GCP" className="bg-background">
              GCP
            </option>
            <option value="Azure" className="bg-background">
              Azure
            </option>
          </select>

          <select
            aria-label="Sort projects by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="h-8 px-2.5 rounded-md border border-border bg-card/40 text-xs font-mono text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="health" className="bg-background">
              Sort by Health
            </option>
            <option value="services" className="bg-background">
              Sort by Services
            </option>
            <option value="deploys" className="bg-background">
              Sort by Deploys
            </option>
            <option value="name" className="bg-background">
              Alphabetical (A-Z)
            </option>
          </select>

          {(search ||
            envFilter !== "all" ||
            statusFilter !== "all" ||
            cloudFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setEnvFilter("all");
                setStatusFilter("all");
                setCloudFilter("all");
              }}
              className="h-8 text-xs text-muted-foreground hover:text-foreground font-mono"
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="card-surface rounded-lg p-10 flex flex-col items-center justify-center text-center max-w-sm mx-auto mt-12 animate-in-fade">
          <div className="w-12 h-12 rounded-full bg-muted/40 border border-border grid place-items-center mb-4">
            <ShieldAlert className="w-6 h-6 text-muted-foreground/60" />
          </div>
          <h3 className="font-display font-semibold text-base text-foreground">
            No projects found
          </h3>
          <p className="text-xs text-muted-foreground mt-2 max-w-xs leading-relaxed">
            We couldn't find any workspaces matching your filters. Reset search
            criteria or add a new project.
          </p>
          <div className="flex gap-2.5 mt-5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch("");
                setEnvFilter("all");
                setStatusFilter("all");
                setCloudFilter("all");
              }}
              className="h-8 text-xs font-mono"
            >
              Reset Filters
            </Button>
            <Button
              size="sm"
              className="h-8 text-xs bg-gradient-primary text-primary-foreground"
              onClick={() => setOpen(true)}
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> New Project
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((p, i) => (
            <div
              key={p.id}
              tabIndex={0}
              onClick={() => navigate(`/projects/${p.slug}`)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  navigate(`/projects/${p.slug}`);
                }
              }}
              className="relative group overflow-hidden rounded-lg border border-border/40 bg-card/60 backdrop-blur-sm p-5 transition-all duration-300 hover:scale-[1.01] hover:border-primary/40 hover:shadow-[0_0_30px_rgba(0,255,200,0.08)] cursor-pointer before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_top,rgba(0,255,200,0.06),transparent_60%)] before:pointer-events-none animate-in-up focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-md bg-muted/40 border border-border grid place-items-center group-hover:border-primary/20 transition-colors">
                    {getProjectIcon(p.slug)}
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-base text-foreground/90 group-hover:text-primary transition-colors flex items-center gap-1.5">
                      {p.name}
                      <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground/60 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </h3>
                    <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">
                      /{p.slug}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {renderStatusBadge(p.status)}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      asChild
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-7 h-7 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="bg-card/95 border-border backdrop-blur-md w-40"
                    >
                      <DropdownMenuLabel className="text-[10px] font-mono uppercase text-muted-foreground">
                        Actions
                      </DropdownMenuLabel>
                      <DropdownMenuItem
                        className="cursor-pointer flex items-center gap-2 text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/projects/${p.slug}`);
                        }}
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />{" "}
                        Open console
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="cursor-pointer flex items-center gap-2 text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTriggerDeploy(p.id);
                        }}
                      >
                        <Play className="w-3.5 h-3.5 text-muted-foreground" />{" "}
                        Deploy code
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="cursor-pointer flex items-center gap-2 text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate("/activity");
                        }}
                      >
                        <Activity className="w-3.5 h-3.5 text-muted-foreground" />{" "}
                        View activity
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-border" />
                      <DropdownMenuItem
                        className="cursor-pointer text-yellow-500 focus:text-yellow-400 flex items-center gap-2 text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleMaintenance(p.id);
                        }}
                      >
                        <Pause className="w-3.5 h-3.5" />{" "}
                        {p.status === "maintenance"
                          ? "Resume project"
                          : "Pause project"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {/* Description */}
              <p className="text-xs text-muted-foreground/80 leading-relaxed min-h-[32px]">
                {p.description}
              </p>

              {/* Infra / Stack */}
              <div className="flex flex-wrap items-center gap-1 mt-3">
                <Badge
                  variant="outline"
                  className="text-[9px] uppercase font-mono bg-primary/5 text-primary border-primary/25"
                >
                  {p.cloud}
                </Badge>
                <Badge
                  variant="outline"
                  className="text-[9px] font-mono bg-muted/20 text-muted-foreground border-border/50"
                >
                  {p.region}
                </Badge>
                {p.infra.slice(0, 3).map((t) => (
                  <Badge
                    key={t}
                    variant="outline"
                    className="text-[9px] font-mono bg-muted/10 text-muted-foreground/80 border-border/30"
                  >
                    {t}
                  </Badge>
                ))}
                {p.infra.length > 3 && (
                  <span className="text-[9px] font-mono text-muted-foreground/60 ml-0.5">
                    +{p.infra.length - 3}
                  </span>
                )}
              </div>

              {/* Sparklines */}
              <div className="mt-3">
                <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground/70 mb-0.5">
                  <span>Latency trend</span>
                  <span>
                    {p.sparklines.latency[p.sparklines.latency.length - 1]}ms
                  </span>
                </div>
                <Sparkline data={p.sparklines.latency} status={p.status} />
              </div>

              {/* Metrics Grid */}
              <div className="mt-4 pt-3 border-t border-border/30 grid grid-cols-4 gap-2 text-center text-xs">
                <div className="border-r border-border/30 pr-1">
                  <div className="font-display font-bold text-foreground">
                    {p.health}%
                  </div>
                  <div className="text-[9px] uppercase tracking-wider text-muted-foreground mt-0.5">
                    Health
                  </div>
                </div>
                <div className="border-r border-border/30 pr-1">
                  <div className="font-display font-bold text-foreground">
                    {p.services}
                  </div>
                  <div className="text-[9px] uppercase tracking-wider text-muted-foreground mt-0.5">
                    Services
                  </div>
                </div>
                <div className="border-r border-border/30 pr-1">
                  <div className="font-display font-bold text-primary">
                    {p.deploysWeek}
                  </div>
                  <div className="text-[9px] uppercase tracking-wider text-muted-foreground mt-0.5">
                    Deploys
                  </div>
                </div>
                <div>
                  <div
                    className={cn(
                      "font-display font-bold",
                      p.status === "incident"
                        ? "text-destructive"
                        : "text-foreground",
                    )}
                  >
                    {p.status === "incident" ? "1" : "0"}
                  </div>
                  <div className="text-[9px] uppercase tracking-wider text-muted-foreground mt-0.5">
                    Incidents
                  </div>
                </div>
              </div>

              {/* Footer activity feed */}
              <div className="mt-4 pt-3 border-t border-border/30 flex items-center justify-between text-[10px] font-mono text-muted-foreground/70">
                <div className="truncate flex items-center gap-1 max-w-[70%]">
                  <span className="text-muted-foreground">Activity:</span>
                  <span
                    className={cn(
                      "truncate font-medium",
                      p.latestActivity.status === "failed"
                        ? "text-red-400"
                        : p.latestActivity.status === "warning"
                          ? "text-amber-400"
                          : "text-emerald-400",
                    )}
                  >
                    {p.latestActivity.description}
                  </span>
                </div>
                <span>{p.latestActivity.time}</span>
              </div>

              {/* Environment badges list */}
              <div className="absolute bottom-0 left-0 w-full h-1 bg-border/20 flex">
                {p.env.map((env) => (
                  <div
                    key={env}
                    className={cn(
                      "flex-1 h-full",
                      env === "prod"
                        ? "bg-emerald-500/40"
                        : env === "staging"
                          ? "bg-amber-500/40"
                          : "bg-primary/40",
                    )}
                    title={env}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
