import { Check, ChevronDown, Layers, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export const ALL_SERVICES = [
  "edge-gateway",
  "api-core",
  "auth-service",
  "event-bus",
  "metrics-ingest",
  "postgres-primary",
  "redis-cluster",
  "anomaly-detector",
] as const;

export const ALL_ENVS = ["prod", "staging", "dev"] as const;

export type ServiceName = (typeof ALL_SERVICES)[number];
export type EnvName = (typeof ALL_ENVS)[number];

interface MultiSelectProps<T extends string> {
  values: T[];
  onChange: (next: T[]) => void;
  options: readonly T[];
  label: string;
  icon?: "service" | "env";
  allLabel?: string;
}

export function MultiSelect<T extends string>({
  values,
  onChange,
  options,
  label,
  icon = "service",
  allLabel = "All",
}: MultiSelectProps<T>) {
  const Icon = icon === "env" ? Layers : Server;
  const isAll = values.length === 0 || values.length === options.length;
  const display = isAll
    ? allLabel
    : values.length === 1
      ? values[0]
      : `${values.length} ${label.toLowerCase()}`;

  const toggle = (v: T) => {
    const set = new Set(values.length === options.length ? [] : values);
    if (set.has(v)) set.delete(v);
    else set.add(v);
    onChange(Array.from(set));
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-8 font-mono text-xs gap-1.5",
            !isAll && "border-primary/40 text-primary bg-primary/5",
          )}
        >
          <Icon className="w-3.5 h-3.5" />
          <span className="truncate max-w-[140px]">{display}</span>
          <ChevronDown className="w-3 h-3 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-52 bg-card/95 backdrop-blur-md border-border"
      >
        <DropdownMenuLabel className="text-[10px] uppercase font-mono text-muted-foreground tracking-wider">
          {label}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border/50" />
        <button
          type="button"
          onClick={() => onChange([])}
          className="w-full flex items-center gap-2 px-2 py-1.5 text-xs font-mono hover:bg-muted/40 rounded-sm"
        >
          <Check
            className={cn(
              "w-3 h-3",
              isAll ? "opacity-100 text-primary" : "opacity-0",
            )}
          />
          {allLabel}
        </button>
        <DropdownMenuSeparator className="bg-border/50" />
        {options.map((o) => (
          <DropdownMenuCheckboxItem
            key={o}
            checked={!isAll && values.includes(o)}
            onCheckedChange={() => toggle(o)}
            className="font-mono text-xs cursor-pointer"
          >
            {o}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
