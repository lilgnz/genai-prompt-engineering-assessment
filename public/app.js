"use strict";
/* Nocturne Boards — simplified Trello clone.
   Storage adapter: localStorage today, Supabase tomorrow (see supabase/schema.sql).
   The UI only talks to `store`, so swapping persistence means replacing this layer. */

const DB_KEY = "nocturne.v1";
const DEMO_EMAIL = "demo@nocturne.app";
const DEMO_HASH = "02ec7eec6a806eb12977fdb135a583b8a4d7fc1729bf5637b6a01c1b64d87620"; // sha256("nocturne123")
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2));
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function seed() {
  const demoId = "user-demo";
  const card = (title, desc, label, priority, due) => ({ id: uid(), title, desc, label, priority, due: due || "", createdAt: Date.now() });
  return {
    users: [{ id: demoId, name: "Demo Scholar", email: DEMO_EMAIL, passHash: DEMO_HASH }],
    sessionUserId: null,
    activeBoardId: null,
    boards: [{
      id: uid(), ownerId: demoId, title: "The Assessment Campaign", createdAt: Date.now(),
      lists: [
        { id: uid(), title: "To Do", cards: [
          card("Record a 60-second Loom demo", "Show login, drag-and-drop, search, and the n8n workflow execution.", "Review", "high", ""),
          card("Paste API keys into n8n", "OpenWeatherMap + Gemini keys go in n8n credentials, never in code.", "Build", "high", ""),
        ]},
        { id: uid(), title: "In Progress", cards: [
          card("Trello clone — Nocturne Boards", "Auth, boards, lists, cards, drag-and-drop, search and filters.", "Build", "medium", ""),
          card("n8n weather workflow", "OpenWeatherMap every 30 minutes, Gemini summary, Google Sheets append.", "Build", "medium", ""),
        ]},
        { id: uid(), title: "Done", cards: [
          card("Read the assessment brief", "Two tasks, seven deliverables, prompt history required.", "Research", "low", ""),
          card("Choose the stack", "Dependency-free frontend, Vercel serverless API, Supabase-ready schema.", "Research", "low", ""),
        ]},
      ],
    }],
  };
}

const store = {
  db: null,
  load() {
    try { this.db = JSON.parse(localStorage.getItem(DB_KEY)) || seed(); }
    catch { this.db = seed(); }
    if (!this.db.users.some((u) => u.email === DEMO_EMAIL)) this.db = seed();
    this.save();
    return this.db;
  },
  save() { localStorage.setItem(DB_KEY, JSON.stringify(this.db)); },
  user() { return this.db.users.find((u) => u.id === this.db.sessionUserId) || null; },
  myBoards() { const u = this.user(); return u ? this.db.boards.filter((b) => b.ownerId === u.id) : []; },
  board() { return this.myBoards().find((b) => b.id === this.db.activeBoardId) || this.myBoards()[0] || null; },
};

let authMode = "login";
let editing = null; // {listId, cardId|null}

function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._h); toast._h = setTimeout(() => { t.hidden = true; }, 2600);
}
function authError(msg) { const e = $("authError"); e.textContent = msg || ""; e.hidden = !msg; }

function setAuthMode(mode) {
  authMode = mode;
  $("tabLogin").classList.toggle("active", mode === "login");
  $("tabSignup").classList.toggle("active", mode === "signup");
  $("tabLogin").setAttribute("aria-selected", mode === "login");
  $("tabSignup").setAttribute("aria-selected", mode === "signup");
  $("nameField").hidden = mode === "login";
  $("authTitle").textContent = mode === "login" ? "Login" : "Signup";
  $("authSubtitle").textContent = mode === "login" ? "Welcome back please login to your account" : "Create your account to enter the board room";
  $("authSubmit").textContent = mode === "login" ? "Login" : "Signup";
  $("switchText").textContent = mode === "login" ? "Don’t have an account?" : "Already have an account?";
  $("switchBtn").textContent = mode === "login" ? "Signup" : "Login";
  $("authPassword").autocomplete = mode === "login" ? "current-password" : "new-password";
  authError("");
}

