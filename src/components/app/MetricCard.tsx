import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: string;
  delta?: number; // percent
  deltaGood?: "up" | "down";
  icon?: LucideIcon;
  sub?: string;
  className?: string;
}

export function MetricCard({
  label,
  value,
  delta,
  deltaGood = "up",
  icon: Icon,
  sub,
  className,
}: MetricCardProps) {
  const up = (delta ?? 0) >= 0;
  const good = up ? deltaGood === "up" : deltaGood === "down";
  return (
    <div
      className={cn(
        "card-surface rounded-lg p-5 relative overflow-hidden group",
        className,
      )}
    >
      <div className="absolute inset-0 bg-gradient-glow opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <div className="relative">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
            {label}
          </span>
          {Icon && <Icon className="w-4 h-4 text-muted-foreground" />}
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-3xl font-bold">{value}</span>
          {delta !== undefined && (
            <span
              className={cn(
                "font-mono text-xs flex items-center gap-0.5",
                good ? "text-primary" : "text-destructive",
              )}
            >
              {up ? (
                <ArrowUpRight className="w-3 h-3" />
              ) : (
                <ArrowDownRight className="w-3 h-3" />
              )}
              {Math.abs(delta).toFixed(1)}%
            </span>
          )}
        </div>
        {sub && (
          <p className="text-xs text-muted-foreground mt-1 font-mono">{sub}</p>
        )}
      </div>
    </div>
  );
}
