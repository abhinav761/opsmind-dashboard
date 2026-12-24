import { cn } from "@/lib/utils";
import type { ServiceStatus } from "@/types/project";

/**
 * Single source of truth for service status → tone classes.
 * Reused by `StatusDot` and consumed at five call sites that previously
 * reinvented the same map.
 */
export const statusTone: Record<ServiceStatus, string> = {
  healthy: "text-primary",
  degraded: "text-warning",
  down: "text-destructive",
};

export function StatusDot({
  status,
  className,
}: {
  status: ServiceStatus;
  className?: string;
}) {
  return (
    <span
      aria-label={`status-${status}`}
      className={cn(
        "pulse-dot inline-block w-2 h-2 rounded-full bg-current",
        statusTone[status],
        className,
      )}
    />
  );
}
