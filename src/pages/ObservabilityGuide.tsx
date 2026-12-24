import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Activity,
  FileText,
  GitBranch,
  Radar,
  ShieldCheck,
} from "lucide-react";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { Seo } from "@/components/app/Seo";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline:
    "What is Observability: Best Practices for Senior Engineering Teams",
  description:
    "A practical guide to observability: how it differs from monitoring, the roles of metrics, logs and traces, and the practices senior engineering teams use to run reliable systems.",
  author: { "@type": "Organization", name: "OpsMind" },
  publisher: { "@type": "Organization", name: "OpsMind" },
  mainEntityOfPage: "/guides/observability-best-practices",
};

const pillars = [
  {
    icon: Activity,
    title: "Metrics",
    body: "Cheap, aggregated numbers over time — request rate, error rate, latency percentiles, CPU and memory. Metrics tell you that something changed and how badly, and they are what alerts should fire on.",
  },
  {
    icon: FileText,
    title: "Logs",
    body: "High-cardinality records of individual events. Logs explain what happened in a specific request. Structure them as key/value data rather than prose so they can be filtered and correlated.",
  },
  {
    icon: GitBranch,
    title: "Traces",
    body: "The path of a single request across services, with timing per hop. Traces answer where the time went and which dependency caused the regression in a distributed system.",
  },
];

const practices = [
  {
    title: "Instrument for questions you cannot predict",
    body: "Monitoring answers questions you thought of in advance; observability lets you ask new ones after the incident starts. Attach request-scoped context — tenant, route, deploy SHA, region — to every event so you can slice by dimensions you never dashboarded.",
  },
  {
    title: "Alert on symptoms, not causes",
    body: "Page on user-visible symptoms expressed as SLO burn: error budget consumption, p95 latency, failed checkouts. CPU at 90% is a clue, not an outage. Cause-based alerts create noise and train teams to ignore the pager.",
  },
  {
    title: "Treat deploys as first-class telemetry",
    body: "Most incidents follow a change. Record every deploy as an event on the same timeline as your metrics so a latency jump can be visually attributed to a release, and so rollback is the first hypothesis rather than the last.",
  },
  {
    title: "Correlate across the three pillars",
    body: "A metric spike should lead to the traces behind it, and a trace should lead to its logs. Shared identifiers — trace ID, service name, environment — are what turn three separate tools into one investigation.",
  },
  {
    title: "Own a service map, not a diagram",
    body: "Dependency graphs drift the moment they are drawn by hand. Derive the map from live traffic and health, so on-call engineers see which upstream is degraded instead of guessing from a year-old whiteboard photo.",
  },
  {
    title: "Detect anomalies, then explain them",
    body: "Baselines and anomaly detection cut the time to notice. They do not replace explanation: pair each flagged anomaly with the events, deploys, and error classes from the same window so the responder starts with a hypothesis.",
  },
  {
    title: "Budget your cardinality and retention",
    body: "Observability cost is driven by unique label combinations and retention. Keep high-cardinality detail in logs and traces with short retention, and keep long-retention metrics narrow and deliberate.",
  },
  {
    title: "Close the loop after every incident",
    body: "The output of a review should be a concrete instrumentation change: a missing metric, a dashboard that misled, an alert that fired late. Observability improves incident by incident, not in a quarterly project.",
  },
];

