# Submission checklist — GenAI Prompt Engineering Intern (Revised Assessment)

Candidate: **B Gnanesh Yadav** · GitHub: [@lilgnz](https://github.com/lilgnz) · Date: 17 Dec 2026

| # | Deliverable (from brief) | Status | Link / location |
|---|---|---|---|
| 1 | Live deployed URL for Task 1 | ⏳ Deploy-ready; Vercel connector hit a team-scope re-auth block (403, scope `lilgnzs-projects`) — deploy via Vercel import/Drop, then paste URL here | _paste live URL_ |
| 2 | GitHub repository link | ⏳ Repo built and committed locally; push pending | _paste repo URL_ |
| 3 | README with architecture + setup | ✅ Done | [README.md](README.md) |
| 4 | Prompt history with major AI prompts + debugging steps | ✅ Done | [PROMPT_HISTORY.md](PROMPT_HISTORY.md) |
| 5 | Exported n8n workflow JSON | ✅ Done (placeholder keys, sticky-note setup inside) | [n8n/weather-ai-summary.workflow.json](n8n/weather-ai-summary.workflow.json) |
| 6 | Google Sheet link with stored weather records | ⏳ Needs candidate's Google account + API keys; template ready | _paste sheet link_ · template: [docs/google-sheet-template.csv](docs/google-sheet-template.csv) |
| 7 | Screenshots or short Loom/demo of workflow execution | ✅ App screenshots done; ⏳ workflow Loom after n8n test run | [docs/screenshots/login.png](docs/screenshots/login.png) · [docs/screenshots/board.png](docs/screenshots/board.png) · _paste Loom link_ |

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
