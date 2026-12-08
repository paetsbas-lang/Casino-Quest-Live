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

  function record(net) {
    stats.rounds += 1;
    if (net > stats.biggest) stats.biggest = net;
    if (net > 0) {
      stats.streak += 1;
      stats.best = Math.max(stats.best, stats.streak);
    } else if (net < 0) {
      stats.streak = 0;
    }
    save();
  }

  return { record, render };
})();

function finishRound(net) {
  Stats.record(net);
  if (net >= 500) {
    Sfx.bigWin();
    confetti(80);
  } else if (net > 0) Sfx.win();
  else if (net < 0) Sfx.lose();
}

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
const BET_DISPLAY = { blackjack: "bj", baccarat: "bc", poker: "pk", roulette: "rl", slots: "sl", hilo: "hi" };

function setBet(game, amount) {
  state[game].bet = amount;
  const display = $(`#${BET_DISPLAY[game]}-bet`);
  if (display) display.textContent = amount;
}

const GAME_BY_PREFIX = { bj: "blackjack", bc: "baccarat", pk: "poker", rl: "roulette", sl: "slots", hl: "hilo" };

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

function renderVault(data) {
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
    if (data.result === "blackjack") Jemo.say("blackjack_win");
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
  const won = data.betType === data.winner;
  msg("#bc-message", `${names[data.winner]} gagne — ${won ? `tu gagnes ${data.payout} jetons 🎉` : "perdu…"}`);
  if (data.winner === "tie") Jemo.say("baccarat_tie");
  else if (data.winner === "player") Jemo.say("baccarat_player");
  else Jemo.say("baccarat_banker");
  finishRound(data.payout - state.baccarat.bet);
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
    if (data.multiplier >= 250) Jemo.say("poker_royal");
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
  const face = document.querySelector(".jemo-face");
  if (face) face.textContent = items.includes("couronne_jemo") ? "👑" : "🎩";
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
      Jemo.say("bonus", { amount: data.amount });
      Sfx.bigWin();
      confetti(50);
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