export default function ObservabilityGuide() {
  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <Seo
        title="What is Observability: Best Practices for Senior Engineering Teams — OpsMind"
        description="Observability explained for senior engineering teams: how it differs from monitoring, the roles of metrics, logs and traces, and eight practices for running reliable systems."
        path="/guides/observability-best-practices"
        jsonLd={jsonLd}
      />
      <div className="absolute inset-0 grid-bg opacity-20 pointer-events-none" />

      <header className="relative z-10 max-w-3xl mx-auto px-6 pt-8 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <Logo />
        </Link>
        <Button asChild variant="ghost" size="sm" className="font-mono text-xs">
          <Link to="/">
            <ArrowLeft className="h-3.5 w-3.5" /> Back home
          </Link>
        </Button>
      </header>

      <main className="relative z-10 max-w-3xl mx-auto px-6 py-14 space-y-14">
        <article className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/60 backdrop-blur text-xs font-mono text-muted-foreground">
            <Radar className="h-3.5 w-3.5 text-primary" /> guide · observability
          </div>
          <h1 className="font-display text-4xl lg:text-5xl font-bold leading-[1.1] tracking-tight">
            What is observability: best practices for{" "}
            <span className="glow-text">senior engineering teams</span>
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Observability is the ability to understand what a system is doing
            internally from the data it emits — without shipping new code to
            answer each new question. Monitoring tells you a known thing broke.
            Observability lets you investigate an unknown one while it is still
            happening.
          </p>
        </article>

        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold">
            From monitoring to observability
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            Traditional monitoring was built for a handful of long-lived hosts:
            fixed dashboards, threshold alerts, and a runbook per failure mode.
            That model breaks once a request crosses a dozen services, deploys
            land several times a day, and the interesting failures are partial —
            slow for one tenant, one region, one code path.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Senior teams respond by changing the unit of work. Instead of
            maintaining an ever-longer list of alerts, they invest in rich,
            structured telemetry and fast exploration, then keep the alerting
            surface small and tied to user-visible objectives. The measure of a
            good setup is not dashboard count — it is how quickly a responder
            who has never seen this failure can form and test a hypothesis.
          </p>
        </section>

        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold">
            The three pillars, and what each is for
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {pillars.map((p) => (
              <div
                key={p.title}
                className="card-surface rounded-xl p-5 space-y-3"
              >
                <p.icon className="h-5 w-5 text-primary" />
                <h3 className="font-display font-semibold">{p.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {p.body}
                </p>
              </div>
            ))}
          </div>
          <p className="text-muted-foreground leading-relaxed">
            The pillars are useful as a checklist, not as a goal. Value comes
            from the links between them: a latency alert that opens the traces
            behind it, a trace that opens the logs of the failing span, and both
            annotated with the deploy that shipped minutes earlier.
          </p>
        </section>

        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold">
            Eight practices that hold up in production
          </h2>
          <ol className="space-y-5">
            {practices.map((p, i) => (
              <li
                key={p.title}
                className="card-surface rounded-xl p-5 space-y-2"
              >
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-primary">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-display font-semibold">{p.title}</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {p.body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold">
            How the OpsMind dashboard maps to this
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            The dashboard is built around the same model, so nothing here stays
            theoretical:
          </p>
          <ul className="space-y-3">
            {[
              [
                "Metrics",
                "The top row and charts stream request rate, p95 latency, CPU, memory and error rate over a live WebSocket connection, with service and environment selectors to narrow the view.",
              ],
              [
                "Logs",
                "Activity carries the structured log stream — level, service, message — searchable and filterable, pausable while you read, and exportable as CSV for a postmortem.",
              ],
              [
                "Traces and dependencies",
                "Architecture renders the service map: each node is a service with live health, each edge a dependency, so you can follow a failing request's path through the system while the incident is open.",
              ],
              [
                "Deploys and incidents",
                "Releases and open incidents sit on the same timeline as telemetry, so a latency jump can be attributed to a change instead of guessed at.",
              ],
              [
                "Agents",
                "AI assistants connected over MCP report their own tool calls — latency, errors and which tool ran — on the dashboard and in the activity feed, so automation is observable too.",
              ],
            ].map(([title, body]) => (
              <li key={title} className="card-surface rounded-xl p-5">
                <h3 className="font-display font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed mt-1">
                  {body}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold">
            A workable starting point
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            For a small team, a credible baseline is: one SLO per user-facing
            service, RED metrics (rate, errors, duration) on every endpoint,
            structured logs with a trace ID, tracing on the two or three paths
            that carry most revenue, deploy markers on every chart, and a single
            on-call view that shows service health and recent changes side by
            side. Expand only when an incident proves something was missing.
          </p>
        </section>

        <section className="card-surface rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" /> See it in one
              console
            </h2>
            <p className="text-sm text-muted-foreground">
              OpsMind puts metrics, logs, deploys, incidents, and a live service
              map on one timeline.
            </p>
          </div>
          <Button
            asChild
            className="bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Link to="/login">Open the dashboard</Link>
          </Button>
        </section>
      </main>
    </div>
  );
}
