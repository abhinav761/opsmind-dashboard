import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ReportFollowUp } from "@/components/app/ReportFollowUp";
import { Markdown } from "@/components/app/Markdown";
import { ALL_SERVICES, ALL_ENVS } from "@/components/app/TargetSelector";
import { useAgentActivity } from "@/hooks/useAgentActivity";
import { supabase, supabaseUrl } from "@/lib/supabase";
import { services as staticServices } from "@/lib/mock";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Brain,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Wand2,
  History,
} from "lucide-react";

const RANGES = ["15m", "1h", "6h", "24h"] as const;
type Range = (typeof RANGES)[number];

const RANGE_MS: Record<Range, number> = {
  "15m": 15 * 60_000,
  "1h": 60 * 60_000,
  "6h": 6 * 60 * 60_000,
  "24h": 24 * 60 * 60_000,
};

type SavedReport = {
  id: string;
  title: string;
  service: string;
  time_range: string;
  analysis: string;
  created_at: string;
};

export default function RootCause() {
  const [service, setService] = useState<string>("api-core");
  const [environment, setEnvironment] = useState<string>("prod");
  const [range, setRange] = useState<Range>("1h");
  const [logs, setLogs] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedAlerts, setSelectedAlerts] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [thinking, setThinking] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [saving, setSaving] = useState(false);
  const [activeReport, setActiveReport] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const outputRef = useRef<HTMLDivElement | null>(null);

  const { alerts: agentAlerts } = useAgentActivity(40);

  const serviceMeta = useMemo(
    () => staticServices.find((s) => s.name === service),
    [service],
  );

  const loadReports = useCallback(async () => {
    const { data } = await supabase
      .from("rca_reports")
      .select("id,title,service,time_range,analysis,created_at")
      .order("created_at", { ascending: false })
      .limit(10);
    setReports((data ?? []) as SavedReport[]);
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  useEffect(() => {
    if (running && outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [analysis, thinking, running]);

  const pullLogs = useCallback(async () => {
    const since = new Date(Date.now() - RANGE_MS[range]).toISOString();
    let q = supabase
      .from("telemetry_logs")
      .select("at,level,service,message")
      .gte("at", since)
      .order("at", { ascending: false })
      .limit(120);
    if (service !== "all") q = q.eq("service", service);
    const { data } = await q;
    if (!data?.length) {
      toast.info("No stored log lines in this window — paste your own below.");
      return;
    }
    setLogs(
      data
        .map(
          (l) =>
            `${new Date(l.at).toISOString()} [${l.level.toUpperCase()}] ${l.service}: ${l.message}`,
        )
        .join("\n"),
    );
    toast.success(`Pulled ${data.length} log lines`);
  }, [range, service]);

  const runAnalysis = useCallback(async () => {
    if (!logs.trim() && !notes.trim() && selectedAlerts.length === 0) {
      toast.error("Add some logs, agent alerts or notes before analyzing.");
      return;
    }
    setRunning(true);
    setError(null);
    setAnalysis("");
    setThinking("");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const since = new Date(Date.now() - RANGE_MS[range]).toISOString();

      let deployQuery = supabase
        .from("telemetry_deploys")
        .select("at,service,sha,author,status,env")
        .gte("at", since)
        .order("at", { ascending: false })
        .limit(10);
      if (service !== "all") deployQuery = deployQuery.eq("service", service);
      const { data: deploys } = await deployQuery;

      const res = await fetch(`${supabaseUrl}/functions/v1/rca-analyze`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        signal: controller.signal,
        body: JSON.stringify({
          service,
          environment,
          timeRange: range,
          logs,
          notes,
          deploys: deploys ?? [],
          metrics: serviceMeta
            ? {
                status: serviceMeta.status,
                uptimePct: serviceMeta.uptime,
                p95LatencyMs: serviceMeta.latency,
                errorRatePct: serviceMeta.errorRate,
                region: serviceMeta.region,
                dependsOn: serviceMeta.dependsOn ?? [],
              }
            : null,
          agentAlerts: agentAlerts.filter((a) => selectedAlerts.includes(a.id)),
        }),
      });

      if (!res.ok || !res.body) {
        const payload = await res.json().catch(() => null);
        throw new Error(payload?.error ?? "The analysis could not be started.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const evt = JSON.parse(line);
            if (evt.t === "text") setAnalysis((p) => p + evt.v);
            else if (evt.t === "reason") setThinking((p) => p + evt.v);
            else if (evt.t === "error") setError(evt.v);
          } catch {
            /* partial frame */
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        toast.info("Analysis stopped.");
      } else {
        const message = (err as Error).message || "Something went wrong.";
        setError(message);
        toast.error(message);
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  }, [
    agentAlerts,
    environment,
    logs,
    notes,
    range,
    selectedAlerts,
    service,
    serviceMeta,
  ]);

  const saveReport = useCallback(async () => {
    if (!analysis.trim()) return;
    setSaving(true);
    const { error: err } = await supabase.from("rca_reports").insert({
      title: `${service} · ${new Date().toLocaleString()}`,
      service,
      time_range: range,
      inputs: { environment, notes, alertCount: selectedAlerts.length },
      analysis,
    });
    setSaving(false);
    if (err) {
      toast.error("Could not save this analysis.");
      return;
    }
    toast.success("Analysis saved");
    void loadReports();
  }, [
    analysis,
    environment,
    loadReports,
    notes,
    range,
    selectedAlerts.length,
    service,
  ]);

  const deleteReport = useCallback(
    async (id: string) => {
      await supabase.from("rca_reports").delete().eq("id", id);
      void loadReports();
    },
    [loadReports],
  );

  return (
    <DashboardLayout
      title="Root Cause AI"
      subtitle="Feed in logs, agent alerts and service context — get a likely cause and prioritized fixes"
      actions={
        <Badge
          variant="outline"
          className="gap-1.5 border-primary/40 text-primary"
        >
          <Sparkles className="h-3 w-3" /> AI analysis
        </Badge>
      }
    >
      <div className="grid grid-cols-12 gap-4">
        {/* INPUTS */}
        <div className="col-span-12 space-y-4 lg:col-span-5">
          <div className="card-surface rounded-xl p-4">
            <h3 className="font-display text-sm font-semibold">Context</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              What the model is told about the failing system.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="space-y-1.5 text-xs">
                <span className="text-muted-foreground">Service</span>
                <select
                  aria-label="Service"
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
                >
                  <option value="all">All services</option>
                  {ALL_SERVICES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5 text-xs">
                <span className="text-muted-foreground">Environment</span>
                <select
                  aria-label="Environment"
                  value={environment}
                  onChange={(e) => setEnvironment(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
                >
                  {ALL_ENVS.map((e) => (
                    <option key={e} value={e}>
                      {e}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-3 flex items-center gap-1.5">
              {RANGES.map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={cn(
                    "rounded-md border px-2.5 py-1 font-mono text-xs transition-colors",
                    range === r
                      ? "border-primary/50 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {r}
                </button>
              ))}
            </div>

            {serviceMeta && (
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-border/60 bg-muted/20 p-2 text-center">
                <div>
                  <div className="font-mono text-sm">
                    {serviceMeta.latency}ms
                  </div>
                  <div className="text-[10px] uppercase text-muted-foreground">
                    p95
                  </div>
                </div>
                <div>
                  <div className="font-mono text-sm">
                    {serviceMeta.errorRate}%
                  </div>
                  <div className="text-[10px] uppercase text-muted-foreground">
                    errors
                  </div>
                </div>
                <div>
                  <div className="font-mono text-sm">{serviceMeta.uptime}%</div>
                  <div className="text-[10px] uppercase text-muted-foreground">
                    uptime
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="card-surface rounded-xl p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold">Logs</h3>
              <Button
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 text-xs"
                onClick={pullLogs}
              >
                <RefreshCw className="h-3 w-3" /> Pull recent
              </Button>
            </div>
            <Textarea
              value={logs}
              onChange={(e) => setLogs(e.target.value)}
              placeholder="Paste log lines, stack traces or error output here…"
              className="mt-3 h-48 resize-none font-mono text-xs"
            />
          </div>

          <div className="card-surface rounded-xl p-4">
            <h3 className="font-display text-sm font-semibold">Agent alerts</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Failed AI agent tool calls recorded in the last window.
            </p>
            <div className="mt-3 max-h-40 space-y-2 overflow-auto">
              {agentAlerts.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  No agent failures recorded.
                </p>
              )}
              {agentAlerts.map((a) => (
                <label
                  key={a.id}
                  className="flex cursor-pointer items-start gap-2 text-xs"
                >
                  <Checkbox
                    checked={selectedAlerts.includes(a.id)}
                    onCheckedChange={(v) =>
                      setSelectedAlerts((prev) =>
                        v ? [...prev, a.id] : prev.filter((id) => id !== a.id),
                      )
                    }
                  />
                  <span>
                    <span className="font-mono text-destructive">
                      {a.agent}/{a.tool}
                    </span>{" "}
                    <span className="text-muted-foreground">
                      {a.summary ?? "failed"}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="card-surface rounded-xl p-4">
            <h3 className="font-display text-sm font-semibold">Notes</h3>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. started right after the 14:02 deploy"
              className="mt-3 text-sm"
            />
            <Button
              className="mt-3 w-full gap-2"
              onClick={running ? () => abortRef.current?.abort() : runAnalysis}
              variant={running ? "outline" : "default"}
            >
              {running ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Stop analysis
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" /> Analyze root cause
                </>
              )}
            </Button>
          </div>
        </div>

        {/* OUTPUT */}
        <div className="col-span-12 space-y-4 lg:col-span-7">
          <div className="card-surface rounded-xl p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
                <Brain className="h-4 w-4 text-primary" /> Analysis
              </h3>
              {analysis && !running && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1.5 text-xs"
                  onClick={saveReport}
                  disabled={saving}
                >
                  <Save className="h-3 w-3" /> Save
                </Button>
              )}
            </div>

            {error && (
              <div className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                {error}
              </div>
            )}

            {thinking && !analysis && (
              <div className="mt-3 rounded-lg border border-border/60 bg-muted/20 p-3 text-xs italic text-muted-foreground">
                {thinking.slice(-600)}
              </div>
            )}

            <div ref={outputRef} className="mt-3 max-h-[70vh] overflow-auto">
              {analysis ? (
                <Markdown content={analysis} />
              ) : (
                !thinking && (
                  <div className="py-16 text-center text-sm text-muted-foreground">
                    {running ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" /> Reading
                        your telemetry…
                      </span>
                    ) : (
                      "Add context on the left and run an analysis."
                    )}
                  </div>
                )
              )}
            </div>
          </div>

          <div className="card-surface rounded-xl p-4">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
              <History className="h-4 w-4" /> Saved analyses
            </h3>
            <div className="mt-3 space-y-2">
              {reports.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Nothing saved yet.
                </p>
              )}
              {reports.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border border-border/60 p-2.5"
                >
                  <button
                    className="min-w-0 flex-1 text-left"
                    onClick={() => {
                      setAnalysis(r.analysis);
                      setActiveReport({ id: r.id, title: r.title });
                      setThinking("");
                      setError(null);
                    }}
                  >
                    <div className="truncate text-xs font-medium">
                      {r.title}
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {r.service} · {r.time_range} ·{" "}
                      {new Date(r.created_at).toLocaleString()}
                    </div>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    aria-label="Delete saved analysis"
                    onClick={() => {
                      if (activeReport?.id === r.id) setActiveReport(null);
                      void deleteReport(r.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
          {activeReport ? (
            <ReportFollowUp
              reportId={activeReport.id}
              title={activeReport.title}
            />
          ) : (
            reports.length > 0 && (
              <p className="px-1 text-xs text-muted-foreground">
                Open a saved analysis to ask follow-up questions about it.
              </p>
            )
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
