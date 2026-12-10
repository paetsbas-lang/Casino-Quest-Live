const $ = (sel) => document.querySelector(sel);

const Stats = (() => {
  const KEY = "cql-stats";

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || { rounds: 0, biggest: 0, streak: 0, best: 0 };
    } catch {
      return { rounds: 0, biggest: 0, streak: 0, best: 0 };
    }
  }

  let stats = load();

  function save() {
    localStorage.setItem(KEY, JSON.stringify(stats));
    render();
  }

  function render() {
    const ids = { rounds: "#stat-rounds", biggest: "#stat-biggest", streak: "#stat-streak", best: "#stat-best" };
    for (const [key, id] of Object.entries(ids)) {
      const el = $(id);
      if (el) el.textContent = stats[key];
    }
  }

  function record(net, game) {
    stats.rounds += 1;
    stats.games = stats.games || {};
    if (game) stats.games[game] = 1;
    if (net > stats.biggest) stats.biggest = net;
    if (net > 0) {
      stats.streak += 1;
      stats.best = Math.max(stats.best, stats.streak);
    } else if (net < 0) {
      stats.streak = 0;
    }
    save();
  }

  return { record, render, data: () => stats };
})();

function finishRound(net, game) {
  game = game || activeGame();
  Stats.record(net, game);
  Trophies.checkStats();
  /* Coloration du message du jeu actif : vert si gain, rouge si perte */
  const activeMsg = document.querySelector(".game.active .message");
  if (activeMsg) {
    activeMsg.classList.remove("good", "bad");
    if (net > 0) activeMsg.classList.add("good");
    else if (net < 0) activeMsg.classList.add("bad");
    setTimeout(() => activeMsg.classList.remove("good", "bad"), 3200);
  }
  if (net >= 500) {
    Sfx.bigWin();
    confetti(80);
  } else if (net > 0) Sfx.win();
  else if (net < 0) Sfx.lose();
  maybePrize();
}

/* ---------- Trophées ---------- */

const Trophies = (() => {
  const KEY = "cql-trophies";
  const DEFS = [
    { id: "first", emoji: "🎂", name: "Première partie", desc: "Jouer un premier coup" },
    { id: "streak5", emoji: "🔥", name: "En feu", desc: "5 victoires de suite" },
    { id: "big1000", emoji: "💰", name: "Gros gain", desc: "Gagner 1000 jetons d'un coup" },
    { id: "veteran", emoji: "🎖️", name: "Habitué", desc: "Jouer 100 coups" },
    { id: "explorer", emoji: "🗺️", name: "Tour du casino", desc: "Essayer 8 jeux différents" },
    { id: "jackpot", emoji: "🎰", name: "Jackpot", desc: "Gagner un jackpot à la machine à sous" },
    { id: "natural", emoji: "🃏", name: "Blackjack naturel", desc: "Un 21 dès la donne" },
    { id: "royal", emoji: "👑", name: "Main royale", desc: "Une quinte flush royale au poker" },
    { id: "first_try", emoji: "🎯", name: "Du premier coup", desc: "Trouver le nombre de Jemo au 1er essai" },
    { id: "memory_pro", emoji: "🧠", name: "Mémoire d'acier", desc: "Terminer un Memory entièrement" },
    { id: "jockey", emoji: "🏇", name: "Trotteur d'or", desc: "Gagner une course de chevaux" },
    { id: "loyal", emoji: "🎁", name: "Fidèle au casino", desc: "3 jours de bonus d'affilée" },
    { id: "rich", emoji: "🏦", name: "Fort comme un banquier", desc: "Posséder 5000 jetons" },
    { id: "scratch_jackpot", emoji: "🎟️", name: "Gratte-ciel", desc: "Trois 💎 au grattage (×50)" },
    { id: "flipper_jackpot", emoji: "🕹️", name: "Roi du flipper", desc: "Jackpot au flipper (9+ bumpers)" },
    { id: "paris_as", emoji: "🧾", name: "\u0152il du bookmaker", desc: "Gagner un pari sur l'As (\u00d711)" },
  ];

  let unlocked;
  try {
    unlocked = new Set(JSON.parse(localStorage.getItem(KEY) || "[]"));
  } catch {
    unlocked = new Set();
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify([...unlocked]));
  }

  function unlock(id) {
    if (unlocked.has(id) || !DEFS.some((d) => d.id === id)) return false;
    const def = DEFS.find((d) => d.id === id);
    unlocked.add(id);
    save();
    toast(`${def.emoji} Trophée débloqué : ${def.name} !`);
    Sfx.tada();
    Sfx.coin();
    confetti(40);
    Jemo.say("trophy", { name: def.name });
    render();
    return true;
  }

  function checkStats() {
    const s = Stats.data();
    if (s.rounds >= 1) unlock("first");
    if (s.best >= 5) unlock("streak5");
    if (s.biggest >= 1000) unlock("big1000");
    if (s.rounds >= 100) unlock("veteran");
    if (Object.keys(s.games || {}).length >= 8) unlock("explorer");
  }

  function render() {
    const panel = document.getElementById("trophies-panel");
    if (!panel) return;
    panel.innerHTML = DEFS.map((d) => {
      const got = unlocked.has(d.id);
      return `<span class="trophy ${got ? "won" : "locked"}" title="${d.desc}">${d.emoji} ${d.name}</span>`;
    }).join("");
  }

  return { unlock, checkStats, render, has: (id) => unlocked.has(id) };
})();

/* ---------- Petite boîte d'annonce (trophées, prix surprise) ---------- */

function toast(text) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add("show"), 30);
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 400);
  }, 4200);
}

/* ---------- Prix surprise : à certains moments, la maison gâte le joueur ---------- */

function maybePrize() {
  if (Stats.data().rounds < 4) return;
  const last = Number(localStorage.getItem("cql-last-prize") || 0);
  if (Date.now() - last < 5 * 60 * 1000) return;
  const lucky = document.body.classList.contains("has-lucky");
  if (Math.random() > (lucky ? 1 / 6 : 1 / 12)) return;
  localStorage.setItem("cql-last-prize", String(Date.now()));
  setTimeout(async () => {
    try {
      const data = await api("/api/prize");
      toast(`🎁 Prix surprise : +${data.amount} jetons !`);
      confetti(60);
      Sfx.coin();
      Sfx.bigWin();
      Jemo.say("prize", { amount: data.amount });
    } catch {
      /* jamais bruyant */
    }
  }, 1600);
}

/* ---------- Correcteur de bugs caché : journal silencieux, sans son ni écran ---------- */

const BugLog = (() => {
  const KEY = "cql-buglog";
  let resynced = false;
  function record(msg) {
    try {
      const log = JSON.parse(localStorage.getItem(KEY) || "[]");
      log.push({ t: new Date().toISOString(), msg: String(msg).slice(0, 300) });
      while (log.length > 20) log.shift();
      localStorage.setItem(KEY, JSON.stringify(log));
      if (log.length >= 3 && !resynced) {
        resynced = true;
        refreshBalance().catch(() => {});
      }
    } catch {
      /* silencieux, toujours */
    }
  }
  window.addEventListener("error", (e) => record(e.message));
  window.addEventListener("unhandledrejection", (e) => record(e.reason));
  return { record };
})();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* Confettis en emojis purs (aucune image ni librairie) */
function confetti(count = 60) {
  const emojis = ["🎉", "✨", "🎊", "💫", "🪙"];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti";
    piece.textContent = emojis[i % emojis.length];
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.animationDelay = Math.random() * 0.7 + "s";
    piece.style.fontSize = 14 + Math.random() * 18 + "px";
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 3200);
  }
}

let balance = 0;
let previousBalance = null;

const state = {
  blackjack: { bet: 0, phase: "idle" },
  baccarat: { bet: 0 },
  poker: { bet: 0, holds: new Set(), phase: "idle", hand: [] },
  roulette: { bet: 0, betType: null, value: null, variant: "eu", spinning: false },
  slots: { bet: 0, spinning: false },
  hilo: { bet: 0, phase: "idle" },
  devine: { bet: 0, phase: "idle", history: [] },
  des: { bet: 0, spinning: false },
  golf: { bet: 0 },
  plinko: { bet: 0 },
  yams: { bet: 0 },
  loto: { bet: 0 },
  flip: { bet: 0, spinning: false },
  chifoumi: { bet: 0 },
  memory: { bet: 0, revealed: [], seen: {}, pending: [] },
  chevaux: { bet: 0, horse: null, spinning: false },
  crash: { bet: 0, target: "x2", spinning: false },
  grattage: { bet: 0, spinning: false },
  roue: { bet: 0 },
  craps: { bet: 0 },
  mines: { bet: 0 },
  pflash: { bet: 0 },
  defi7: { bet: 0 },
  parimp: { bet: 0 },
  flipper: { bet: 0, power: "moyenne" },
  paris: { bet: 0, choice: null },
};

function authHeaders() {
  const headers = { "Content-Type": "application/json" };
  if (window.__casinoPin) {
    headers["Authorization"] = "Basic " + btoa("casino:" + window.__casinoPin);
  }
  return headers;
}

async function withPinRetry(requestFn) {
  let res = await requestFn();
  if (res.status === 401 && !window.__casinoPin) {
    const pin = prompt("Code PIN du casino :");
    if (pin !== null) {
      window.__casinoPin = pin;
      res = await requestFn();
    }
  }
  return res;
}

async function api(path, body) {
  const res = await withPinRetry(() =>
    fetch(path, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(body || {}),
    }),
  );
  if (res.status === 401) {
    throw new Error("Code PIN requis ou invalide.");
  }
  const data = await res.json();
  if (data.balance !== undefined) {
    previousBalance = balance;
    balance = data.balance;
    $("#balance").textContent = balance;
    if (data.diamonds !== undefined) renderVault(data);
    if (previousBalance > 0 && balance === 0) Jemo.say("broke");
    if (balance >= 5000) Trophies.unlock("rich");
  }
  if (!data.ok) {
    throw new Error(data.error || "Erreur inattendue");
  }
  return data;
}

function cardHTML(card, extraClass) {
  if (card[0] === "?") return '<div class="card back">?</div>';
  const red = card[1] === "♥" || card[1] === "♦" ? " red" : "";
  return `<div class="card${red}${extraClass ? " " + extraClass : ""}">${card[0]}${card[1]}</div>`;
}

function msg(id, text) {
  $(id).textContent = text;
}

/* Préfixes des affichages de mise : ne jamais les deviner, ils diffèrent (blackjack → bj, etc.) */
const BET_DISPLAY = {
  blackjack: "bj", baccarat: "bc", poker: "pk", roulette: "rl", slots: "sl", hilo: "hi",
  devine: "dv", des: "dd", golf: "gf", plinko: "pl", yams: "ym",
  loto: "lo", flip: "fl", chifoumi: "cf", memory: "mm", chevaux: "ch",
  crash: "cr", grattage: "gr", roue: "rw", craps: "cp", mines: "mn",
  pflash: "pf", defi7: "d7", parimp: "pi", flipper: "fp", paris: "pa",
};

function setBet(game, amount) {
  state[game].bet = amount;
  const display = $(`#${BET_DISPLAY[game]}-bet`);
  if (display) display.textContent = amount;
}

const GAME_BY_PREFIX = {
  bj: "blackjack", bc: "baccarat", pk: "poker", rl: "roulette", sl: "slots", hl: "hilo",
  dv: "devine", dd: "des", gf: "golf", pl: "plinko", ym: "yams",
  lo: "loto", fl: "flip", cf: "chifoumi", mm: "memory", ch: "chevaux",
  cr: "crash", gr: "grattage", rw: "roue", cp: "craps", mn: "mines",
  pf: "pflash", d7: "defi7", pi: "parimp", fp: "flipper", pa: "paris",
};

