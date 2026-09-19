import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Copy,
  Key,
  Plus,
  Trash2,
  Shield,
  UserPlus,
  CreditCard,
  Check,
  Mail,
  CheckCircle2,
  UserCircle2,
  Sparkles,
  Loader2,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { AgentConnectionCard } from "@/components/app/AgentConnectionCard";
import { cn } from "@/lib/utils";
import { getStoredProjects } from "@/lib/mock";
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

interface ApiToken {
  id: string;
  name: string;
  prefix: string;
  scope: string;
  lastUsed: string;
}

export default function Settings() {
  const [activeSection, setActiveSection] = useState("team");

  // Fetch available projects dynamically
  const availableProjects = getStoredProjects();

  // Navigation menu tabs
  const sections = [
    { id: "team", label: "Team" },
    { id: "notifications", label: "Notifications" },
    { id: "agents", label: "Agents (MCP)" },
    { id: "api-tokens", label: "API tokens" },
    { id: "billing", label: "Billing" },
  ];

  // --- Team State & Methods ---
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

  useEffect(() => {
    localStorage.setItem("om_settings_members", JSON.stringify(members));
  }, [members]);

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<TeamMemberRole>("developer");

  // Project permissions form state
  const [allProjectsChecked, setAllProjectsChecked] = useState(true);
  const [selectedInviteProjects, setSelectedInviteProjects] = useState<string[]>([]);

  // Environment permissions form state
  const [allEnvsChecked, setAllEnvsChecked] = useState(true);
  const [selectedInviteEnvs, setSelectedInviteEnvs] = useState<string[]>([]);

  // Email simulation states
  const [inviteStep, setInviteStep] = useState<"form" | "sending" | "success">("form");
  const [sentEmailDetails, setSentEmailDetails] = useState<{
    to: string;
    subject: string;
    body: string;
  } | null>(null);
  const [simulatingMemberId, setSimulatingMemberId] = useState<string | null>(null);

  const toggleInviteProject = (slug: string) => {
    setSelectedInviteProjects((prev) =>
      prev.includes(slug) ? prev.filter((p) => p !== slug) : [...prev, slug]
    );
  };

  const toggleInviteEnv = (env: string) => {
    setSelectedInviteEnvs((prev) =>
      prev.includes(env) ? prev.filter((e) => e !== env) : [...prev, env]
    );
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) {
      toast.error("Please fill in all fields.");
      return;
    }

    const finalProjects = allProjectsChecked ? ["*"] : selectedInviteProjects;
    const finalEnvs = allEnvsChecked ? ["*"] : selectedInviteEnvs;

    if (finalProjects.length === 0) {
      toast.error("Please select at least one project access.");
      return;
    }
    if (finalEnvs.length === 0) {
      toast.error("Please select at least one environment access.");
      return;
    }

    // Step 1: Set loading state
    setInviteStep("sending");

    // Compile mock email contents
    const projectNames = finalProjects.includes("*")
      ? "All Projects"
      : availableProjects
          .filter((p) => finalProjects.includes(p.slug))
          .map((p) => p.name)
          .join(", ");

    const envNames = finalEnvs.includes("*")
      ? "All Environments"
      : finalEnvs.map((env) => env.toUpperCase()).join(", ");

    setSentEmailDetails({
      to: inviteEmail,
      subject: "You've been invited to join the OpsMind console",
      body: `Hi ${inviteName},\n\nSravanthi has invited you to join the OpsMind workspace.\n\nYou have been granted access to:\n- Projects: ${projectNames}\n- Environments: ${envNames}\n\nClick the button below to accept the invitation and configure your profile.`,
    });

    const newId = Date.now().toString();
    setSimulatingMemberId(newId);

    // Step 2: Simulate SMTP delay
    setTimeout(() => {
      const newMember: TeamMember = {
        id: newId,
        name: inviteName,
        email: inviteEmail,
        role: inviteRole,
        projectAccess: finalProjects,
        envAccess: finalEnvs,
        status: "pending",
      };

      setMembers((prev) => [...prev, newMember]);
      toast.success(`Invitation generated for ${inviteEmail}`);
      setInviteStep("success");
    }, 1200);
  };

  const handleAcceptInviteSimulated = (id: string) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, status: "active" } : m)));
    const member = members.find((m) => m.id === id) || { name: inviteName };
    toast.success(`${member.name} has accepted the invitation and joined the team!`);
    handleResetInviteDialog();
  };

  const handleResetInviteDialog = () => {
    setIsInviteOpen(false);
    setInviteStep("form");
    setInviteName("");
    setInviteEmail("");
    setInviteRole("developer");
    setAllProjectsChecked(true);
    setSelectedInviteProjects([]);
    setAllEnvsChecked(true);
    setSelectedInviteEnvs([]);
    setSentEmailDetails(null);
    setSimulatingMemberId(null);
  };

  const handleDeleteMember = (id: string, name: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== id));
    toast.success(`Removed team member ${name}`);
  };

  // --- Notifications State & Methods ---
  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem("om_settings_notifications");
    if (saved) return JSON.parse(saved);
    return {
      sev1: true,
      deploys: true,
      anomalies: false,
      weekly: true,
    };
  });

  const toggleNotification = (key: keyof typeof notifications, label: string) => {
    const updated = { ...notifications, [key]: !notifications[key] };
    setNotifications(updated);
    localStorage.setItem("om_settings_notifications", JSON.stringify(updated));
    toast.success(`${label} preference updated.`);
  };

  // --- API Tokens State & Methods ---
  const [tokens, setTokens] = useState<ApiToken[]>(() => {
    const saved = localStorage.getItem("om_settings_tokens");
    if (saved) return JSON.parse(saved);
    return [
      {
        id: "1",
        name: "ci-pipeline",
        prefix: "om_live_a4f8…c12",
        scope: "deploy:write",
        lastUsed: "2m ago",
      },
      {
        id: "2",
        name: "grafana-export",
        prefix: "om_live_9c01…d3f",
        scope: "metrics:read",
        lastUsed: "1h ago",
      },
      { id: "3", name: "dev-laptop", prefix: "om_dev_77b2…91a", scope: "*", lastUsed: "3d ago" },
    ];
  });

  useEffect(() => {
    localStorage.setItem("om_settings_tokens", JSON.stringify(tokens));
  }, [tokens]);

  const [isTokenOpen, setIsTokenOpen] = useState(false);
  const [tokenName, setTokenName] = useState("");
  const [tokenScope, setTokenScope] = useState("metrics:read");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);

  const handleCreateToken = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenName.trim()) {
      toast.error("Please enter a token name.");
      return;
    }

    const randomPart = Array.from({ length: 24 }, () =>
      Math.floor(Math.random() * 16).toString(16)
    ).join("");
    const key = `om_live_${randomPart}`;
    const prefixStr = `${key.substring(0, 12)}…${key.substring(key.length - 3)}`;

    const newToken: ApiToken = {
      id: Date.now().toString(),
      name: tokenName,
      prefix: prefixStr,
      scope: tokenScope,
      lastUsed: "never",
    };

    setTokens((prev) => [newToken, ...prev]);
    setGeneratedKey(key);

    // Reset form
    setTokenName("");
    setTokenScope("metrics:read");
    setIsTokenOpen(false);
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  const handleDeleteToken = (id: string, name: string) => {
    setTokens((prev) => prev.filter((t) => t.id !== id));
    toast.success(`Deleted token ${name}`);
  };

  // --- Billing State & Methods ---
  const [billingPlan, setBillingPlan] = useState(() => {
    return localStorage.getItem("om_settings_billing_plan") || "Pro Tier";
  });

  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);

  const handleSelectPlan = (plan: string) => {
    setBillingPlan(plan);
    localStorage.setItem("om_settings_billing_plan", plan);
    toast.success(`Successfully switched to the ${plan}!`);
    setIsUpgradeOpen(false);
  };

  const getPlanDetails = () => {
    switch (billingPlan) {
      case "Standard":
        return { price: "$9/mo", limit: "10,000", max: 10000, value: 7600 };
      case "Pro Tier":
      default:
        return { price: "$29/mo", limit: "50,000", max: 50000, value: 38102 };
      case "Enterprise":
        return { price: "Custom", limit: "Unlimited", max: 1000000, value: 38102 };
    }
  };

  const plan = getPlanDetails();
  const quotaPercent = plan.max ? Math.min(100, Math.round((plan.value / plan.max) * 100)) : 0;

  // ScrollSpy to highlight active link
  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + 200;
      for (const section of sections) {
        const el = document.getElementById(section.id);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            setActiveSection(section.id);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      window.scrollTo({
        top: element.offsetTop - 80,
        behavior: "smooth",
      });
    }
  };

  return (
    <DashboardLayout
      title="Settings"
      subtitle="Manage profile, team, notifications, and API access"
    >
      <div className="grid grid-cols-12 gap-6">
        {/* Navigation Sidebar */}
        <nav className="col-span-12 lg:col-span-3 space-y-1 lg:sticky lg:top-20 h-fit">
          <div className="card-surface rounded-lg p-2 flex flex-row lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => scrollToSection(s.id)}
                className={cn(
                  "px-3.5 py-2 rounded-md text-xs font-medium text-left transition-colors whitespace-nowrap w-full flex items-center justify-between",
                  activeSection === s.id
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                )}
              >
                <span>{s.label}</span>
                {activeSection === s.id && (
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-foreground inline-block" />
                )}
              </button>
            ))}
          </div>
        </nav>

        {/* Sections Content */}
        <div className="col-span-12 lg:col-span-9 space-y-6">
          {/* TEAM SECTION */}
          <Section
            id="team"
            title="Team"
            desc="Manage access control, project limits, and team access across environments"
            action={
              <Button size="sm" onClick={() => setIsInviteOpen(true)} className="h-8 text-xs">
                <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                Invite Member
              </Button>
            }
          >
            <div className="divide-y divide-border/40 font-mono">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start justify-between py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-glow grid place-items-center text-primary-foreground border border-primary/20 shrink-0 mt-0.5 animate-in-fade">
                      <UserCircle2 className="w-5 h-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-foreground">{m.name}</span>
                        {m.status === "pending" ? (
                          <Badge
                            variant="outline"
                            className="text-[9px] uppercase tracking-wider bg-muted/60 text-muted-foreground border-border font-bold"
                          >
                            Pending Invite
                          </Badge>
                        ) : (
                          <Badge
                            variant={m.isOwner ? "default" : "outline"}
                            className="text-[9px] uppercase tracking-wider scale-90"
                          >
                            {m.role}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{m.email}</p>

                      {/* Projects & Environments access rights display */}
                      <div
                        className={cn(
                          "flex gap-1.5 mt-2 flex-wrap items-center text-[10px] transition-opacity",
                          m.status === "pending" ? "opacity-60" : "opacity-100"
                        )}
                      >
                        <span className="text-muted-foreground/60 font-semibold uppercase tracking-wider text-[8px]">
                          Projects:
                        </span>
                        {m.projectAccess && m.projectAccess.includes("*") ? (
                          <Badge
                            variant="secondary"
                            className="text-[9px] bg-primary/5 text-primary border-primary/10"
                          >
                            All Projects
                          </Badge>
                        ) : (
                          m.projectAccess &&
                          m.projectAccess.map((pSlug) => (
                            <Badge
                              key={pSlug}
                              variant="secondary"
                              className="text-[9px] border-border bg-muted/10 font-normal"
                            >
                              {pSlug}
                            </Badge>
                          ))
                        )}

                        <span className="text-muted-foreground/60 font-semibold uppercase tracking-wider text-[8px] ml-2">
                          Environments:
                        </span>
                        {m.envAccess && m.envAccess.includes("*") ? (
                          <Badge
                            variant="secondary"
                            className="text-[9px] bg-primary/5 text-primary border-primary/10"
                          >
                            All Envs
                          </Badge>
                        ) : (
                          m.envAccess &&
                          m.envAccess.map((env) => (
                            <Badge
                              key={env}
                              variant="secondary"
                              className="text-[9px] uppercase border-border bg-muted/10 font-normal"
                            >
                              {env}
                            </Badge>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {m.status === "pending" ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAcceptInviteSimulated(m.id)}
                        className="h-7 text-[10px] px-2.5 font-mono border-primary/30 text-primary hover:bg-primary/10 transition-colors shadow-glow"
                        title="Simulate team member clicking the link in their mail"
                      >
                        Simulate Accept
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteMember(m.id, m.name)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        title="Cancel Invitation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ) : (
                    !m.isOwner && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteMember(m.id, m.name)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
                        title="Remove member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )
                  )}
                </div>
              ))}
            </div>
          </Section>

          {/* NOTIFICATIONS SECTION */}
          <Section
            id="notifications"
            title="Notifications"
            desc="Choose which events reach you in realtime"
          >
            <div className="divide-y divide-border/40 font-mono">
              {[
                {
                  id: "sev1" as const,
                  t: "Sev1 incidents",
                  d: "Immediate notification for severity 1 infrastructure issues",
                  val: notifications.sev1,
                },
                {
                  id: "deploys" as const,
                  t: "Deploy failures",
                  d: "Alert within 1 minute of a failed service deployment",
                  val: notifications.deploys,
                },
                {
                  id: "anomalies" as const,
                  t: "Anomaly alerts",
                  d: "Get notified when AI detects unusual transaction spikes or drops",
                  val: notifications.anomalies,
                },
                {
                  id: "weekly" as const,
                  t: "Weekly digest",
                  d: "An engineered summary email delivered every Monday",
                  val: notifications.weekly,
                },
              ].map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
                >
                  <div className="pr-4">
                    <p className="text-sm font-medium text-foreground">{row.t}</p>
                    <p className="text-xs text-muted-foreground mt-1 max-w-lg leading-relaxed">
                      {row.d}
                    </p>
                  </div>
                  <Switch
                    checked={row.val}
                    onCheckedChange={() => toggleNotification(row.id, row.t)}
                  />
                </div>
              ))}
            </div>
          </Section>

          {/* AGENT INTEGRATIONS (MCP) */}

          <Section
            id="agents"
            title="Agents (MCP)"
            desc="Connect Claude, ChatGPT, Cursor or any MCP client to OpsMind"
          >
            <AgentConnectionCard />
          </Section>

          {/* API TOKENS SECTION */}
          <Section
            id="api-tokens"
            title="API tokens"
            desc="For CI pipelines, telemetry scripts, & programmatic access"
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsTokenOpen(true)}
                className="h-8 text-xs"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                New token
              </Button>
            }
          >
            <div className="space-y-3 font-mono">
              {tokens.length === 0 ? (
                <div className="text-center py-6 text-xs text-muted-foreground border border-dashed border-border rounded-lg">
                  No active tokens. Create one to interface with our APIs.
                </div>
              ) : (
                tokens.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center gap-4 p-3.5 border border-border bg-muted/10 rounded-lg hover:bg-muted/20 transition-colors"
                  >
                    <div className="w-8.5 h-8.5 rounded-md border border-border bg-background grid place-items-center shrink-0">
                      <Key className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-foreground">{t.name}</span>
                        <Badge
                          variant="outline"
                          className="text-[9px] font-mono border-primary/20 text-primary uppercase scale-90"
                        >
                          {t.scope}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground font-mono mt-1">{t.prefix}</div>
                    </div>
                    <div className="hidden sm:flex flex-col items-end shrink-0">
                      <span className="text-[10px] text-muted-foreground/80">last active</span>
                      <span className="text-xs text-foreground font-medium mt-0.5">
                        {t.lastUsed}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleCopy(t.prefix, `Token prefix for "${t.name}"`)}
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        title="Copy Prefix"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteToken(t.id, t.name)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        title="Delete Token"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Section>

          {/* BILLING SECTION */}
          <Section
            id="billing"
            title="Billing & Quotas"
            desc="Control subscription tiers and monitor metric usages"
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsUpgradeOpen(true)}
                className="h-8 text-xs border-primary/20 text-primary hover:bg-primary/10"
              >
                <CreditCard className="w-3.5 h-3.5 mr-1.5" />
                Change Plan
              </Button>
            }
          >
            <div className="space-y-6 font-mono">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 border border-border/60 bg-muted/10 rounded-lg">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                    Active Plan
                  </span>
                  <div className="text-lg font-bold text-foreground mt-1 flex items-center gap-1.5">
                    {billingPlan}
                    <Sparkles className="w-4 h-4 text-primary animate-pulse" />
                  </div>
                </div>
                <div className="p-4 border border-border/60 bg-muted/10 rounded-lg">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                    Recurring Rate
                  </span>
                  <p className="text-lg font-bold text-foreground mt-1">{plan.price}</p>
                </div>
                <div className="p-4 border border-border/60 bg-muted/10 rounded-lg">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                    SLA Health
                  </span>
                  <p className="text-lg font-bold text-primary mt-1">100% Guaranteed</p>
                </div>
              </div>

              {/* Usage quotas progress */}
              <div className="p-5 border border-border bg-muted/10 rounded-lg relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-foreground">
                    Monthly Ingestion Quota
                  </span>
                  <span className="text-xs font-bold text-foreground">
                    {plan.value.toLocaleString()} / {plan.limit} events
                  </span>
                </div>
                <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden border border-border/55">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      quotaPercent > 85
                        ? "bg-destructive shadow-destructive"
                        : quotaPercent > 65
                          ? "bg-warning shadow-warning"
                          : "bg-primary shadow-glow"
                    )}
                    style={{ width: `${quotaPercent}%` }}
                  />
                </div>
                <div className="flex justify-between items-center mt-3 text-[10px] text-muted-foreground">
                  <span>{quotaPercent}% Used</span>
                  <span>Resets in 4 days</span>
                </div>
              </div>
            </div>
          </Section>
        </div>
      </div>

      {/* --- DIALOG MODALS --- */}

      {/* 1. INVITE MEMBER DIALOG */}
      <Dialog
        open={isInviteOpen}
        onOpenChange={(open) => {
          if (!open) handleResetInviteDialog();
        }}
      >
        <DialogContent className="sm:max-w-[480px] border-border bg-card/95 backdrop-blur-xl max-h-[90vh] overflow-y-auto">
          {inviteStep === "form" && (
            <form onSubmit={handleInviteSubmit}>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-primary" />
                  Invite Team Member
                </DialogTitle>
                <DialogDescription>
                  Invite developers to access specific projects and environments.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name" className="text-xs">
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    placeholder="Alex Chen"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    className="bg-muted/40 border-border h-9"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email" className="text-xs">
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="alex@opsmind.io"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="bg-muted/40 border-border h-9"
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="role" className="text-xs">
                    Organization Role
                  </Label>
                  <Select
                    value={inviteRole}
                    onValueChange={(val) => setInviteRole(val as TeamMemberRole)}
                  >
                    <SelectTrigger id="role" className="bg-muted/40 border-border h-9">
                      <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent className="border-border bg-card">
                      <SelectItem value="Admin">Admin (Full writes)</SelectItem>
                      <SelectItem value="Member">Member (Read & deploy)</SelectItem>
                      <SelectItem value="Viewer">Viewer (Read-only)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="border-t border-border/40 my-1" />

                {/* --- Project Access Selection --- */}
                <div className="grid gap-2.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-foreground">Project Access</Label>
                    <div className="flex items-center gap-1.5">
                      <Checkbox
                        id="all-projects"
                        checked={allProjectsChecked}
                        onCheckedChange={(val) => {
                          setAllProjectsChecked(val === true);
                          if (val === true) setSelectedInviteProjects([]);
                        }}
                      />
                      <label
                        htmlFor="all-projects"
                        className="text-[11px] text-muted-foreground cursor-pointer select-none"
                      >
                        All Projects (*)
                      </label>
                    </div>
                  </div>

                  {!allProjectsChecked && (
                    <div className="grid grid-cols-2 gap-2 p-3 bg-muted/20 border border-border/60 rounded-lg max-h-[140px] overflow-y-auto">
                      {availableProjects.map((p) => {
                        const isChecked = selectedInviteProjects.includes(p.slug);
                        return (
                          <div key={p.id} className="flex items-center gap-2">
                            <Checkbox
                              id={`project-${p.slug}`}
                              checked={isChecked}
                              onCheckedChange={() => toggleInviteProject(p.slug)}
                            />
                            <label
                              htmlFor={`project-${p.slug}`}
                              className="text-[11px] text-foreground truncate cursor-pointer select-none"
                              title={p.name}
                            >
                              {p.name}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* --- Environment Access Selection --- */}
                <div className="grid gap-2.5 mt-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-foreground">
                      Environment Access
                    </Label>
                    <div className="flex items-center gap-1.5">
                      <Checkbox
                        id="all-envs"
                        checked={allEnvsChecked}
                        onCheckedChange={(val) => {
                          setAllEnvsChecked(val === true);
                          if (val === true) setSelectedInviteEnvs([]);
                        }}
                      />
                      <label
                        htmlFor="all-envs"
                        className="text-[11px] text-muted-foreground cursor-pointer select-none"
                      >
                        All Environments (*)
                      </label>
                    </div>
                  </div>

                  {!allEnvsChecked && (
                    <div className="flex gap-4 p-3 bg-muted/20 border border-border/60 rounded-lg justify-start">
                      {(["prod", "staging", "dev"] as const).map((env) => {
                        const isChecked = selectedInviteEnvs.includes(env);
                        return (
                          <div key={env} className="flex items-center gap-2">
                            <Checkbox
                              id={`env-${env}`}
                              checked={isChecked}
                              onCheckedChange={() => toggleInviteEnv(env)}
                            />
                            <label
                              htmlFor={`env-${env}`}
                              className="text-[11px] uppercase text-foreground cursor-pointer select-none font-mono font-medium"
                            >
                              {env}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetInviteDialog}
                  className="h-9 text-xs"
                >
                  Cancel
                </Button>
                <Button type="submit" className="h-9 text-xs shadow-glow">
                  Send Invitation
                </Button>
              </DialogFooter>
            </form>
          )}

          {inviteStep === "sending" && (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-8 h-8 text-primary animate-spin mb-4" />
              <h4 className="font-semibold text-base text-foreground">Dispatching Invitation...</h4>
              <p className="text-xs text-muted-foreground max-w-xs mt-2 leading-relaxed">
                Contacting SMTP servers, generating secure invitation link, and routing credentials
                for {inviteEmail}.
              </p>
            </div>
          )}

          {inviteStep === "success" && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  Invitation Mail Sent!
                </DialogTitle>
                <DialogDescription>
                  The recipient needs to accept this invitation to join the team workspace.
                </DialogDescription>
              </DialogHeader>

              {/* Simulated Mail Card */}
              <div className="border border-border/60 rounded-lg p-4 bg-muted/10 font-mono text-[11px] space-y-3 relative overflow-hidden">
                <div className="absolute top-2 right-2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[8px] uppercase tracking-wider font-semibold">
                  <Send className="w-2.5 h-2.5 animate-pulse" /> Sent via SMTP
                </div>
                <div className="flex gap-2 border-b border-border/40 pb-2">
                  <span className="font-semibold text-muted-foreground w-14 shrink-0 text-left">
                    From:
                  </span>
                  <span className="text-foreground">invitations@opsmind.io</span>
                </div>
                <div className="flex gap-2 border-b border-border/40 pb-2">
                  <span className="font-semibold text-muted-foreground w-14 shrink-0 text-left">
                    To:
                  </span>
                  <span className="text-foreground">{sentEmailDetails?.to}</span>
                </div>
                <div className="flex gap-2 border-b border-border/40 pb-2">
                  <span className="font-semibold text-muted-foreground w-14 shrink-0 text-left">
                    Subject:
                  </span>
                  <span className="text-foreground font-semibold">{sentEmailDetails?.subject}</span>
                </div>

                <div className="pt-2 text-muted-foreground leading-relaxed text-xs font-sans space-y-4">
                  <p className="whitespace-pre-line">{sentEmailDetails?.body}</p>

                  <div className="pt-3 pb-1 flex justify-center">
                    <Button
                      type="button"
                      onClick={() => {
                        if (simulatingMemberId) {
                          handleAcceptInviteSimulated(simulatingMemberId);
                        }
                      }}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-4 py-2 rounded-md text-xs shadow-glow flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" /> Accept Invitation & Join Team
                    </Button>
                  </div>
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  onClick={handleResetInviteDialog}
                  variant="outline"
                  className="h-9 text-xs w-full"
                >
                  Close and Keep Pending
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 2. CREATE TOKEN DIALOG */}
      <Dialog open={isTokenOpen} onOpenChange={setIsTokenOpen}>
        <DialogContent className="sm:max-w-[425px] border-border bg-card/95 backdrop-blur-xl">
          <form onSubmit={handleCreateToken}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Key className="w-4 h-4 text-primary" />
                Generate API Token
              </DialogTitle>
              <DialogDescription>
                Tokens provide programmatic access to query metrics, logs, and trigger deploys.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="tokenName" className="text-xs">
                  Token Name / Description
                </Label>
                <Input
                  id="tokenName"
                  placeholder="e.g. github-actions-ci"
                  value={tokenName}
                  onChange={(e) => setTokenName(e.target.value)}
                  className="bg-muted/40 border-border h-9"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="tokenScope" className="text-xs">
                  API Scope / Permission
                </Label>
                <Select value={tokenScope} onValueChange={setTokenScope}>
                  <SelectTrigger id="tokenScope" className="bg-muted/40 border-border h-9">
                    <SelectValue placeholder="Select a scope" />
                  </SelectTrigger>
                  <SelectContent className="border-border bg-card">
                    <SelectItem value="metrics:read">metrics:read (ReadOnly metrics)</SelectItem>
                    <SelectItem value="deploy:write">deploy:write (Trigger deploys)</SelectItem>
                    <SelectItem value="logs:read">logs:read (Query log streams)</SelectItem>
                    <SelectItem value="*">admin:all (Wildcard access)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsTokenOpen(false)}
                className="h-9 text-xs"
              >
                Cancel
              </Button>
              <Button type="submit" className="h-9 text-xs shadow-glow">
                Generate Token
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 3. SECRET KEY GENERATED DIALOG */}
      <Dialog
        open={generatedKey !== null}
        onOpenChange={(open) => {
          if (!open) setGeneratedKey(null);
        }}
      >
        <DialogContent className="sm:max-w-[460px] border-border bg-card/95 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary">
              <CheckCircle2 className="w-5 h-5" />
              API Key Generated Successfully
            </DialogTitle>
            <DialogDescription>
              Copy this token key now. For security purposes, it will **never be shown again**.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="p-3 bg-muted/40 border border-border rounded-lg flex items-center justify-between gap-3 font-mono text-xs text-foreground select-all break-all leading-normal">
              <span>{generatedKey}</span>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => {
                  if (generatedKey) handleCopy(generatedKey, "Secret API Key");
                }}
                className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setGeneratedKey(null)}
              className="h-9 text-xs w-full shadow-glow"
            >
              I have saved the key safely
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 4. BILLING UPGRADE DIALOG */}
      <Dialog open={isUpgradeOpen} onOpenChange={setIsUpgradeOpen}>
        <DialogContent className="sm:max-w-[550px] border-border bg-card/95 backdrop-blur-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Select Ingestion Tier
            </DialogTitle>
            <DialogDescription>
              Change your telemetry ingestion limits. Event rate controls SLA guarantees.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 py-4">
            {[
              {
                name: "Standard",
                price: "$9",
                freq: "mo",
                events: "10k",
                desc: "Great for testing and staging setups.",
                active: billingPlan === "Standard",
              },
              {
                name: "Pro Tier",
                price: "$29",
                freq: "mo",
                events: "50k",
                desc: "Realtime alerts, live stream, advanced analytics.",
                active: billingPlan === "Pro Tier",
                popular: true,
              },
              {
                name: "Enterprise",
                price: "Custom",
                freq: "",
                events: "Unlimited",
                desc: "High volume dedicated pipelines, 99.99% SLA.",
                active: billingPlan === "Enterprise",
              },
            ].map((planItem) => (
              <div
                key={planItem.name}
                className={cn(
                  "p-4 border rounded-xl flex flex-col justify-between relative transition-all duration-300",
                  planItem.active
                    ? "border-primary bg-primary/5 ring-1 ring-primary shadow-glow"
                    : "border-border hover:border-muted-foreground/45 bg-muted/5"
                )}
              >
                {planItem.popular && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-primary text-[8px] font-bold text-primary-foreground tracking-wider uppercase">
                    Popular
                  </span>
                )}
                <div>
                  <h4 className="font-semibold text-sm text-foreground flex items-center justify-between">
                    {planItem.name}
                    {planItem.active && <Check className="w-3.5 h-3.5 text-primary" />}
                  </h4>
                  <div className="mt-2.5 flex items-baseline">
                    <span className="text-xl font-bold text-foreground">{planItem.price}</span>
                    {planItem.freq && (
                      <span className="text-[10px] text-muted-foreground ml-1">
                        /{planItem.freq}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-primary/95 font-bold mt-1.5 uppercase font-mono">
                    {planItem.events} events
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-2 leading-relaxed">
                    {planItem.desc}
                  </p>
                </div>
                <Button
                  size="sm"
                  disabled={planItem.active}
                  onClick={() => handleSelectPlan(planItem.name)}
                  className={cn(
                    "mt-4 text-[10px] font-semibold h-8 w-full shadow-glow",
                    planItem.active ? "bg-muted text-muted-foreground" : ""
                  )}
                >
                  {planItem.active ? "Current Plan" : "Choose Plan"}
                </Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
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
    <section id={id} className="card-surface rounded-lg p-5 border border-border/50 relative">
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
