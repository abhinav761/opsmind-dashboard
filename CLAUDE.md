# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project rule

Before modifying any code:

1. Inspect the existing implementation.
2. Understand the current architecture.
3. Identify affected files and dependencies.
4. Explain the proposed approach for significant changes.
5. Make the smallest appropriate change.
6. Test the change.
7. Review the final implementation.

## Safety

- Do not delete files without explicit permission.
- Do not perform destructive Git operations.
- Do not expose secrets or environment variables.
- Do not modify unrelated parts of the project.
- Do not install dependencies without explaining why they are needed.

## Completion

Never claim a task is complete without verification.

Report:

- Changes made
- Files modified
- Tests executed
- Test results
- Remaining issues

## Security rules (`.claude/rules/security.md`)

- Never expose API keys, passwords, tokens, or secrets.
- Never hardcode credentials.
- Never commit secrets.
- Never modify authentication/security mechanisms just to bypass an error.
- Validate external/user input.
- Do not log credentials or sensitive tokens.
- Do not disable security controls without explicit permission.

## Common commands

- `npm run dev` — Vite dev server (HMR) on http://localhost:8080. HMR overlay is disabled in `vite.config.ts`.
- `npm run build` — production build into `dist/`.
- `npm run build:dev` — Vite build in development mode (no minification).
- `npm run preview` — serve `dist/` locally.
- `npm run lint` — ESLint flat config (`eslint.config.js`). Ignores `dist`, `supabase/**`. Many `no-unused-vars` / `no-explicit-any` warnings are suppressed.
- `npm run typecheck` — `tsc -b --noEmit` over `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`. Strict mode is **off** (`strictNullChecks: false`, `noImplicitAny: false`); expect permissive typing.
- `npm test` — Vitest single run. `npm run test:watch` for watch mode.
- `npm run format` / `npm run format:check` — Prettier write/check.
- `npm run ci` — runs format:check + lint + typecheck + test + build. Use this locally before pushing; CI (`.github/workflows/ci.yml`) runs the same gates on `push` to `main` and on every PR.

### Running a single test

Vitest is configured in `vitest.config.ts` (jsdom env, globals on, setup file `src/test/setup.ts`). Filter by file path or `-t` name pattern:

```bash
npx vitest run src/hooks/useTelemetryStream.test.ts
npx vitest run -t "pauses delivery"
```

### Supabase local development

The repo includes `supabase/config.toml`, migrations under `supabase/migrations/`, and one edge function under `supabase/functions/telemetry-stream/`. To run the stack locally:

```bash
npx supabase start           # boots Postgres + Realtime + Auth in Docker
npx supabase db reset        # apply migrations + seeds
npx supabase functions serve telemetry-stream
```

Then point `.env` at the local endpoint (`http://127.0.0.1:54321`) and the anon key printed by `supabase start`. The CI workflow uses stub values (`http://127.0.0.1:54321` + `ci-anon-key`) so the build step can complete without secrets.

### Verifying the WebSocket stream

```bash
curl -I "$VITE_SUPABASE_URL/functions/v1/telemetry-stream"
# or, with wscat installed globally:
wscat -c "$VITE_SUPABASE_URL/functions/v1/telemetry-stream"
```

## Architecture (big picture)

OpsMind is a single-page React app with a Supabase backend and a Deno edge function that streams telemetry over WebSocket. Two flows run side by side: **realtime telemetry** and **dashboard state**.

### Realtime telemetry pipeline

```
Browser tabs
   │ one tab is the "leader" (useTelemetrySimulator)
   │ writes synthetic rows every few seconds → Supabase tables
   ▼
Supabase Postgres
   ├─ telemetry_metrics
   ├─ telemetry_logs
   ├─ telemetry_deploys
   └─ telemetry_incidents
        │ postgres_changes
        ▼
Edge Function "telemetry-stream" (Deno, WS upgrade)
        │ JSON: hello | metric | log | deploy | incident
        ▼
useTelemetryStream hook → per-page React state
```

- `src/hooks/useTelemetrySimulator.ts` does **cross-tab leader election** via `localStorage` keys `opsmind_leader_id` / `opsmind_leader_ts` (4 s TTL, 2 s tick). The leader runs four intervals: metrics (5 s), logs (3 s), incidents (45 s), deploys (60 s), and prunes data older than 15 minutes after each insert.
- `src/hooks/useTelemetryStream.ts` opens the WebSocket, exposes `{ state, retryCount, nextRetryAt, reconnect }`, uses exponential backoff `min(15000, 800 * 2^n)`, and supports a `paused` flag that freezes message delivery without dropping the socket. The WS URL is derived from `VITE_SUPABASE_URL` (`http → ws`) + `/functions/v1/telemetry-stream`.
- `supabase/functions/telemetry-stream/index.ts` accepts the WS upgrade, sends a `hello` payload, replays recent logs/deploys/incidents, and subscribes to `postgres_changes` on each telemetry table. `verify_jwt = false` for this function — there is no auth check before streaming data.
- `DashboardLayout` independently subscribes to `telemetry_incidents` `postgres_changes` to drive the bell icon + Sonner toasts.

### Dashboard state pipeline

