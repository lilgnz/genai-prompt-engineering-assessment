// Server-side weather proxy for Task 2. Keys stay on the server (Vercel env vars),
// never in client code. Returns 501 with setup guidance until keys are configured.
module.exports = async (req, res) => {
  const city = (req.query && req.query.city) || "Bengaluru";
  const weatherKey = process.env.OPENWEATHER_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!weatherKey || !geminiKey) {
    return res.status(501).json({
      ok: false,
      error: "Weather API not configured",
      detail: "Set OPENWEATHER_API_KEY and GEMINI_API_KEY in Vercel project environment variables, then redeploy.",
      missing: [!weatherKey && "OPENWEATHER_API_KEY", !geminiKey && "GEMINI_API_KEY"].filter(Boolean),
    });
  }
  try {
    const wRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${weatherKey}`
    );
    if (!wRes.ok) return res.status(502).json({ ok: false, error: "OpenWeatherMap request failed", status: wRes.status });
    const w = await wRes.json();
    const record = {
      timestamp: new Date().toISOString(),
      city: w.name,
      temperature_c: w.main.temp,
      humidity: w.main.humidity,
      condition: w.weather[0].description,
      wind_speed: w.wind.speed,
    };
    const prompt =
      `You are a concise weather reporter. In 2 short sentences, summarise this weather for a general reader, ` +
      `mention comfort and one practical tip (clothing, travel, or hydration). Data: ${JSON.stringify(record)}`;
    const gRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
      { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) }
    );
    if (!gRes.ok) return res.status(502).json({ ok: false, error: "Gemini request failed", status: gRes.status, record });
    const g = await gRes.json();
    record.ai_summary = g.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
    return res.status(200).json({ ok: true, record });
  } catch (err) {
    return res.status(500).json({ ok: false, error: String(err && err.message || err) });
  }
};
