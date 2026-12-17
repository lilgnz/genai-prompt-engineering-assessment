# Prompt History — how this was actually built with AI

This assessment evaluates prompt engineering and AI-assisted problem solving, so this file records the real prompts, the reasoning they triggered, and the real debugging steps. Nothing here is invented after the fact.

## 1. The original ask (candidate, 17 Dec 2026, with photos of the brief)
> “build this everything documented and pull push it to my kid hub [GitHub]. Make this everything is if anything required. Let me know, but what do I need to give it to you with the prompt like any assets or I will make you run through everything.”
>
> Follow-up: “if I complete this assignments, I'm gonna definitely buy a premium from you so use the resources at maximum level. Make it niche. Make it my type of thing.”
>
> Follow-up: do it right now, within about 20 minutes, as fast as possible with precision.

**Prompt-engineering move:** a rambling ask was converted into a precise brief before any code — requirements extracted from the photos, deliverables listed, design direction named, constraints stated (no paid services, no API keys yet, never fake a link/record/deployment), and a build order set (app → deploy → workflow → docs). Vague urgency became a sequenced plan.

## 2. The structured build prompt (the core prompt)
Key excerpts of the brief given to the AI builder:

> “Task 1: Simplified full-stack Trello clone. Auth login/signup; create/edit/delete boards; create task cards inside lists; drag-and-drop cards between columns; search and filter cards; responsive mobile+desktop; persistent storage using Supabase/Firebase/PostgreSQL/MongoDB.”
>
> “Task 2: n8n workflow: fetch current weather from OpenWeatherMap; extract temperature, humidity, condition, wind speed, city; use OpenAI or Gemini for a short AI weather summary; store records in Google Sheets; run automatically every 30 minutes.”
>
> “Dependency-free frontend + Vercel serverless API… keys server-side only… localStorage data layer with a clean storage adapter interface, per-user isolation, seeded demo account… Include supabase/schema.sql with RLS… Be honest in README: live demo persists in browser storage; Supabase schema/adapter path included.”
>
> “Do NOT fake a Google Sheet link, live weather records, Supabase project, or deployment — report exactly what is real vs placeholder.”

**Why it worked:** it specified the stack, the honesty constraints, the demo-account requirement (evaluator sees value in 10 seconds), and the exact file layout — so the output was reviewable, not a black box.

## 3. The design prompt
> “Make it niche and his type, but still evaluator-professional and usable: dark academia / goth-intellectual, near-black ink, parchment/ivory text, oxblood + muted gold accents, serif display type, sharp borders, subtle ruled-paper texture, motto ‘Few ruled by none’ as a quiet tagline. Brand it ‘NOCTURNE BOARDS’. No AI slop, no purple gradients, no emoji UI icons. Excellent empty states, focus states, keyboard accessibility.”

**Result:** a named design system (CSS variables `--ink`, `--parchment`, `--oxblood`, `--gold`) instead of default template styling.

## 4. The Gemini summary prompt (inside the product)
> “You are a concise weather reporter. In 2 short sentences, summarise this weather for a general reader, mention comfort and one practical tip (clothing, travel, or hydration). Data: {weather JSON}”

Role + length constraint + audience + required content + structured data. The same prompt is used in the n8n node, the Node script, and the serverless API so behaviour is consistent everywhere.

## 5. Debugging log (real steps, in order)
1. **Demo password hash** — the seeded demo account needs a precomputed SHA-256 of `nocturne123`. Computed with `sha256sum`, then locked in with a unit test so it can never drift from the documented password.
2. **Test runner path** — `node --test tests/` failed with `MODULE_NOT_FOUND` (Node 24 treats the bare directory differently than expected). Fix: point the script at the file, `node --test tests/logic.test.mjs`. Result: 4/4 tests pass.
3. **Local verification before deploy** — started the zero-dependency server and curled the routes: `GET /` → 200, `GET /api/health` → 200 JSON, `GET /api/weather` → 501 with setup guidance (correct behaviour with no keys configured — a clear error beats a crash or a fake response).
4. **Vercel deploy blocked** — `create_deployment` returned `403 forbidden: Trying to access resource under scope "lilgnzs-projects". You must re-authenticate to this scope`. The connector's team list was empty, so there was no alternate scope to deploy under. Decision: do not claim a live URL; ship deploy-ready files, record the exact blocker in SUBMISSION.md, and deploy via Vercel import/Drop with the candidate's signed-in account.
5. **Drag-and-drop while filters are active** — the drop index counts visible cards, which can differ from stored positions. Mitigated by clamping the insert index to the list bounds; move buttons and the card editor's “Move to list” remain exact. Noted as a known edge case rather than hidden.
6. **n8n export validity** — generated the workflow JSON programmatically and parsed it back to prove validity; placeholders (`YOUR_OPENWEATHER_API_KEY`, `YOUR_GEMINI_API_KEY`, `YOUR_GOOGLE_SHEET_ID`) are deliberately obvious so nobody mistakes them for real credentials.
7. **Weather script demo mode** — `--demo` writes a fixture row explicitly labelled “DEMO FIXTURE — not live data”, so execution can be demonstrated without pretending fixture data is real weather.

8. **Screenshot QA caught a real UI bug** — headless-Chromium screenshots showed the sign-up “Full name” field visible on the login tab: `label{display:block}` was overriding the `hidden` attribute. Fix: `[hidden]{display:none!important}`. The same pass made demo login synchronous (seeded account, no async hash wait) and added a `?demo=1` evaluator shortcut. Screenshots re-captured and visually verified after the fix.

## 6. What AI did vs what the candidate must do
AI built and verified: the app, API stubs, workflow JSON, script, schema, tests, and documentation. Only the candidate can: supply API keys, connect his Google/n8n accounts, create the Sheet, record the Loom, and submit. That boundary is stated in SUBMISSION.md instead of being papered over.