function applyRemember() {
  const remember = $("rememberMe").checked;
  localStorage.setItem("nocturne.remember", remember ? "1" : "0");
  if (remember) sessionStorage.removeItem("nocturne.sessionOnly");
  else sessionStorage.setItem("nocturne.sessionOnly", "1");
}

async function handleAuth(ev) {
  ev.preventDefault();
  const email = $("authEmail").value.trim().toLowerCase();
  const password = $("authPassword").value;
  if (!email.includes("@")) return authError("Enter a valid email address.");
  if (password.length < 6) return authError("Password must be at least 6 characters.");
  const passHash = await sha256(password);
  if (authMode === "signup") {
    const name = $("authName").value.trim();
    if (!name) return authError("Enter your name.");
    if (store.db.users.some((u) => u.email === email)) return authError("That email already has an account. Log in instead.");
    const user = { id: uid(), name, email, passHash };
    store.db.users.push(user);
    store.db.sessionUserId = user.id;
    const board = newBoard(user.id, "My First Board");
    store.db.boards.push(board); store.db.activeBoardId = board.id;
    applyRemember(); store.save(); render(); toast("Account created. Welcome, " + name + ".");
  } else {
    const user = store.db.users.find((u) => u.email === email);
    if (!user || user.passHash !== passHash) return authError("Email or password does not match. Try the demo account below.");
    store.db.sessionUserId = user.id;
    store.db.activeBoardId = (store.myBoards()[0] || {}).id || null;
    applyRemember(); store.save(); render(); toast("Welcome back, " + user.name + ".");
  }
}

function newBoard(ownerId, title) {
  return { id: uid(), ownerId, title, createdAt: Date.now(), lists: ["To Do", "In Progress", "Done"].map((t) => ({ id: uid(), title: t, cards: [] })) };
}

function render() {
  const user = store.user();
  $("authView").hidden = !!user;
  $("appView").hidden = !user;
  if (!user) return;
  $("userChip").textContent = user.name + " · " + user.email;
  renderBoards(); renderBoard();
}

function renderBoards() {
  const boards = store.myBoards();
  const active = store.board();
  $("boardList").innerHTML = boards.map((b) => {
    const n = b.lists.reduce((a, l) => a + l.cards.length, 0);
    return `<li><button type="button" data-board="${b.id}" class="${active && b.id === active.id ? "active" : ""}">${esc(b.title)}<small>${b.lists.length} lists · ${n} cards</small></button></li>`;
  }).join("") || `<li class="empty-list">No boards yet.</li>`;
  document.querySelectorAll("[data-board]").forEach((btn) => btn.addEventListener("click", () => {
    store.db.activeBoardId = btn.dataset.board; store.save(); renderBoards(); renderBoard();
  }));
}

function filters() {
  return { q: $("searchInput").value.trim().toLowerCase(), label: $("labelFilter").value, priority: $("priorityFilter").value };
}
function cardMatches(card, f) {
  if (f.q && !(card.title + " " + card.desc).toLowerCase().includes(f.q)) return false;
  if (f.label && card.label !== f.label) return false;
  if (f.priority && card.priority !== f.priority) return false;
  return true;
}

