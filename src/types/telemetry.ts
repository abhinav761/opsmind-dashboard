/**
 * Telemetry types — single source of truth for realtime messages and rows.
 * Was duplicated between `src/hooks/useTelemetryStream.ts` and `src/lib/mock.ts`.
 */

export type TelemetryLog = {
  id: string;
  level: "info" | "warn" | "error" | "debug";
  service: string;
  message: string;
  /** ISO-8601 string. Matches the WS message shape; DB rows are converted to this in query hooks. */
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
