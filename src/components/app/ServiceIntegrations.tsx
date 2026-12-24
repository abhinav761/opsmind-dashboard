import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { Copy, Plug, Trash2 } from "lucide-react";

type Integration = {
  id: string;
  service: string;
  kind: "push" | "otlp" | "prometheus";
  label: string;
  ingest_token: string;
  enabled: boolean;
  last_seen_at: string | null;
};

const KINDS: Record<Integration["kind"], string> = {
  push: "OpsMind JSON push",
  otlp: "OpenTelemetry (OTLP/JSON traces)",
  prometheus: "Prometheus remote push (JSON)",
};

export const INGEST_URL = `${import.meta.env.VITE_SUPABASE_URL ?? ""}/functions/v1/telemetry-ingest`;

/** Configure telemetry sources that feed a service's metrics, traces and logs. */
export function ServiceIntegrations({ service }: { service: string }) {
  const { toast } = useToast();
  const [items, setItems] = useState<Integration[]>([]);
  const [kind, setKind] = useState<Integration["kind"]>("push");
  const { current: workspace } = useWorkspace();

  const load = useCallback(async () => {
    if (!workspace) return;
    const { data } = await supabase
      .from("telemetry_integrations")
      .select("id,service,kind,label,ingest_token,enabled,last_seen_at")
      .eq("service", service)
      .eq("workspace_id", workspace.id)
      .order("created_at");
    setItems((data ?? []) as Integration[]);
  }, [service, workspace]);

  useEffect(() => {
    void load();
  }, [load]);

  const add = async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user)
      return toast({
        title: "Sign in to add integrations",
        variant: "destructive",
      });
    const { error } = await supabase.from("telemetry_integrations").insert({
      service,
      kind,
      label: KINDS[kind],
      user_id: u.user.id,
      workspace_id: workspace?.id,
    });
    if (error)
      return toast({
        title: "Could not add integration",
        description: error.message,
        variant: "destructive",
      });
    void load();
  };

  const copy = (text: string) => {
    void navigator.clipboard.writeText(text);
    toast({ title: "Copied" });
  };

  const curl = (token: string) =>
    `curl -X POST ${INGEST_URL} \\\n  -H "content-type: application/json" -H "x-opsmind-token: ${token}" \\\n  -d '{"metrics":[{"rps":420,"latency":38,"p95":92,"error_rate":0.4}],"traces":[{"trace_id":"abc123","duration_ms":92,"spans":[{"name":"${service}","ms":92,"offset":0}]}],"logs":[{"level":"info","message":"hello"}],"health":[{"up":true,"status_code":200,"latency_ms":41}]}'`;

  return (
    <div className="card-surface rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
          <Plug className="h-4 w-4 text-primary" /> Telemetry integrations
        </h3>
        <div className="flex items-center gap-2">
          <select
            aria-label="Integration type"
            value={kind}
            onChange={(e) => setKind(e.target.value as Integration["kind"])}
            className="h-8 rounded-md border border-border bg-background px-2 text-xs"
          >
            {Object.entries(KINDS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <Button size="sm" onClick={add}>
            Add
          </Button>
        </div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Each integration gets its own token. Everything sent with it is stored
        against <span className="font-mono">{service}</span> and drives the
        charts, traces and alert rules above.
      </p>
      <div className="mt-3 space-y-3">
        {items.length === 0 && (
          <p className="text-xs text-muted-foreground">No integrations yet.</p>
        )}
        {items.map((it) => (
          <div
            key={it.id}
            className="rounded-lg border border-border/60 p-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{it.label || KINDS[it.kind]}</span>
              <span className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px]">
                  {it.last_seen_at
                    ? `last data ${new Date(it.last_seen_at).toLocaleString()}`
                    : "waiting for data"}
                </Badge>
                <Switch
                  aria-label="Enable integration"
                  checked={it.enabled}
                  onCheckedChange={async (v) => {
                    await supabase
                      .from("telemetry_integrations")
                      .update({ enabled: v })
                      .eq("id", it.id);
                    void load();
                  }}
                />
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Delete integration"
                  onClick={async () => {
                    await supabase
                      .from("telemetry_integrations")
                      .delete()
                      .eq("id", it.id);
                    void load();
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </span>
            </div>
            <pre className="mt-2 overflow-x-auto rounded bg-muted/30 p-2 font-mono text-[10px] leading-relaxed">
              {curl(it.ingest_token)}
            </pre>
            <Button
              size="sm"
              variant="outline"
              className="mt-2 gap-1.5"
              onClick={() => copy(curl(it.ingest_token))}
            >
              <Copy className="h-3 w-3" /> Copy example
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
