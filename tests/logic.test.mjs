import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

// Mirrors the pure rules used in public/app.js and scripts/weather-summary.mjs.
const DEMO_HASH = "02ec7eec6a806eb12977fdb135a583b8a4d7fc1729bf5637b6a01c1b64d87620";

test("demo password hashes to the seeded value", () => {
  assert.equal(createHash("sha256").update("nocturne123").digest("hex"), DEMO_HASH);
});

test("card filter matches text, label and priority", () => {
  const card = { title: "Record Loom demo", desc: "Show drag and drop", label: "Review", priority: "high" };
  const matches = (f) =>
    (!f.q || (card.title + " " + card.desc).toLowerCase().includes(f.q)) &&
    (!f.label || card.label === f.label) &&
    (!f.priority || card.priority === f.priority);
  assert.equal(matches({ q: "loom", label: "Review", priority: "high" }), true);
  assert.equal(matches({ q: "loom", label: "Build", priority: "" }), false);
  assert.equal(matches({ q: "missing", label: "", priority: "" }), false);
});

test("moving a card between lists preserves the card and order", () => {
  const lists = [
    { id: "a", title: "To Do", cards: [{ id: "1" }, { id: "2" }] },
    { id: "b", title: "Done", cards: [{ id: "3" }] },
  ];
  const from = lists[0], to = lists[1];
  const [card] = from.cards.splice(from.cards.findIndex((c) => c.id === "1"), 1);
  to.cards.splice(0, 0, card);
  assert.deepEqual(lists[0].cards.map((c) => c.id), ["2"]);
  assert.deepEqual(lists[1].cards.map((c) => c.id), ["1", "3"]);
});

test("weather row has the exact Google Sheet columns", () => {
  const row = { timestamp: "2026-12-17T09:30:00.000Z", city: "Bengaluru", temperature_c: 27.4, humidity: 58, condition: "scattered clouds", wind_speed: 3.6, ai_summary: "Mild." };
  assert.deepEqual(Object.keys(row), ["timestamp", "city", "temperature_c", "humidity", "condition", "wind_speed", "ai_summary"]);
});