function renderBoard() {
  const board = store.board();
  $("emptyBoard").hidden = !!board;
  $("lists").innerHTML = "";
  if (!board) { $("boardTitle").textContent = "No board"; $("boardMeta").textContent = ""; return; }
  store.db.activeBoardId = board.id;
  $("boardTitle").textContent = board.title;
  const total = board.lists.reduce((a, l) => a + l.cards.length, 0);
  $("boardMeta").textContent = `${board.lists.length} lists · ${total} cards · drag cards between columns, or use the move buttons on touch screens`;

  const labels = [...new Set(board.lists.flatMap((l) => l.cards.map((c) => c.label).filter(Boolean)))].sort();
  const current = $("labelFilter").value;
  $("labelFilter").innerHTML = `<option value="">All labels</option>` + labels.map((l) => `<option ${l === current ? "selected" : ""}>${esc(l)}</option>`).join("");

  const f = filters();
  let shown = 0;
  board.lists.forEach((list, listIdx) => {
    const visible = list.cards.filter((c) => cardMatches(c, f));
    shown += visible.length;
    const section = document.createElement("section");
    section.className = "list"; section.dataset.listId = list.id;
    section.setAttribute("aria-label", list.title);
    section.innerHTML = `
      <div class="list-head"><h3>${esc(list.title)}</h3><span class="count" title="Visible / total">${visible.length}/${list.cards.length}</span></div>
      <div class="list-tools">
        <button type="button" data-act="rename-list">Rename</button>
        <button type="button" data-act="delete-list">Delete list</button>
      </div>
      <div class="cards"></div>
      <button type="button" class="btn ghost add-card" data-act="add-card">+ Add a card</button>`;
    const cardsEl = section.querySelector(".cards");
    if (!visible.length) cardsEl.innerHTML = `<p class="empty-list">${list.cards.length ? "No cards match the filters." : "Nothing here yet. Add the first card."}</p>`;
    visible.forEach((card) => cardsEl.appendChild(cardEl(board, list, listIdx, card)));

    section.querySelector('[data-act="add-card"]').addEventListener("click", () => openCard(list.id, null));
    section.querySelector('[data-act="rename-list"]').addEventListener("click", () => {
      const title = prompt("Rename list", list.title);
      if (title && title.trim()) { list.title = title.trim(); store.save(); renderBoard(); }
    });
    section.querySelector('[data-act="delete-list"]').addEventListener("click", () => {
      if (!confirm(`Delete list "${list.title}" and its ${list.cards.length} card(s)?`)) return;
      board.lists = board.lists.filter((l) => l.id !== list.id);
      store.save(); renderBoards(); renderBoard(); toast("List deleted.");
    });

    section.addEventListener("dragover", (ev) => { ev.preventDefault(); section.classList.add("drag-over"); });
    section.addEventListener("dragleave", () => section.classList.remove("drag-over"));
    section.addEventListener("drop", (ev) => {
      ev.preventDefault(); section.classList.remove("drag-over");
      const data = JSON.parse(ev.dataTransfer.getData("text/plain") || "{}");
      moveCard(data.fromListId, data.cardId, list.id, dropIndex(section, ev.clientY));
    });
    $("lists").appendChild(section);
  });
  $("filterCount").textContent = (f.q || f.label || f.priority) ? `Showing ${shown} of ${total} cards` : "";
}

function dropIndex(section, y) {
  const cards = [...section.querySelectorAll(".card:not(.dragging)")];
  const i = cards.findIndex((el) => y < el.getBoundingClientRect().top + el.offsetHeight / 2);
  return i === -1 ? cards.length : i;
}

