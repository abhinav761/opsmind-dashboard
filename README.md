# OpsMind Dashboard

Realtime operations dashboard for monitoring live services, deployments, logs, and incidents. Built with Vite, React 18, TypeScript, shadcn/ui, Supabase, and a custom WebSocket telemetry stream.

![status](https://img.shields.io/badge/status-active--dev-blue)
![node](https://img.shields.io/badge/node-%3E%3D20-brightgreen)

## Stack

- **Framework**: Vite + React 18 + TypeScript
- **UI**: shadcn/ui (Radix primitives) + Tailwind CSS
- **State**: TanStack Query for server state, React Context for auth
- **Realtime**: Supabase (Postgres + WebSocket edge function)
- **Charts**: recharts
- **3D topology**: HTML Canvas
- **Routing**: react-router-dom v6

## Quick start

See **[setup.md](./docs/setup.md)** for the full guide (clone, install, env, Supabase local/cloud, WebSocket verification commands).

The short version:

```bash
npm ci
cp .env.example .env       # fill in VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev                # http://localhost:8080
```

## Scripts

| Script              | Purpose                                                |
| ------------------- | ------------------------------------------------------ |
| `npm run dev`       | Vite dev server with HMR                               |
| `npm run build`     | Production build to `dist/`                            |
| `npm run preview`   | Serve the production build locally                     |
| `npm run lint`      | ESLint                                                 |
| `npm run typecheck` | TypeScript no-emit check                               |
| `npm test`          | Vitest single run                                      |
| `npm run test:watch`| Vitest watch mode                                      |
| `npm run format`    | Prettier write                                         |
| `npm run format:check` | Prettier check (CI)                                 |
| `npm run ci`        | format:check + lint + typecheck + test + build         |

## Environment variables

| Variable                  | Required | Notes                                 |
| ------------------------- | -------- | ------------------------------------- |
| `VITE_SUPABASE_URL`       | yes      | e.g. `https://xxx.supabase.co`        |
| `VITE_SUPABASE_PUBLISHABLE_KEY`  | yes      | Public project key (safe in browser)     |

Copy `.env.example` to `.env` and fill in both values.

## Reviewing the code

Start with [the router](src/App.tsx) for the page map and [the session provider](src/contexts/AuthContext.tsx) for sign-in state. Follow [the telemetry hook](src/hooks/useTelemetryStream.ts) to [the stream function](supabase/functions/telemetry-stream/index.ts) for live data.

| Directory | Contents |
| --- | --- |
| `src/pages/` | Routes grouped into public, account, monitoring, incidents and projects |
| `src/components/layout/` | Dashboard shell, navigation, branding and route guard |
| `src/components/monitoring/`, `incidents/`, `agents/`, `workspace/` | Feature-specific components |
| `src/components/ui/`, `shared/`, `seo/` | UI primitives, shared content rendering and page metadata |
| `src/contexts/` and `src/hooks/` | Shared state and data subscriptions |
| `src/integrations/supabase/` | Generated client, preview adapter and database types |
| `src/lib/` and `src/types/` | [Active browser client](src/lib/supabase.ts), utilities, MCP tools and shared types |
| `src/test/` | Vitest setup and route tests |
| `supabase/` and `drizzle/` | Edge Functions, database configuration and migrations |
| `docs/` | [Local setup](docs/setup.md) |

## Realtime architecture

The app streams simulated telemetry (metrics, logs, deploys, incidents) through a leader-elected browser tab → Supabase tables → WebSocket edge function → connected dashboards. See `src/hooks/useTelemetrySimulator.ts` and `src/hooks/useTelemetryStream.ts`.

## Contributing

Open a PR. CI runs `format:check`, `lint`, `typecheck`, `test`, and `build`. All five must pass.

## License

Private / unlicensed.
