# MetricLab AI

An interactive spacetime visualizer and agentic General Relativity engine. Students manipulate black hole parameters (mass M, spin a) and watch light paths bend, time dilate, and orbits shift in real time — while a GR physics AI agent explains the tensor differential mathematics.

## Run & Operate

- `pnpm --filter @workspace/metriclab run dev` — run the MetricLab AI frontend (port assigned by workflow)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Optional env: `AI_INTEGRATIONS_ANTHROPIC_BASE_URL` + `AI_INTEGRATIONS_ANTHROPIC_API_KEY` — enables the AI physics agent (provided via Replit AI Integrations)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, WebGL2, TailwindCSS, Space Mono font
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (zod/v4), drizzle-zod
- AI: Anthropic claude-sonnet-4-6 via Replit AI Integrations (lazy init — app works without it)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for API contract
- `lib/db/src/schema/` — Drizzle table definitions (presets, conversations, messages)
- `artifacts/api-server/src/lib/gr-physics.ts` — GR physics engine (Schwarzschild + Kerr)
- `artifacts/api-server/src/lib/anthropic-lazy.ts` — lazy Anthropic client (null-safe if unconfigured)
- `artifacts/api-server/src/routes/physics/` — GR calculation + dashboard summary routes
- `artifacts/api-server/src/routes/presets/` — saved configuration CRUD
- `artifacts/api-server/src/routes/anthropic/` — AI conversation + SSE streaming routes
- `artifacts/metriclab/src/pages/visualizer.tsx` — main interactive lab (WebGL canvas + sliders)
- `artifacts/metriclab/src/pages/presets.tsx` — saved configurations gallery
- `artifacts/metriclab/src/pages/agent.tsx` — AI physics agent chat (SSE streaming)

## Architecture decisions

- **GR physics is server-side**: tensor calculations done in `gr-physics.ts`, not in shader code, so the AI agent can reference exact numerical values in its explanations.
- **AI is optional**: `anthropic-lazy.ts` returns null if env vars are missing; routes gracefully fall back to a static physics explanation. App is fully usable without the AI integration.
- **WebGL2 visualizer**: renders event horizon, photon sphere, ISCO, ergosphere rings, and animated geodesic light paths client-side; updates debounced on slider changes.
- **SSE for AI streaming**: `sendAnthropicMessage` is a raw `fetch` + `ReadableStream` stream (Orval can't generate typed hooks for SSE).
- **Physics context injection**: the agent page passes current simulation parameters as JSON context into the AI prompt so explanations reference the exact values the student sees.

## Product

Three pages:
1. **Visualizer Lab** (`/`) — Full-screen interactive black hole visualizer. Sliders for mass, spin, observer distance, and metric type. WebGL canvas renders spacetime geometry. Right panel shows the metric tensor g_μν as a 4×4 matrix plus all GR observables (ISCO, photon sphere, time dilation, redshift, etc.).
2. **Databanks** (`/presets`) — Saved simulation configurations with summary stats (Schwarzschild vs. Kerr counts, extremal count).
3. **AI Expert System** (`/agent`) — Streaming chat with a GR physics agent that explains tensor mathematics, geodesic equations, and Christoffel symbols while referencing your current simulation state.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- The `conversations` and `messages` tables are exported as `conversations`/`messages` (not `*Table`) — this is the Anthropic integration template convention.
- esbuild resolves workspace packages via their source files directly, so transitive `@anthropic-ai/sdk` must be a direct dependency of `api-server`.
- Run `pnpm run typecheck:libs` after any `lib/*` schema change before restarting api-server — esbuild reads source files but needs fresh declarations to resolve exports correctly.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See `lib/api-spec/openapi.yaml` for the full API contract