function setupChips() {
  document.querySelectorAll(".controls").forEach((controls) => {
    controls.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        controls.querySelectorAll(".chip").forEach((c) => c.classList.remove("selected"));
        chip.classList.add("selected");
        Sfx.chip();
        const prefix = chip.closest(".controls").id.split("-")[0];
        setBet(GAME_BY_PREFIX[prefix] || "roulette", Number(chip.dataset.chip));
      });
    });
  });
}

function renderProfile(data) {
  const el = $("#player-name");
  if (!el) return;
  window.__profile = { name: data.name || "", avatar: data.avatar || "" };
  el.textContent = `${data.avatar || ""} ${data.name || ""}`.trim();
  el.classList.toggle("hidden", !data.name);
}

function renderVault(data) {
  renderProfile(data);
  $("#coffre").textContent = `💎${data.diamonds} 🪙${data.pieces}`;
  $("#bn-diamonds").textContent = data.diamonds;
  $("#bn-pieces").textContent = data.pieces;
  $("#bn-jetons").textContent = data.balance;
  $("#vip-badge").classList.toggle("hidden", !(data.items || []).includes("badge_vip"));
  applyOwnedItems(data.items || []);
}

async function refreshBalance() {
  const res = await withPinRetry(() => fetch("/api/state", { headers: authHeaders() }));
  if (res.status === 401) return;
  const data = await res.json();
  balance = data.balance;
  $("#balance").textContent = balance;
  renderVault(data);
  renderShop(data);
  initProfile(data);
}

const AVATARS = ["🦊", "🐯", "🐼", "🦄", "🐸", "🐙", "🦁", "🐨"];

async function initProfile(data) {
  renderProfile(data);
  if (data.name || window.__profileAsked) return;
  window.__profileAsked = true;
  const name = prompt("Bienvenue au Casino Quest Live ! Quel est ton pseudo de joueur ? (annule pour passer)");
  if (name === null) return;
  try {
    const avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];
    const res = await api("/api/profile", { name, avatar });
    renderProfile(res);
    if (name.trim()) Jemo.say("profile_saved", { name: name.trim() });
  } catch {
    /* le profil peut attendre */
  }
}

/* ---------- Blackjack ---------- */

function renderBlackjack(data) {
  $("#bj-dealer").innerHTML = data.dealer.map((c) => cardHTML(c)).join("");
  $("#bj-player").innerHTML = data.player.map((c) => cardHTML(c)).join("");
  $("#bj-dealer-value").textContent = data.dealerValue;
  $("#bj-player-value").textContent = data.playerValue;
  const playing = data.phase === "player";
  $("#bj-deal").classList.toggle("hidden", playing);
  ["bj-hit", "bj-stand", "bj-double"].forEach((id) => $(`#${id}`).classList.toggle("hidden", !playing));
  if (data.phase === "done") {
    const results = {
      win: "Gagné ! 🎉",
      lose: "Perdu…",
      push: "Égalité, mise remboursée.",
      blackjack: "BLACKJACK ! Payé 3:2 🎉",
    };
    msg("#bj-message", `${results[data.result] || ""} +${data.return} jetons (rejoue quand tu veux)`);
    if (data.result === "blackjack") { Jemo.say("blackjack_win"); Trophies.unlock("natural"); }
    else if (data.result === "win") Jemo.say("blackjack_win_simple");
    else if (data.result === "push") Jemo.say("blackjack_push");
    else Jemo.say("blackjack_lose");
    finishRound(data.return - data.bet);
  }
}

async function bjDeal() {
  try {
    const data = await api("/api/blackjack/deal", { bet: state.blackjack.bet });
    renderBlackjack(data);
    if (data.phase === "player") {
      Sfx.card();
      msg("#bj-message", "Tirer ou rester ?");
    }
  } catch (e) {
    msg("#bj-message", e.message);
  }
}

async function bjAction(action) {
  try {
    const data = await api("/api/blackjack/action", { action });
    renderBlackjack(data);
    if (data.phase === "player") msg("#bj-message", "Tirer ou rester ?");
  } catch (e) {
    msg("#bj-message", e.message);
  }
}

/* ---------- Baccarat ---------- */

function renderBaccarat(data) {
  $("#bc-player").innerHTML = data.player.map((c) => cardHTML(c)).join("");
  $("#bc-banker").innerHTML = data.banker.map((c) => cardHTML(c)).join("");
  $("#bc-player-total").textContent = data.playerTotal;
  $("#bc-banker-total").textContent = data.bankerTotal;
  const names = { player: "Joueur", banker: "Banque", tie: "Égalité" };
  const betType = data.betType || "player";
  const won = betType === data.winner;
  const net = data.payout - state.baccarat.bet;
  if (won) {
    msg("#bc-message", T(`${names[data.winner]} gagne — bien parié : +${net} 🎩 🎉`));
  } else if (data.payout > 0) {
    msg("#bc-message", T(`${names[data.winner]} gagne — mise remboursée.`));
  } else {
    msg("#bc-message", T(`${names[data.winner]} gagne — perdu cette fois…`));
  }
  if (won) {
    Jemo.say("baccarat_win");
    confetti(net >= state.baccarat.bet * 3 ? 60 : 30);
  } else if (data.winner === "tie") {
    Jemo.say("baccarat_tie");
  } else if (data.winner === "player") {
    Jemo.say("baccarat_player");
  } else {
    Jemo.say("baccarat_lose");
  }
  finishRound(net);
}

async function bcPlay(betType) {
  if (!state.baccarat.bet) return msg("#bc-message", "Choisis d'abord une mise.");
  try {
    const data = await api("/api/baccarat/play", { bet_type: betType, amount: state.baccarat.bet });
    Sfx.card();
    renderBaccarat(data);
  } catch (e) {
    msg("#bc-message", e.message);
  }
}

/* ---------- Poker ---------- */

function renderPokerHand(holdable) {
  $("#pk-hand").innerHTML = state.poker.hand
    .map((c, i) => {
      const held = holdable && state.poker.holds.has(i) ? " hidden-card" : "";
      const click = holdable ? ` data-hold="${i}"` : "";
      return `<div class="card-slot"${click}>${cardHTML(c, held.trim())}</div>`;
    })
    .join("");
  if (holdable) {
    document.querySelectorAll("#pk-hand .card-slot").forEach((slot) => {
      slot.addEventListener("click", () => {
        const i = Number(slot.dataset.hold);
        if (state.poker.holds.has(i)) state.poker.holds.delete(i);
        else state.poker.holds.add(i);
        renderPokerHand(true);
      });
    });
  }
}

async function pkDeal() {
  if (!state.poker.bet) return msg("#pk-message", "Choisis d'abord une mise.");
  try {
    const data = await api("/api/poker/deal", { bet: state.poker.bet });
    Sfx.card();
    state.poker.hand = data.hand;
    state.poker.holds = new Set();
    state.poker.phase = "draw";
    renderPokerHand(true);
    $("#pk-deal").classList.add("hidden");
    $("#pk-draw").classList.remove("hidden");
    msg("#pk-message", "Touche les cartes à remplacer, puis échange.");
  } catch (e) {
    msg("#pk-message", e.message);
  }
}

async function pkDraw() {
  try {
    const data = await api("/api/poker/draw", { holds: [...state.poker.holds] });
    state.poker.hand = data.hand;
    renderPokerHand(false);
    $("#pk-deal").classList.remove("hidden");
    $("#pk-draw").classList.add("hidden");
    msg("#pk-message", data.combination ? `${data.combination} ! +${data.payout} jetons 🎉` : "Aucune combinaison… retente !");
    if (data.multiplier >= 250) { Jemo.say("poker_royal"); Trophies.unlock("royal"); }
    else if (data.multiplier >= 25) Jemo.say("poker_big");
    else if (data.multiplier >= 6) Jemo.say("poker_good");
    else if (data.multiplier >= 1) Jemo.say("poker_small");
    else Jemo.say("poker_none");
    finishRound(data.payout - state.poker.bet);
  } catch (e) {
    msg("#pk-message", e.message);
  }
}

/* ---------- Roulette ---------- */

let boardListenerInstalled = false;

function buildRouletteBoard() {
  const board = $("#rl-board");
  board.innerHTML = "";
  const us = state.roulette.variant === "us";
  board.classList.toggle("us", us);
  const zero = document.createElement("button");
  zero.className = "spot green zero";
  zero.textContent = "0";
  board.appendChild(zero);
  if (us) {
    const doubleZero = document.createElement("button");
    doubleZero.className = "spot green zero double-zero";
    doubleZero.textContent = "00";
    doubleZero.dataset.number = "00";
    board.appendChild(doubleZero);
  }
  for (let n = 1; n <= 36; n++) {
    const spot = document.createElement("button");
    spot.className = `spot ${n % 2 === (RED_NUMBERS.has(n) ? 1 : 0) ? "red" : "black"}`;
    spot.textContent = n;
    spot.dataset.number = n;
    board.appendChild(spot);
  }
  /* Un seul écouteur, posé une seule fois, même si on reconstruit le tapis */
  if (boardListenerInstalled) return;
  boardListenerInstalled = true;
  board.addEventListener("click", (e) => {
    const spot = e.target.closest(".spot");
    if (!spot) return;
    board.querySelectorAll(".spot").forEach((s) => s.classList.remove("selected"));
    spot.classList.add("selected");
    document.querySelectorAll(".btn.outside").forEach((b) => b.classList.remove("selected"));
    if (spot.dataset.number !== undefined) {
      state.roulette.betType = "straight";
      state.roulette.value = spot.dataset.number === "00" ? "00" : Number(spot.dataset.number);
    } else {
      state.roulette.betType = "straight";
      state.roulette.value = 0;
    }
    $("#rl-spin").disabled = false;
  });
}

const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

/* Ordre réel des cases sur la roue (sens horaire depuis le zéro) */
const EU_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const US_ORDER = [0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1, "00", 27, 10, 25, 29, 12, 8, 19, 31, 18, 6, 21, 33, 16, 4, 23, 35, 14, 2];

function wheelColor(n) {
  if (n === 0 || n === "00") return "green";
  return RED_NUMBERS.has(n) ? "red" : "black";
}

function buildRouletteWheel() {
  const wheel = $("#rl-wheel");
  if (!wheel) return;
  const order = state.roulette.variant === "us" ? US_ORDER : EU_ORDER;
  const seg = 360 / order.length;
  const stops = order.map((n, i) => `${wheelColor(n)} ${i * seg}deg ${(i + 1) * seg}deg`).join(", ");
  wheel.style.background = `conic-gradient(${stops})`;
  wheel.innerHTML = "";
  order.forEach((n, i) => {
    const span = document.createElement("span");
    span.textContent = String(n);
    span.style.transform = `rotate(${i * seg + seg / 2}deg) translate(-50%, calc(-1 * var(--label-r)))`;
    wheel.appendChild(span);
  });
}

let rlRotation = 0;

async function animateRoulette(number) {
  const wheel = $("#rl-wheel");
  if (!wheel) return;
  const order = state.roulette.variant === "us" ? US_ORDER : EU_ORDER;
  const idx = order.indexOf(number === "00" ? "00" : Number(number));
  if (idx === -1) return;
  const seg = 360 / order.length;
  const center = idx * seg + seg / 2;
  const base = Math.ceil(rlRotation / 360) * 360;
  rlRotation = base + 5 * 360 + ((360 - center) % 360);
  wheel.style.transform = `rotate(${rlRotation}deg)`;
  await new Promise((resolve) => setTimeout(resolve, 3600));
}

