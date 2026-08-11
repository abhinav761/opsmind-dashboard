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

See **[setup.md](./setup.md)** for the full guide (clone, install, env, Supabase local/cloud, WebSocket verification commands).

The short version:

```bash
npm install
cp .env.example .env       # fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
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
| `VITE_SUPABASE_ANON_KEY`  | yes      | Public anon key (safe in browser)     |

Copy `.env.example` to `.env` and fill in both values.

## Project layout

```
src/
├── components/
│   ├── app/         # App-specific shell, layout, status indicators
│   └── ui/          # shadcn primitives (do not edit)
├── contexts/        # React contexts (AuthContext)
├── hooks/           # Custom hooks (telemetry stream, dashboard filters, simulator)
├── lib/             # Supabase client, mock data, utils
├── pages/           # Route components (Dashboard, Projects, Settings, ...)
├── test/            # Vitest setup + tests
└── types/           # Shared TypeScript types
```

## Realtime architecture

The app streams simulated telemetry (metrics, logs, deploys, incidents) through a leader-elected browser tab → Supabase tables → WebSocket edge function → connected dashboards. See `src/hooks/useTelemetrySimulator.ts` and `src/hooks/useTelemetryStream.ts`.

## Contributing

Open a PR. CI runs `format:check`, `lint`, `typecheck`, `test`, and `build`. All six must pass.

## License

Private / unlicensed.
