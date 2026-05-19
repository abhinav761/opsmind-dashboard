import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { genDeploy, genLog, type LogEvent, type DeployEvent } from "@/lib/mock";
import { AlertTriangle, Filter, GitCommit, Pause, Play, Search, ServerCrash } from "lucide-react";
import { cn } from "@/lib/utils";

type Entry =
  | ({ kind: "log" } & LogEvent)
  | ({ kind: "deploy" } & DeployEvent);

export default function ActivityPage() {
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState<"all" | "error" | "deploy" | "warn">("all");
  const [search, setSearch] = useState("");
  const [entries, setEntries] = useState<Entry[]>(() => {
    const seed: Entry[] = [];
    for (let i = 0; i < 30; i++) seed.push({ kind: "log", ...genLog(new Date(Date.now() - i * 30000)) });
    for (let i = 0; i < 6; i++) seed.push({ kind: "deploy", ...genDeploy(new Date(Date.now() - i * 200000)) });
    return seed.sort((a, b) => +b.at - +a.at);
  });

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      const next: Entry = Math.random() < 0.15
        ? { kind: "deploy", ...genDeploy() }
        : { kind: "log", ...genLog() };
      setEntries((p) => [next, ...p].slice(0, 200));
    }, 1500);
    return () => clearInterval(t);
  }, [paused]);

  const filtered = useMemo(() => entries.filter((e) => {
    if (filter === "error" && !(e.kind === "log" && e.level === "error")) return false;
    if (filter === "warn" && !(e.kind === "log" && e.level === "warn")) return false;
    if (filter === "deploy" && e.kind !== "deploy") return false;
    if (search) {
      const hay = e.kind === "log" ? `${e.service} ${e.message}` : `${e.service} ${e.sha} ${e.author}`;
      if (!hay.toLowerCase().includes(search.toLowerCase())) return false;
    }
    return true;
  }), [entries, filter, search]);

  return (
    <DashboardLayout
      title="Activity"
      subtitle="Realtime log + event timeline across your fleet"
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => setPaused(!paused)} className="h-8 text-xs">
            {paused ? <><Play className="w-3.5 h-3.5 mr-1.5" />Resume</> : <><Pause className="w-3.5 h-3.5 mr-1.5" />Pause</>}
          </Button>
          <Button variant="outline" size="sm" className="h-8 text-xs"><Filter className="w-3.5 h-3.5 mr-1.5" />Export</Button>
        </>
      }
    >
      <div className="card-surface rounded-lg p-4 mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search events, services, messages..." className="pl-9 h-9 bg-muted/30 font-mono text-xs" />
        </div>
        <div className="flex gap-1 p-1 rounded-md bg-muted/30 border border-border">
          {(["all", "error", "warn", "deploy"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={cn("px-3 py-1 rounded text-xs font-mono uppercase transition-colors",
                filter === f ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="card-surface rounded-lg overflow-hidden">
        <div className="border-b border-border px-5 py-3 flex items-center justify-between">
          <div className="text-xs font-mono text-muted-foreground">{filtered.length} events</div>
          <Badge variant="outline" className={cn("text-[10px] font-mono", !paused && "border-primary/40 text-primary")}>
            {!paused && <span className="pulse-dot w-1.5 h-1.5 rounded-full bg-primary text-primary mr-1.5 inline-block" />}
            {paused ? "PAUSED" : "STREAMING"}
          </Badge>
        </div>
        <div className="divide-y divide-border/40 max-h-[60vh] overflow-auto">
          {filtered.map((e) => (
            <TimelineRow key={e.id} entry={e} />
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}

function TimelineRow({ entry }: { entry: Entry }) {
  const time = entry.at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  if (entry.kind === "deploy") {
    return (
      <div className="px-5 py-3 flex items-start gap-4 hover:bg-muted/20 font-mono text-xs animate-in-up">
        <span className="text-muted-foreground/60 w-20 shrink-0">{time}</span>
        <GitCommit className={cn("w-3.5 h-3.5 mt-0.5 shrink-0",
          entry.status === "failed" ? "text-destructive" : entry.status === "running" ? "text-accent" : "text-primary")} />
        <span className="w-12 shrink-0 uppercase text-[10px] font-semibold text-muted-foreground">DEPLOY</span>
        <span className="text-foreground shrink-0">{entry.service}</span>
        <span className="text-primary">{entry.sha}</span>
        <span className="text-muted-foreground">by {entry.author}</span>
        <span className="text-muted-foreground">→ {entry.env}</span>
        <span className="ml-auto"><Badge variant={entry.status === "failed" ? "destructive" : entry.status === "running" ? "outline" : "secondary"} className="text-[9px] uppercase">{entry.status}</Badge></span>
      </div>
    );
  }
  return (
    <div className="px-5 py-3 flex items-start gap-4 hover:bg-muted/20 font-mono text-xs animate-in-up">
      <span className="text-muted-foreground/60 w-20 shrink-0">{time}</span>
      {entry.level === "error" ? <ServerCrash className="w-3.5 h-3.5 mt-0.5 text-destructive shrink-0" />
        : entry.level === "warn" ? <AlertTriangle className="w-3.5 h-3.5 mt-0.5 text-warning shrink-0" />
        : <span className="w-3.5 h-3.5 mt-0.5 shrink-0" />}
      <span className={cn("w-12 shrink-0 uppercase text-[10px] font-semibold",
        entry.level === "error" && "text-destructive",
        entry.level === "warn" && "text-warning",
        entry.level === "info" && "text-info",
        entry.level === "debug" && "text-muted-foreground")}>{entry.level}</span>
      <span className="text-foreground shrink-0">{entry.service}</span>
      <span className="text-muted-foreground truncate">{entry.message}</span>
    </div>
  );
}
