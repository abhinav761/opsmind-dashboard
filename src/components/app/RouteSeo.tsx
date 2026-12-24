import { useLocation } from "react-router-dom";
import { Seo } from "./Seo";

type Meta = { title: string; description: string };

const ROUTE_META: Record<string, Meta> = {
  "/": {
    title: "OpsMind — Operations console for engineering teams",
    description:
      "Realtime observability, deploy intelligence, and engineering workflow analytics in one dark, fast console.",
  },
  "/guides/observability-best-practices": {
    title:
      "What is Observability: Best Practices for Senior Engineering Teams — OpsMind",
    description:
      "Observability explained for senior engineering teams: how it differs from monitoring, the roles of metrics, logs and traces, and eight practices for reliable systems.",
  },
  "/login": {
    title: "Sign in — OpsMind",
    description:
      "Sign in to your OpsMind workspace to view realtime service health and deploys.",
  },
  "/dashboard": {
    title: "Dashboard — OpsMind",
    description:
      "Live uptime, latency, error rates, deployment activity, and the incident feed for your services.",
  },
  "/projects": {
    title: "Projects — OpsMind",
    description:
      "Organise projects, services, and environments, and track deployments and workflow analytics.",
  },
  "/architecture": {
    title: "Architecture map — OpsMind",
    description:
      "Interactive service map showing dependencies, realtime status, and health for every component.",
  },
  "/activity": {
    title: "Activity & logs — OpsMind",
    description:
      "Realtime timeline of deployments, service errors, crashes, and system notifications with filters.",
  },
  "/analytics": {
    title: "Analytics & intelligence — OpsMind",
    description:
      "Deploy success rates, incident frequency, latency and error trends, plus anomaly detection insights.",
  },
  "/settings": {
    title: "Settings — OpsMind",
    description:
      "Manage team members, notifications, API tokens, and workspace preferences.",
  },
  "/leader-console": {
    title: "Leader console — OpsMind",
    description:
      "Team-level view of engineering health, incidents, and delivery for workspace leads.",
  },
  "/profile": {
    title: "Your profile — OpsMind",
    description:
      "Update your OpsMind display name, avatar, and account details.",
  },
};

const FALLBACK: Meta = ROUTE_META["/"];

export function RouteSeo() {
  const { pathname } = useLocation();
  let meta = ROUTE_META[pathname];

  if (!meta && pathname.startsWith("/projects/")) {
    meta = {
      title: "Project details — OpsMind",
      description:
        "Service health, deployments, environments, and activity for a single OpsMind project.",
    };
  }

  const resolved = meta ?? FALLBACK;
  return (
    <Seo
      title={resolved.title}
      description={resolved.description}
      path={pathname}
    />
  );
}
