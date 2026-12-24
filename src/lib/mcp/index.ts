import { auth, defineMcp } from "@lovable.dev/mcp-js";
import { withAgentActivity } from "./activity";
import listIncidents from "./tools/list-incidents";
import createIncident from "./tools/create-incident";
import updateIncidentStatus from "./tools/update-incident-status";
import recentLogs from "./tools/recent-logs";
import recentDeploys from "./tools/recent-deploys";
import metricsSummary from "./tools/metrics-summary";

const projectRef =
  import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "opsmind-dashboard",
  title: "OpsMind Dashboard",
  version: "0.1.0",
  instructions:
    "Tools for OpsMind, an engineering observability platform. Read live infrastructure metrics, logs and deploys, and list, open, or update incidents.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    metricsSummary,
    recentLogs,
    recentDeploys,
    listIncidents,
    createIncident,
    updateIncidentStatus,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ].map((t) => withAgentActivity(t as any)) as never,
});
