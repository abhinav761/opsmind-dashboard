import { useCallback, useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ALL_SERVICES } from "@/components/app/TargetSelector";
import { services as staticServices } from "@/lib/mock";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  BellOff,
  BellRing,
  Bot,
  Gauge,
  HeartPulse,
  Pencil,
  Plus,
  Timer,
  Trash2,
} from "lucide-react";

type RuleKind = "service_health" | "agent_failure" | "latency" | "error_rate";
type Severity = "sev1" | "sev2" | "sev3";

type Rule = {
  id: string;
  name: string;
  kind: RuleKind;
  service: string;
  comparator: "gt" | "lt";
  threshold: number;
  window_minutes: number;
  severity: Severity;
  enabled: boolean;
  mute_until: string | null;
  mute_days: string[];
  mute_start: string | null;
  mute_end: string | null;
  notify_in_app: boolean;
  notify_email: boolean;
  email_recipients: string[];
  notify_webhook: string | null;
};

const KIND_META: Record<
  RuleKind,
  { label: string; icon: typeof Gauge; unit: string; hint: string }
> = {
  service_health: {
    label: "Service health",
    icon: HeartPulse,
    unit: "% uptime",
    hint: "Uptime from health checks sent by this service's integrations; a silent integration counts as down. Usually set 'below' 99.",
  },
  agent_failure: {
    label: "Agent failures",
    icon: Bot,
    unit: "% failed calls",
    hint: "Fires when AI agent tool calls fail more often than this.",
  },
  latency: {
    label: "Latency",
    icon: Timer,
    unit: "ms p95",
    hint: "Fires when p95 response time crosses the threshold.",
  },
  error_rate: {
    label: "Error rate",
    icon: Gauge,
    unit: "% errors",
    hint: "Fires when the service error rate crosses the threshold.",
  },
};

