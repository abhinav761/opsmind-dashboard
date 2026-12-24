import { useState } from "react";
import { Bot, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useAgentActivity } from "@/hooks/useAgentActivity";

const ENDPOINT = `${import.meta.env.VITE_SUPABASE_URL ?? ""}/functions/v1/mcp`;

const TOOLS = [
  [
    "metrics_summary",
    "Average recent request rate, latency, CPU, memory and error rate",
  ],
  ["recent_logs", "Read the latest log lines, filtered by service or level"],
  ["recent_deploys", "List recent releases and their outcome"],
  ["list_incidents", "List open, acknowledged or resolved incidents"],
  ["create_incident", "Open a new incident for a service"],
  ["update_incident_status", "Acknowledge or resolve an incident"],
];

export function AgentConnectionCard() {
  const [copied, setCopied] = useState(false);
  const { stats, events } = useAgentActivity(50);

  const copy = async () => {
    await navigator.clipboard.writeText(ENDPOINT);
    setCopied(true);
    toast.success("MCP endpoint copied");
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <code className="flex-1 min-w-[260px] font-mono text-xs bg-muted/30 border border-border rounded-md px-3 py-2 truncate">
          {ENDPOINT}
        </code>
        <Button
          variant="outline"
          size="sm"
          onClick={copy}
          className="h-8 text-xs"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 mr-1.5" />
          ) : (
            <Copy className="w-3.5 h-3.5 mr-1.5" />
          )}
          Copy endpoint
        </Button>
        <Badge
          variant="outline"
          className={
            events.length > 0
              ? "text-[10px] font-mono border-primary/40 text-primary"
              : "text-[10px] font-mono"
          }
        >
          {events.length > 0
            ? `${stats.total} calls · ${stats.agents.length} agent${stats.agents.length > 1 ? "s" : ""}`
            : "NO AGENT CONNECTED"}
        </Badge>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        Add the endpoint above as a custom connector in your assistant. It will
        ask you to sign in to OpsMind and approve access, then acts strictly as
        your account. Every call it makes is recorded and shows up live on the
        dashboard and in the activity feed — failures appear there as alerts.
      </p>

      <div className="grid gap-2 sm:grid-cols-2">
        {TOOLS.map(([name, desc]) => (
          <div key={name} className="border border-border/60 rounded-md p-3">
            <div className="flex items-center gap-2 font-mono text-xs text-foreground">
              <Bot className="w-3.5 h-3.5 text-accent" /> {name}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
              {desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