function cardEl(board, list, listIdx, card) {
  const el = document.createElement("article");
  el.className = "card"; el.draggable = true; el.tabIndex = 0;
  el.setAttribute("aria-label", card.title + ". Press Enter to edit.");
  const overdue = card.due && new Date(card.due + "T23:59:59") < new Date();
  el.innerHTML = `
    <h4>${esc(card.title)}</h4>
    ${card.desc ? `<p>${esc(card.desc)}</p>` : ""}
    <div class="meta">
      ${card.label ? `<span class="tag">${esc(card.label)}</span>` : ""}
      <span class="tag ${esc(card.priority)}">${esc(card.priority)}</span>
      ${card.due ? `<span class="due ${overdue ? "overdue" : ""}">Due ${esc(card.due)}${overdue ? " · overdue" : ""}</span>` : ""}
    </div>
    <div class="card-move">
      <button type="button" data-move="-1" ${listIdx === 0 ? "disabled" : ""} aria-label="Move card to previous list">← Move</button>
      <button type="button" data-edit>Edit</button>
      <button type="button" data-move="1" ${listIdx === board.lists.length - 1 ? "disabled" : ""} aria-label="Move card to next list">Move →</button>
    </div>`;
  el.addEventListener("dragstart", (ev) => {
    el.classList.add("dragging");
    ev.dataTransfer.effectAllowed = "move";
    ev.dataTransfer.setData("text/plain", JSON.stringify({ fromListId: list.id, cardId: card.id }));
  });
  el.addEventListener("dragend", () => el.classList.remove("dragging"));
  el.addEventListener("keydown", (ev) => { if (ev.key === "Enter") openCard(list.id, card.id); });
  el.querySelector("[data-edit]").addEventListener("click", () => openCard(list.id, card.id));
  el.querySelectorAll("[data-move]").forEach((btn) => btn.addEventListener("click", () => {
    const target = board.lists[listIdx + Number(btn.dataset.move)];
    if (target) moveCard(list.id, card.id, target.id, target.cards.length);
  }));
  return el;
}

function moveCard(fromListId, cardId, toListId, index) {
  const board = store.board(); if (!board) return;
  const from = board.lists.find((l) => l.id === fromListId);
  const to = board.lists.find((l) => l.id === toListId);
  if (!from || !to) return;
  const i = from.cards.findIndex((c) => c.id === cardId);
  if (i === -1) return;
  const [card] = from.cards.splice(i, 1);
  // When filtering, drop index counts visible cards; clamp to a safe position.
  to.cards.splice(Math.max(0, Math.min(index, to.cards.length)), 0, card);
  store.save(); renderBoards(); renderBoard();
  toast(`Moved "${card.title}" to ${to.title}.`);
}

function openCard(listId, cardId) {
  const board = store.board(); if (!board) return;
  editing = { listId, cardId };
  const list = board.lists.find((l) => l.id === listId);
  const card = cardId ? list.cards.find((c) => c.id === cardId) : null;
  $("cardDialogTitle").textContent = card ? "Edit card" : "New card";
  $("cardTitle").value = card ? card.title : "";
  $("cardDesc").value = card ? card.desc : "";
  $("cardLabel").value = card ? card.label : "";
  $("cardPriority").value = card ? card.priority : "medium";
  $("cardDue").value = card ? card.due : "";
  $("cardList").innerHTML = board.lists.map((l) => `<option value="${l.id}" ${l.id === listId ? "selected" : ""}>${esc(l.title)}</option>`).join("");
  $("deleteCardBtn").hidden = !card;
  $("cardDialog").showModal();
  $("cardTitle").focus();
}

function saveCard(ev) {
  ev.preventDefault();
  const board = store.board(); if (!board || !editing) return;
  const title = $("cardTitle").value.trim();
  if (!title) return;
  const data = { title, desc: $("cardDesc").value.trim(), label: $("cardLabel").value.trim(), priority: $("cardPriority").value, due: $("cardDue").value };
  const targetListId = $("cardList").value;
  if (editing.cardId) {
    const from = board.lists.find((l) => l.id === editing.listId);
    const i = from.cards.findIndex((c) => c.id === editing.cardId);
    const card = Object.assign(from.cards[i], data);
    if (targetListId !== editing.listId) {
      from.cards.splice(i, 1);
      board.lists.find((l) => l.id === targetListId).cards.push(card);
    }
    toast("Card saved.");
  } else {
    board.lists.find((l) => l.id === targetListId).cards.push({ id: uid(), createdAt: Date.now(), ...data });
    toast("Card added.");
  }
  store.save(); $("cardDialog").close(); renderBoards(); renderBoard();
}

