// OpsMind telemetry-stream
// WebSocket edge function that pushes synthetic-but-realistic
// metrics, logs and deploy events to any connected client.
//
// Wire format: each message is a JSON object: { type, payload, at }
//   type: "metric" | "log" | "deploy" | "hello"

const SERVICES = [
  "edge-gateway", "api-core", "auth-service", "event-bus",
  "metrics-ingest", "postgres-primary", "redis-cluster", "anomaly-detector",
];
const AUTHORS = ["a.lin", "kshah", "rmorales", "jdoe", "bot/ci"];
const MESSAGES = [
  "request handled", "cache miss for key user:482",
  "rate limit exceeded for ip 10.0.4.7", "db connection pool saturated",
  "deploy hook received", "circuit breaker tripped on events-bus",
  "graceful shutdown initiated", "background job completed in 1.4s",
  "auth token refreshed", "memory pressure: 78%",
];
const ENVS = ["prod", "staging", "dev"] as const;
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

function genLog() {
  const r = Math.random();
  const level = r < 0.06 ? "error" : r < 0.18 ? "warn" : r < 0.30 ? "debug" : "info";
  return {
    id: crypto.randomUUID(),
    level,
    service: pick(SERVICES),
    message: pick(MESSAGES),
    at: new Date().toISOString(),
  };
}

function genMetric() {
  return {
    at: new Date().toISOString(),
    rps: Math.round(700 + Math.random() * 600),
    latency: Math.max(20, Math.round(70 + Math.random() * 50)),
    cpu: Math.round(30 + Math.random() * 35),
    mem: Math.round(50 + Math.random() * 25),
    net: Math.round(15 + Math.random() * 30),
    errorRate: Math.max(0, +(Math.random() * 2).toFixed(2)),
  };
}

function genDeploy() {
  const r = Math.random();
  return {
    id: crypto.randomUUID(),
    service: pick(SERVICES),
    sha: Math.random().toString(16).slice(2, 9),
    author: pick(AUTHORS),
    status: r < 0.08 ? "failed" : r < 0.18 ? "running" : "success",
    env: pick(ENVS),
    duration: Math.round(40 + Math.random() * 220),
    at: new Date().toISOString(),
  };
}

Deno.serve((req) => {
  const upgrade = req.headers.get("upgrade") || "";
  if (upgrade.toLowerCase() !== "websocket") {
    return new Response(
      JSON.stringify({ ok: true, service: "telemetry-stream", protocol: "ws" }),
      { headers: { "content-type": "application/json" } },
    );
  }

  const { socket, response } = Deno.upgradeWebSocket(req);
  const timers: number[] = [];

  socket.onopen = () => {
    socket.send(JSON.stringify({
      type: "hello",
      payload: { services: SERVICES, ts: Date.now() },
      at: new Date().toISOString(),
    }));

    // High-frequency metrics tick (every 2s)
    timers.push(setInterval(() => {
      if (socket.readyState !== WebSocket.OPEN) return;
      socket.send(JSON.stringify({ type: "metric", payload: genMetric(), at: new Date().toISOString() }));
    }, 2000));

    // Log stream (~every 1.2s with jitter)
    timers.push(setInterval(() => {
      if (socket.readyState !== WebSocket.OPEN) return;
      socket.send(JSON.stringify({ type: "log", payload: genLog(), at: new Date().toISOString() }));
    }, 1200));

    // Deploys (occasional, every ~8s)
    timers.push(setInterval(() => {
      if (socket.readyState !== WebSocket.OPEN) return;
      if (Math.random() < 0.55) {
        socket.send(JSON.stringify({ type: "deploy", payload: genDeploy(), at: new Date().toISOString() }));
      }
    }, 8000));
  };

  const cleanup = () => timers.forEach((t) => clearInterval(t));
  socket.onclose = cleanup;
  socket.onerror = cleanup;

  return response;
});
