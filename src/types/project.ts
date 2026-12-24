/**
 * Project and service types. Was spread across `src/lib/mock.ts`,
 * `src/components/monitoring/TargetSelector.tsx`, and inline in `pages/Dashboard.tsx`.
 */

export type ServiceStatus = "healthy" | "degraded" | "down";

export type ServiceKind = "api" | "worker" | "db" | "cache" | "gateway" | "queue";

export type EnvName = "prod" | "staging" | "dev";

export type ProjectStatus = "healthy" | "degraded" | "incident" | "scaling" | "maintenance";

export type Cloud = "AWS" | "GCP" | "Azure";

export interface Service {
  id: string;
  name: string;
  kind: ServiceKind;
  status: ServiceStatus;
  /** Uptime percentage, 0-100. */
  uptime: number;
  /** Latency ms p95. */
  latency: number;
  /** Error rate percentage. */
  errorRate: number;
  region: string;
  dependsOn?: string[];
  envs?: EnvName[];
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  description: string;
  env: EnvName[];
  services: number;
  deploysWeek: number;
  /** 0-100 health score. */
  health: number;
  status: ProjectStatus;
  owner: string;
  region: string;
  cloud: Cloud;
  uptime: number;
  infra: string[];
  latestActivity: {
    description: string;
    time: string;
    status: "success" | "failed" | "warning";
  };
  sparklines: {
    latency: number[];
    deploys: number[];
    traffic: number[];
    errorRate: number[];
  };
}

/** Static list of services displayed in target selectors. */
export const ALL_SERVICE_IDS = [
  "gw",
  "api-core",
  "auth",
  "events",
  "ingest",
  "postgres",
  "redis",
  "ml",
] as const;

export type ServiceId = (typeof ALL_SERVICE_IDS)[number];

/** Environment names used across filters and selectors. */
export const ALL_ENVS: EnvName[] = ["prod", "staging", "dev"];
