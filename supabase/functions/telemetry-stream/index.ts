// @ts-nocheck
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.8";

declare const Deno: any;

const SERVICES = [
  "edge-gateway", "api-core", "auth-service", "event-bus",
  "metrics-ingest", "postgres-primary", "redis-cluster", "anomaly-detector",
];

const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";

Deno.serve(async (req: Request) => {
  const upgrade = req.headers.get("upgrade") || "";
  if (upgrade.toLowerCase() !== "websocket") {
    return new Response(
      JSON.stringify({ ok: true, service: "telemetry-stream", protocol: "ws" }),
      { headers: { "content-type": "application/json" } },
    );
  }

  // Browsers can't set headers on WebSockets, so the session token comes as a query param.
  // Reads run as the signed-in user, so RLS limits them to their active workspace.
  const token = new URL(req.url).searchParams.get("access_token") || "";
  if (!token) return new Response("Sign in required", { status: 401 });
  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });
  const { data: who } = await supabase.auth.getUser(token);
  if (!who?.user) return new Response("Invalid session", { status: 401 });
  supabase.realtime.setAuth(token);

  const { socket, response } = Deno.upgradeWebSocket(req);

  socket.onopen = async () => {
    // Send hello message to announce service metadata
    socket.send(JSON.stringify({
      type: "hello",
      payload: { services: SERVICES, ts: Date.now() },
      at: new Date().toISOString(),
    }));

    // Fetch initial historical logs
    try {
      const { data: logs } = await supabase
        .from("telemetry_logs")
        .select("*")
        .order("at", { ascending: false })
        .limit(24);

      if (logs) {
        // Send oldest first so they render correctly in sequence
        for (const log of [...logs].reverse()) {
          socket.send(JSON.stringify({
            type: "log",
            payload: {
              id: log.id,
              level: log.level,
              service: log.service,
              message: log.message,
              at: log.at,
            },
            at: log.at,
          }));
        }
      }
    } catch (err) {
      console.error("Failed to fetch initial logs:", err);
    }

    // Fetch initial historical deploys
    try {
      const { data: deploys } = await supabase
        .from("telemetry_deploys")
        .select("*")
        .order("at", { ascending: false })
        .limit(8);

      if (deploys) {
        for (const deploy of [...deploys].reverse()) {
          socket.send(JSON.stringify({
            type: "deploy",
            payload: {
              id: deploy.id,
              service: deploy.service,
              sha: deploy.sha,
              author: deploy.author,
              status: deploy.status,
              env: deploy.env,
              duration: deploy.duration,
              at: deploy.at,
            },
            at: deploy.at,
          }));
        }
      }
    } catch (err) {
      console.error("Failed to fetch initial deploys:", err);
    }

    // Fetch initial active/all incidents
    try {
      const { data: incidents } = await supabase
        .from("telemetry_incidents")
        .select("*")
        .order("at", { ascending: false })
        .limit(20);

      if (incidents) {
        for (const inc of [...incidents].reverse()) {
          socket.send(JSON.stringify({
            type: "incident",
            payload: {
              id: inc.id,
              title: inc.title,
              severity: inc.severity,
              status: inc.status,
              service: inc.service,
              at: inc.at,
            },
            at: inc.at,
          }));
        }
      }
    } catch (err) {
      console.error("Failed to fetch initial incidents:", err);
    }

    // Subscribe to database changes
    const channel = supabase
      .channel(`realtime-telemetry-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "telemetry_metrics" },
        (payload) => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({
              type: "metric",
              payload: {
                at: payload.new.at,
                rps: payload.new.rps,
                latency: payload.new.latency,
                cpu: payload.new.cpu,
                mem: payload.new.mem,
                net: payload.new.net,
                errorRate: Number(payload.new.error_rate),
              },
              at: payload.new.at,
            }));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "telemetry_logs" },
        (payload) => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({
              type: "log",
              payload: {
                id: payload.new.id,
                level: payload.new.level,
                service: payload.new.service,
                message: payload.new.message,
                at: payload.new.at,
              },
              at: payload.new.at,
            }));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "telemetry_deploys" },
        (payload) => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({
              type: "deploy",
              payload: {
                id: payload.new.id,
                service: payload.new.service,
                sha: payload.new.sha,
                author: payload.new.author,
                status: payload.new.status,
                env: payload.new.env,
                duration: payload.new.duration,
                at: payload.new.at,
              },
              at: payload.new.at,
            }));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "telemetry_incidents" },
        (payload) => {
          if (socket.readyState === WebSocket.OPEN) {
            const data = payload.new || payload.old;
            if (data) {
              socket.send(JSON.stringify({
                type: "incident",
                payload: {
                  id: data.id,
                  title: data.title,
                  severity: data.severity,
                  status: data.status,
                  service: data.service,
                  at: data.at,
                },
                at: data.at,
              }));
            }
          }
        }
      )
      .subscribe();

    const cleanup = () => {
      channel.unsubscribe();
    };

    socket.onclose = cleanup;
    socket.onerror = cleanup;
  };

  return response;
});