const SEVERITY_STYLE: Record<Severity, string> = {
  sev1: "border-destructive/40 bg-destructive/10 text-destructive",
  sev2: "border-warning/40 bg-warning/10 text-warning",
  sev3: "border-info/40 bg-info/10 text-info",
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const emptyRule = (): Omit<Rule, "id"> => ({
  name: "",
  kind: "error_rate",
  service: "all",
  comparator: "gt",
  threshold: 1,
  window_minutes: 5,
  severity: "sev2",
  enabled: true,
  mute_until: null,
  mute_days: [],
  mute_start: null,
  mute_end: null,
  notify_in_app: true,
  notify_email: false,
  email_recipients: [],
  notify_webhook: null,
});

function isMuted(rule: Rule) {
  if (rule.mute_until && new Date(rule.mute_until) > new Date()) return true;
  if (rule.mute_days.length && rule.mute_start && rule.mute_end) {
    const now = new Date();
    const day = DAYS[(now.getDay() + 6) % 7];
    if (!rule.mute_days.includes(day)) return false;
    const hm = now.toTimeString().slice(0, 5);
    return rule.mute_start <= rule.mute_end
      ? hm >= rule.mute_start && hm <= rule.mute_end
      : hm >= rule.mute_start || hm <= rule.mute_end;
  }
  return false;
}

export default function Alerts() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Rule | null>(null);
  const [draft, setDraft] = useState<Omit<Rule, "id">>(emptyRule());
  const { current: workspace } = useWorkspace();

  const load = useCallback(async () => {
    if (!workspace) return;
    const { data, error } = await supabase
      .from("alert_rules")
      .select("*")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false });
    if (error) toast.error("Could not load your alert rules.");
    setRules((data ?? []) as Rule[]);
    setLoading(false);
  }, [workspace]);

  useEffect(() => {
    void load();
  }, [load]);

  const [server, setServer] = useState<
    Record<string, { state: string; value?: number }>
  >({});

  const refreshStatus = useCallback(
    async (notify: boolean) => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/alerts-evaluate`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${data.session.access_token}`,
          },
          body: JSON.stringify({
            workspaceId: workspace?.id,
            dryRun: !notify,
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        },
      );
      if (!res.ok) return void toast.error("Could not evaluate alert rules.");
      const body = (await res.json()) as {
        results: { id: string; state: string; value?: number }[];
      };
      setServer(Object.fromEntries(body.results.map((r) => [r.id, r])));
      if (notify) {
        const fired = body.results.filter((r) => r.state === "fired").length;
        toast.success(
          fired
            ? `${fired} alert${fired > 1 ? "s" : ""} sent`
            : "Nothing new to send",
        );
        void load();
      }
    },
    [load, workspace],
  );

  useEffect(() => {
    if (!loading) void refreshStatus(false);
  }, [loading, rules.length, refreshStatus]);

  /** Status from server-side evaluation against stored telemetry. */
  const evaluate = useCallback(
    (rule: Rule): { firing: boolean; detail: string } => {
      const r = server[rule.id];
      if (!r) return { firing: false, detail: "checking…" };
      const unit =
        rule.kind === "latency"
          ? "ms"
          : rule.kind === "service_health"
            ? "% uptime"
            : "%";
      const v = r.value !== undefined ? `${r.value}${unit}` : "";
      switch (r.state) {
        case "no_data":
          return { firing: false, detail: "no telemetry in window" };
        case "ok":
          return { firing: false, detail: `within threshold (${v})` };
        case "cooldown":
          return {
            firing: true,
            detail: `${v} — already notified, cooling down`,
          };
        case "quiet_hours":
          return { firing: true, detail: `${v} — held for quiet hours` };
        case "muted":
          return { firing: true, detail: `${v} — muted` };
        default:
          return { firing: true, detail: v };
      }
    },
    [server],
  );

  const firingCount = useMemo(
    () =>
      rules.filter((r) => r.enabled && !isMuted(r) && evaluate(r).firing)
        .length,
    [evaluate, rules],
  );

  const openNew = () => {
    setEditing(null);
    setDraft(emptyRule());
    setOpen(true);
  };

  const openEdit = (rule: Rule) => {
    setEditing(rule);
    const { id, ...rest } = rule;
    setDraft(rest);
    setOpen(true);
  };

  const save = async () => {
    if (!draft.name.trim()) {
      toast.error("Give the rule a name.");
      return;
    }
    const bad = draft.email_recipients.find(
      (e) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e),
    );
    if (bad) {
      toast.error(`"${bad}" is not a valid email.`);
      return;
    }
    const { workspace_id: _w, ...rest } = draft as typeof draft & {
      workspace_id?: string;
    };
    const payload = {
      ...rest,
      name: draft.name.trim(),
      workspace_id: workspace?.id,
    };
    const { error } = editing
      ? await supabase.from("alert_rules").update(payload).eq("id", editing.id)
      : await supabase.from("alert_rules").insert(payload);
    if (error) {
      toast.error("Could not save the rule.");
      return;
    }
    toast.success(editing ? "Rule updated" : "Rule created");
    setOpen(false);
    void load();
  };

  const toggle = async (rule: Rule, enabled: boolean) => {
    setRules((prev) =>
      prev.map((r) => (r.id === rule.id ? { ...r, enabled } : r)),
    );
    await supabase.from("alert_rules").update({ enabled }).eq("id", rule.id);
  };

  const mute = async (rule: Rule, hours: number | null) => {
    const mute_until = hours
      ? new Date(Date.now() + hours * 3_600_000).toISOString()
      : null;
    setRules((prev) =>
      prev.map((r) => (r.id === rule.id ? { ...r, mute_until } : r)),
    );
    await supabase.from("alert_rules").update({ mute_until }).eq("id", rule.id);
    toast.success(hours ? `Muted for ${hours}h` : "Unmuted");
  };

  const remove = async (rule: Rule) => {
    setRules((prev) => prev.filter((r) => r.id !== rule.id));
    await supabase.from("alert_rules").delete().eq("id", rule.id);
    toast.success("Rule deleted");
  };

  return (
    <DashboardLayout
      title="Alert rules"
      subtitle="Decide what pages you, how loudly, and when to stay quiet"
      actions={
        <div className="flex items-center gap-2">
          {firingCount > 0 && (
            <Badge
              variant="outline"
              className="gap-1.5 border-destructive/40 text-destructive"
            >
              <AlertTriangle className="h-3 w-3" /> {firingCount} firing
            </Badge>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => refreshStatus(true)}
          >
            Evaluate & notify now
          </Button>
          <Button size="sm" className="gap-1.5" onClick={openNew}>
            <Plus className="h-4 w-4" /> New rule
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {loading && (
          <p className="text-sm text-muted-foreground">Loading rules…</p>
        )}

        {!loading && rules.length === 0 && (
          <div className="card-surface rounded-xl p-10 text-center">
            <BellRing className="mx-auto h-8 w-8 text-muted-foreground" />
            <h3 className="mt-3 font-display text-base font-semibold">
              No alert rules yet
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Create a rule to be told when a service degrades, latency climbs,
              error rates spike, or your AI agents start failing.
            </p>
            <Button className="mt-4 gap-1.5" onClick={openNew}>
              <Plus className="h-4 w-4" /> Create your first rule
            </Button>
          </div>
        )}

        {rules.map((rule) => {
          const meta = KIND_META[rule.kind];
          const Icon = meta.icon;
          const muted = isMuted(rule);
          const { firing, detail } = evaluate(rule);
          const active = rule.enabled && !muted && firing;
          return (
            <div
              key={rule.id}
              className={cn(
                "card-surface rounded-xl p-4 transition-colors",
                active && "border-destructive/40",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 gap-3">
                  <div
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                      active
                        ? "border-destructive/40 bg-destructive/10 text-destructive"
                        : "border-border bg-muted/30 text-muted-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-medium">{rule.name}</span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px]",
                          SEVERITY_STYLE[rule.severity],
                        )}
                      >
                        {rule.severity.toUpperCase()}
                      </Badge>
                      {muted && (
                        <Badge
                          variant="outline"
                          className="gap-1 text-[10px] text-muted-foreground"
                        >
                          <BellOff className="h-3 w-3" /> muted
                        </Badge>
                      )}
                      {active && (
                        <Badge
                          variant="outline"
                          className="border-destructive/40 text-[10px] text-destructive"
                        >
                          firing
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                      {meta.label} · {rule.service} ·{" "}
                      {rule.comparator === "gt" ? ">" : "<"} {rule.threshold}{" "}
                      {meta.unit} over {rule.window_minutes}m
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {detail} · notifies{" "}
                      {[
                        rule.notify_in_app && "in-app",
                        rule.notify_email && "email",
                        rule.notify_webhook && "webhook",
                      ]
                        .filter(Boolean)
                        .join(", ") || "nobody"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <Switch
                    checked={rule.enabled}
                    onCheckedChange={(v) => toggle(rule, v)}
                    aria-label={`Enable ${rule.name}`}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={
                      muted
                        ? `Unmute ${rule.name}`
                        : `Mute ${rule.name} for 1 hour`
                    }
                    onClick={() => mute(rule, muted ? null : 1)}
                  >
                    {muted ? (
                      <BellRing className="h-4 w-4" />
                    ) : (
                      <BellOff className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={`Edit ${rule.name}`}
                    onClick={() => openEdit(rule)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={`Delete ${rule.name}`}
                    onClick={() => remove(rule)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit alert rule" : "New alert rule"}
            </DialogTitle>
            <DialogDescription>{KIND_META[draft.kind].hint}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <label className="block space-y-1.5 text-xs">
              <span className="text-muted-foreground">Name</span>
              <Input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Checkout latency over 500ms"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5 text-xs">
                <span className="text-muted-foreground">Condition type</span>
                <select
                  aria-label="Condition type"
                  value={draft.kind}
                  onChange={(e) =>
                    setDraft({ ...draft, kind: e.target.value as RuleKind })
                  }
                  className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
                >
                  {(Object.keys(KIND_META) as RuleKind[]).map((k) => (
                    <option key={k} value={k}>
                      {KIND_META[k].label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5 text-xs">
                <span className="text-muted-foreground">Service</span>
                <select
                  aria-label="Service"
                  value={draft.service}
                  onChange={(e) =>
                    setDraft({ ...draft, service: e.target.value })
                  }
                  className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
                  disabled={draft.kind === "agent_failure"}
                >
                  <option value="all">All services</option>
                  {ALL_SERVICES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <label className="space-y-1.5 text-xs">
                <span className="text-muted-foreground">When value is</span>
                <select
                  aria-label="Comparator"
                  value={draft.comparator}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      comparator: e.target.value as "gt" | "lt",
                    })
                  }
                  className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
                >
                  <option value="gt">above</option>
                  <option value="lt">below</option>
                </select>
              </label>
              <label className="space-y-1.5 text-xs">
                <span className="text-muted-foreground">
                  Threshold ({KIND_META[draft.kind].unit})
                </span>
                <Input
                  type="number"
                  value={draft.threshold}
                  onChange={(e) =>
                    setDraft({ ...draft, threshold: Number(e.target.value) })
                  }
                />
              </label>
              <label className="space-y-1.5 text-xs">
                <span className="text-muted-foreground">Window (min)</span>
                <Input
                  type="number"
                  value={draft.window_minutes}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      window_minutes: Number(e.target.value),
                    })
                  }
                />
              </label>
            </div>

            <label className="block space-y-1.5 text-xs">
              <span className="text-muted-foreground">Severity</span>
              <div className="flex gap-2">
                {(["sev1", "sev2", "sev3"] as Severity[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setDraft({ ...draft, severity: s })}
                    className={cn(
                      "rounded-md border px-3 py-1.5 text-xs transition-colors",
                      draft.severity === s
                        ? SEVERITY_STYLE[s]
                        : "border-border text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {s.toUpperCase()}
                  </button>
                ))}
              </div>
            </label>

            <div className="space-y-2 rounded-lg border border-border/60 p-3">
              <div className="text-xs font-medium">Mute window</div>
              <p className="text-[11px] text-muted-foreground">
                Stay quiet on these days between these hours (e.g. overnight).
              </p>
              <div className="flex flex-wrap gap-1.5">
                {DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        mute_days: draft.mute_days.includes(d)
                          ? draft.mute_days.filter((x) => x !== d)
                          : [...draft.mute_days, d],
                      })
                    }
                    className={cn(
                      "rounded-md border px-2 py-1 text-[11px]",
                      draft.mute_days.includes(d)
                        ? "border-primary/50 bg-primary/10 text-primary"
                        : "border-border text-muted-foreground",
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-[11px]">
                  <span className="text-muted-foreground">From</span>
                  <Input
                    type="time"
                    value={draft.mute_start ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, mute_start: e.target.value || null })
                    }
                  />
                </label>
                <label className="space-y-1 text-[11px]">
                  <span className="text-muted-foreground">To</span>
                  <Input
                    type="time"
                    value={draft.mute_end ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, mute_end: e.target.value || null })
                    }
                  />
                </label>
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-border/60 p-3">
              <div className="text-xs font-medium">Notifications</div>
              <label className="flex items-center gap-2 text-xs">
                <Checkbox
                  checked={draft.notify_in_app}
                  onCheckedChange={(v) =>
                    setDraft({ ...draft, notify_in_app: Boolean(v) })
                  }
                />
                In-app notification
              </label>
              <label className="flex items-center gap-2 text-xs">
                <Checkbox
                  checked={draft.notify_email}
                  onCheckedChange={(v) =>
                    setDraft({ ...draft, notify_email: Boolean(v) })
                  }
                />
                Email
              </label>
              {draft.notify_email && (
                <label className="block space-y-1 text-[11px]">
                  <span className="text-muted-foreground">
                    Email recipients (comma-separated; empty = all workspace
                    members)
                  </span>
                  <Input
                    value={draft.email_recipients.join(", ")}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        email_recipients: e.target.value
                          .split(",")
                          .map((x) => x.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="oncall@company.com"
                  />
                </label>
              )}
              <label className="block space-y-1 text-[11px]">
                <span className="text-muted-foreground">
                  Webhook URL (optional)
                </span>
                <Input
                  value={draft.notify_webhook ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      notify_webhook: e.target.value || null,
                    })
                  }
                  placeholder="https://hooks.example.com/opsmind"
                />
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save}>
              {editing ? "Save changes" : "Create rule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
