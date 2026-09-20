import { useState, useCallback } from "react";
import { Search, X, ChevronDown, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type LogLevel = "info" | "warn" | "error" | "debug";
export type LogTimeRange = "5m" | "15m" | "1h" | "6h" | "24h" | "7d";

export interface LogFilters {
  search: string;
  isRegex: boolean;
  levels: LogLevel[];
  services: string[];
  timeRange: LogTimeRange;
  live: boolean;
}

const LEVELS: { value: LogLevel; label: string; color: string }[] = [
  { value: "error", label: "ERROR", color: "text-red-400 border-red-500/40 bg-red-500/10" },
  { value: "warn",  label: "WARN",  color: "text-amber-400 border-amber-500/40 bg-amber-500/10" },
  { value: "info",  label: "INFO",  color: "text-blue-400 border-blue-500/40 bg-blue-500/10" },
  { value: "debug", label: "DEBUG", color: "text-zinc-400 border-zinc-500/40 bg-zinc-500/10" },
];

const TIME_OPTIONS: { value: LogTimeRange; label: string }[] = [
  { value: "5m",  label: "5 min" },
  { value: "15m", label: "15 min" },
  { value: "1h",  label: "1 hour" },
  { value: "6h",  label: "6 hours" },
  { value: "24h", label: "24 hours" },
  { value: "7d",  label: "7 days" },
];

interface Props {
  filters: LogFilters;
  services: string[];
  onChange: (f: LogFilters) => void;
  totalCount: number;
}

export function LogFilterBar({ filters, services, onChange, totalCount }: Props) {
  const [showServiceMenu, setShowServiceMenu] = useState(false);
  const [showTimeMenu, setShowTimeMenu] = useState(false);

  const setSearch = useCallback(
    (v: string) => onChange({ ...filters, search: v }),
    [filters, onChange]
  );

  const toggleLevel = (l: LogLevel) => {
    const next = filters.levels.includes(l)
      ? filters.levels.filter((x) => x !== l)
      : [...filters.levels, l];
    onChange({ ...filters, levels: next });
  };

  const toggleService = (s: string) => {
    const next = filters.services.includes(s)
      ? filters.services.filter((x) => x !== s)
      : [...filters.services, s];
    onChange({ ...filters, services: next });
    setShowServiceMenu(false);
  };

  const setTime = (t: LogTimeRange) => {
    onChange({ ...filters, timeRange: t });
    setShowTimeMenu(false);
  };

  const activeFilters =
    filters.levels.length +
    filters.services.length +
    (filters.search ? 1 : 0);

  return (
    <div className="flex flex-col gap-2 w-full">
      {/* Top row: search + controls */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Search box */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder={filters.isRegex ? "Regex pattern…" : "Search logs…"}
            value={filters.search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-20 py-1.5 text-sm bg-muted/30 border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 font-mono placeholder:font-sans placeholder:text-muted-foreground"
          />
          {filters.search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-10 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <button
            onClick={() => onChange({ ...filters, isRegex: !filters.isRegex })}
            title="Toggle regex mode"
            className={cn(
              "absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono px-1 rounded border transition-colors",
              filters.isRegex
                ? "text-primary border-primary/60 bg-primary/10"
                : "text-muted-foreground border-border hover:text-foreground"
            )}
          >
            .*
          </button>
        </div>

        {/* Service dropdown */}
        <div className="relative">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1"
            onClick={() => { setShowServiceMenu(!showServiceMenu); setShowTimeMenu(false); }}
          >
            Service
            {filters.services.length > 0 && (
              <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                {filters.services.length}
              </Badge>
            )}
            <ChevronDown className="w-3 h-3" />
          </Button>
          {showServiceMenu && (
            <div className="absolute top-full left-0 mt-1 z-50 min-w-[160px] rounded-md border border-border bg-popover shadow-lg py-1">
              {services.length === 0 && (
                <p className="px-3 py-1.5 text-xs text-muted-foreground">No services</p>
              )}
              {services.map((svc) => (
                <button
                  key={svc}
                  onClick={() => toggleService(svc)}
                  className={cn(
                    "w-full text-left px-3 py-1.5 text-xs hover:bg-muted/50 transition-colors flex items-center gap-2",
                    filters.services.includes(svc) && "text-primary"
                  )}
                >
                  <span className={cn(
                    "w-1.5 h-1.5 rounded-full border",
                    filters.services.includes(svc) ? "bg-primary border-primary" : "border-muted-foreground"
                  )} />
                  {svc}
                </button>
              ))}
              {filters.services.length > 0 && (
                <button
                  onClick={() => { onChange({ ...filters, services: [] }); setShowServiceMenu(false); }}
                  className="w-full text-left px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground border-t border-border mt-1"
                >
                  Clear selection
                </button>
              )}
            </div>
          )}
        </div>

        {/* Time range dropdown */}
        <div className="relative">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1"
            onClick={() => { setShowTimeMenu(!showTimeMenu); setShowServiceMenu(false); }}
          >
            {TIME_OPTIONS.find((t) => t.value === filters.timeRange)?.label ?? filters.timeRange}
            <ChevronDown className="w-3 h-3" />
          </Button>
          {showTimeMenu && (
            <div className="absolute top-full left-0 mt-1 z-50 min-w-[120px] rounded-md border border-border bg-popover shadow-lg py-1">
              {TIME_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTime(t.value)}
                  className={cn(
                    "w-full text-left px-3 py-1.5 text-xs hover:bg-muted/50 transition-colors",
                    filters.timeRange === t.value && "text-primary font-medium"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Live toggle */}
        <Button
          variant={filters.live ? "default" : "outline"}
          size="sm"
          className={cn(
            "h-8 text-xs gap-1.5",
            filters.live && "bg-red-600 hover:bg-red-700 border-red-600 text-white"
          )}
          onClick={() => onChange({ ...filters, live: !filters.live })}
        >
          <Radio className={cn("w-3 h-3", filters.live && "animate-pulse")} />
          {filters.live ? "Live" : "Paused"}
        </Button>

        {/* Clear all */}
        {activeFilters > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs text-muted-foreground"
            onClick={() =>
              onChange({ search: "", isRegex: false, levels: [], services: [], timeRange: filters.timeRange, live: filters.live })
            }
          >
            <X className="w-3 h-3 mr-1" />
            Clear ({activeFilters})
          </Button>
        )}

        {/* Count */}
        <span className="ml-auto text-xs text-muted-foreground font-mono whitespace-nowrap">
          {totalCount.toLocaleString()} events
        </span>
      </div>

      {/* Level pills */}
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] text-muted-foreground uppercase tracking-widest mr-1">Level</span>
        {LEVELS.map((l) => (
          <button
            key={l.value}
            onClick={() => toggleLevel(l.value)}
            className={cn(
              "text-[10px] font-mono font-bold px-2 py-0.5 rounded border transition-all",
              filters.levels.includes(l.value) || filters.levels.length === 0
                ? l.color
                : "text-muted-foreground/40 border-border/30 bg-transparent opacity-40"
            )}
          >
            {l.label}
          </button>
        ))}
      </div>
    </div>
  );
}
