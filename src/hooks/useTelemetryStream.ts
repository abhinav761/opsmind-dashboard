import { useCallback, useEffect, useRef, useState } from "react";

export type TelemetryLog = {
  id: string;
  level: "info" | "warn" | "error" | "debug";
  service: string;
  message: string;
  at: string;
};

export type TelemetryMetric = {
  at: string;
  rps: number;
  latency: number;
  cpu: number;
  mem: number;
  net: number;
  errorRate: number;
};

export type TelemetryDeploy = {
  id: string;
  service: string;
  sha: string;
  author: string;
  status: "success" | "failed" | "running";
  env: "prod" | "staging" | "dev";
  duration: number;
  at: string;
};

export type TelemetryIncident = {
  id: string;
  title: string;
  severity: "sev1" | "sev2" | "sev3";
  status: "open" | "ack" | "resolved";
  service: string;
  at: string;
};

export type TelemetryMessage =
  | { type: "hello"; payload: { services: string[]; ts: number }; at: string }
  | { type: "metric"; payload: TelemetryMetric; at: string }
  | { type: "log"; payload: TelemetryLog; at: string }
  | { type: "deploy"; payload: TelemetryDeploy; at: string }
  | { type: "incident"; payload: TelemetryIncident; at: string };

export type ConnState = "connecting" | "open" | "closed" | "error";

interface Options {
  paused?: boolean;
  onMessage?: (msg: TelemetryMessage) => void;
}

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string) || "https://qvkhmmxgcnecchxktwsp.supabase.co";

export function getTelemetryUrl() {
  return SUPABASE_URL.replace(/^http/, "ws") + "/functions/v1/telemetry-stream";
}

export interface TelemetryStreamApi {
  state: ConnState;
  retryCount: number;
  /** epoch ms when the next reconnect attempt will fire, or null if not scheduled */
  nextRetryAt: number | null;
  /** Force an immediate reconnect, cancelling any pending backoff. */
  reconnect: () => void;
}

/**
 * Persistent WebSocket connection to the telemetry-stream edge function.
 * Auto-reconnects with exponential backoff. Pauses delivery (not the socket)
 * when `paused` is true so charts can freeze without dropping the connection.
 */
export function useTelemetryStream(opts: Options = {}): TelemetryStreamApi {
  const { paused = false, onMessage } = opts;
  const [state, setState] = useState<ConnState>(paused ? "closed" : "connecting");
  const [retryCount, setRetryCount] = useState(0);
  const [nextRetryAt, setNextRetryAt] = useState<number | null>(null);
  const handlerRef = useRef(onMessage);
  const pausedRef = useRef(paused);
  handlerRef.current = onMessage;
  pausedRef.current = paused;

  const wsRef = useRef<WebSocket | null>(null);
  const retryRef = useRef(0);
  const cancelledRef = useRef(false);
  const reconnectTimerRef = useRef<number | undefined>(undefined);

  const connect = useCallback(() => {
    if (cancelledRef.current || pausedRef.current) return;
    setState("connecting");
    setNextRetryAt(null);
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      try {
        wsRef.current.close();
      } catch {/* ignore */}
    }
    let ws: WebSocket;
    try {
      ws = new WebSocket(getTelemetryUrl());
    } catch {
      setState("error");
      scheduleReconnect();
      return;
    }
    wsRef.current = ws;
    ws.onopen = () => {
      retryRef.current = 0;
      setRetryCount(0);
      setNextRetryAt(null);
      setState("open");
    };
    ws.onmessage = (ev) => {
      if (pausedRef.current) return;
      try {
        const msg = JSON.parse(ev.data) as TelemetryMessage;
        handlerRef.current?.(msg);
      } catch {/* ignore malformed */}
    };
    ws.onerror = () => setState("error");
    ws.onclose = () => {
      setState("closed");
      scheduleReconnect();
    };
  }, []);

  const scheduleReconnect = useCallback(() => {
    if (cancelledRef.current || pausedRef.current) return;
    const attempt = retryRef.current++;
    setRetryCount(retryRef.current);
    const delay = Math.min(15000, 800 * 2 ** attempt);
    setNextRetryAt(Date.now() + delay);
    reconnectTimerRef.current = window.setTimeout(connect, delay);
  }, [connect]);

  const reconnect = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = undefined;
    }
    retryRef.current = 0;
    setRetryCount(0);
    setNextRetryAt(null);
    connect();
  }, [connect]);

  useEffect(() => {
    cancelledRef.current = false;
    if (paused) {
      setState("closed");
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = undefined;
      }
      setNextRetryAt(null);
      if (wsRef.current) {
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onerror = null;
        wsRef.current.onclose = null;
        try {
          wsRef.current.close();
        } catch {/* ignore */}
        wsRef.current = null;
      }
    } else {
      retryRef.current = 0;
      setRetryCount(0);
      setNextRetryAt(null);
      connect();
    }
    return () => {
      cancelledRef.current = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onerror = null;
        wsRef.current.onclose = null;
        try {
          wsRef.current.close();
        } catch {/* ignore */}
        wsRef.current = null;
      }
    };
  }, [paused, connect]);

  return { state, retryCount, nextRetryAt, reconnect };
}
