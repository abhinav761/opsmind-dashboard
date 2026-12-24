import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users,
  FolderKanban,
  ShieldCheck,
  ShieldAlert,
  Check,
  UserCircle2,
  Lock,
  Globe,
  Cpu,
  Laptop,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { getStoredProjects, Project } from "@/lib/mock";
import type { TeamMemberRole, TeamMemberStatus } from "@/types/team";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamMemberRole;
  isOwner?: boolean;
  projectAccess: string[];
  envAccess: string[];
  status: TeamMemberStatus;
}

export default function LeaderConsole() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  // Enforce route protection: only Owners and Admins can access
  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        navigate("/login");
        return;
      }
      try {
        const saved = localStorage.getItem("om_settings_members");
        if (saved && user?.email) {
          const list = JSON.parse(saved);
          const current = list.find(
            (m: any) => m.email.toLowerCase() === user.email.toLowerCase(),
          );
          if (current) {
            const hasAccess =
              current.role === "Owner" || current.role === "Admin";
            if (!hasAccess) {
              toast.error(
                "Access Denied: Only Owners and Admins can access the Leader Console.",
              );
              navigate("/dashboard");
            }
          } else {
            // Default check for initial dev logins
            const isDefaultLeader =
              user.email.toLowerCase() === "sravanthi@opsmind.io";
            if (!isDefaultLeader) {
              toast.error(
                "Access Denied: Access is restricted to team leaders.",
              );
              navigate("/dashboard");
            }
          }
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, [user, isLoading, navigate]);

  // Sync with same settings key for team members
  const [members, setMembers] = useState<TeamMember[]>(() => {
    const saved = localStorage.getItem("om_settings_members");
    if (saved) return JSON.parse(saved);
    return [
      {
        id: "1",
        name: "Sravanthi",
        email: "sravanthi@opsmind.io",
        role: "Owner",
        isOwner: true,
        projectAccess: ["*"],
        envAccess: ["*"],
        status: "active",
      },
      {
        id: "2",
        name: "Alex Rivera",
        email: "alex@opsmind.io",
        role: "Admin",
        projectAccess: ["opsmind-core", "edge"],
        envAccess: ["prod", "staging"],
        status: "active",
      },
      {
        id: "3",
        name: "Sarah Chen",
        email: "sarah@opsmind.io",
        role: "Member",
        projectAccess: ["web"],
        envAccess: ["dev"],
        status: "active",
      },
    ];
  });

  // Sync with project database
  const [projects, setProjects] = useState<Project[]>(() => {
    return getStoredProjects();
  });

  // Save updates to localStorage
  useEffect(() => {
    localStorage.setItem("om_settings_members", JSON.stringify(members));
  }, [members]);

  // Sync projects periodically in case user updates on Projects page
  useEffect(() => {
    setProjects(getStoredProjects());
  }, []);

  // --- Actions ---
  const handleToggleProjectAccess = (memberId: string, projectSlug: string) => {
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;

        // If member has wildcard access ("*"), we expand it first to make editing specific projects possible
        let currentAccess = [...m.projectAccess];
        if (currentAccess.includes("*")) {
          currentAccess = projects.map((p) => p.slug);
        }

        const isAssigned = currentAccess.includes(projectSlug);
        let updatedAccess: string[];

        if (isAssigned) {
          updatedAccess = currentAccess.filter((slug) => slug !== projectSlug);
        } else {
          updatedAccess = [...currentAccess, projectSlug];
        }

        // If updated access includes all projects, we can compress it back to wildcard "*"
        if (updatedAccess.length === projects.length) {
          updatedAccess = ["*"];
        }

        return { ...m, projectAccess: updatedAccess };
      }),
    );

    const memberName = members.find((m) => m.id === memberId)?.name || "Member";
    const projectTitle =
      projects.find((p) => p.slug === projectSlug)?.name || projectSlug;
    toast.success(`Updated assignment: ${memberName} ➜ ${projectTitle}`);
  };

  const handleToggleEnvAccess = (memberId: string, env: string) => {
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;

        let currentEnvs = [...m.envAccess];
        if (currentEnvs.includes("*")) {
          currentEnvs = ["prod", "staging", "dev"];
        }

        const isAssigned = currentEnvs.includes(env);
        let updatedEnvs: string[];

        if (isAssigned) {
          updatedEnvs = currentEnvs.filter((e) => e !== env);
        } else {
          updatedEnvs = [...currentEnvs, env];
        }

        if (updatedEnvs.length === 3) {
          updatedEnvs = ["*"];
        }

        return { ...m, envAccess: updatedEnvs };
      }),
    );

    const memberName = members.find((m) => m.id === memberId)?.name || "Member";
    toast.success(
      `Updated ${env.toUpperCase()} environment access for ${memberName}`,
    );
  };

  const handleChangeRole = (memberId: string, role: TeamMemberRole) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, role } : m)),
    );
    const memberName = members.find((m) => m.id === memberId)?.name || "Member";
    toast.success(`Role for ${memberName} updated to ${role}`);
  };

  // --- Calculations for Analytics ---
  const activeCount = members.filter((m) => m.status === "active").length;
  const pendingCount = members.filter((m) => m.status === "pending").length;

  // Project coverage: percentage of projects that have at least one team member explicitly assigned
  const assignedSlugs = new Set(
    members.flatMap((m) =>
      m.projectAccess.includes("*")
        ? projects.map((p) => p.slug)
        : m.projectAccess,
    ),
  );
  const coveragePercent = projects.length
    ? Math.round((assignedSlugs.size / projects.length) * 100)
    : 0;

  // Audit alerts (e.g. Viewer has prod access)
  const auditAlerts = members.filter((m) => {
    const isViewer = m.role === "viewer";
    const hasProd = m.envAccess.includes("*") || m.envAccess.includes("prod");
    return isViewer && hasProd;
  });

  const getProjectIcon = (slug: string) => {
    switch (slug) {
      case "opsmind-core":
        return <Cpu className="w-3.5 h-3.5 text-primary" />;
      case "edge":
        return <Globe className="w-3.5 h-3.5 text-primary" />;
      case "web":
        return <Laptop className="w-3.5 h-3.5 text-primary" />;
      default:
        return <FolderKanban className="w-3.5 h-3.5 text-muted-foreground" />;
    }
  };

  return (
    <DashboardLayout
      title="Leader Console"
      subtitle="Dedicated panel for team leaders to assign project mappings and environment scopes"
    >
      {/* Analytics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="card-surface rounded-lg p-4 flex items-center justify-between border border-border/50 font-mono">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-semibold">
              Active Members
            </span>
            <h3 className="text-2xl font-bold text-foreground mt-1">
              {activeCount}
            </h3>
            {pendingCount > 0 && (
              <span className="text-[10px] text-muted-foreground">
                +{pendingCount} pending acceptance
              </span>
            )}
          </div>
          <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 grid place-items-center">
            <Users className="w-5 h-5 text-primary" />
          </div>
        </div>

        <div className="card-surface rounded-lg p-4 flex items-center justify-between border border-border/50 font-mono">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-semibold">
              Total Projects
            </span>
            <h3 className="text-2xl font-bold text-foreground mt-1">
              {projects.length}
            </h3>
            <span className="text-[10px] text-muted-foreground">
              in active repository
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 grid place-items-center">
            <FolderKanban className="w-5 h-5 text-primary" />
          </div>
        </div>

        <div className="card-surface rounded-lg p-4 flex items-center justify-between border border-border/50 font-mono">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-semibold">
              Project Coverage
            </span>
            <h3 className="text-2xl font-bold text-foreground mt-1">
              {coveragePercent}%
            </h3>
            <span className="text-[10px] text-muted-foreground">
              {assignedSlugs.size} of {projects.length} staffed
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 grid place-items-center">
            <ShieldCheck className="w-5 h-5 text-primary" />
          </div>
        </div>

        <div className="card-surface rounded-lg p-4 flex items-center justify-between border border-border/50 font-mono">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-semibold">
              Audit Alerts
            </span>
            <h3
              className={cn(
                "text-2xl font-bold mt-1",
                auditAlerts.length > 0
                  ? "text-warning animate-pulse"
                  : "text-emerald-400",
              )}
            >
              {auditAlerts.length}
            </h3>
            <span className="text-[10px] text-muted-foreground">
              {auditAlerts.length > 0
                ? "Viewers with Prod Access"
                : "Zero access risks"}
            </span>
          </div>
          <div
            className={cn(
              "w-10 h-10 rounded-full grid place-items-center border",
              auditAlerts.length > 0
                ? "bg-warning/10 border-warning/20"
                : "bg-emerald-500/10 border-emerald-500/20",
            )}
          >
            {auditAlerts.length > 0 ? (
              <ShieldAlert className="w-5 h-5 text-warning" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            )}
          </div>
        </div>
      </div>

      {/* Access Risks warnings */}
      {auditAlerts.length > 0 && (
        <div className="mb-6 p-4 border border-warning/20 bg-warning/5 rounded-lg flex items-start gap-3 text-xs text-warning/90 font-mono leading-relaxed">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-warning">
              Security Audit Warning: Access Policies Violated
            </p>
            <p className="mt-1">
              The following team members are set to **Viewer** role but have
              access to the **Production (prod)** environment. Consider removing
              their production scopes below:
            </p>
            <ul className="list-disc list-inside mt-2 font-medium">
              {auditAlerts.map((a) => (
                <li key={a.id}>
                  {a.name} ({a.email})
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Main Assignment Table */}
      <div className="card-surface rounded-lg border border-border/50 overflow-hidden">
        <header className="px-5 py-4 border-b border-border/50">
          <h3 className="font-display font-semibold text-foreground text-sm flex items-center gap-2">
            <Lock className="w-4 h-4 text-primary" />
            Project & Environment Access Matrix
          </h3>
          <p className="text-xs text-muted-foreground mt-1">
            Map project scopes and environment accesses directly to team
            members. Changes persist in local storage.
          </p>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="border-b border-border/40 bg-muted/10 text-muted-foreground font-semibold">
                <th className="px-5 py-3.5 w-60">Team Member</th>
                <th className="px-5 py-3.5 w-44">Console Role</th>
                <th className="px-5 py-3.5">Assigned Projects</th>
                <th className="px-5 py-3.5 w-48">Environments</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {members.map((m) => {
                const isOwner = m.isOwner === true;
                return (
                  <tr
                    key={m.id}
                    className="hover:bg-muted/10 transition-colors"
                  >
                    {/* User info */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <UserCircle2 className="w-8 h-8 text-primary/70 shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-foreground truncate">
                              {m.name}
                            </span>
                            {m.status === "pending" && (
                              <Badge
                                variant="outline"
                                className="text-[8px] tracking-wider uppercase font-bold scale-90 border-border bg-muted text-muted-foreground shrink-0"
                              >
                                Pending
                              </Badge>
                            )}
                          </div>
                          <span className="text-[10px] text-muted-foreground truncate block mt-0.5">
                            {m.email}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Role Dropdown Selector */}
                    <td className="px-5 py-4">
                      {isOwner ? (
                        <Badge className="text-[9px] uppercase tracking-wider px-2 py-0.5">
                          Owner
                        </Badge>
                      ) : (
                        <Select
                          value={m.role}
                          onValueChange={(val) =>
                            handleChangeRole(m.id, val as TeamMemberRole)
                          }
                        >
                          <SelectTrigger className="h-8 bg-muted/30 border-border text-[11px] font-mono w-28">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="border-border bg-card font-mono text-xs">
                            <SelectItem value="Admin">Admin</SelectItem>
                            <SelectItem value="Member">Member</SelectItem>
                            <SelectItem value="Viewer">Viewer</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </td>

                    {/* Assigned Projects Selector */}
                    <td className="px-5 py-4">
                      {isOwner ? (
                        <span className="text-muted-foreground text-[11px] font-medium flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 text-primary" /> Full
                          Project Access (*)
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-x-4 gap-y-2">
                          {projects.map((p) => {
                            const hasAccess =
                              m.projectAccess.includes("*") ||
                              m.projectAccess.includes(p.slug);
                            return (
                              <label
                                key={p.id}
                                className={cn(
                                  "flex items-center gap-2 cursor-pointer select-none transition-colors py-1 px-2 rounded-md border",
                                  hasAccess
                                    ? "border-primary/20 bg-primary/5 text-primary"
                                    : "border-transparent hover:bg-muted/20 text-muted-foreground",
                                )}
                              >
                                <Checkbox
                                  checked={hasAccess}
                                  onCheckedChange={() =>
                                    handleToggleProjectAccess(m.id, p.slug)
                                  }
                                  className="h-3.5 w-3.5 border-muted-foreground/30 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                                />
                                <span className="flex items-center gap-1 text-[11px] font-medium">
                                  {getProjectIcon(p.slug)}
                                  {p.name}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </td>

                    {/* Environment access toggles */}
                    <td className="px-5 py-4">
                      {isOwner ? (
                        <span className="text-muted-foreground text-[11px] font-medium flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 text-primary" /> Full
                          Env Access (*)
                        </span>
                      ) : (
                        <div className="flex gap-2">
                          {(["prod", "staging", "dev"] as const).map((env) => {
                            const isEnvAllowed =
                              m.envAccess.includes("*") ||
                              m.envAccess.includes(env);
                            return (
                              <button
                                key={env}
                                type="button"
                                onClick={() => handleToggleEnvAccess(m.id, env)}
                                className={cn(
                                  "px-2 py-1 rounded text-[10px] uppercase font-bold border transition-all",
                                  isEnvAllowed
                                    ? env === "prod"
                                      ? "border-destructive/20 bg-destructive/10 text-destructive-foreground"
                                      : env === "staging"
                                        ? "border-warning/20 bg-warning/10 text-warning-foreground"
                                        : "border-primary/20 bg-primary/10 text-primary"
                                    : "border-border text-muted-foreground hover:bg-muted/40",
                                )}
                              >
                                {env}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}

function Section({
  id,
  title,
  desc,
  action,
  children,
}: {
  id: string;
  title: string;
  desc: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="card-surface rounded-lg p-5 border border-border/50 relative"
    >
      <header className="flex items-start justify-between gap-4 mb-5 flex-wrap">
        <div>
          <h3 className="font-display font-semibold text-base text-foreground flex items-center gap-1.5">
            {title}
          </h3>
          <p className="text-xs text-muted-foreground/80 mt-1">{desc}</p>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      {children}
    </section>
  );
}
