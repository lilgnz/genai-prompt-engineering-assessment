# Task 2 — n8n Weather AI Summary

Workflow: **Schedule (every 30 min) → OpenWeatherMap → extract fields → Gemini summary → shape row → Google Sheets append.**

## Import (5 minutes)
1. Open n8n (cloud or self-hosted) → **Workflows → Import from File** → select `weather-ai-summary.workflow.json`.
2. Read the sticky note at the top of the canvas — it repeats these steps in place.
3. **OpenWeatherMap node:** replace `YOUR_OPENWEATHER_API_KEY` with a free key from openweathermap.org (API keys page). Change `q` from `Bengaluru` to any city if you like.
4. **Gemini node:** replace `YOUR_GEMINI_API_KEY` with a key from Google AI Studio (aistudio.google.com → Get API key).
5. **Google Sheets:** create a sheet, import `../docs/google-sheet-template.csv` as row 1 headers, then in the last node connect your Google account and select that spreadsheet and sheet.
6. Click **Execute workflow** once. A new row should appear in the sheet: `timestamp, city, temperature_c, humidity, condition, wind_speed, ai_summary`.
7. Toggle the workflow **Active**. It now runs automatically every 30 minutes.
8. Screenshot the execution (node outputs + sheet row) or record a short Loom — that is the assessment evidence.

## Security
Keys typed into node parameters live inside your n8n instance only. Never commit a workflow export containing real keys to GitHub — this repo's export contains placeholders only. For production, store keys as n8n credentials / environment variables instead.

## No n8n account yet? Run the equivalent script
```bash
OPENWEATHER_API_KEY=... GEMINI_API_KEY=... node scripts/weather-summary.mjs Bengaluru
node scripts/weather-summary.mjs --demo   # fixture data, clearly labelled, no keys needed
```
It performs the same fetch → extract → summarise steps and appends the identical row shape to `weather-records.csv`.
