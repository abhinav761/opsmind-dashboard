import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { services } from "@/lib/mock";

/**
 * Custom hook to simulate live operations telemetry.
 * Automatically elects a single "leader" tab among all open tabs using localStorage
 * to prevent duplicate simulator loops from executing concurrently.
 */
export function useTelemetrySimulator() {
  const tabId = useRef(Math.random().toString(36).substring(2, 10));
  const isLeaderRef = useRef(false);

  useEffect(() => {
    // Leader election check every 2 seconds
    const electionInterval = setInterval(() => {
      const now = Date.now();
      const storedTs = localStorage.getItem("opsmind_leader_ts");
      const storedId = localStorage.getItem("opsmind_leader_id");
      const ts = storedTs ? parseInt(storedTs, 10) : 0;

      // Claim leadership if:
      // 1. No leader exists yet
      // 2. The previous leader has timed out (older than 4 seconds)
      // 3. The current leader is already this tab
      if (!storedId || now - ts > 4000 || storedId === tabId.current) {
        localStorage.setItem("opsmind_leader_id", tabId.current);
        localStorage.setItem("opsmind_leader_ts", now.toString());
        if (!isLeaderRef.current) {
          console.log(
            `[TelemetrySimulator] Tab ${tabId.current} is now the leader.`,
          );
          isLeaderRef.current = true;
        }
      } else {
        if (isLeaderRef.current) {
          console.log(
            `[TelemetrySimulator] Tab ${tabId.current} yielded leadership.`,
          );
          isLeaderRef.current = false;
        }
      }
    }, 2000);

    return () => {
      clearInterval(electionInterval);
      if (localStorage.getItem("opsmind_leader_id") === tabId.current) {
        localStorage.removeItem("opsmind_leader_id");
        localStorage.removeItem("opsmind_leader_ts");
      }
    };
  }, []);

  useEffect(() => {
    let tick = 0;

    // 1. Live Metrics: inserts a metrics point every 5 seconds
    const metricsInterval = setInterval(async () => {
      if (!isLeaderRef.current) return;
      tick++;

      const rps = Math.round(
        800 + Math.sin(tick / 10) * 200 + Math.random() * 100,
      );
      const latency = Math.round(
        60 + Math.cos(tick / 5) * 15 + Math.random() * 10,
      );
      const cpu = Math.round(40 + Math.sin(tick / 8) * 15 + Math.random() * 8);
      const mem = Math.round(55 + Math.random() * 3);
      const net = Math.round(20 + Math.cos(tick / 12) * 10 + Math.random() * 5);
      const errorRate =
        Math.random() < 0.15
          ? Number((Math.random() * 2 + 1).toFixed(2))
          : Number((Math.random() * 0.2).toFixed(2));

      try {
        await supabase.from("telemetry_metrics").insert({
          rps,
          latency,
          cpu,
          mem,
          net,
          error_rate: errorRate,
          at: new Date().toISOString(),
        });

        // Retain only latest 15 minutes of metrics data
        const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
        await supabase.from("telemetry_metrics").delete().lt("at", cutoff);
      } catch (err) {
        console.error("[TelemetrySimulator] Metrics insert failed:", err);
      }
    }, 5000);

    // 2. Live Logs: inserts a log message every 3 seconds
    const logsInterval = setInterval(async () => {
      if (!isLeaderRef.current) return;

      const levelRoll = Math.random();
      const level =
        levelRoll < 0.7
          ? "info"
          : levelRoll < 0.9
            ? "warn"
            : levelRoll < 0.98
              ? "error"
              : "debug";
      const service =
        services[Math.floor(Math.random() * services.length)].name;

      let message = "";
      const randNum = Math.floor(Math.random() * 1000);

      if (level === "info") {
        const infoMsgs = [
          `connection established to database cluster node-${randNum}`,
          `cache hit for user session: sess_${randNum}`,
          `API request completed: GET /v1/projects - 200 OK (24ms)`,
          `background worker successfully processed ${Math.floor(Math.random() * 20 + 5)} queue items`,
          `JWT token validation successful for user: dev-${randNum}@opsmind.io`,
          `auto-scaled deployment: added 2 replicas to cluster`,
          `SSL certificate validation successful for edge-gateway`,
          `heartbeat acknowledged by scheduler-service`,
        ];
        message = infoMsgs[Math.floor(Math.random() * infoMsgs.length)];
      } else if (level === "warn") {
        const warnMsgs = [
          `memory usage exceeded 85% on pod worker-${randNum}`,
          `disk I/O latency spike detected: ${Math.floor(Math.random() * 100 + 100)}ms`,
          `rate limiting threshold approached for IP 10.0.12.${Math.floor(Math.random() * 254)}`,
          `Kafka consumer group lag is increasing (+${Math.floor(Math.random() * 300 + 100)} msgs)`,
          `slow query detected on postgres-primary (145ms)`,
        ];
        message = warnMsgs[Math.floor(Math.random() * warnMsgs.length)];
      } else if (level === "error") {
        const errorMsgs = [
          `database connection pool saturated (max 100 connections)`,
          `circuit breaker tripped on events-bus due to repeated timeouts`,
          `failed to parse payload: unexpected token in JSON at position ${randNum}`,
          `DNS resolution timeout for external API auth.provider.internal`,
          `OutOfMemoryError: Java heap space in anomaly-detector`,
          `Redis write command failed: Readonly replica error`,
        ];
        message = errorMsgs[Math.floor(Math.random() * errorMsgs.length)];
      } else {
        const debugMsgs = [
          `garbage collection run complete: freed ${Math.floor(Math.random() * 50 + 10)}MB`,
          `payload size for ingestion: ${Math.floor(Math.random() * 500 + 50)} bytes`,
          `evaluating routing rules for path: /api/v1/health`,
          `cache validation completed for key namespace:auth`,
        ];
        message = debugMsgs[Math.floor(Math.random() * debugMsgs.length)];
      }

      try {
        await supabase.from("telemetry_logs").insert({
          level,
          service,
          message,
          at: new Date().toISOString(),
        });

        // Retain only latest 15 minutes of logs
        const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
        await supabase.from("telemetry_logs").delete().lt("at", cutoff);
      } catch (err) {
        console.error("[TelemetrySimulator] Logs insert failed:", err);
      }
    }, 3000);

    // 3. Live Incidents: dynamically adds or updates incidents every 45 seconds
    const incidentsInterval = setInterval(async () => {
      if (!isLeaderRef.current) return;

      try {
        const { data: activeIncidents } = await supabase
          .from("telemetry_incidents")
          .select("*")
          .neq("status", "resolved");

        const count = activeIncidents ? activeIncidents.length : 0;

        if (count < 5 && Math.random() < 0.4) {
          // Generate new incident
          const templates = [
            {
              title: "High error rate on auth-service logins",
              severity: "sev1",
              service: "auth-service",
            },
            {
              title: "postgres-primary replication lag warning",
              severity: "sev2",
              service: "postgres-primary",
            },
            {
              title: "redis-cluster connection timeout",
              severity: "sev2",
              service: "redis-cluster",
            },
            {
              title: "metrics-ingest buffer queue full",
              severity: "sev2",
              service: "metrics-ingest",
            },
            {
              title: "edge-gateway latency spike in us-west-2",
              severity: "sev3",
              service: "edge-gateway",
            },
            {
              title: "api-core database connection pool saturated",
              severity: "sev1",
              service: "api-core",
            },
            {
              title: "anomaly-detector CPU utilization > 95%",
              severity: "sev3",
              service: "anomaly-detector",
            },
            {
              title: "event-bus message delivery delay",
              severity: "sev2",
              service: "event-bus",
            },
            {
              title: "auth-service token validation failure rate elevated",
              severity: "sev1",
              service: "auth-service",
            },
            {
              title: "postgres-primary lock contention detected",
              severity: "sev1",
              service: "postgres-primary",
            },
          ];

          const template =
            templates[Math.floor(Math.random() * templates.length)];
          await supabase.from("telemetry_incidents").insert({
            title: template.title,
            severity: template.severity,
            status: "open",
            service: template.service,
            at: new Date().toISOString(),
          });
        } else if (count > 0 && Math.random() < 0.6) {
          // Progress an existing incident's status
          const inc = activeIncidents![Math.floor(Math.random() * count)];
          const nextStatus = inc.status === "open" ? "ack" : "resolved";
          await supabase
            .from("telemetry_incidents")
            .update({ status: nextStatus })
            .eq("id", inc.id);
        }

        // Clean up resolved incidents older than 15 minutes
        const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
        await supabase
          .from("telemetry_incidents")
          .delete()
          .eq("status", "resolved")
          .lt("at", cutoff);
      } catch (err) {
        console.error("[TelemetrySimulator] Incidents update failed:", err);
      }
    }, 45000);

    // 4. Live Deployments: triggers deployments every 60 seconds
    const deploysInterval = setInterval(async () => {
      if (!isLeaderRef.current) return;

      try {
        const { data: runningDeploys } = await supabase
          .from("telemetry_deploys")
          .select("*")
          .eq("status", "running");

        if (runningDeploys && runningDeploys.length > 0) return;

        const service =
          services[Math.floor(Math.random() * services.length)].name;
        const env =
          Math.random() < 0.6
            ? "prod"
            : Math.random() < 0.85
              ? "staging"
              : "dev";
        const sha = Math.random().toString(16).slice(2, 9);
        const authorsList = ["a.lin", "kshah", "rmorales", "jdoe", "bot/ci"];
        const author =
          authorsList[Math.floor(Math.random() * authorsList.length)];

        const { data: newDeploy } = await supabase
          .from("telemetry_deploys")
          .insert({
            service,
            sha,
            author,
            status: "running",
            env,
            duration: 0,
            at: new Date().toISOString(),
          })
          .select()
          .single();

        if (newDeploy) {
          const completionSec = Math.floor(Math.random() * 5 + 5); // 5-9 seconds rollout
          setTimeout(async () => {
            const finalStatus = Math.random() < 0.1 ? "failed" : "success";
            const finalDuration = Math.round(40 + Math.random() * 180);
            await supabase
              .from("telemetry_deploys")
              .update({
                status: finalStatus,
                duration: finalDuration,
              })
              .eq("id", newDeploy.id);
          }, completionSec * 1000);
        }

        // Cleanup deployments older than 15 minutes
        const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
        await supabase.from("telemetry_deploys").delete().lt("at", cutoff);
      } catch (err) {
        console.error("[TelemetrySimulator] Deployments update failed:", err);
      }
    }, 60000);

    return () => {
      clearInterval(metricsInterval);
      clearInterval(logsInterval);
      clearInterval(incidentsInterval);
      clearInterval(deploysInterval);
    };
  }, []);
}
