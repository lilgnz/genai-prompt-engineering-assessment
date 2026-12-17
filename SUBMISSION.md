# Submission checklist — GenAI Prompt Engineering Intern (Revised Assessment)

Candidate: **B Gnanesh Yadav** · GitHub: [@lilgnz](https://github.com/lilgnz) · Date: 17 Dec 2026

| # | Deliverable (from brief) | Status | Link / location |
|---|---|---|---|
| 1 | Live deployed URL for Task 1 | ✅ Live on Vercel (production, verified 17 Dec 2026) | https://nocturne-boards.vercel.app |
| 2 | GitHub repository link | ✅ Public repo | https://github.com/lilgnz/genai-prompt-engineering-assessment |
| 3 | README with architecture + setup | ✅ Done | [README.md](README.md) |
| 4 | Prompt history with major AI prompts + debugging steps | ✅ Done | [PROMPT_HISTORY.md](PROMPT_HISTORY.md) |
| 5 | Exported n8n workflow JSON | ✅ Done (placeholder keys, sticky-note setup inside) | [n8n/weather-ai-summary.workflow.json](n8n/weather-ai-summary.workflow.json) |
| 6 | Google Sheet link with stored weather records | ✅ Done — verified row stored | [Weather AI Summary sheet](https://docs.google.com/spreadsheets/d/1PCRkFlviwaHtDCsz4XKWV5sle8KhjoZ_RJVWLhT28tM/edit?gid=0#gid=0) · Bengaluru, 28.24°C, humidity 35, overcast clouds, wind 2.06 m/s — Gemini summary stored in row 2 (2026-12-17T10:17:47Z). |
| 7 | Screenshots or short Loom/demo of workflow execution | ✅ App screenshots done; workflow executed successfully in n8n (published, every 30 minutes); Loom optional | [docs/screenshots/login.png](docs/screenshots/login.png) · [docs/screenshots/board.png](docs/screenshots/board.png) · _paste Loom link_ |

## Demo login (Task 1)
`demo@nocturne.app` / `nocturne123` — or click “Open the demo board”.

## What only the candidate can provide
1. OpenWeatherMap API key (free) and Gemini API key (Google AI Studio) — paste into n8n nodes / Vercel env vars, never into GitHub.
2. Google account access to create the Sheet and connect it in n8n.
3. n8n account (cloud or self-hosted) to import and activate the workflow.
4. Submission destination and deadline confirmation.
5. A 60-second Loom recording of the workflow executing.

## Verification performed
- `node --check` on all JS files; `npm test` — 4/4 passing.
- Local server: `GET /` 200, `GET /api/health` 200 JSON, `GET /api/weather` 501 with setup guidance (keys unset, by design).
- n8n JSON parses; node chain Schedule → OpenWeatherMap → Extract → Gemini → Shape row → Sheets.
- `node scripts/weather-summary.mjs --demo` appends a clearly-labelled fixture row with the exact sheet columns.
