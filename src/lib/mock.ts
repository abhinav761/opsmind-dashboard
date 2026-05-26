// OpsMind — simulated observability data layer.
// Acts as a stand-in for what would be a backend + WebSocket stream.

export type ServiceStatus = "healthy" | "degraded" | "down";

export interface Service {
  id: string;
  name: string;
  kind: "api" | "worker" | "db" | "cache" | "gateway" | "queue";
  status: ServiceStatus;
  uptime: number;     // %
  latency: number;    // ms p95
  errorRate: number;  // %
  region: string;
  dependsOn?: string[];
  envs?: ("prod" | "staging" | "dev")[];
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  description: string;
  env: ("prod" | "staging" | "dev")[];
  services: number;
  deploysWeek: number;
  health: number; // 0-100
  status: "healthy" | "degraded" | "incident" | "scaling" | "maintenance";
  owner: string;
  region: string;
  cloud: "AWS" | "GCP" | "Azure";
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

export interface DeployEvent {
  id: string;
  service: string;
  sha: string;
  author: string;
  status: "success" | "failed" | "running";
  env: "prod" | "staging" | "dev";
  duration: number; // s
  at: Date;
}

export interface LogEvent {
  id: string;
  level: "info" | "warn" | "error" | "debug";
  service: string;
  message: string;
  at: Date;
}

export interface Incident {
  id: string;
  title: string;
  severity: "sev1" | "sev2" | "sev3";
  status: "open" | "ack" | "resolved";
  service: string;
  at: Date;
}

export const services: Service[] = [
  { id: "gw", name: "edge-gateway", kind: "gateway", status: "healthy", uptime: 99.99, latency: 38, errorRate: 0.02, region: "us-east-1", dependsOn: ["api-core", "auth"], envs: ["prod", "staging", "dev"] },
  { id: "api-core", name: "api-core", kind: "api", status: "healthy", uptime: 99.97, latency: 84, errorRate: 0.11, region: "us-east-1", dependsOn: ["postgres", "redis", "events"], envs: ["prod", "staging", "dev"] },
  { id: "auth", name: "auth-service", kind: "api", status: "healthy", uptime: 99.98, latency: 52, errorRate: 0.04, region: "us-east-1", dependsOn: ["postgres"], envs: ["prod", "staging", "dev"] },
  { id: "events", name: "event-bus", kind: "queue", status: "degraded", uptime: 99.62, latency: 142, errorRate: 1.8, region: "us-east-1", dependsOn: ["redis"], envs: ["prod", "staging", "dev"] },
  { id: "ingest", name: "metrics-ingest", kind: "worker", status: "healthy", uptime: 99.91, latency: 96, errorRate: 0.21, region: "us-west-2", dependsOn: ["events", "postgres"], envs: ["prod", "staging"] },
  { id: "postgres", name: "postgres-primary", kind: "db", status: "healthy", uptime: 99.99, latency: 7, errorRate: 0, region: "us-east-1", envs: ["prod", "staging", "dev"] },
  { id: "redis", name: "redis-cluster", kind: "cache", status: "healthy", uptime: 99.95, latency: 2, errorRate: 0, region: "us-east-1", envs: ["prod", "staging", "dev"] },
  { id: "ml", name: "anomaly-detector", kind: "worker", status: "down", uptime: 96.4, latency: 0, errorRate: 100, region: "eu-west-1", dependsOn: ["events"], envs: ["prod"] },
];

export const projects: Project[] = [
  {
    id: "p1",
    name: "OpsMind Core",
    slug: "opsmind-core",
    description: "Main observability platform and core ingestion APIs",
    env: ["prod", "staging", "dev"],
    services: 8,
    deploysWeek: 24,
    health: 96,
    status: "healthy",
    owner: "Platform Eng",
    region: "us-east-1",
    cloud: "AWS",
    uptime: 99.98,
    infra: ["Docker", "Kubernetes", "Redis", "Postgres", "Kafka"],
    latestActivity: {
      description: "deploy succeeded",
      time: "12m ago",
      status: "success"
    },
    sparklines: {
      latency: [45, 48, 42, 58, 52, 49, 44, 46, 50, 48, 43],
      deploys: [2, 4, 3, 5, 2, 6, 4, 3, 5, 4, 3],
      traffic: [820, 850, 890, 840, 860, 910, 880, 870, 930, 900, 920],
      errorRate: [0.05, 0.04, 0.08, 0.12, 0.07, 0.05, 0.04, 0.06, 0.09, 0.08, 0.05]
    }
  },
  {
    id: "p2",
    name: "Edge Network",
    slug: "edge",
    description: "Global edge routing, caching, and smart CDN routing layer",
    env: ["prod", "staging"],
    services: 4,
    deploysWeek: 11,
    health: 99,
    status: "scaling",
    owner: "Edge Ops",
    region: "global",
    cloud: "GCP",
    uptime: 99.99,
    infra: ["Go", "Rust", "Envoy", "Docker", "Cloudflare"],
    latestActivity: {
      description: "auto-scaled +4 edge nodes",
      time: "2m ago",
      status: "success"
    },
    sparklines: {
      latency: [12, 14, 11, 15, 13, 12, 14, 18, 15, 12, 13],
      deploys: [1, 0, 2, 1, 1, 3, 0, 1, 2, 1, 2],
      traffic: [1420, 1480, 1530, 1610, 1590, 1680, 1720, 1690, 1780, 1820, 1890],
      errorRate: [0.01, 0.01, 0.02, 0.03, 0.02, 0.01, 0.01, 0.05, 0.02, 0.01, 0.01]
    }
  },
  {
    id: "p3",
    name: "Insights Pipeline",
    slug: "insights",
    description: "Streaming real-time analytics, ML ingestion, and anomaly detection",
    env: ["prod", "dev"],
    services: 6,
    deploysWeek: 18,
    health: 82,
    status: "degraded",
    owner: "Data Platform",
    region: "eu-west-1",
    cloud: "AWS",
    uptime: 99.62,
    infra: ["Python", "Kafka", "Spark", "Kubernetes", "Clickhouse"],
    latestActivity: {
      description: "Kafka partition lag warning",
      time: "18m ago",
      status: "warning"
    },
    sparklines: {
      latency: [112, 120, 138, 145, 156, 178, 162, 155, 142, 138, 132],
      deploys: [0, 1, 1, 2, 0, 1, 1, 0, 2, 1, 1],
      traffic: [480, 520, 560, 540, 580, 610, 590, 630, 650, 620, 640],
      errorRate: [0.4, 0.6, 1.2, 1.8, 2.5, 2.1, 1.9, 1.5, 1.2, 0.9, 0.8]
    }
  },
  {
    id: "p4",
    name: "Web App",
    slug: "web",
    description: "Customer-facing portal dashboard and administration console",
    env: ["prod", "staging", "dev"],
    services: 3,
    deploysWeek: 32,
    health: 94,
    status: "incident",
    owner: "Frontend Team",
    region: "us-west-2",
    cloud: "Azure",
    uptime: 99.94,
    infra: ["React", "Vite", "Node", "Docker", "Redis"],
    latestActivity: {
      description: "Stripe webhook failure (500)",
      time: "8m ago",
      status: "failed"
    },
    sparklines: {
      latency: [85, 92, 110, 105, 96, 90, 88, 120, 145, 112, 98],
      deploys: [3, 5, 2, 4, 6, 3, 5, 2, 4, 3, 5],
      traffic: [620, 640, 680, 660, 690, 710, 680, 730, 750, 720, 740],
      errorRate: [0.1, 0.2, 0.1, 0.3, 0.2, 0.1, 0.4, 1.5, 3.8, 2.2, 0.8]
    }
  }
];

export function getStoredProjects(): Project[] {
  if (typeof window === "undefined") return projects;
  const stored = localStorage.getItem("opsmind_projects");
  if (!stored) {
    localStorage.setItem("opsmind_projects", JSON.stringify(projects));
    return projects;
  }
  try {
    return JSON.parse(stored);
  } catch (e) {
    return projects;
  }
}

export function saveStoredProjects(list: Project[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem("opsmind_projects", JSON.stringify(list));
}

export function saveSingleProject(project: Project) {
  const list = getStoredProjects();
  const index = list.findIndex(p => p.id === project.id || p.slug === project.slug);
  if (index > -1) {
    list[index] = project;
    saveStoredProjects(list);
  }
}

const authors = ["a.lin", "kshah", "rmorales", "jdoe", "bot/ci"];
const sampleMessages = [
  "request handled",
  "cache miss for key user:482",
  "rate limit exceeded for ip 10.0.4.7",
  "db connection pool saturated",
  "deploy hook received",
  "circuit breaker tripped on events-bus",
  "graceful shutdown initiated",
  "background job completed in 1.4s",
  "auth token refreshed",
  "memory pressure: 78%",
];

const randPick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export function genLog(at = new Date()): LogEvent {
  const level = (Math.random() < 0.06 ? "error" : Math.random() < 0.18 ? "warn" : Math.random() < 0.3 ? "debug" : "info") as LogEvent["level"];
  return {
    id: crypto.randomUUID(),
    level,
    service: randPick(services).name,
    message: randPick(sampleMessages),
    at,
  };
}

export function genDeploy(at = new Date()): DeployEvent {
  const r = Math.random();
  return {
    id: crypto.randomUUID(),
    service: randPick(services).name,
    sha: Math.random().toString(16).slice(2, 9),
    author: randPick(authors),
    status: r < 0.08 ? "failed" : r < 0.18 ? "running" : "success",
    env: randPick(["prod", "staging", "dev"] as const),
    duration: Math.round(40 + Math.random() * 220),
    at,
  };
}

export const incidents: Incident[] = [
  { id: "i1", title: "Elevated error rate on event-bus", severity: "sev2", status: "ack", service: "event-bus", at: new Date(Date.now() - 1000 * 60 * 22) },
  { id: "i2", title: "anomaly-detector pod crash loop", severity: "sev1", status: "open", service: "anomaly-detector", at: new Date(Date.now() - 1000 * 60 * 6) },
  { id: "i3", title: "p95 latency regression in api-core", severity: "sev3", status: "resolved", service: "api-core", at: new Date(Date.now() - 1000 * 60 * 180) },
];

// Time-series generators for charts
export function genSeries(
  points = 30,
  base = 50,
  jitter = 20,
  timeRange: "15m" | "1h" | "6h" | "24h" | "7d" = "1h"
) {
  const now = Date.now();
  let stepMs = 60_000; // default 1 min
  let formatOptions: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };

  if (timeRange === "15m") {
    stepMs = 60_000;
  } else if (timeRange === "1h") {
    stepMs = 60_000;
  } else if (timeRange === "6h") {
    stepMs = 6 * 60_000; // 6 mins
  } else if (timeRange === "24h") {
    stepMs = 60 * 60_000; // 1 hour
  } else if (timeRange === "7d") {
    stepMs = 24 * 60 * 60_000; // 1 day
    formatOptions = { weekday: "short" };
  }

  return Array.from({ length: points }).map((_, i) => {
    const d = new Date(now - (points - i) * stepMs);
    const t = timeRange === "7d"
      ? d.toLocaleDateString([], formatOptions)
      : d.toLocaleTimeString([], formatOptions);
    return {
      t,
      value: Math.max(0, Math.round(base + Math.sin(i / 3) * jitter * 0.4 + (Math.random() - 0.5) * jitter)),
    };
  });
}

export function genMultiSeries(points = 30) {
  const now = Date.now();
  return Array.from({ length: points }).map((_, i) => ({
    t: new Date(now - (points - i) * 60_000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    cpu: Math.round(35 + Math.sin(i / 2) * 12 + Math.random() * 8),
    mem: Math.round(58 + Math.cos(i / 3) * 8 + Math.random() * 6),
    net: Math.round(20 + Math.sin(i / 4) * 14 + Math.random() * 10),
  }));
}
