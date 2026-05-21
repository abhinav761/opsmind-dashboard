import { useEffect, useState } from "react";
import { RefreshCw, Wifi, WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ConnState } from "@/hooks/useTelemetryStream";

interface Props {
  state: ConnState;
  nextRetryAt: number | null;
  retryCount: number;
  onReconnect: () => void;
  paused?: boolean;
  compact?: boolean;
  label?: string;
}

/**
 * Shared realtime connection indicator. Shows live status, an exponential
 * backoff countdown when reconnecting, and a manual Reconnect action.
 */
export function ConnectionStatus({
  state,
  nextRetryAt,
  retryCount,
  onReconnect,
  paused,
  compact,
  label = "WS",
}: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!nextRetryAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [nextRetryAt]);

  const remainingMs = nextRetryAt ? Math.max(0, nextRetryAt - now) : 0;
  const remainingSec = Math.ceil(remainingMs / 1000);

  const tone =
    paused
      ? "muted"
      : state === "open"
      ? "ok"
      : state === "connecting"
      ? "warn"
      : "err";

  const toneClass =
    tone === "ok"
      ? "border-primary/40 text-primary bg-primary/5"
      : tone === "warn"
      ? "border-warning/40 text-warning bg-warning/5"
      : tone === "muted"
      ? "border-border text-muted-foreground bg-muted/30"
      : "border-destructive/40 text-destructive bg-destructive/5";

  const dotClass =
    tone === "ok"
      ? "bg-primary text-primary"
      : tone === "warn"
      ? "bg-warning text-warning"
      : tone === "muted"
      ? "bg-muted-foreground text-muted-foreground"
      : "bg-destructive text-destructive";

  const text = paused
    ? "PAUSED"
    : state === "open"
    ? `LIVE · ${label}`
    : state === "connecting"
    ? "CONNECTING"
    : state === "error"
    ? "ERROR"
    : "OFFLINE";

  const showReconnect = !paused && state !== "open" && state !== "connecting";
  const showCountdown = !paused && state !== "open" && nextRetryAt && remainingMs > 0;

  return (
    <div className={cn("flex items-center gap-1.5", compact && "gap-1")}>
      <Badge variant="outline" className={cn("font-mono text-[10px]", toneClass)}>
        <span
          className={cn(
            "pulse-dot w-1.5 h-1.5 rounded-full mr-1.5",
            dotClass,
            (state === "open" || state === "connecting") && !paused && "animate-pulse",
          )}
        />
        {text}
      </Badge>

      {showCountdown && (
        <span className="font-mono text-[10px] text-muted-foreground hidden sm:inline">
          retry in {remainingSec}s
          {retryCount > 1 && <span className="ml-1 opacity-60">· #{retryCount}</span>}
        </span>
      )}

      {(showReconnect || (state === "open" && !paused)) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onReconnect}
          className={cn(
            "h-7 px-2 font-mono text-[10px] gap-1",
            showReconnect
              ? "text-destructive hover:text-destructive hover:bg-destructive/10"
              : "text-muted-foreground hover:text-foreground",
          )}
          title={showReconnect ? "Reconnect now" : "Force reconnect"}
        >
          <RefreshCw className={cn("w-3 h-3", state === "connecting" && "animate-spin")} />
          {showReconnect ? "Reconnect" : ""}
        </Button>
      )}

      {state === "error" && !paused && (
        <WifiOff className="w-3 h-3 text-destructive sr-only" aria-hidden />
      )}
      {state === "open" && !paused && (
        <Wifi className="w-3 h-3 text-primary sr-only" aria-hidden />
      )}
    </div>
  );
}