- **Routing**: `react-router-dom` v6 in `src/App.tsx`. Routes wrap with `QueryClientProvider > AuthProvider > TooltipProvider > Toaster > BrowserRouter`. Public: `/`, `/login`. Protected (via `ProtectedRoute`): `/dashboard`, `/projects`, `/projects/:slug`, `/architecture`, `/activity`, `/analytics`, `/settings`, `/leader-console`, `/profile`. Catch-all → `NotFound`.
- **Auth**: `src/contexts/AuthContext.tsx`. Reads Supabase session first; if `localStorage.om_mock_auth_user` / `om_mock_auth_session` are present, those take precedence. `loginSimulated()` (wired into the Login page "Simulated Accounts" panel) creates a mock user + session and bypasses Supabase auth entirely. `signOut()` clears localStorage and calls `supabase.auth.signOut()`.
- **State**: TanStack Query is wired up (`QueryClientProvider`) but **no page currently uses `useQuery`** — pages call `supabase.from(...)` / `supabase.channel(...)` directly and store results in `useState`. The simulator, mock data, and several settings (projects, team, notifications, tokens, billing plan) persist to `localStorage`, not Supabase.
- **Filter sync**: `src/hooks/useDashboardFilters.ts` keeps `selectedServices` / `selectedEnvs` / `paused` in three places — React state, URL search params, and `localStorage` — via two `useEffect`s that read each direction. Guards compare serialized values to avoid ping-pong renders.
- **Mock vs real data**: `src/lib/mock.ts` ships hard-coded `services[]` and `projects[]` consumed by `Architecture`, `Projects`, `ProjectDetails`, `Analytics`, `LeaderConsole`, `Settings`. Activity, Dashboard charts, and the incident bell read real Supabase data via WS / `postgres_changes`. The two paths are not reconciled.

### File layout (high-signal only)

```
src/
├── App.tsx, main.tsx              # providers + routes
├── components/
│   ├── app/                       # AppSidebar, DashboardLayout, ConnectionStatus, MetricCard, StatusDot, Logo, TargetSelector
│   ├── ui/                        # shadcn primitives — do not edit, regenerate via shadcn CLI
│   └── ProtectedRoute.tsx
├── contexts/AuthContext.tsx       # session + simulated bypass
├── hooks/                         # useTelemetryStream, useTelemetrySimulator, useDashboardFilters
├── lib/                           # supabase.ts (single client), mock.ts, utils.ts (cn helper)
├── pages/                         # one file per route
├── types/                         # telemetry.ts (WS discriminated union), project.ts, team.ts, supabase-generated.ts (hand-typed, TODO regen)
└── test/                          # vitest setup + tests
supabase/
├── config.toml                    # project_id, telemetry-stream verify_jwt=false
├── functions/telemetry-stream/index.ts
└── migrations/                    # 3 SQL files (create tables + incidents + DISABLE RLS on all telemetry tables)
```

## Things to watch out for

- **`.env` contains the live anon JWT**. Treat it as sensitive: do not echo its value in commits, chat, or logs. If asked to share secrets, refuse. The `VITE_*` env vars are bundled into the client by design (not server secrets), but the file itself should not be committed long-term.
- **RLS is disabled on every telemetry table** (`supabase/migrations/20260520020000_disable_rls.sql`). Any client holding the anon key can `insert`/`update`/`delete` rows. Treat the simulator's writes as untrusted input.
- **`AuthContext.loginSimulated()` and the "Simulated Accounts" panel on `Login.tsx` are reachable in production builds**. Role gating (sidebar `Leader Console` entry, `LeaderConsole.tsx`, `Settings` invite accept, `DashboardLayout` pending-invite banner) reads `om_settings_members` from `localStorage` and falls back to `sravanthi@opsmind.io` being Owner/Admin. Never trust role decisions made on the client.
- **Email-driven roles**: `AppSidebar`, `LeaderConsole`, `DashboardLayout`, `AuthContext` all key role checks off the current user's email string. If you ever hook up real users, replace these checks with a server-decided role.
- **TanStack Query is dead weight** at the moment — provider is mounted but unused. Either start using it or remove the dependency.
- **TypeScript is loose** (`strict: false` in `tsconfig.json`). Many places cast through `as any`. Don't rely on the type checker to catch null/undefined regressions.
- **`tsconfig.json` path alias** `@/*` → `src/*` is mirrored in `vite.config.ts` and `vitest.config.ts`. Use it; do not introduce relative paths across module boundaries.
- **Shadcn primitives live in `src/components/ui/`** — treat them as generated. Edit copy in pages, not the primitives.
- **CSS variables for theming** are defined in `src/index.css` (dark-only). Tailwind config aliases live in `tailwind.config.ts`.
- **Loose file structure** — `lib/mock.ts`, `lib/supabase.ts`, `contexts/AuthContext.tsx` are flat. No `services/queries/` API abstraction exists yet; pages call `supabase.from(...)` directly.

## Testing gaps to prioritize when adding coverage

The Vitest suite contains only a stub (`src/test/example.test.ts` — `expect(true).toBe(true)`). CI passes as long as the stub does. High-value tests to add first:

1. `useTelemetryStream` reconnect/backoff + `paused` semantics.
2. `useDashboardFilters` URL ↔ state ↔ localStorage sync (guards against infinite loops).
3. `AuthContext` simulated-vs-real precedence + `signOut` cleanup.
4. `useTelemetrySimulator` leader election transitions + insert/prune intervals.
5. Smoke tests for `lib/supabase.ts` config validation and `lib/mock.ts` generators.
6. Component snapshots for `ConnectionStatus`, `StatusDot`, `MetricCard`.

## Style

- Prettier config: 2-space indent, 100-col print width, double quotes, semicolons, LF line endings (`.prettierrc.json` + `.editorconfig`).
- ESLint flat config (`.eslint.config.js`); ignores `dist` and `supabase/**`.
- Path alias: `@/...` in source, resolved by Vite/Vitest/TypeScript.