import { cn } from "@/lib/utils";
import type { ServiceStatus } from "@/lib/mock";

const map: Record<ServiceStatus, string> = {
  healthy: "text-primary",
  degraded: "text-warning",
  down: "text-destructive",
};

export function StatusDot({ status, className }: { status: ServiceStatus; className?: string }) {
  return (
    <span className={cn("pulse-dot inline-block w-2 h-2 rounded-full bg-current", map[status], className)} />
  );
}
