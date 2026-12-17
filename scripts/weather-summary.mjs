// Runnable equivalent of the n8n workflow (Task 2), for demo without an n8n account.
// Real run:  OPENWEATHER_API_KEY=... GEMINI_API_KEY=... node scripts/weather-summary.mjs [City]
// Demo run:  node scripts/weather-summary.mjs --demo     (fixture data, clearly labelled)
// Appends the row to weather-records.csv and prints it as JSON.
import { appendFile, access } from "node:fs/promises";

const demo = process.argv.includes("--demo");
const city = process.argv.find((a) => !a.startsWith("-") && !a.endsWith(".mjs") && a !== process.argv[0]) || "Bengaluru";
const CSV = new URL("../weather-records.csv", import.meta.url);
const HEADERS = ["timestamp", "city", "temperature_c", "humidity", "condition", "wind_speed", "ai_summary"];
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

async function realRecord() {
  const weatherKey = process.env.OPENWEATHER_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!weatherKey || !geminiKey) {
    console.error("Missing OPENWEATHER_API_KEY and/or GEMINI_API_KEY. Set them as environment variables (never commit keys), or run with --demo.");
    process.exit(1);
  }
  const wRes = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${weatherKey}`);
  if (!wRes.ok) throw new Error(`OpenWeatherMap failed: HTTP ${wRes.status}`);
  const w = await wRes.json();
  const record = {
    timestamp: new Date().toISOString(), city: w.name, temperature_c: w.main.temp,
    humidity: w.main.humidity, condition: w.weather[0].description, wind_speed: w.wind.speed,
  };
  const prompt = `You are a concise weather reporter. In 2 short sentences, summarise this weather for a general reader, mention comfort and one practical tip (clothing, travel, or hydration). Data: ${JSON.stringify(record)}`;
  const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });
  if (!gRes.ok) throw new Error(`Gemini failed: HTTP ${gRes.status}`);
  const g = await gRes.json();
  record.ai_summary = g.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
  return record;
}

function demoRecord() {
  return {
    timestamp: new Date().toISOString(), city: "Bengaluru (DEMO FIXTURE — not live data)",
    temperature_c: 27.4, humidity: 58, condition: "scattered clouds", wind_speed: 3.6,
    ai_summary: "DEMO: A mild Bengaluru afternoon with scattered clouds and a light breeze. Carry a light layer for the evening and stay hydrated.",
  };
}

const record = demo ? demoRecord() : await realRecord();
try { await access(CSV); } catch { await appendFile(CSV, HEADERS.join(",") + "\n"); }
await appendFile(CSV, HEADERS.map((h) => csvCell(record[h])).join(",") + "\n");
console.log(JSON.stringify(record, null, 2));
console.log(`Appended to weather-records.csv${demo ? " (demo fixture row)" : ""}. In n8n, this same row is appended to Google Sheets.`);
