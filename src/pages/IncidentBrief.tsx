import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { Markdown } from "@/components/app/Markdown";
import { ReportFollowUp } from "@/components/app/ReportFollowUp";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/lib/supabase";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { services as staticServices } from "@/lib/mock";
import { toast } from "sonner";
import { FileText, Loader2, Save, Sparkles } from "lucide-react";

const RANGES = ["15m", "1h", "6h", "24h", "7d"] as const;
type Counts = Record<
  "metrics" | "traces" | "logs" | "deploys" | "health" | "agents",
  number
>;

export default function IncidentBrief() {
  const [params] = useSearchParams();
  const { current } = useWorkspace();
  const [serviceList, setServiceList] = useState<string[]>(
    staticServices.map((s) => s.name),
  );
  const [service, setService] = useState(params.get("service") ?? "api-core");
  const [range, setRange] = useState<string>(
    RANGES.includes(params.get("range") as never) ? params.get("range")! : "1h",
  );
  const [brief, setBrief] = useState("");
  const [thinking, setThinking] = useState("");
  const [counts, setCounts] = useState<Counts | null>(null);
  const [running, setRunning] = useState(false);
  const [saved, setSaved] = useState<{ id: string; title: string } | null>(
    null,
  );
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!current) return;
    void supabase
      .from("workspace_services")
      .select("name")
      .eq("workspace_id", current.id)
      .then(({ data }) => {
        const mine = (data ?? []).map((r) => r.name as string);
        setServiceList(
          Array.from(new Set([...mine, ...staticServices.map((s) => s.name)])),
        );
      });
  }, [current]);

  const run = async () => {
    setRunning(true);
    setBrief("");
    setThinking("");
    setCounts(null);
    setSaved(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const { data: s } = await supabase.auth.getSession();
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/rca-analyze`,
        {
          method: "POST",
          signal: controller.signal,
          headers: {
            "content-type": "application/json",
            ...(s.session
              ? { authorization: `Bearer ${s.session.access_token}` }
              : {}),
          },
          body: JSON.stringify({ mode: "brief", service, timeRange: range }),
        },
      );
      if (!res.ok || !res.body) {
        const p = await res.json().catch(() => null);
        throw new Error(p?.error ?? "The brief could not be generated.");
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          let evt: { t: string; v: unknown };
          try {
            evt = JSON.parse(line);
          } catch {
            continue;
          }
          if (evt.t === "text") setBrief((p) => p + (evt.v as string));
          else if (evt.t === "reason")
            setThinking((p) => p + (evt.v as string));
          else if (evt.t === "meta") setCounts(evt.v as Counts);
          else if (evt.t === "error") toast.error(String(evt.v));
        }
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") toast.info("Stopped.");
      else toast.error((e as Error).message);
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const save = async () => {
    const { data: u } = await supabase.auth.getUser();
    const title = `Brief: ${service} · last ${range}`;
    const { data, error } = await supabase
      .from("rca_reports")
      .insert({
        title,
        service,
        time_range: range,
        analysis: brief,
        inputs: { kind: "brief", counts },
        user_id: u.user?.id,
      })
      .select("id")
      .single();
    if (error || !data) return toast.error("Could not save the brief.");
    setSaved({ id: data.id as string, title });
    toast.success("Brief saved — it's also listed under Root Cause AI.");
  };

  const empty = counts && Object.values(counts).every((n) => n === 0);

  return (
    <DashboardLayout
      title="Incident brief"
      subtitle="Correlate a service's stored metrics, traces, logs, deploys, health checks and agent calls"
    >
      <div className="card-surface flex flex-wrap items-end gap-3 rounded-xl p-4">
        <label className="space-y-1 text-xs">
          <span className="text-muted-foreground">Service</span>
          <select
            aria-label="Service"
            value={service}
            onChange={(e) => setService(e.target.value)}
            className="block h-9 rounded-md border border-border bg-background px-2 font-mono text-sm"
          >
            {serviceList.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <div className="space-y-1 text-xs">
          <span className="text-muted-foreground">Time range</span>
          <div className="flex rounded-md border border-border p-0.5">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`rounded px-2.5 py-1 font-mono text-xs ${range === r ? "bg-primary/15 text-primary" : "text-muted-foreground"}`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        {running ? (
          <Button
            variant="outline"
            onClick={() => abortRef.current?.abort()}
            className="gap-1.5"
          >
            <Loader2 className="h-4 w-4 animate-spin" /> Stop
          </Button>
        ) : (
          <Button onClick={run} className="gap-1.5">
            <Sparkles className="h-4 w-4" /> Generate brief
          </Button>
        )}
        {brief && !running && !saved && (
          <Button variant="outline" onClick={save} className="gap-1.5">
            <Save className="h-4 w-4" /> Save
          </Button>
        )}
      </div>

      {counts && (
        <div className="mt-3 flex flex-wrap gap-2">
          {Object.entries(counts).map(([k, v]) => (
            <Badge
              key={k}
              variant="outline"
              className={`font-mono text-[10px] ${v === 0 ? "text-muted-foreground" : ""}`}
            >
              {k}: {v}
            </Badge>
          ))}
        </div>
      )}
      {empty && (
        <p className="mt-2 text-xs text-warning">
          No stored telemetry for this service in this window — connect an
          integration on the service page first.
        </p>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <div className="card-surface rounded-xl p-5 lg:col-span-8">
          <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold">
            <FileText className="h-4 w-4 text-primary" /> Brief
          </h3>
          {brief ? (
            <Markdown content={brief} />
          ) : running ? (
            <p className="whitespace-pre-wrap text-xs text-muted-foreground">
              {thinking || "Gathering telemetry…"}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Pick a service and range, then generate a brief.
            </p>
          )}
        </div>
        <div className="lg:col-span-4">
          {saved ? (
            <ReportFollowUp reportId={saved.id} title={saved.title} />
          ) : (
            <p className="text-xs text-muted-foreground">
              Save the brief to ask follow-up questions about it.
            </p>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
