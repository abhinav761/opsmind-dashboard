import { ReactNode, useEffect, useState } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { AlertInbox } from "./AlertInbox";
import {
  Bell,
  Search,
  Command,
  LogOut,
  Settings as SettingsIcon,
  User as UserIcon,
  LayoutDashboard,
  FolderKanban,
  Network,
  Activity,
  BarChart3,
  AlertTriangle,
  Mail,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { services } from "@/lib/mock";
import { useTelemetrySimulator } from "@/hooks/useTelemetrySimulator";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command";

interface Props {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function DashboardLayout({ children, title, subtitle, actions }: Props) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const headerService = searchParams.get("service") || "all";

  // State to track if self-user invitation is pending
  const [isPendingInvite, setIsPendingInvite] = useState(false);
  const [memberProfile, setMemberProfile] = useState<any>(null);

  useEffect(() => {
    if (user?.email) {
      try {
        const saved = localStorage.getItem("om_settings_members");
        if (saved) {
          const list = JSON.parse(saved);
          const current = list.find(
            (m: any) => m.email.toLowerCase() === user.email.toLowerCase(),
          );
          if (current) {
            setMemberProfile(current);
            setIsPendingInvite(current.status === "pending");
          }
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, [user]);

  const handleAcceptInviteSelf = () => {
    if (!user?.email) return;
    try {
      const saved = localStorage.getItem("om_settings_members");
      if (saved) {
        const list = JSON.parse(saved);
        const updated = list.map((m: any) =>
          m.email.toLowerCase() === user.email.toLowerCase()
            ? { ...m, status: "active" as const }
            : m,
        );
        localStorage.setItem("om_settings_members", JSON.stringify(updated));
        setIsPendingInvite(false);
        toast.success(
          "Welcome! You have successfully accepted the invitation and joined the workspace.",
        );
        window.location.reload();
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to accept invitation");
    }
  };

  // Run telemetry simulator (automatically handles leader election across tabs)
  useTelemetrySimulator();

  const activeIncidentsList = incidents.filter((i) => i.status !== "resolved");
  const hasSev1 = activeIncidentsList.some((i) => i.severity === "sev1");
  const hasSev2 = activeIncidentsList.some((i) => i.severity === "sev2");

  let statusText = "all systems operational";
  let statusDotColor = "bg-primary text-primary";

  if (activeIncidentsList.length > 0) {
    if (hasSev1) {
      statusText = "system status: critical";
      statusDotColor = "bg-destructive text-destructive animate-pulse";
    } else if (hasSev2) {
      statusText = "system status: degraded";
      statusDotColor = "bg-warning text-warning animate-pulse";
    } else {
      statusText = "system status: info";
      statusDotColor =
        "bg-muted-foreground text-muted-foreground animate-pulse";
    }
  }

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  useEffect(() => {
    const fetchIncidents = async () => {
      const { data } = await supabase
        .from("telemetry_incidents")
        .select("*")
        .order("at", { ascending: false });
      if (data) setIncidents(data);
    };

    fetchIncidents();

    const channel = supabase
      .channel("layout-incidents-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "telemetry_incidents" },
        (payload) => {
          const newInc = payload.new as any;
          const oldInc = payload.old as any;

          // Trigger live toast notifications for incident events
          if (payload.eventType === "INSERT") {
            toast.error(
              `[${newInc.severity.toUpperCase()}] New Incident: ${newInc.title}`,
              {
                id: `incident-${newInc.id}-${newInc.status}`,
                description: `Service: ${newInc.service}`,
              },
            );
          } else if (payload.eventType === "UPDATE") {
            if (newInc && oldInc && newInc.status !== oldInc.status) {
              if (newInc.status === "resolved") {
                toast.success(`Incident resolved: ${newInc.title}`, {
                  id: `incident-${newInc.id}-${newInc.status}`,
                  description: `Service: ${newInc.service}`,
                });
              } else if (newInc.status === "ack") {
                toast.info(`Incident acknowledged: ${newInc.title}`, {
                  id: `incident-${newInc.id}-${newInc.status}`,
                  description: `Service: ${newInc.service}`,
                });
              }
            }
          }

          setIncidents((prev) => {
            if (payload.eventType === "DELETE") {
              const deletedInc = payload.old as any;
              return prev.filter((i) => i.id !== deletedInc.id);
            }
            const data = newInc || oldInc;
            if (!data) return prev;

            const idx = prev.findIndex((i) => i.id === data.id);
            if (idx > -1) {
              const next = [...prev];
              next[idx] = data;
              return next;
            }
            return [data, ...prev];
          });
        },
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, []);

  const displayName =
    user?.user_metadata?.display_name ||
    user?.user_metadata?.full_name ||
    user?.email ||
    "User";
  const initials = displayName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 border-b border-border flex items-center px-4 gap-3 sticky top-0 z-30 bg-background/80 backdrop-blur-xl">
            <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
            <div className="hidden md:flex items-center gap-2 ml-2 text-xs text-muted-foreground font-mono">
              <span
                className={cn(
                  "pulse-dot inline-block w-1.5 h-1.5 rounded-full",
                  statusDotColor,
                )}
              />
              <span>{statusText}</span>
            </div>
            <div className="flex-grow max-w-lg mx-auto hidden lg:flex items-center gap-2">
              {/* Service/Application selector button */}
              <select
                aria-label="Filter by application"
                value={headerService}
                onChange={(e) => {
                  const s = e.target.value;
                  if (s === "all") {
                    searchParams.delete("service");
                  } else {
                    searchParams.set("service", s);
                  }
                  setSearchParams(searchParams, { replace: true });
                  if (s !== "all") {
                    toast.info(`Filtering view to ${s}`);
                  }
                }}
                className="h-8 px-2.5 rounded-md border border-border bg-muted/40 text-xs font-mono text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="all" className="bg-background text-foreground">
                  All applications
                </option>
                <option
                  value="api-core"
                  className="bg-background text-foreground"
                >
                  api-core
                </option>
                <option
                  value="edge-gateway"
                  className="bg-background text-foreground"
                >
                  edge-gateway
                </option>
                <option
                  value="auth-service"
                  className="bg-background text-foreground"
                >
                  auth-service
                </option>
                <option
                  value="event-bus"
                  className="bg-background text-foreground"
                >
                  event-bus
                </option>
                <option
                  value="metrics-ingest"
                  className="bg-background text-foreground"
                >
                  metrics-ingest
                </option>
                <option
                  value="postgres-primary"
                  className="bg-background text-foreground"
                >
                  postgres-primary
                </option>
                <option
                  value="redis-cluster"
                  className="bg-background text-foreground"
                >
                  redis-cluster
                </option>
                <option
                  value="anomaly-detector"
                  className="bg-background text-foreground"
                >
                  anomaly-detector
                </option>
              </select>

              <div
                className="relative flex-grow cursor-pointer"
                onClick={() => setOpen(true)}
              >
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search services, deploys, logs..."
                  className="pl-9 pr-12 h-8 bg-muted/40 border-border text-sm cursor-pointer select-none"
                  readOnly
                />
                <kbd className="absolute right-2 top-1/2 -translate-y-1/2 hidden md:inline-flex items-center gap-0.5 text-[10px] font-mono text-muted-foreground border border-border rounded px-1.5 py-0.5">
                  <Command className="w-2.5 h-2.5" />K
                </kbd>
              </div>
            </div>
            <AlertInbox />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Notifications and active incidents"
                  className="h-8 w-8 text-muted-foreground relative mr-2"
                >
                  <Bell className="w-4 h-4" />
                  {incidents.filter((i) => i.status !== "resolved").length >
                    0 && (
                    <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-destructive animate-pulse" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-80 mt-1 border-border bg-card/90 backdrop-blur-md"
                align="end"
                forceMount
              >
                <DropdownMenuLabel className="font-display font-semibold flex items-center justify-between text-xs py-2 px-3 text-foreground">
                  <span>
                    Active incidents (
                    {incidents.filter((i) => i.status !== "resolved").length})
                  </span>
                  {incidents.filter((i) => i.status !== "resolved").length >
                    0 && (
                    <Badge
                      variant="destructive"
                      className="text-[9px] uppercase scale-90"
                    >
                      critical
                    </Badge>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-border/50" />
                <div className="max-h-64 overflow-y-auto divide-y divide-border/30">
                  {incidents.filter((i) => i.status !== "resolved").length ===
                  0 ? (
                    <div className="text-center py-6 text-xs text-muted-foreground font-mono">
                      No active incidents
                    </div>
                  ) : (
                    incidents
                      .filter((i) => i.status !== "resolved")
                      .map((inc) => (
                        <div
                          key={inc.id}
                          className="p-3 text-xs flex flex-col gap-1.5 hover:bg-muted/20 cursor-pointer"
                          onClick={() => {
                            if (window.location.pathname !== "/dashboard") {
                              navigate(
                                `/dashboard?highlightIncident=${inc.id}`,
                              );
                            } else {
                              const el = document.getElementById(
                                `incident-${inc.id}`,
                              );
                              if (el) {
                                el.scrollIntoView({
                                  behavior: "smooth",
                                  block: "center",
                                });
                                el.classList.add(
                                  "ring-2",
                                  "ring-primary",
                                  "animate-pulse",
                                );
                                setTimeout(() => {
                                  el.classList.remove(
                                    "ring-2",
                                    "ring-primary",
                                    "animate-pulse",
                                  );
                                }, 3000);
                              }
                            }
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] text-muted-foreground uppercase flex items-center gap-1">
                              <span
                                className={cn(
                                  "w-1.5 h-1.5 rounded-full",
                                  inc.severity === "sev1"
                                    ? "bg-destructive"
                                    : inc.severity === "sev2"
                                      ? "bg-warning"
                                      : "bg-muted-foreground",
                                )}
                              />
                              {inc.severity} · {inc.service}
                            </span>
                            <span className="text-[9px] text-muted-foreground font-mono">
                              {Math.max(
                                0,
                                Math.round(
                                  (Date.now() - new Date(inc.at).getTime()) /
                                    60000,
                                ),
                              )}
                              m ago
                            </span>
                          </div>
                          <p className="font-medium text-foreground/90 truncate">
                            {inc.title}
                          </p>
                          <div className="flex justify-end gap-1.5 pt-1">
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                try {
                                  const nextStatus =
                                    inc.status === "open" ? "ack" : "resolved";
                                  const { error } = await supabase
                                    .from("telemetry_incidents")
                                    .update({ status: nextStatus })
                                    .eq("id", inc.id);
                                  if (error) throw error;
                                } catch (err: any) {
                                  toast.error(
                                    err.message || "Failed to update incident",
                                  );
                                }
                              }}
                              className="px-2 py-0.5 rounded bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 text-[9px] font-mono uppercase transition-colors"
                            >
                              {inc.status === "open"
                                ? "Acknowledge"
                                : "Resolve"}
                            </button>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  aria-label="Account menu"
                  className="outline-none focus:ring-2 focus:ring-primary/20 rounded-full shrink-0"
                >
                  {user?.user_metadata?.avatar_url ? (
                    <img
                      src={user.user_metadata.avatar_url}
                      alt="User profile photo"
                      className="w-8 h-8 rounded-full object-cover border border-primary/20 hover:border-primary/40 transition-colors shadow-glow"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-primary grid place-items-center text-[11px] font-bold text-primary-foreground hover:opacity-90 transition-opacity shadow-glow">
                      {initials}
                    </div>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-56 mt-1 border-border bg-card/90 backdrop-blur-md"
                align="end"
                forceMount
              >
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none text-foreground">
                      {user?.user_metadata?.display_name ||
                        user?.user_metadata?.full_name ||
                        "User"}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-border/50" />
                <DropdownMenuItem asChild>
                  <Link
                    to="/profile"
                    className="w-full flex items-center gap-2 cursor-pointer text-muted-foreground hover:text-foreground"
                  >
                    <UserIcon className="w-4 h-4" />
                    <span>Edit profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-border/50" />
                <DropdownMenuItem
                  onClick={() => signOut()}
                  className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>

          {/* Pending self-acceptance invite banner */}
          {isPendingInvite && memberProfile && (
            <div className="bg-primary/20 border-b border-primary/30 py-2.5 px-6 flex items-center justify-between text-xs font-mono text-primary flex-wrap gap-2 animate-in-down relative z-25">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary animate-pulse" />
                <span>
                  You have a pending invitation to join this workspace as a{" "}
                  <strong>{memberProfile.role}</strong>.
                </span>
              </div>
              <Button
                size="sm"
                onClick={handleAcceptInviteSelf}
                className="h-7 text-[10px] bg-primary text-primary-foreground font-semibold px-3.5 hover:bg-primary/95 shadow-glow"
              >
                Accept & Join Team
              </Button>
            </div>
          )}

          <main className="flex-1 overflow-auto">
            {(title || actions) && (
              <div className="px-6 lg:px-8 pt-8 pb-6 flex items-start justify-between gap-4 flex-wrap">
                <div>
                  {title && (
                    <h1 className="font-display text-2xl lg:text-3xl font-bold">
                      {title}
                    </h1>
                  )}
                  {subtitle && (
                    <p className="text-sm text-muted-foreground/90 mt-1">
                      {subtitle}
                    </p>
                  )}
                </div>
                {actions && (
                  <div className="flex items-center gap-2">{actions}</div>
                )}
              </div>
            )}
            <div className="px-6 lg:px-8 pb-12">{children}</div>
          </main>
        </div>
      </div>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Type a command or search..." />
        <CommandList className="bg-card border-border">
          <CommandEmpty>No results found.</CommandEmpty>

          <CommandGroup heading="Navigation">
            <CommandItem
              onSelect={() => {
                navigate("/dashboard");
                setOpen(false);
              }}
            >
              <LayoutDashboard className="mr-2 h-4 w-4" />
              <span>Go to Dashboard</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                navigate("/projects");
                setOpen(false);
              }}
            >
              <FolderKanban className="mr-2 h-4 w-4" />
              <span>Go to Projects</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                navigate("/architecture");
                setOpen(false);
              }}
            >
              <Network className="mr-2 h-4 w-4" />
              <span>Go to Architecture Map</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                navigate("/activity");
                setOpen(false);
              }}
            >
              <Activity className="mr-2 h-4 w-4" />
              <span>Go to Activity Log</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                navigate("/analytics");
                setOpen(false);
              }}
            >
              <BarChart3 className="mr-2 h-4 w-4" />
              <span>Go to Analytics & Intelligence</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Services / Applications">
            {services
              .filter(
                (s) => headerService === "all" || s.name === headerService,
              )
              .map((s) => (
                <CommandItem
                  key={s.id}
                  onSelect={() => {
                    navigate(`/activity?service=${s.name}`);
                    setOpen(false);
                  }}
                  className="cursor-pointer"
                >
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full mr-2",
                      s.status === "healthy"
                        ? "bg-primary"
                        : s.status === "degraded"
                          ? "bg-warning"
                          : "bg-destructive",
                    )}
                  />
                  <span className="font-mono text-xs">{s.name}</span>
                  <span className="ml-auto text-[10px] text-muted-foreground uppercase font-mono">
                    {s.status}
                  </span>
                </CommandItem>
              ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Active Incidents">
            {incidents
              .filter(
                (i) =>
                  i.status !== "resolved" &&
                  (headerService === "all" || i.service === headerService),
              )
              .map((inc) => (
                <CommandItem
                  key={inc.id}
                  onSelect={async () => {
                    try {
                      const nextStatus =
                        inc.status === "open" ? "ack" : "resolved";
                      const { error } = await supabase
                        .from("telemetry_incidents")
                        .update({ status: nextStatus })
                        .eq("id", inc.id);
                      if (error) throw error;
                      setOpen(false);
                    } catch (err: any) {
                      toast.error("Failed to update incident");
                    }
                  }}
                  className="cursor-pointer"
                >
                  <AlertTriangle className="mr-2 h-4 w-4 text-warning shrink-0" />
                  <span className="truncate text-xs">{inc.title}</span>
                  <span className="ml-auto font-mono text-[9px] uppercase border border-border rounded px-1.5 py-0.5">
                    {inc.severity}
                  </span>
                </CommandItem>
              ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </SidebarProvider>
  );
}