function selectOutside(betType) {
  document.querySelectorAll("#rl-board .spot").forEach((s) => s.classList.remove("selected"));
  document.querySelectorAll(".btn.outside").forEach((b) => b.classList.toggle("selected", b.dataset.bet === betType));
  state.roulette.betType = betType;
  state.roulette.value = null;
  $("#rl-spin").disabled = false;
}

async function rlSpin() {
  if (!state.roulette.bet) return msg("#rl-message", "Choisis d'abord une mise.");
  if (state.roulette.spinning) return;
  state.roulette.spinning = true;
  try {
    const data = await api("/api/roulette/spin", {
      bet_type: state.roulette.betType,
      value: state.roulette.value,
      amount: state.roulette.bet,
      variant: state.roulette.variant,
    });
    Sfx.spin();
    await animateRoulette(data.number);
    const el = $("#rl-result");
    el.classList.remove("hidden");
    $("#rl-number").textContent = data.number;
    $("#rl-number").className = `rl-number ${data.color}`;
    $("#rl-color").textContent = { red: "Rouge", black: "Noir", green: "Zéro" }[data.color];
    msg("#rl-message", data.won ? `Gagné ! +${data.payout} jetons 🎉` : "Perdu… retente ta chance !");
    if (data.color === "green") Jemo.say("roulette_zero");
    else if (data.won) {
      if (data.payout >= 500) Jemo.say("big_win", { amount: data.payout });
      else Jemo.say("roulette_win");
    } else Jemo.say("roulette_lose");
    finishRound(data.payout - state.roulette.bet);
  } catch (e) {
    msg("#rl-message", e.message);
  } finally {
    state.roulette.spinning = false;
  }
}

/* ---------- Duel ---------- */

function duelCardHTML(card) {
  if (!card) return "";
  if (card[0] === "JOKER") return `<div class="card face joker">🃏</div>`;
  return `<div class="card face ${card[1]}">${card[0]}</div>`;
}

function renderDuel(data) {
  $("#dl-player-pile").textContent = data.playerPile;
  $("#dl-ai-pile").textContent = data.aiPile;
  $("#dl-player-won").textContent = data.playerWon;
  $("#dl-ai-won").textContent = data.aiWon;
  $("#dl-color").textContent = `Atout : ${data.activeColor}`;
  const last = (data.flips || [])[0] || {};
  $("#dl-player-card").innerHTML = duelCardHTML(last.player);
  $("#dl-ai-card").innerHTML = duelCardHTML(last.ai);
  if (data.winner === "player") {
    msg("#dl-message", `${data.bonus ? "Pli + vol d'atout ! " : ""}Tu remportes le pli 🎉`);
    Jemo.say(data.bonus ? "duel_bonus" : "duel_win");
    Sfx.win();
  } else if (data.winner === "ai") {
    msg("#dl-message", "Jemo remporte le pli…");
    Jemo.say("duel_lose");
    Sfx.lose();
  } else {
    msg("#dl-message", "Bataille ! Pli partagé.");
    Jemo.say("duel_war");
  }
  if (data.finished) {
    const results = { player: "Tu gagnes la partie ! 🏆", ai: "Jemo gagne la partie…", tie: "Égalité parfaite !" };
    msg("#dl-message", `${results[data.finalWinner] || ""} — lance une nouvelle partie !`);
    Jemo.say(data.finalWinner === "player" ? "duel_final_win" : data.finalWinner === "ai" ? "duel_final_lose" : "duel_war");
    Sfx.bigWin();
  }
}

async function duelNew() {
  try {
    const data = await api("/api/duel/new");
    $("#dl-player-card").innerHTML = "";
    $("#dl-ai-card").innerHTML = "";
    renderDuel(data);
    msg("#dl-message", "Retourne une carte !");
  } catch (e) {
    msg("#dl-message", e.message);
  }
}

async function duelPlay() {
  try {
    Sfx.card();
    const data = await api("/api/duel/play");
    renderDuel(data);
  } catch (e) {
    msg("#dl-message", e.message);
  }
}

/* ---------- Machine à sous ---------- */

const SLOT_SYMBOLS = ["🍒", "🍋", "🔔", "⭐", "7️⃣", "💎"];

async function slSpin() {
  if (!state.slots.bet) return msg("#sl-message", "Choisis d'abord une mise.");
  if (state.slots.spinning) return;
  state.slots.spinning = true;
  const reelEls = [0, 1, 2].map((i) => $(`#sl-reel-${i}`));
  reelEls.forEach((el) => el.classList.add("spinning"));
  const stopped = [false, false, false];
  const shuffleTimer = setInterval(() => {
    reelEls.forEach((el, i) => {
      if (!stopped[i]) el.textContent = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
    });
  }, 80);
  try {
    const data = await api("/api/slots/spin", { amount: state.slots.bet });
    /* Arrêts décalés en temps réel : un rouleau après l'autre, comme en vrai */
    for (let i = 0; i < 3; i++) {
      await new Promise((resolve) => setTimeout(resolve, i === 0 ? 1200 : 550));
      stopped[i] = true;
      reelEls[i].classList.remove("spinning");
      reelEls[i].textContent = data.reels[i];
      reelEls[i].classList.remove("pop");
      void reelEls[i].offsetWidth;
      reelEls[i].classList.add("pop");
      Sfx.chip();
    }
    clearInterval(shuffleTimer);
    if (data.won) {
      const jackpot = data.mult >= 20;
      msg("#sl-message", jackpot ? `JACKPOT ! ×${data.mult} ! +${data.payout} jetons 🎉` : `Gagné ! ×${data.mult} — +${data.payout} jetons 🎉`);
      if (jackpot) {
        confetti(140);
        Jemo.say("slots_jackpot");
        Trophies.unlock("jackpot");
      } else {
        confetti(35);
        Jemo.say("slots_win");
      }
    } else {
      msg("#sl-message", "Raté… les rouleaux t'attendent !");
      Jemo.say("slots_lose");
    }
    finishRound(data.payout - state.slots.bet);
  } catch (e) {
    clearInterval(shuffleTimer);
    reelEls.forEach((el) => el.classList.remove("spinning"));
    msg("#sl-message", e.message);
  } finally {
    state.slots.spinning = false;
  }
}

/* ---------- Hi-Lo (Plus ou Moins) ---------- */

async function hiloStart() {
  if (!state.hilo.bet) return msg("#hl-message", "Choisis d'abord une mise.");
  try {
    const data = await api("/api/hilo/start", { bet: state.hilo.bet });
    Sfx.card();
    state.hilo.phase = "guess";
    $("#hl-current").innerHTML = cardHTML(data.current);
    $("#hl-next").innerHTML = "";
    $("#hl-streak").textContent = 0;
    $("#hl-potential").textContent = data.potential;
    $("#hl-start").classList.add("hidden");
    $("#hl-up").classList.remove("hidden");
    $("#hl-down").classList.remove("hidden");
    $("#hl-cashout").classList.add("hidden");
    msg("#hl-message", "Plus haute ou plus basse ? (égalité = gagné !)");
  } catch (e) {
    msg("#hl-message", e.message);
  }
}

async function hiloGuess(direction) {
  if ($("#hl-up").classList.contains("hidden")) return;
  try {
    const data = await api("/api/hilo/guess", { direction });
    Sfx.card();
    $("#hl-current").innerHTML = cardHTML(data.current);
    $("#hl-next").innerHTML = cardHTML(data.next_card);
    $("#hl-streak").textContent = data.streak;
    $("#hl-potential").textContent = data.potential;
    if (data.won) {
      $("#hl-cashout").classList.remove("hidden");
      msg("#hl-message", `Bien joué ! En jeu : ${data.potential} jetons. Continue ou encaisse !`);
      Jemo.say("hilo_win");
    } else {
      ["#hl-up", "#hl-down", "#hl-cashout"].forEach((id) => $(id).classList.add("hidden"));
      $("#hl-start").classList.remove("hidden");
      msg("#hl-message", "Perdu… la carte t'a trahi !");
      Jemo.say("hilo_lose");
      finishRound(-state.hilo.bet);
    }
  } catch (e) {
    msg("#hl-message", e.message);
  }
}

async function hiloCashout() {
  if ($("#hl-cashout").classList.contains("hidden")) return;
  try {
    const data = await api("/api/hilo/cashout");
    ["#hl-up", "#hl-down", "#hl-cashout"].forEach((id) => $(id).classList.add("hidden"));
    $("#hl-start").classList.remove("hidden");
    msg("#hl-message", `Encaissé : +${data.return} jetons 🎉`);
    Jemo.say("hilo_cashout");
    finishRound(data.return - state.hilo.bet);
  } catch (e) {
    msg("#hl-message", e.message);
  }
}

/* ---------- Banque ---------- */

async function bankExchange(direction, amount) {
  try {
    const data = await api("/api/bank/exchange", { direction, amount });
    renderVault(data);
    msg("#bn-message", "Échange effectué ! 💼");
    Jemo.say("bank_exchange");
    Sfx.chip();
  } catch (e) {
    msg("#bn-message", e.message);
  }
}

/* ---------- Boutique ---------- */

function renderShop(data) {
  applyOwnedItems(data.items || []);
  const grid = $("#sh-items");
  if (!grid || !data.items_list) return;
  grid.innerHTML = data.items_list
    .map(
      (item) => `
      <div class="shop-item ${item.owned ? "owned" : ""}">
        <span class="shop-emoji">${item.emoji}</span>
        <span class="shop-name">${item.name}</span>
        <span class="shop-desc">${item.description}</span>
        <span class="shop-price">${item.price} ${item.currency_emoji}</span>
        <button class="btn small shop-buy" data-item="${item.id}" ${item.owned ? "disabled" : ""}>
          ${item.owned ? "Possédé ✓" : "Acheter"}
        </button>
      </div>`,
    )
    .join("");
}

function applyOwnedItems(items) {
  document.body.classList.toggle("theme-gold", items.includes("theme_or"));
  document.body.classList.toggle("theme-neon", items.includes("theme_neon"));
  document.body.classList.toggle("theme-minuit", items.includes("theme_minuit"));
  document.body.classList.toggle("theme-aurore", items.includes("theme_aurore"));
  document.body.classList.toggle("dice-gold", items.includes("des_dore"));
  document.body.classList.toggle("has-lucky", items.includes("porte_bonheur"));
  const face = document.querySelector(".jemo-face");
  if (face) {
    face.classList.toggle("crowned", items.includes("couronne_jemo"));
    face.classList.toggle("lucky", items.includes("porte_bonheur"));
  }
}

async function loadShop() {
  const res = await withPinRetry(() => fetch("/api/shop", { headers: authHeaders() }));
  if (res.status === 401) return;
  const data = await res.json();
  if (!data.ok) return;
  data.items_list = data.catalog;
  renderShop(data);
  balance = data.balance;
  $("#balance").textContent = balance;
  renderVault(data);
}

async function shopBuy(itemId) {
  try {
    const data = await api("/api/shop/buy", { item_id: itemId });
    data.items_list = (await (await fetch("/api/shop", { headers: authHeaders() })).json()).items;
    renderShop(data);
    msg("#sh-message", "Achat réussi ! Il est à toi 🎉");
    Jemo.say("shop_buy");
    Sfx.bigWin();
  } catch (e) {
    msg("#sh-message", e.message);
  }
}

