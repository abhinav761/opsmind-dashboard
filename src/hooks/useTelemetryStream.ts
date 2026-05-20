import { useEffect, useRef, useState } from "react";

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

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;

export function getTelemetryUrl() {
  // wss://<ref>.supabase.co/functions/v1/telemetry-stream
  return SUPABASE_URL.replace(/^http/, "ws") + "/functions/v1/telemetry-stream";
}

/**
 * Persistent WebSocket connection to the telemetry-stream edge function.
 * Auto-reconnects with exponential backoff. Pauses delivery (not the socket)
 * when `paused` is true so charts can freeze without dropping the connection.
 */
export function useTelemetryStream(opts: Options = {}) {
  const { paused = false, onMessage } = opts;
  const [state, setState] = useState<ConnState>("connecting");
  const handlerRef = useRef(onMessage);
  const pausedRef = useRef(paused);
  handlerRef.current = onMessage;
  pausedRef.current = paused;

  useEffect(() => {
    let ws: WebSocket | null = null;
    let retry = 0;
    let cancelled = false;
    let reconnectTimer: number | undefined;

    const connect = () => {
      if (cancelled) return;
      setState("connecting");
      try {
        ws = new WebSocket(getTelemetryUrl());
      } catch (e) {
        setState("error");
        scheduleReconnect();
        return;
      }
      ws.onopen = () => {
        retry = 0;
        setState("open");
      };
      ws.onmessage = (ev) => {
        if (pausedRef.current) return;
        try {
          const msg = JSON.parse(ev.data) as TelemetryMessage;
          handlerRef.current?.(msg);
        } catch {
          /* ignore malformed */
        }
      };
      ws.onerror = () => setState("error");
      ws.onclose = () => {
        setState("closed");
        scheduleReconnect();
      };
    };

    const scheduleReconnect = () => {
      if (cancelled) return;
      const delay = Math.min(15000, 800 * 2 ** retry++);
      reconnectTimer = window.setTimeout(connect, delay);
    };

    connect();
    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, []);

  return { state };
}