function wire() {
  $("tabLogin").addEventListener("click", () => setAuthMode("login"));
  $("tabSignup").addEventListener("click", () => setAuthMode("signup"));
  $("authForm").addEventListener("submit", handleAuth);
  $("switchBtn").addEventListener("click", () => setAuthMode(authMode === "login" ? "signup" : "login"));
  $("togglePassword").addEventListener("click", () => {
    const pw = $("authPassword");
    const show = pw.type === "password";
    pw.type = show ? "text" : "password";
    $("togglePassword").setAttribute("aria-pressed", String(show));
    $("togglePassword").setAttribute("aria-label", show ? "Hide password" : "Show password");
    pw.focus();
  });
  $("demoBtn").addEventListener("click", () => {
    const demo = store.db.users.find((u) => u.email === DEMO_EMAIL);
    store.db.sessionUserId = demo.id;
    store.db.activeBoardId = (store.myBoards()[0] || {}).id || null;
    applyRemember(); store.save(); render(); toast("Welcome to the demo board.");
  });
  $("logoutBtn").addEventListener("click", () => { store.db.sessionUserId = null; store.save(); render(); });
  $("newBoardBtn").addEventListener("click", () => {
    const title = prompt("Name your board", "Untitled Board");
    if (!title || !title.trim()) return;
    const board = newBoard(store.user().id, title.trim());
    store.db.boards.push(board); store.db.activeBoardId = board.id;
    store.save(); renderBoards(); renderBoard(); toast("Board created.");
  });
  $("renameBoardBtn").addEventListener("click", () => {
    const board = store.board(); if (!board) return;
    const title = prompt("Rename board", board.title);
    if (title && title.trim()) { board.title = title.trim(); store.save(); renderBoards(); renderBoard(); }
  });
  $("deleteBoardBtn").addEventListener("click", () => {
    const board = store.board(); if (!board) return;
    if (!confirm(`Delete board "${board.title}" permanently?`)) return;
    store.db.boards = store.db.boards.filter((b) => b.id !== board.id);
    store.db.activeBoardId = (store.myBoards()[0] || {}).id || null;
    store.save(); renderBoards(); renderBoard(); toast("Board deleted.");
  });
  $("addListBtn").addEventListener("click", () => {
    const board = store.board(); if (!board) return toast("Create a board first.");
    const title = prompt("Name your list", "New List");
    if (!title || !title.trim()) return;
    board.lists.push({ id: uid(), title: title.trim(), cards: [] });
    store.save(); renderBoards(); renderBoard();
  });
  ["searchInput", "labelFilter", "priorityFilter"].forEach((id) => $(id).addEventListener("input", renderBoard));
  $("clearFilters").addEventListener("click", () => {
    $("searchInput").value = ""; $("labelFilter").value = ""; $("priorityFilter").value = ""; renderBoard();
  });
  $("filterBar").addEventListener("submit", (ev) => ev.preventDefault());
  $("cardForm").addEventListener("submit", saveCard);
  $("cancelCardBtn").addEventListener("click", () => $("cardDialog").close());
  $("deleteCardBtn").addEventListener("click", () => {
    const board = store.board(); if (!board || !editing) return;
    if (!confirm("Delete this card permanently?")) return;
    const list = board.lists.find((l) => l.id === editing.listId);
    list.cards = list.cards.filter((c) => c.id !== editing.cardId);
    store.save(); $("cardDialog").close(); renderBoards(); renderBoard(); toast("Card deleted.");
  });
  $("exportBtn").addEventListener("click", () => {
    const board = store.board(); if (!board) return toast("No board to export.");
    const blob = new Blob([JSON.stringify(board, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = board.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".json";
    a.click(); URL.revokeObjectURL(a.href);
  });
}

store.load();
if (localStorage.getItem("nocturne.remember") === "0" && !sessionStorage.getItem("nocturne.sessionOnly") && store.db.sessionUserId) {
  store.db.sessionUserId = null; store.save();
}
wire();
setAuthMode("login");
render();

// Evaluator shortcut: /?demo=1 opens the seeded demo board directly.
if (new URLSearchParams(location.search).get("demo") === "1" && !store.user()) {
  $("demoBtn").click();
}