/* ---------- Devine le chiffre ---------- */

async function dvStart() {
  if (!state.devine.bet) return msg("#dv-message", "Choisis d'abord une mise.");
  try {
    const data = await api("/api/devine/start", { bet: state.devine.bet });
    state.devine.phase = "play";
    state.devine.history = [];
    $("#dv-history").innerHTML = "";
    $("#dv-face").textContent = "🤔";
    $("#dv-start").classList.add("hidden");
    $("#dv-guess").classList.remove("hidden");
    msg("#dv-message", "Jemo a choisi son nombre… à toi de le trouver !");
    $("#dv-input").value = "";
    $("#dv-input").focus();
  } catch (e) {
    msg("#dv-message", e.message);
  }
}

function renderDevineHistory() {
  $("#dv-history").innerHTML = state.devine.history
    .map(
      ([n, h]) =>
        `<span class="devine-chip">${n} → ${h === "egal" ? "🎉" : h === "plus_haut" ? "⬆️ plus haut" : "⬇️ plus bas"}</span>`,
    )
    .join("");
}

async function dvGuess() {
  const value = Number($("#dv-input").value);
  if (!value) return msg("#dv-message", "Tape un nombre entre 1 et 50 !");
  try {
    const data = await api("/api/devine/guess", { value });
    $("#dv-input").value = "";
    state.devine.history.push([value, data.hint]);
    renderDevineHistory();
    if (data.phase === "done") {
      $("#dv-guess").classList.add("hidden");
      $("#dv-start").classList.remove("hidden");
      if (data.won) {
        $("#dv-face").textContent = "😲";
        msg("#dv-message", `Trouvé : c'était ${data.target} ! +${data.return} jetons 🎉`);
        confetti(60);
        Jemo.say("devine_win");
        if (state.devine.history.length === 1) Trophies.unlock("first_try");
      } else {
        $("#dv-face").textContent = "😏";
        msg("#dv-message", `Raté ! Le nombre était ${data.target}.`);
        Jemo.say("devine_lose");
      }
      finishRound(data.return - state.devine.bet);
    } else {
      $("#dv-face").textContent = data.hint === "plus_haut" ? "⬆️" : "⬇️";
      msg("#dv-message", data.hint === "plus_haut" ? "C'est PLUS HAUT !" : "C'est PLUS BAS !");
      Sfx.chip();
    }
  } catch (e) {
    msg("#dv-message", e.message);
  }
}

/* ---------- Duel de dés ---------- */

const DICE_FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

async function ddRoll() {
  if (!state.des.bet) return msg("#dd-message", "Choisis d'abord une mise.");
  if (state.des.spinning) return;
  state.des.spinning = true;
  const mine = $("#dd-player");
  const theirs = $("#dd-jemo");
  mine.innerHTML = '<span class="die rolling">🎲</span><span class="die rolling">🎲</span>';
  theirs.innerHTML = '<span class="die rolling">🎲</span><span class="die rolling">🎲</span>';
  try {
    const data = await api("/api/des/play", { amount: state.des.bet });
    await sleep(800);
    mine.innerHTML = data.player.map((v) => `<span class="die">${DICE_FACES[v - 1]}</span>`).join("");
    theirs.innerHTML = data.jemo.map((v) => `<span class="die">${DICE_FACES[v - 1]}</span>`).join("");
    $("#dd-player-total").textContent = data.playerTotal;
    $("#dd-jemo-total").textContent = data.jemoTotal;
    const lines = {
      win: `Gagné ! +${data.payout} jetons 🎉`,
      lose: "Jemo l'emporte… retente ta chance !",
      push: "Égalité, mise remboursée.",
    };
    msg("#dd-message", lines[data.result]);
    if (data.result === "win") {
      Jemo.say("des_win");
      Sfx.win();
    } else if (data.result === "push") {
      Jemo.say("des_push");
    } else {
      Jemo.say("des_lose");
      Sfx.lose();
    }
    finishRound(data.payout - state.des.bet);
  } catch (e) {
    msg("#dd-message", e.message);
  } finally {
    state.des.spinning = false;
  }
}

/* ---------- Solitaire Casino (Golf) ---------- */

function renderGolf(data) {
  state.golf = { ...state.golf, ...data };
  $("#gf-waste").innerHTML = cardHTML(data.waste);
  $("#gf-stock-count").textContent = data.stock;
  $("#gf-cleared").textContent = data.cleared;
  $("#gf-potential").textContent = data.potential;
  const cols = $("#gf-columns");
  cols.innerHTML = "";
  data.columns.forEach((pile, ci) => {
    const col = document.createElement("div");
    col.className = "golf-col";
    col.dataset.col = ci;
    col.innerHTML = pile.map((c, i) => cardHTML(c, i === pile.length - 1 ? "golf-top" : "golf-buried")).join("");
    cols.appendChild(col);
  });
  $("#gf-cashout").classList.toggle("hidden", !(data.cleared > 0 && data.phase === "play"));
  $("#gf-start").classList.toggle("hidden", data.phase === "play");
}

async function gfStart() {
  if (!state.golf.bet) return msg("#gf-message", "Choisis d'abord une mise.");
  try {
    const data = await api("/api/golf/start", { bet: state.golf.bet });
    Sfx.card();
    renderGolf(data);
    msg("#gf-message", "Touche la carte du haut d'une colonne (±1 sur la carte visible) !");
  } catch (e) {
    msg("#gf-message", e.message);
  }
}

async function gfAction(payload) {
  try {
    const data = await api("/api/golf/play", payload);
    if (data.phase === "done") {
      msg("#gf-message", `Encaissé : +${data.return} jetons 🎉`);
      finishRound(data.return - state.golf.bet);
    } else if (payload.action === "stock") {
      msg("#gf-message", "Nouvelle carte visible ! Cherche une suite.");
    } else {
      msg("#gf-message", "Carte jouée ! Continue la suite ou encaisse.");
    }
    Sfx.card();
    renderGolf({ ...state.golf, ...data });
  } catch (e) {
    msg("#gf-message", e.message);
  }
}

/* ---------- Plinko ---------- */

function buildPlinko() {
  const board = $("#pl-board");
  if (!board || board.children.length) return;
  const rows = document.createElement("div");
  rows.className = "plinko-rows";
  for (let r = 0; r < 8; r++) {
    const row = document.createElement("div");
    row.className = "plinko-row";
    for (let p = 0; p < r + 3; p++) {
      const peg = document.createElement("span");
      peg.className = "peg";
      row.appendChild(peg);
    }
    rows.appendChild(row);
  }
  const buckets = document.createElement("div");
  buckets.className = "plinko-buckets";
  [15, 4, 1, 0.5, 0.2, 0.5, 1, 4, 15].forEach((m, i) => {
    const b = document.createElement("span");
    b.className = "bucket" + (i === 0 || i === 8 ? " edge" : i === 4 ? " center" : "");
    b.textContent = `×${String(m).replace(".", ",")}`;
    buckets.appendChild(b);
  });
  board.appendChild(rows);
  board.appendChild(buckets);
}

async function animatePlinko(path) {
  const board = $("#pl-board");
  const rows = board.querySelector(".plinko-rows");
  const ball = document.createElement("span");
  ball.className = "plinko-ball";
  board.appendChild(ball);
  let x = 0.5;
  for (let i = 0; i < path.length; i++) {
    x += path[i] ? 1 / (i + 4) : -1 / (i + 4);
    x = Math.max(0.05, Math.min(0.95, x));
    ball.style.left = `calc(${x * 100}% - 9px)`;
    ball.style.top = `${((i + 1) / (path.length + 1)) * 76}%`;
    await sleep(150);
  }
  const bucketIndex = path.reduce((a, b) => a + b, 0);
  const bucket = board.querySelectorAll(".bucket")[bucketIndex];
  bucket.classList.add("hit");
  ball.style.left = `calc(${((bucketIndex + 0.5) / 9) * 100}% - 9px)`;
  ball.style.top = "80%";
  await sleep(400);
  ball.remove();
  setTimeout(() => bucket.classList.remove("hit"), 1600);
}

async function plDrop() {
  if (!state.plinko.bet) return msg("#pl-message", "Choisis d'abord une mise.");
  if (state.plinko.spinning) return;
  state.plinko.spinning = true;
  try {
    const data = await api("/api/plinko/drop", { amount: state.plinko.bet });
    Sfx.spin();
    await animatePlinko(data.path);
    const edge = data.bucket === 0 || data.bucket === 8;
    msg("#pl-message", data.payout > state.plinko.bet ? `Atterri en ×${String(data.mult).replace(".", ",")} ! +${data.payout} jetons 🎉` : `×${String(data.mult).replace(".", ",")}… ${data.payout > 0 ? `+${data.payout} jetons` : "perdu !"}`);
    if (edge) {
      confetti(90);
      Jemo.say("plinko_edge");
    } else if (data.payout > state.plinko.bet) Jemo.say("plinko_win");
    else Jemo.say("plinko_lose");
    finishRound(data.payout - state.plinko.bet);
  } catch (e) {
    msg("#pl-message", e.message);
  } finally {
    state.plinko.spinning = false;
  }
}

/* ---------- Yam's Express ---------- */

async function ymRoll() {
  if (!state.yams.bet) return msg("#ym-message", "Choisis d'abord une mise.");
  if (state.yams.spinning) return;
  state.yams.spinning = true;
  const area = $("#ym-dice");
  area.classList.add("rolling");
  try {
    const data = await api("/api/yams/roll", { amount: state.yams.bet });
    const timer = setInterval(() => {
      area.innerHTML = [0, 1, 2, 3, 4].map(() => `<span class="die">${DICE_FACES[Math.floor(Math.random() * 6)]}</span>`).join("");
    }, 90);
    await sleep(800);
    clearInterval(timer);
    area.classList.remove("rolling");
    area.innerHTML = data.dice.map((v) => `<span class="die">${DICE_FACES[v - 1]}</span>`).join("");
    msg("#ym-message", data.combination ? `${data.combination} ! ×${data.mult} — +${data.payout} jetons 🎉` : "Aucune combinaison… relance !");
    if (data.mult >= 10) {
      confetti(90);
      Jemo.say("yams_big");
    } else if (data.won) Jemo.say("yams_win");
    else Jemo.say("yams_lose");
    finishRound(data.payout - state.yams.bet);
  } catch (e) {
    area.classList.remove("rolling");
    msg("#ym-message", e.message);
  } finally {
    state.yams.spinning = false;
  }
}

/* ---------- Loto Express ---------- */

function buildLoto() {
  const grid = $("#lo-grid");
  if (!grid || grid.children.length) return;
  for (let n = 1; n <= 30; n++) {
    const b = document.createElement("button");
    b.className = "loto-num";
    b.textContent = n;
    b.dataset.n = n;
    grid.appendChild(b);
  }
  grid.addEventListener("click", (e) => {
    const b = e.target.closest(".loto-num");
    if (!b) return;
    const picked = grid.querySelectorAll(".picked:not(.drawn)");
    if (!b.classList.contains("picked") && picked.length >= 5) return;
    b.classList.toggle("picked");
    Sfx.chip();
    const count = grid.querySelectorAll(".picked").length;
    $("#lo-play").disabled = count !== 5;
    msg("#lo-message", count === 5 ? "Cinq numéros, parfait ! Lance le tirage." : `${count}/5 numéros choisis.`);
  });
}

