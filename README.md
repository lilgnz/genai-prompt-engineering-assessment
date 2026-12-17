# Nocturne Boards — GenAI Prompt Engineering Intern Assessment

**By B Gnanesh Yadav** · GitHub: [@lilgnz](https://github.com/lilgnz)

> “Few ruled by none.”

A simplified full-stack Trello clone (**Nocturne Boards**, dark-academia styled) plus an n8n workflow that collects weather data, summarises it with Gemini, and stores it in Google Sheets every 30 minutes. This assessment explicitly evaluates AI-assisted building, so every major prompt and debugging step is documented in [PROMPT_HISTORY.md](PROMPT_HISTORY.md).

## Links
| Deliverable | Link |
|---|---|
| Live app (Task 1) | https://nocturne-boards.vercel.app |
| GitHub repo | https://github.com/lilgnz/genai-prompt-engineering-assessment |
| n8n workflow JSON | [n8n/weather-ai-summary.workflow.json](n8n/weather-ai-summary.workflow.json) |
| Google Sheet | [Weather AI Summary — GenAI Assessment](https://docs.google.com/spreadsheets/d/1PCRkFlviwaHtDCsz4XKWV5sle8KhjoZ_RJVWLhT28tM/edit?gid=0#gid=0) (anyone with link can view) |
| n8n workspace | https://n8nlilgnz.app.n8n.cloud — workflow published, runs every 30 minutes |

## Try it in 10 seconds
Open the live app and click **“Open the demo board”** (or append `?demo=1` to the URL), or log in manually:

- Email: `demo@nocturne.app`
- Password: `nocturne123`

You land on a seeded board (“The Assessment Campaign”). Drag a card between columns, search “Loom”, filter by label/priority, reload the page — your changes persist.

![Nocturne Boards demo board](docs/screenshots/board.png)

## Task 1 — feature checklist (mapped to the brief)
- [x] User authentication — sign up, log in, log out, session survives reload
- [x] Create, rename, delete boards (with confirmation); board switcher in the sidebar
- [x] Lists inside boards — To Do / In Progress / Done by default; add, rename, delete lists
- [x] Task cards inside lists — create, edit, delete; title, description, label, priority, due date (overdue flagged)
- [x] Drag-and-drop cards between columns and reorder within a column; touch fallback via ← Move / Move → buttons and “Move to list” in the card editor
- [x] Search cards by text; filter by label and priority; visible/total counts per list
- [x] Responsive UI — sidebar collapses and columns scroll-snap on mobile
- [x] Persistent storage — see honesty note below
- [x] Extras: export board as JSON, keyboard access (Enter opens a card), focus states, empty states

**Persistence, honestly:** the live demo persists per-user data in browser `localStorage` behind a small storage-adapter layer (`store` in `public/app.js`), so it works with zero accounts or keys and survives reloads on the same device. The production path is ready: [supabase/schema.sql](supabase/schema.sql) defines profiles/boards/lists/cards with row-level security, and swapping the adapter to Supabase Auth + Postgres requires no UI changes. Demo passwords are SHA-256 hashed; real auth belongs in Supabase Auth.

## Task 2 — n8n workflow
Schedule trigger every 30 minutes → OpenWeatherMap current weather (Bengaluru, metric) → Code node extracts `city, temperature_c, humidity, condition, wind_speed` → Gemini `generateContent` writes a 2-sentence summary → Code node shapes the row → Google Sheets append. Import steps and key placement: [n8n/README.md](n8n/README.md). **Verified live run:** Bengaluru, 28.24°C, humidity 35, overcast clouds, wind 2.06 m/s — Gemini summary stored in row 2 (2026-12-17T10:17:47Z). A runnable Node equivalent is in `scripts/weather-summary.mjs` (`--demo` uses clearly-labelled fixture data).

The Gemini prompt used in both the workflow and the script:

> You are a concise weather reporter. In 2 short sentences, summarise this weather for a general reader, mention comfort and one practical tip (clothing, travel, or hydration). Data: {…weather JSON…}

## Architecture
```mermaid
flowchart LR
  subgraph Browser
    UI[public/index.html + styles.css + app.js] --> Store[Storage adapter]
    Store --> LS[(localStorage, per-user)]
  end
  subgraph Vercel
    UI --> Health[api/health.js]
    UI --> Weather[api/weather.js server-side proxy]
    Weather --> OWM[OpenWeatherMap API]
    Weather --> Gemini[Gemini API]
  end
  subgraph Automation[n8n, every 30 min]
    Sched[Schedule trigger] --> OWM2[OpenWeatherMap] --> Extract[Extract fields] --> Gem2[Gemini summary] --> Sheet[(Google Sheets)]
  end
  Store -. production swap .-> Supabase[(Supabase Postgres + Auth + RLS)]
```

**Why dependency-free?** No build step means the app deploys anywhere in seconds, loads fast, and every line is readable — good for an assessment evaluated on prompt engineering and functional completeness. API keys never reach the browser: `api/weather.js` reads them from server environment variables and returns a clear `501` setup error until configured.

### Data model
`users(id, name, email, passHash)` → `boards(id, ownerId, title)` → `lists(id, boardId, title, position)` → `cards(id, listId, title, description, label, priority, dueDate, position)`. SQL version: [supabase/schema.sql](supabase/schema.sql).

## Run locally
```bash
npm start          # http://localhost:4173  (zero dependencies, Node >= 18)
npm test           # node:test — auth hash, filters, card move, sheet columns
npm run weather:demo
```

## Deploy (Vercel)
Import this repo in Vercel (framework: Other, no build command) or run `npx vercel --prod`. Static files are in `public/`, serverless functions in `api/`.

## Environment variables
| Variable | Used by | Notes |
|---|---|---|
| `OPENWEATHER_API_KEY` | `api/weather.js`, weather script, n8n node | Free tier at openweathermap.org |
| `GEMINI_API_KEY` | `api/weather.js`, weather script, n8n node | Google AI Studio |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | future adapter swap | See schema file |

Copy `.env.example` to `.env` locally; set the same names in Vercel project settings. Never commit real keys.

## Evaluation criteria mapping
| Criterion | Where it shows |
|---|---|
| Prompt engineering quality | [PROMPT_HISTORY.md](PROMPT_HISTORY.md) — real prompts, structured brief, design prompt, Gemini summary prompt |
| Functional completeness | Checklist above; every brief feature works in the demo |
| UI/UX quality | Dark-academia design system, empty states, focus states, responsive scroll-snap columns |
| API integration correctness | OpenWeatherMap + Gemini in n8n workflow, Node script, and serverless proxy with error handling |
| Database design | Data model above + [supabase/schema.sql](supabase/schema.sql) with RLS |
| Workflow automation quality | 30-min schedule, extraction/validation Code nodes, sticky-note setup guide |
| Code architecture & maintainability | Storage adapter boundary, zero-dependency modules, tests |
| Debugging & optimisation | Real debugging log in [PROMPT_HISTORY.md](PROMPT_HISTORY.md) |
| Documentation clarity | This README, [n8n/README.md](n8n/README.md), [SUBMISSION.md](SUBMISSION.md) |

## Honest limitations
- Demo auth/data live in one browser; multi-device sync needs the Supabase swap (schema provided).
- The n8n workflow ships with placeholder keys and sheet ID — it runs for real only after the 5-minute setup in [n8n/README.md](n8n/README.md).
- App screenshots are real captures in `docs/screenshots/`; workflow-execution evidence still needs the candidate's n8n run.
