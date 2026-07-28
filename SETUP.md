# Setup Guide — Space-Time Weaver (MetricLab AI)

Follow these steps to run the app locally after cloning from GitHub.

---

## 1. Prerequisites

Make sure you have these installed before starting:

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 20 or higher | https://nodejs.org |
| pnpm | 9 or higher | `npm install -g pnpm` |
| PostgreSQL | 14 or higher | https://www.postgresql.org/download |

---

## 2. Clone the Repository

```bash
git clone https://github.com/Akcelerate/Space-Time_Weaver.git
cd Space-Time_Weaver
```

---

## 3. Install Dependencies

From the project root, install all packages across the monorepo in one command:

```bash
pnpm install
```

---

## 4. Set Up Environment Variables

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

If there is no `.env.example`, create the file manually:

```bash
touch .env
```

Then open `.env` and fill in the following:

```env
# Required — your PostgreSQL connection string
DATABASE_URL=postgresql://your_user:your_password@localhost:5432/metriclab

# Optional — enables the AI physics agent chat
# Get one at: https://console.anthropic.com/settings/keys
ANTHROPIC_API_KEY=sk-ant-...
```

> **Note:** The app runs fully without `ANTHROPIC_API_KEY`. The AI agent page will display a static physics explanation instead of a live chat.

---

## 5. Create the Database

Make sure PostgreSQL is running, then create the database:

```bash
psql -U your_user -c "CREATE DATABASE metriclab;"
```

Then push the schema (creates all tables):

```bash
pnpm --filter @workspace/db run push
```

You should see a confirmation that the tables were created. The app seeds a few example presets automatically on first run.

---

## 6. Run the App

You need two terminals — one for the API server, one for the frontend.

**Terminal 1 — API server:**

```bash
pnpm --filter @workspace/api-server run dev
```

The API server starts on **port 8080**. You should see:

```
INFO: Server listening  port: 8080
```

**Terminal 2 — Frontend:**

```bash
pnpm --filter @workspace/metriclab run dev
```

Vite will print a local URL like `http://localhost:XXXXX`. Open that in your browser.

---

## 7. Verify It's Working

- Open the frontend URL in your browser — you should see the black hole visualizer
- Move the **Mass** or **Observer Dist** sliders and watch the canvas and observables update
- Navigate to **Databanks** to see the example presets
- Navigate to **AI Expert System** — if you added an Anthropic API key, the chat will be live

---

## 8. Optional — Regenerate the API Client

If you edit `lib/api-spec/openapi.yaml` (the API contract), regenerate the typed React hooks and Zod schemas:

```bash
pnpm --filter @workspace/api-spec run codegen
```

---

## Troubleshooting

**`DATABASE_URL` connection refused**
- Make sure PostgreSQL is running: `pg_isready`
- Double-check the username, password, and database name in your `.env`

**Port conflict on 8080**
- Another process is using port 8080. Kill it with `lsof -ti:8080 | xargs kill` or change the port in `artifacts/api-server/src/index.ts`

**`pnpm install` fails**
- Make sure you're using pnpm 9+: `pnpm --version`
- Try clearing the cache: `pnpm store prune` then `pnpm install` again

**AI chat shows a static message instead of streaming**
- `ANTHROPIC_API_KEY` is missing or invalid in your `.env`
- Restart the API server after adding the key

**Blank screen / white page**
- Open browser dev tools (F12) → Console tab and check for errors
- Make sure the API server is running and accessible at `http://localhost:8080`