async function loPlay() {
  const picks = [...document.querySelectorAll("#lo-grid .picked")].map((b) => Number(b.dataset.n));
  if (picks.length !== 5) return msg("#lo-message", "Il faut exactement 5 numéros.");
  try {
    const data = await api("/api/loto/play", { picks, amount: state.loto.bet });
    document.querySelectorAll("#lo-grid .loto-num").forEach((b) => {
      const n = Number(b.dataset.n);
      b.classList.remove("picked");
      if (data.drawn.includes(n)) b.classList.add("drawn");
      if (picks.includes(n) && data.drawn.includes(n)) b.classList.add("hit");
    });
    $("#lo-drawn").textContent = `Tirage : ${data.drawn.join(" · ")} — ${data.hits} bon(s) !`;
    if (data.won) {
      msg("#lo-message", `${data.hits} bons numéros ! +${data.payout} jetons 🎉`);
      Jemo.say("loto_win");
      if (data.hits >= 4) {
        confetti(120);
        Jemo.say("big_win", { amount: data.payout });
      }
    } else {
      msg("#lo-message", `Seulement ${data.hits} bon(s)… retente ta chance !`);
      Jemo.say("loto_lose");
    }
    finishRound(data.payout - state.loto.bet);
  } catch (e) {
    msg("#lo-message", e.message);
  }
}

/* ---------- Pile ou Face ---------- */

async function flipPlay(choice) {
  if (!state.flip.bet) return msg("#fl-message", "Choisis d'abord une mise.");
  if (state.flip.spinning) return;
  state.flip.spinning = true;
  const coin = $("#fl-coin");
  coin.classList.add("flipping");
  try {
    const data = await api("/api/flip/play", { choice, amount: state.flip.bet });
    await sleep(900);
    coin.classList.remove("flipping");
    coin.textContent = data.side === "pile" ? "PILE" : "FACE";
    if (data.won) {
      msg("#fl-message", `Gagné ! +${data.payout} jetons 🎉`);
      Jemo.say("flip_win");
      Sfx.win();
    } else {
      msg("#fl-message", `C'était ${data.side}… retente ta chance !`);
      Jemo.say("flip_lose");
      Sfx.lose();
    }
    finishRound(data.payout - state.flip.bet);
  } catch (e) {
    coin.classList.remove("flipping");
    msg("#fl-message", e.message);
  } finally {
    state.flip.spinning = false;
  }
}

/* ---------- Chifoumi contre Jemo ---------- */

const RPS_EMOJI = { pierre: "✊", feuille: "✋", ciseaux: "✌️" };

async function cfPlay(move) {
  if (!state.chifoumi.bet) return msg("#cf-message", "Choisis d'abord une mise.");
  try {
    const data = await api("/api/chifoumi/play", { move, amount: state.chifoumi.bet });
    $("#cf-player").textContent = RPS_EMOJI[data.player];
    $("#cf-jemo").textContent = RPS_EMOJI[data.jemo];
    const lines = { win: `Tu gagnes ! +${data.payout} jetons 🎉`, lose: "Jemo gagne ce coup…", push: "Égalité, mise remboursée." };
    msg("#cf-message", lines[data.result]);
    if (data.result === "win") {
      Jemo.say("chifoumi_win");
      Sfx.win();
    } else if (data.result === "push") Jemo.say("chifoumi_push");
    else {
      Jemo.say("chifoumi_lose");
      Sfx.lose();
    }
    finishRound(data.payout - state.chifoumi.bet);
  } catch (e) {
    msg("#cf-message", e.message);
  }
}

/* ---------- Memory ---------- */

function renderMemory() {
  const grid = $("#mm-grid");
  const mem = state.memory;
  grid.innerHTML = "";
  for (let i = 0; i < 12; i++) {
    const up = (mem.revealed && mem.revealed[i]) || mem.pending.includes(i);
    const div = document.createElement("button");
    div.className = "mem-card" + (up ? " up" : "");
    div.dataset.index = i;
    div.innerHTML = up && mem.seen[i] ? cardHTML(mem.seen[i]) : '<span class="mem-back">❔</span>';
    grid.appendChild(div);
  }
  $("#mm-pairs").textContent = mem.pairs || 0;
  $("#mm-potential").textContent = Math.floor((mem.bet || 0) * ((mem.pairs || 0) / 3));
}

async function mmStart() {
  if (!state.memory.bet) return msg("#mm-message", "Choisis d'abord une mise.");
  try {
    const data = await api("/api/memory/start", { bet: state.memory.bet });
    Sfx.card();
    state.memory = { bet: state.memory.bet, revealed: data.revealed, seen: {}, pending: [], pairs: 0, phase: "play" };
    renderMemory();
    msg("#mm-message", "Retourne deux cartes : même rang = paire !");
  } catch (e) {
    msg("#mm-message", e.message);
  }
}

async function mmPick(index) {
  if (!state.memory.phase || state.memory.phase !== "play") return;
  if (state.memory.pending.length >= 2) return;
  if (state.memory.revealed[index]) return;
  try {
    const data = await api("/api/memory/pick", { index });
    Sfx.card();
    state.memory.seen[data.first] = data.card;
    if (data.second !== undefined) state.memory.seen[data.second] = data.card;
    state.memory.revealed = data.revealed;
    state.memory.pairs = data.pairs !== undefined ? data.pairs : state.memory.pairs;
    if (data.phase === "done") {
      state.memory.phase = "done";
      state.memory.pending = [data.first, data.second];
      renderMemory();
      msg("#mm-message", `Toutes les paires ! +${data.return} jetons 🏆`);
      confetti(100);
      Jemo.say("memory_win");
      Trophies.unlock("memory_pro");
      finishRound(data.return - state.memory.bet);
      $("#mm-start").classList.remove("hidden");
      $("#mm-cashout").classList.add("hidden");
      setTimeout(() => {
        state.memory.pending = [];
        renderMemory();
      }, 1200);
      return;
    }
    if (data.matched) {
      state.memory.pending = [];
      renderMemory();
      msg("#mm-message", `Paire trouvée ! ${state.memory.pairs}/6 — continue ou encaisse.`);
      $("#mm-cashout").classList.remove("hidden");
    } else if (data.second !== undefined) {
      state.memory.pending = [data.first, data.second];
      renderMemory();
      msg("#mm-message", "Pas de paie… les cartes se retournent.");
      setTimeout(() => {
        state.memory.pending = [];
        renderMemory();
      }, 900);
    } else {
      state.memory.pending = [data.first];
      renderMemory();
    }
  } catch (e) {
    msg("#mm-message", e.message);
  }
}

async function mmCashout() {
  try {
    const data = await api("/api/memory/cashout");
    state.memory.phase = "done";
    $("#mm-start").classList.remove("hidden");
    $("#mm-cashout").classList.add("hidden");
    msg("#mm-message", `Encaissé : +${data.return} jetons 💰`);
    Jemo.say("memory_cashout");
    finishRound(data.return - state.memory.bet);
  } catch (e) {
    msg("#mm-message", e.message);
  }
}

/* ---------- Course de chevaux ---------- */

const HORSE_EMOJIS = ["🐎", "🏇", "🦄", "🐴", "🐗", "🐢"];

function buildTrack() {
  const track = $("#ch-track");
  if (!track || track.children.length) return;
  for (let i = 0; i < 6; i++) {
    const lane = document.createElement("div");
    lane.className = "race-lane";
    lane.dataset.horse = i + 1;
    lane.innerHTML = `<span class="race-num">${i + 1}</span><span class="race-horse">${HORSE_EMOJIS[i]}</span><span class="race-finish">🏁</span>`;
    track.appendChild(lane);
  }
}

function selectHorse(num) {
  state.chevaux.horse = num;
  document.querySelectorAll(".race-lane").forEach((l) => l.classList.toggle("mine", Number(l.dataset.horse) === num));
  $("#ch-race").disabled = false;
  msg("#ch-message", `Cheval n°${num} sélectionné ! Mise et course !`);
  Sfx.chip();
}

async function chRace() {
  if (state.chevaux.spinning) return;
  if (!state.chevaux.bet) return msg("#ch-message", "Choisis d'abord une mise.");
  if (!state.chevaux.horse) return msg("#ch-message", "Touche une ligne pour choisir ton cheval !");
  state.chevaux.spinning = true;
  try {
    const data = await api("/api/horses/race", { horse: state.chevaux.horse, amount: state.chevaux.bet });
    const lanes = document.querySelectorAll(".race-lane");
    lanes.forEach((l) => l.classList.remove("winner"));
    for (const snap of data.snapshots) {
      snap.forEach((pos, i) => {
        lanes[i].querySelector(".race-horse").style.left = `calc(${(Math.min(pos, 12) / 12) * 84}%)`;
      });
      await sleep(160);
    }
    lanes[data.winner - 1].classList.add("winner");
    if (data.won) {
      msg("#ch-message", `Le n°${data.winner} gagne : c'est ton cheval ! +${data.payout} jetons 🏆`);
      confetti(80);
      Jemo.say("horses_win");
      Trophies.unlock("jockey");
    } else {
      msg("#ch-message", `Le n°${data.winner} gagne la course… retente !`);
      Jemo.say("horses_lose");
    }
    finishRound(data.payout - state.chevaux.bet);
  } catch (e) {
    msg("#ch-message", e.message);
  } finally {
    state.chevaux.spinning = false;
  }
}

/* ---------- Menu des jeux, plein écran, trophées ---------- */

const GAMES_LIST = [
  { id: "blackjack", emoji: "\u2660\ufe0f", name: "Blackjack", color: "#1f6f54" },
  { id: "baccarat", emoji: "\u{1F0A6}", name: "Baccarat", color: "#2b5ea7" },
  { id: "poker", emoji: "\u2660\ufe0f", name: "Poker vid\u00e9o", color: "#5a2a82" },
  { id: "roulette", emoji: "\u{1F3A1}", name: "Roulette", color: "#8f1d2c" },
  { id: "duel", emoji: "\u2694\ufe0f", name: "Duel contre Jemo", color: "#b7791f" },
  { id: "slots", emoji: "\u{1F3B0}", name: "Machine \u00e0 sous", color: "#c05621" },
  { id: "hilo", emoji: "\u2B06\uFE0F", name: "Hi-Lo", color: "#2c7a7b" },
  { id: "devine", emoji: "\u{1F522}", name: "Devine le chiffre", color: "#3757c4" },
  { id: "des", emoji: "\u2684", name: "Duel de d\u00e9s", color: "#9c2b2b" },
  { id: "golf", emoji: "\u26F3", name: "Solitaire Golf", color: "#2f855a" },
  { id: "plinko", emoji: "\u{1F53B}", name: "Plinko", color: "#6b46c1" },
  { id: "yams", emoji: "\u{1F3B2}", name: "Yam's Express", color: "#b83280" },
  { id: "loto", emoji: "\u{1F3B1}", name: "Loto Express", color: "#d69e2e" },
  { id: "flip", emoji: "\u{1FA99}", name: "Pile ou Face", color: "#718096" },
  { id: "chifoumi", emoji: "\u2702\uFE0F", name: "Chifoumi", color: "#319795" },
  { id: "memory", emoji: "\u{1F9E0}", name: "Memory", color: "#dd6b20" },
  { id: "chevaux", emoji: "\u{1F3C7}", name: "Course de chevaux", color: "#975a16" },
  { id: "crash", emoji: "\u{1F680}", name: "Crash", color: "#e53e3e" },
  { id: "grattage", emoji: "\u{1F39F}\uFE0F", name: "Grattage", color: "#d53f8c" },
  { id: "roue", emoji: "\u{1F3A1}", name: "Roue de la fortune", color: "#805ad5" },
  { id: "craps", emoji: "\u{1F3AF}", name: "Craps", color: "#2c5282" },
  { id: "mines", emoji: "\u{1F4A3}", name: "Mines", color: "#4a5568" },
  { id: "pflash", emoji: "\u{1F0CF}", name: "Poker flash", color: "#22543d" },
  { id: "defi7", emoji: "7\u20E3", name: "D\u00e9fi 7", color: "#c05621" },
  { id: "parimp", emoji: "\u{1F522}", name: "Pair ou impair", color: "#3182ce" },
  { id: "flipper", emoji: "\u{1F579}\uFE0F", name: "Flipper", color: "#9b2c2c" },
  { id: "paris", emoji: "\u{1F9FE}", name: "Carnet de paris", color: "#b7791f" },
  { id: "banque", emoji: "\u{1F3E6}", name: "Banque", color: "#276749" },
  { id: "boutique", emoji: "\u{1F6CD}\uFE0F", name: "Boutique", color: "#553c9a" },
];

function buildGamesMenu() {
  const grid = $("#games-grid");
  if (!grid || grid.children.length) return;
  grid.innerHTML = GAMES_LIST.map(
    (g) => `<button class="games-menu-item" data-game="${g.id}" style="--c:${g.color || "#1f6f54"}"><span class="gm-emoji">${g.emoji}</span><span>${g.name}</span></button>`,
  ).join("");
  grid.addEventListener("click", (e) => {
    const item = e.target.closest(".games-menu-item");
    if (!item) return;
    const tab = document.querySelector(`.tab[data-game="${item.dataset.game}"]`);
    if (tab) tab.click();
    toggleGamesMenu(false);
    Sfx.chip();
  });
}

function toggleGamesMenu(force) {
  const menu = $("#games-menu");
  if (!menu) return;
  menu.classList.toggle("hidden", force !== undefined ? !force : undefined);
  if (force === false) menu.classList.add("hidden");
}

function toggleFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  } else if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    if (tab.dataset.game === "golf" && !state.golf.columns) msg("#gf-message", "Choisis ta mise et distribue pour jouer !");
    if (tab.dataset.game === "memory" && !state.memory.revealed.length) msg("#mm-message", "Choisis ta mise et distribue pour jouer !");
  });
});

$("#btn-menu").addEventListener("click", () => {
  buildGamesMenu();
  toggleGamesMenu();
});
$("#games-menu-close").addEventListener("click", () => toggleGamesMenu(false));
$("#games-menu").addEventListener("click", (e) => {
  if (e.target.id === "games-menu") toggleGamesMenu(false);
});
$("#btn-fullscreen").addEventListener("click", toggleFullscreen);
$("#btn-trophies").addEventListener("click", () => {
  Trophies.render();
  $("#trophies-panel").classList.toggle("hidden");
});

$("#dv-start").addEventListener("click", dvStart);
$("#dv-guess").addEventListener("click", dvGuess);
$("#dv-input").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    if (!$("#dv-guess").classList.contains("hidden")) dvGuess();
    else dvStart();
  }
});

$("#dd-roll").addEventListener("click", ddRoll);
$("#gf-start").addEventListener("click", gfStart);
$("#gf-cashout").addEventListener("click", () => gfAction({ action: "cashout" }));
$("#gf-stock").addEventListener("click", () => gfAction({ action: "stock" }));
$("#gf-columns").addEventListener("click", (e) => {
  const col = e.target.closest(".golf-col");
  if (!col || !state.golf.columns) return;
  gfAction({ col: Number(col.dataset.col) });
});
$("#pl-drop").addEventListener("click", plDrop);
$("#ym-roll").addEventListener("click", ymRoll);
$("#lo-play").addEventListener("click", loPlay);
$("#fl-pile").addEventListener("click", () => flipPlay("pile"));
$("#fl-face").addEventListener("click", () => flipPlay("face"));
document.querySelectorAll(".rps-btn").forEach((b) => b.addEventListener("click", () => cfPlay(b.dataset.move)));
$("#mm-start").addEventListener("click", mmStart);
$("#mm-cashout").addEventListener("click", mmCashout);
$("#mm-grid").addEventListener("click", (e) => {
  const card = e.target.closest(".mem-card");
  if (card) mmPick(Number(card.dataset.index));
});
$("#ch-race").addEventListener("click", chRace);
$("#ch-track").addEventListener("click", (e) => {
  const lane = e.target.closest(".race-lane");
  if (lane) selectHorse(Number(lane.dataset.horse));
});

$("#player-name").addEventListener("click", async () => {
  const profile = window.__profile || {};
  if (!profile.name) return;
  const current = AVATARS.indexOf(profile.avatar);
  const avatar = AVATARS[(current + 1) % AVATARS.length];
  try {
    const res = await api("/api/profile", { name: profile.name, avatar });
    renderProfile(res);
    Sfx.chip();
  } catch {
    /* silencieux */
  }
});

buildPlinko();
buildLoto();
buildTrack();
Trophies.render();


/* ---------- Mini-jeux casino-v2 + Flipper (graphismes & animations) ---------- */

/* ===== Crash — la fusée 🚀 ===== */

async function crLaunch() {
  if (state.crash.spinning) return;
  if (!state.crash.bet) return msg("#cr-message", T("Choisis d'abord une mise."));
  state.crash.spinning = true;
  const bet = state.crash.bet;
  const rocket = $("#cr-rocket");
  const boom = $("#cr-boom");
  const multEl = $("#cr-mult");
  rocket.classList.remove("hidden");
  boom.classList.add("hidden");
  rocket.style.bottom = "6%";
  multEl.textContent = "×1.00";
  multEl.classList.remove("crash-won", "crash-lost");
  msg("#cr-message", T("Décollage… le multiplicateur grimpe !"));
  Sfx.spin();
  let data;
  try {
    data = await api("/api/crash/play", { amount: bet, target: state.crash.target || "x2" });
  } catch (e) {
    state.crash.spinning = false;
    return msg("#cr-message", e.message);
  }
  const goal = Math.min(data.crash_at, data.target);
  const riseMs = 1400;
  const steps = Math.max(8, Math.round(riseMs / 35));
  for (let i = 1; i <= steps; i++) {
    const m = 1 + (goal - 1) * (i / steps);
    multEl.textContent = `×${m.toFixed(2)}`;
    rocket.style.bottom = `${6 + Math.min(84, ((m - 1) / (data.target - 1)) * 80)}%`;
    await sleep(35);
  }
  if (data.survived) {
    multEl.textContent = `×${data.target.toFixed(2)}`;
    multEl.classList.add("crash-won");
    msg("#cr-message", T(`La fusée a tenu ! Objectif ×${data.target} atteint : +${data.payout} 🎩`));
    confetti(50);
    Sfx.bigWin();
    Jemo.say("crash_win", { target: data.target });
    finishRound(data.payout - bet, "crash");
  } else {
    multEl.textContent = `×${data.crash_at.toFixed(2)}`;
    multEl.classList.add("crash-lost");
    rocket.classList.add("hidden");
    boom.classList.remove("hidden");
    boom.style.bottom = rocket.style.bottom;
    boom.classList.add("explosion");
    Sfx.boom();
    Sfx.lose();
    Jemo.say("crash_boom");
    msg("#cr-message", T("💥 Explosion ! La fusée a lâché avant ton objectif…"));
    finishRound(-bet, "crash");
    setTimeout(() => boom.classList.add("hidden"), 2200);
  }
  state.crash.spinning = false;
}

document.querySelectorAll(".crash-target").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".crash-target").forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    state.crash.target = btn.dataset.target;
    Sfx.chip();
  });
});

/* ===== Grattage — 3 cases à gratter 🎟️ ===== */

let grPending = null;

async function grBuy() {
  if (state.grattage.spinning) return;
  if (!state.grattage.bet) return msg("#gr-message", T("Choisis d'abord une mise."));
  state.grattage.spinning = true;
  grPending = null;
  for (let i = 0; i < 3; i++) {
    $(`#gr-val-${i}`).textContent = "❓";
    $(`#gr-val-${i}`).parentElement.classList.remove("revealed", "winning");
  }
  msg("#gr-message", T("Ticket acheté ! Gratte les 3 cases en les touchant…"));
  Sfx.chip();
  try {
    const data = await api("/api/scratch/play", { amount: state.grattage.bet });
    grPending = data;
    data.symbols.forEach((sym, i) => {
      $(`#gr-val-${i}`).dataset.symbol = sym;
    });
  } catch (e) {
    state.grattage.spinning = false;
    return msg("#gr-message", e.message);
  }
  state.grattage.spinning = false;
}

function grReveal(index) {
  const value = $(`#gr-val-${index}`);
  const cardEl = value.parentElement;
  if (!grPending || value.textContent !== "❓") return;
  cardEl.classList.add("revealed");
  value.textContent = value.dataset.symbol || "❓";
  Sfx.card();
  const revealed = document.querySelectorAll("#game-grattage .scratch-card.revealed").length;
  if (revealed < 3) return;
  const d = grPending;
  grPending = null;
  if (d.won) {
    document.querySelectorAll("#game-grattage .scratch-card").forEach((c) => c.classList.add("winning"));
    confetti(40);
    Sfx.win();
    if (d.mult >= 50) {
      Jemo.say("scratch_jackpot");
      Trophies.unlock("scratch_jackpot");
    } else {
      Jemo.say("scratch_win");
    }
    msg("#gr-message", T(`Gagné ! 3×${d.symbols[0]} = mise ×${d.mult} : +${d.payout} 🎩`));
  } else {
    Jemo.say("scratch_lose");
    Sfx.lose();
    msg("#gr-message", T("Pas de combinaison… Retente ta chance avec un nouveau ticket !"));
  }
  finishRound(d.payout - state.grattage.bet, "grattage");
}

$("#game-grattage").addEventListener("click", (e) => {
  const card = e.target.closest(".scratch-card");
  if (card) {
    const idx = Array.from(document.querySelectorAll("#game-grattage .scratch-card")).indexOf(card);
    grReveal(idx);
  }
});

/* ===== Roue de la fortune 🎡 ===== */

const FORTUNE_COLORS = { 0: "#8f1d2c", 0.5: "#276749", 1: "#1f6f54", 2: "#b7791f", 3: "#7c3aed", 8: "#b7791f" };

function buildFortuneWheel() {
  const wheel = $("#rw-wheel");
  if (!wheel || wheel.dataset.built) return;
  wheel.dataset.built = "1";
  const segs = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0.5, 1, 2, 3, 8];
  const seg = 100 / segs.length;
  const parts = segs.map((m, i) => `${FORTUNE_COLORS[m] || "#444"} ${i * seg}% ${(i + 1) * seg}%`);
  wheel.style.background = `conic-gradient(${parts.join(", ")})`;
  wheel.innerHTML = segs
    .map((m, i) => {
      const angle = i * seg + seg / 2;
      const rad = (angle * Math.PI) / 180;
      const x = 50 + 36 * Math.sin(rad);
      const y = 50 - 36 * Math.cos(rad);
      return `<span class="fortune-label" style="left:${x}%;top:${y}%">${m > 0 ? "×" + String(m).replace(".", ",") : "✖"}</span>`;
    })
    .join("");
}

let rwSpinning = false;

async function rwSpin() {
  if (rwSpinning) return;
  if (!state.roue.bet) return msg("#rw-message", T("Choisis d'abord une mise."));
  rwSpinning = true;
  const wheel = $("#rw-wheel");
  $("#rw-result").classList.add("hidden");
  msg("#rw-message", T("La roue tourne… suspense !"));
  Sfx.spin();
  let data;
  try {
    data = await api("/api/roue/play", { amount: state.roue.bet });
  } catch (e) {
    rwSpinning = false;
    return msg("#rw-message", e.message);
  }
  const seg = 360 / 16;
  const current = (Number(wheel.dataset.angle) || 0) % 360;
  const targetMod = (360 - (data.index * seg + seg / 2)) % 360;
  const target = current + 360 * 4 + ((targetMod - current + 360) % 360);
  wheel.dataset.angle = String(target);
  wheel.style.transform = `rotate(${target}deg)`;
  for (let i = 0; i < 14; i++) setTimeout(() => Sfx.tick(), i * 200);
  await sleep(3100);
  const res = $("#rw-result");
  res.textContent = data.mult > 0 ? `×${String(data.mult).replace(".", ",")}` : "×0";
  res.classList.remove("hidden", "big", "none");
  res.classList.add(data.mult >= 8 ? "big" : data.mult > 0 ? "" : "none");
  if (data.won) {
    msg("#rw-message", T(`La roue s'arrête sur ×${String(data.mult).replace(".", ",")} : +${data.payout} 🎩 !`));
    confetti(data.mult >= 8 ? 90 : 40);
    Sfx.bigWin();
    Jemo.say(data.mult >= 8 ? "roue_big" : "roue_win");
  } else {
    msg("#rw-message", T("×0… le segment rouge du suspense. Retente !"));
    Sfx.lose();
    Jemo.say("roue_lose");
  }
  finishRound(data.payout - state.roue.bet, "roue");
  rwSpinning = false;
}

/* ===== Craps 🎯 ===== */

let cpBusy = false;

async function cpPlay(side) {
  if (cpBusy) return;
  if (!state.craps.bet) return msg("#cp-message", T("Choisis d'abord une mise."));
  cpBusy = true;
  const dice = $("#cp-dice");
  dice.innerHTML = '<span class="die rolling">🎲</span><span class="die rolling">🎲</span>';
  msg("#cp-message", T("Les dés roulent…"));
  Sfx.spin();
  let data;
  try {
    data = await api("/api/craps/play", { amount: state.craps.bet, side });
  } catch (e) {
    cpBusy = false;
    return msg("#cp-message", e.message);
  }
  $("#cp-rolls").innerHTML = "";
  for (const total of data.rolls) {
    await sleep(450);
    const a = Math.min(6, Math.max(1, Math.round(total / 2)));
    const b = Math.max(1, total - a);
    dice.innerHTML = `<span class="die">${DICE_FACES[a - 1]}</span><span class="die">${DICE_FACES[b - 1]}</span>`;
    const chipEl = document.createElement("span");
    chipEl.className = "craps-roll";
    chipEl.textContent = total;
    $("#cp-rolls").appendChild(chipEl);
    Sfx.card();
  }
  $("#cp-point").textContent = data.point ? T(`Point : ${data.point}`) : "";
  const lines = {
    win: T(`Gagné ! +${data.payout} 🎩`),
    push: T("Douze en Ne passe pas : mise remboursée."),
    lose: T("Perdu… sept out !"),
  };
  msg("#cp-message", lines[data.result] || "");
  if (data.result === "win") {
    confetti(40);
    Sfx.win();
    Jemo.say("craps_win");
  } else if (data.result === "push") {
    Jemo.say("craps_push");
  } else {
    Sfx.lose();
    Jemo.say("craps_lose");
  }
  finishRound(data.payout - state.craps.bet, "craps");
  cpBusy = false;
}

/* ===== Mines 💣 ===== */

function buildMines() {
  const grid = $("#mn-grid");
  if (!grid || grid.children.length) return;
  grid.innerHTML = Array.from({ length: 9 }, (_, i) => `<button class="mine-cell" data-cell="${i}">?</button>`).join("");
  grid.addEventListener("click", (e) => {
    const cell = e.target.closest(".mine-cell");
    if (cell) mnDig(Number(cell.dataset.cell));
  });
}

let mnBusy = false;

async function mnDig(cellIndex) {
  if (mnBusy) return;
  if (!state.mines.bet) return msg("#mn-message", T("Choisis d'abord une mise."));
  mnBusy = true;
  const grid = $("#mn-grid");
  grid.querySelectorAll(".mine-cell").forEach((c) => {
    c.classList.remove("safe", "boom", "mine");
    c.disabled = true;
  });
  msg("#mn-message", T("Creusage en cours…"));
  let data;
  try {
    data = await api("/api/mines/play", { amount: state.mines.bet, pick: cellIndex });
  } catch (e) {
    grid.querySelectorAll(".mine-cell").forEach((c) => (c.disabled = false));
    mnBusy = false;
    return msg("#mn-message", e.message);
  }
  const cell = grid.querySelector(`[data-cell="${cellIndex}"]`);
  await sleep(600);
  grid.querySelectorAll(".mine-cell").forEach((c, i) => {
    if (data.bombs.includes(i)) {
      c.textContent = "💣";
      c.classList.add("mine");
    } else {
      c.textContent = "💎";
      c.classList.add("safe");
    }
  });
  if (data.hit) {
    cell.classList.add("boom");
    Sfx.boom();
    Sfx.lose();
    Jemo.say("mines_boom");
    msg("#mn-message", T("💥 Mine ! Toute la mise part en fumée…"));
  } else {
    cell.classList.add("safe");
    Sfx.win();
    Jemo.say("mines_safe");
    msg("#mn-message", T(`💎 Case sûre ! ×1,4 : +${data.payout} 🎩`));
  }
  finishRound(data.payout - state.mines.bet, "mines");
  setTimeout(() => {
    grid.querySelectorAll(".mine-cell").forEach((c) => {
      c.textContent = "?";
      c.classList.remove("safe", "boom", "mine");
      c.disabled = false;
    });
  }, 2600);
  mnBusy = false;
}

/* ===== Poker flash 🃏 ===== */

let pfBusy = false;

async function pfPlay(choice) {
  if (pfBusy) return;
  if (!state.pflash.bet) return msg("#pf-message", T("Choisis d'abord une mise."));
  pfBusy = true;
  const hand = $("#pf-hand");
  hand.innerHTML = [0, 1, 2, 3, 4].map(() => '<div class="card back">?</div>').join("");
  $("#pf-label").textContent = "";
  msg("#pf-message", T("Distribution des 5 cartes…"));
  Sfx.spin();
  let data;
  try {
    data = await api("/api/pflash/play", { amount: state.pflash.bet, choice });
  } catch (e) {
    pfBusy = false;
    return msg("#pf-message", e.message);
  }
  for (let i = 0; i < 5; i++) {
    await sleep(280);
    hand.children[i].outerHTML = cardHTML(data.hand[i]);
    Sfx.card();
  }
  await sleep(400);
  $("#pf-label").textContent = data.label;
  $("#pf-label").classList.toggle("won", data.won);
  if (data.won) {
    msg("#pf-message", T(`${data.label} ! Pari gagnant : +${data.payout} 🎩`));
    confetti(40);
    Sfx.bigWin();
    Jemo.say("pflash_win");
  } else {
    msg("#pf-message", T(`${data.label}… pas ta combinaison. Retente !`));
    Sfx.lose();
    Jemo.say("pflash_lose");
  }
  finishRound(data.payout - state.pflash.bet, "pflash");
  pfBusy = false;
}

document.querySelectorAll(".pf-btn").forEach((b) => b.addEventListener("click", () => pfPlay(b.dataset.choice)));

/* ===== Défi 7 7️⃣ ===== */

let d7Busy = false;

async function d7Play(choice) {
  if (d7Busy) return;
  if (!state.defi7.bet) return msg("#d7-message", T("Choisis d'abord une mise."));
  d7Busy = true;
  const area = $("#d7-dice");
  area.innerHTML = '<span class="die rolling">🎲</span><span class="die rolling">🎲</span>';
  $("#d7-total").textContent = "";
  msg("#d7-message", T("Les dés roulent…"));
  Sfx.spin();
  let data;
  try {
    data = await api("/api/defi7/play", { amount: state.defi7.bet, choice });
  } catch (e) {
    d7Busy = false;
    return msg("#d7-message", e.message);
  }
  await sleep(800);
  area.innerHTML = data.dice.map((v) => `<span class="die">${DICE_FACES[v - 1]}</span>`).join("");
  $("#d7-total").textContent = `= ${data.total}`;
  $("#d7-total").classList.toggle("won", data.won);
  if (data.won) {
    msg("#d7-message", T(`Total ${data.total} : pari gagné ×${data.mult} ! +${data.payout} 🎩`));
    confetti(data.mult >= 5 ? 60 : 35);
    Sfx.bigWin();
    Jemo.say("defi7_win");
  } else {
    msg("#d7-message", T(`Total ${data.total}… hors de ta zone. Retente !`));
    Sfx.lose();
    Jemo.say("defi7_lose");
  }
  finishRound(data.payout - state.defi7.bet, "defi7");
  d7Busy = false;
}

document.querySelectorAll(".d7-btn").forEach((b) => b.addEventListener("click", () => d7Play(b.dataset.choice)));

/* ===== Pair ou impair 🔢 ===== */

let piBusy = false;

async function piPlay(choice) {
  if (piBusy) return;
  if (!state.parimp.bet) return msg("#pi-message", T("Choisis d'abord une mise."));
  piBusy = true;
  const numEl = $("#pi-num");
  $("#pi-verdict").textContent = "";
  numEl.classList.remove("parimp-win", "parimp-lose");
  msg("#pi-message", T("Le tirage tourne…"));
  Sfx.spin();
  let data;
  try {
    data = await api("/api/parimp/play", { amount: state.parimp.bet, choice });
  } catch (e) {
    piBusy = false;
    return msg("#pi-message", e.message);
  }
  for (let i = 0; i < 10; i++) {
    numEl.textContent = String(1 + Math.floor(Math.random() * 20));
    await sleep(90);
  }
  numEl.textContent = String(data.number);
  numEl.classList.add(data.won ? "parimp-win" : "parimp-lose");
  $("#pi-verdict").textContent = data.number % 2 === 0 ? T("Pair") : T("Impair");
  if (data.won) {
    msg("#pi-message", T(`${data.number} est ${data.number % 2 === 0 ? "pair" : "impair"} : gagné ! +${data.payout} 🎩`));
    Sfx.win();
    Jemo.say("parimp_win");
  } else {
    msg("#pi-message", T(`${data.number} est ${data.number % 2 === 0 ? "pair" : "impair"}… perdu !`));
    Sfx.lose();
    Jemo.say("parimp_lose");
  }
  finishRound(data.payout - state.parimp.bet, "parimp");
  piBusy = false;
}

$("#pi-pair").addEventListener("click", () => piPlay("pair"));
$("#pi-impair").addEventListener("click", () => piPlay("impair"));

/* ===== Flipper 🕹️ ===== */

const FLIPPER_BUMPER_SPOTS = [
  [22, 16], [50, 10], [78, 16], [14, 34], [40, 30], [62, 30], [88, 36],
  [26, 50], [52, 46], [76, 52], [38, 64], [66, 64],
];

function buildFlipperTable() {
  const table = $("#fp-table");
  if (!table || table.dataset.built) return;
  table.dataset.built = "1";
  table.insertAdjacentHTML(
    "afterbegin",
    FLIPPER_BUMPER_SPOTS.map((pos, i) => `<div class="flipper-bumper" data-bumper="${i}" style="left:${pos[0]}%;top:${pos[1]}%"><span>${10 + i * 5}</span></div>`).join("") +
      '<div id="fp-ball" class="flipper-ball"></div><div class="flipper-flipper left"></div><div class="flipper-flipper right"></div>',
  );
}

async function animateFlipper(data) {
  const table = $("#fp-table");
  const ball = $("#fp-ball");
  table.querySelectorAll(".flipper-bumper").forEach((b) => b.classList.remove("hit"));
  table.querySelectorAll(".flipper-lane").forEach((l) => l.classList.remove("landed"));
  ball.classList.remove("hidden");
  ball.style.left = "50%";
  ball.style.top = "-4%";
  const bumps = data.bumpers || [];
  for (const bi of bumps) {
    const spot = FLIPPER_BUMPER_SPOTS[bi];
    await sleep(160);
    ball.style.left = `${spot[0]}%`;
    ball.style.top = `${spot[1]}%`;
    const bumper = table.querySelector(`[data-bumper="${bi}"]`);
    bumper.classList.add("hit");
    Sfx.chip();
  }
  await sleep(260);
  const lane = table.querySelector(`.flipper-lane[data-lane="${data.lane}"]`);
  ball.style.top = "88%";
  ball.style.left = `${10 + data.lane * 20}%`;
  lane.classList.add("landed");
}

let fpBusy = false;

async function fpLaunch() {
  if (fpBusy) return;
  if (!state.flipper.bet) return msg("#fp-message", T("Choisis d'abord une mise."));
  fpBusy = true;
  msg("#fp-message", T("Le ressort se comprime…"));
  Sfx.spin();
  let data;
  try {
    data = await api("/api/flipper/launch", { amount: state.flipper.bet, power: state.flipper.power || "moyenne" });
  } catch (e) {
    fpBusy = false;
    return msg("#fp-message", e.message);
  }
  await animateFlipper(data);
  await sleep(500);
  $("#fp-ball").classList.add("hidden");
  if (data.jackpot) {
    msg("#fp-message", T(`JACKPOT FLIPPER ! ${data.hits} bumpers défonnés : +${data.payout} 🎩 !`));
    confetti(90);
    Sfx.bigWin();
    Jemo.say("flipper_jackpot");
    Trophies.unlock("flipper_jackpot");
  } else if (data.won) {
    msg("#fp-message", T(`${data.hits} bumpers touchés, couloir ×${[0, 1, 2, 1, 0][data.lane]} : +${data.payout} 🎩`));
    Sfx.win();
    Jemo.say("flipper_win");
  } else {
    msg("#fp-message", T(`La boule est retombée dans un couloir vide (${data.hits} bumpers quand même)…`));
    Sfx.lose();
    Jemo.say("flipper_lose");
  }
  finishRound(data.payout - state.flipper.bet, "flipper");
  fpBusy = false;
}

document.querySelectorAll(".fp-power").forEach((b) => {
  b.addEventListener("click", () => {
    document.querySelectorAll(".fp-power").forEach((x) => x.classList.remove("selected"));
    b.classList.add("selected");
    state.flipper.power = b.dataset.power;
    Sfx.chip();
  });
});

/* ---------- Clavier (version ordinateur) ---------- */

function activeGame() {
  const active = document.querySelector(".game.active");
  return active ? active.id.replace("game-", "") : null;
}

function togglePokerHold(i) {
  if (state.poker.phase !== "draw") return;
  if (state.poker.holds.has(i)) state.poker.holds.delete(i);
  else state.poker.holds.add(i);
  renderPokerHand(true);
}

/* ===== Carnet de paris \ud83e\uddfe ===== */

let paBusy = false;

function paSelect(choice) {
  state.paris.choice = choice;
  document.querySelectorAll(".paris-prop").forEach((p) => p.classList.toggle("selected", p.dataset.choice === choice));
  Sfx.chip();
}

async function paPlay() {
  if (paBusy) return;
  if (!state.paris.bet) return msg("#pa-message", T("Choisis d'abord une mise."));
  if (!state.paris.choice) return msg("#pa-message", T("Coche une proposition sur le carnet."));
  paBusy = true;
  const reveal = $("#pa-reveal");
  reveal.classList.add("hidden");
  reveal.classList.remove("won", "lost");
  reveal.innerHTML = '<div class="pa-reveal-row"><span class="die rolling">\ud83c\udfb2</span></div>';
  reveal.classList.remove("hidden");
  msg("#pa-message", T("Le croupier r\u00e9sout le pari\u2026"));
  Sfx.spin();
  let data;
  try {
    data = await api("/api/paris/play", { choice: state.paris.choice, amount: state.paris.bet });
  } catch (e) {
    paBusy = false;
    reveal.classList.add("hidden");
    return msg("#pa-message", e.message);
  }
  await sleep(700);
  refreshBalance().catch(() => {});
  let html = "";
  if (data.card) html = cardHTML(data.card, "pa-card");
  else if (data.dice) html = data.dice.map((v) => `<span class="die">${DICE_FACES[v - 1]}</span>`).join("");
  reveal.innerHTML = `<div class="pa-reveal-row">${html}</div><div class="pa-detail">${T(data.detail)}</div>`;
  reveal.classList.toggle("won", data.won);
  reveal.classList.toggle("lost", !data.won);
  if (data.won) {
    msg("#pa-message", T(`Pari gagn\u00e9 : ${data.label} \u00d7${data.odds} ! +${data.payout} \ud83c\udfa9 \ud83c\udf89`));
    Jemo.say("paris_win", { amount: data.payout });
    if (state.paris.choice === "as") Trophies.unlock("paris_as");
    if (data.payout >= state.paris.bet * 4) confetti(70);
  } else {
    msg("#pa-message", T(`Perdu\u2026 ${data.label} ne sort pas. Le carnet se referme.`));
    Jemo.say("paris_lose");
  }
  finishRound(data.payout - state.paris.bet, "paris");
  paBusy = false;
}

document.addEventListener("keydown", (e) => {
  if (e.repeat || e.target.tagName === "INPUT") return;
  const game = activeGame();
  const key = e.key.toLowerCase();

  if (e.key === " ") {
    e.preventDefault();
    if (game === "blackjack") {
      if (!$("#bj-deal").classList.contains("hidden")) bjDeal();
    } else if (game === "poker") {
      if (!$("#pk-draw").classList.contains("hidden")) pkDraw();
      else pkDeal();
    } else if (game === "roulette" && !$("#rl-spin").disabled) rlSpin();
    else if (game === "duel") duelPlay();
    else if (game === "slots") slSpin();
    else if (game === "devine" && !$("#dv-guess").classList.contains("hidden")) dvGuess();
    else if (game === "des" && !state.des.spinning) ddRoll();
    else if (game === "yams") ymRoll();
    else if (game === "plinko") plDrop();
    else if (game === "loto" && !$("#lo-play").disabled) loPlay();
    else if (game === "crash" && !state.crash.spinning) crLaunch();
    else if (game === "grattage" && !state.grattage.spinning) grBuy();
    else if (game === "roue" && !rwSpinning) rwSpin();
    else if (game === "craps" && !cpBusy) cpPlay("pass");
    else if (game === "mines" && !mnBusy) mnDig(4);
    else if (game === "flipper" && !fpBusy) fpLaunch();
    else if (game === "paris" && !paBusy) paPlay();
    return;
  }

  if (game === "blackjack" && !$("#bj-hit").classList.contains("hidden")) {
    if (key === "t") bjAction("hit");
    else if (key === "r") bjAction("stand");
    else if (key === "d") bjAction("double");
  } else if (game === "poker" && "12345".includes(key)) {
    togglePokerHold(Number(key) - 1);
  } else if (key === "n" && game === "duel") {
    duelNew();
  } else if (game === "hilo") {
    if (key === "h") hiloGuess("up");
    else if (key === "b") hiloGuess("down");
    else if (key === "e") hiloCashout();
  }
});

/* ---------- Init ---------- */

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".game").forEach((g) => g.classList.remove("active"));
    tab.classList.add("active");
    $(`#game-${tab.dataset.game}`).classList.add("active");
  });
});

setupChips();
buildRouletteBoard();
buildRouletteWheel();
document.querySelectorAll(".btn.outside").forEach((b) => {
  b.addEventListener("click", () => selectOutside(b.dataset.bet));
});

$("#bj-deal").addEventListener("click", bjDeal);
$("#bj-hit").addEventListener("click", () => bjAction("hit"));
$("#bj-stand").addEventListener("click", () => bjAction("stand"));
$("#bj-double").addEventListener("click", () => bjAction("double"));

$("#bc-player").addEventListener("click", () => bcPlay("player"));
$("#bc-banker").addEventListener("click", () => bcPlay("banker"));
$("#bc-tie").addEventListener("click", () => bcPlay("tie"));

$("#pk-deal").addEventListener("click", pkDeal);
$("#pk-draw").addEventListener("click", pkDraw);

$("#dl-new").addEventListener("click", duelNew);
$("#dl-flip").addEventListener("click", duelPlay);

document.querySelectorAll(".bank-btn").forEach((btn) => {
  btn.addEventListener("click", () => bankExchange(btn.dataset.dir, Number(btn.dataset.amount)));
});

document.querySelectorAll("#rl-controls .variant").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#rl-controls .variant").forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    state.roulette.variant = btn.dataset.variant;
    buildRouletteBoard();
    buildRouletteWheel();
  });
});

$("#sl-spin").addEventListener("click", slSpin);

$("#hl-start").addEventListener("click", hiloStart);
$("#hl-up").addEventListener("click", () => hiloGuess("up"));
$("#hl-down").addEventListener("click", () => hiloGuess("down"));
$("#hl-cashout").addEventListener("click", hiloCashout);

$("#btn-bonus").addEventListener("click", async () => {
  try {
    const data = await api("/api/bonus");
    if (data.claimed) {
      Jemo.say("bonus", { amount: data.amount, streak: data.streak });
      Sfx.bigWin();
      confetti(50);
      if (data.streak >= 3) Trophies.unlock("loyal");
    } else {
      Jemo.say("bonus_already");
    }
  } catch (e) {
    /* pas de message bloquant pour le bonus */
  }
});

$("#sh-items").addEventListener("click", (e) => {
  const btn = e.target.closest(".shop-buy");
  if (btn && !btn.disabled) shopBuy(btn.dataset.item);
});

$("#rl-spin").addEventListener("click", rlSpin); /* le son de roue est joué dans rlSpin */

$("#btn-stats").addEventListener("click", () => {
  $("#stats-panel").classList.toggle("hidden");
});

$("#btn-recharge").addEventListener("click", async () => {
  await api("/api/recharge");
  Jemo.say("recharge");
});

Stats.render();
refreshBalance();
loadShop();

/* ---------- Init des builds graphiques des nouveaux jeux (en fin de fichier) ---------- */

buildFortuneWheel();
buildMines();
buildFlipperTable();

$("#cr-launch").addEventListener("click", crLaunch);
$("#gr-buy").addEventListener("click", grBuy);
$("#rw-spin").addEventListener("click", rwSpin);
$("#cp-pass").addEventListener("click", () => cpPlay("pass"));
$("#cp-dont").addEventListener("click", () => cpPlay("dont_pass"));
$("#fp-launch").addEventListener("click", fpLaunch);

$("#pa-grid").addEventListener("click", (e) => {
  const prop = e.target.closest(".paris-prop");
  if (prop) paSelect(prop.dataset.choice);
});
$("#pa-play").addEventListener("click", () => paPlay());

