/* Moteur autonome : réplique la logique du serveur Flask en JS pur.
   Installe un faux fetch() qui route /api/* vers ce moteur — app.js fonctionne tel quel. */
const Engine = (() => {
  const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
  const SUITS = ["♠", "♥", "♦", "♣"];
  const RED = new Set(["♥", "♦"]);
  const DUEL_COLORS = ["rouge", "jaune", "vert", "bleu"];

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const newDeck = () => shuffle(RANKS.flatMap((r) => SUITS.map((s) => [r, s])));

  /* ---------- Portefeuille (localStorage) ---------- */
  const WKEY = "cql-standalone-wallet";
  let wallet = load();
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(WKEY));
      if (d && typeof d.balance === "number") {
        return { balance: d.balance, pieces: d.pieces || 0, diamonds: d.diamonds || 0, items: d.items || [], last_bonus: d.last_bonus || "" };
      }
    } catch {}
    return { balance: 1000, pieces: 0, diamonds: 0, items: [], last_bonus: "" };
  }
  function saveWallet() {
    localStorage.setItem(WKEY, JSON.stringify(wallet));
  }
  const snapshot = () => ({ balance: wallet.balance, pieces: wallet.pieces, diamonds: wallet.diamonds, items: [...wallet.items] });
  function debit(n) {
    if (!(Number.isInteger(n) && n > 0 && n <= wallet.balance)) return false;
    wallet.balance -= n;
    saveWallet();
    return true;
  }
  function credit(n) {
    if (n > 0) {
      wallet.balance += n;
      saveWallet();
    }
  }

  /* ---------- Blackjack ---------- */
  const FACE10 = { "10": 10, J: 10, Q: 10, K: 10 };
  const cardPoints = (r) => (r === "A" ? 11 : FACE10[r] || Number(r));
  function handValue(hand) {
    let total = 0;
    let aces = 0;
    for (const [r] of hand) {
      total += cardPoints(r);
      if (r === "A") aces++;
    }
    while (total > 21 && aces > 0) {
      total -= 10;
      aces--;
    }
    return total;
  }
  const isBJ = (h) => h.length === 2 && handValue(h) === 21;
  function hvDisplay(hand) {
    const total = handValue(hand);
    const hard = hand.reduce((s, [r]) => s + (r === "A" ? 1 : cardPoints(r)), 0);
    return hard < total ? `${hard}/${total}` : String(total);
  }
  function settle(state, result, mult) {
    state.phase = "done";
    state.result = result;
    state.return = result === "push" ? state.bet : result === "lose" ? 0 : Math.round(state.bet * mult);
  }
  function bjStart(bet) {
    const deck = newDeck();
    const state = {
      bet,
      player: [deck.shift(), deck.shift()],
      dealer: [deck.shift(), deck.shift()],
      deck,
      phase: "player",
      result: null,
      return: null,
    };
    const pn = isBJ(state.player);
    const dn = isBJ(state.dealer);
    if (pn || dn) {
      if (pn && dn) settle(state, "push", 1);
      else if (pn) settle(state, "blackjack", 2.5);
      else settle(state, "lose", 0);
    }
    return state;
  }
  function bjPublic(state) {
    const hide = state.phase === "player";
    const dealer = state.dealer.map((c, i) => (hide && i === 1 ? ["?", "?"] : c));
    return {
      bet: state.bet,
      player: state.player,
      dealer,
      phase: state.phase,
      result: state.result,
      return: state.return,
      playerValue: hvDisplay(state.player),
      dealerValue: hide ? "?" : hvDisplay(state.dealer),
    };
  }
  function bjDealerPlays(state) {
    while (handValue(state.dealer) < 17) state.dealer.push(state.deck.shift());
  }
  function bjSettleStand(state) {
    const p = handValue(state.player);
    const d = handValue(state.dealer);
    if (d > 21 || p > d) settle(state, "win", 2);
    else if (p === d) settle(state, "push", 1);
    else settle(state, "lose", 0);
  }

  /* ---------- Baccarat ---------- */
  const bScore = (r) => (["10", "J", "Q", "K"].includes(r) ? 0 : r === "A" ? 1 : Number(r));
  const bTotal = (h) => h.reduce((s, c) => s + bScore(c[0]), 0) % 10;
  function bankerDraws(bt, p3) {
    if (bt <= 2) return true;
    if (bt === 3) return p3 !== 8;
    if (bt === 4) return p3 >= 2 && p3 <= 7;
    if (bt === 5) return p3 >= 4 && p3 <= 7;
    if (bt === 6) return p3 === 6 || p3 === 7;
    return false;
  }
  function baccaratPlay(betType, amount) {
    if (!["player", "banker", "tie"].includes(betType)) throw new Error("Pari invalide.");
    const deck = newDeck();
    const player = [deck.shift(), deck.shift()];
    const banker = [deck.shift(), deck.shift()];
    let pt = bTotal(player);
    let bt = bTotal(banker);
    if (pt < 8 && bt < 8) {
      if (pt <= 5) {
        const third = deck.shift();
        player.push(third);
        pt = bTotal(player);
        if (bankerDraws(bt, bScore(third[0]))) {
          banker.push(deck.shift());
          bt = bTotal(banker);
        }
      } else if (bt <= 5) {
        banker.push(deck.shift());
        bt = bTotal(banker);
      }
    }
    const winner = pt > bt ? "player" : bt > pt ? "banker" : "tie";
    const rates = { player: 2, banker: 1.95, tie: 9 };
    const payout = betType === winner ? Math.floor(amount * rates[winner]) : 0;
    return { player, banker, playerTotal: pt, bankerTotal: bt, winner, payout };
  }

  /* ---------- Poker (Jacks or Better) ---------- */
  const PAYOUTS = [
    ["Quinte flush royale", 250],
    ["Quinte flush", 50],
    ["Carré", 25],
    ["Full", 9],
    ["Couleur", 6],
    ["Quinte", 4],
    ["Brelan", 3],
    ["Double paire", 2],
    ["Paire de valets ou mieux", 1],
  ];
  function pokerEvaluate(hand) {
    const idx = hand.map(([r]) => RANKS.indexOf(r)).sort((a, b) => a - b);
    const suits = new Set(hand.map(([, s]) => s));
    const counts = {};
    idx.forEach((i) => (counts[i] = (counts[i] || 0) + 1));
    const countsDesc = Object.values(counts).sort((a, b) => b - a);
    const flush = suits.size === 1;
    const uniq = [...new Set(idx)];
    const straight =
      uniq.length === 5 && (uniq[4] - uniq[0] === 4 || JSON.stringify(uniq) === JSON.stringify([0, 1, 2, 3, 12]));
    const joB = Object.entries(counts).some(([i, c]) => c === 2 && ["J", "Q", "K", "A"].includes(RANKS[i]));
    if (flush && straight && JSON.stringify(idx) === JSON.stringify([8, 9, 10, 11, 12])) return PAYOUTS[0];
    if (flush && straight) return PAYOUTS[1];
    if (countsDesc[0] === 4) return PAYOUTS[2];
    if (countsDesc[0] === 3 && countsDesc[1] === 2) return PAYOUTS[3];
    if (flush) return PAYOUTS[4];
    if (straight) return PAYOUTS[5];
    if (countsDesc[0] === 3) return PAYOUTS[6];
    if (countsDesc[0] === 2 && countsDesc[1] === 2) return PAYOUTS[7];
    if (joB) return PAYOUTS[8];
    return [null, 0];
  }

  /* ---------- Roulette ---------- */
  const REDN = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const colorOf = (n) => (n === 0 ? "green" : REDN.has(n) ? "red" : "black");
  function betWins(bt, value, n) {
    if (bt === "straight") return n === value;
    if (n === 0) return false;
    const c = colorOf(n);
    if (bt === "red") return c === "red";
    if (bt === "black") return c === "black";
    if (bt === "even") return n % 2 === 0;
    if (bt === "odd") return n % 2 === 1;
    if (bt === "low") return n <= 18;
    if (bt === "high") return n >= 19;
    if (bt === "dozen") return Math.floor((n - 1) / 12) + 1 === value;
    if (bt === "column") return ((n - 1) % 3) + 1 === value;
    return false;
  }
  function rouletteSpin(bt, value, amount, variant = "eu") {
    const us = variant === "us";
    const n = Math.floor(Math.random() * (us ? 38 : 37));
    const straightValue = value === "00" && us ? 37 : value;
    const won = betWins(bt, straightValue, n);
    const rates = { straight: 36, dozen: 3, column: 3 };
    return {
      number: n === 37 ? "00" : n,
      color: n === 37 ? "green" : colorOf(n),
      payout: won ? amount * (rates[bt] || 2) : 0,
      won,
    };
  }

  /* ---------- Duel ---------- */
  const duelValue = (c) => (c[0] === "JOKER" ? 10 : Number(c[0]));
  function duelNewGame() {
    const deck = shuffle(DUEL_COLORS.flatMap((c) => [...Array(10).keys()].map((v) => [String(v), c])).concat(DUEL_COLORS.map((c) => ["JOKER", c])));
    return {
      playerPile: deck.slice(0, 22),
      aiPile: deck.slice(22),
      playerWon: [],
      aiWon: [],
      activeColor: DUEL_COLORS[Math.floor(Math.random() * 4)],
      finished: false,
    };
  }
  function duelPlay(state) {
    if (state.finished) throw new Error("La partie est terminée, lance une nouvelle partie.");
    if (!state.playerPile.length || !state.aiPile.length) throw new Error("Un des tas est vide.");
    const pot = [];
    const flips = [];
    let pc = state.playerPile.shift();
    let ac = state.aiPile.shift();
    pot.push(pc, ac);
    flips.push({ player: pc, ai: ac, war: false });
    let winner = null;
    for (;;) {
      const pv = duelValue(pc);
      const av = duelValue(ac);
      if (pv !== av) {
        winner = pv > av ? "player" : "ai";
        break;
      }
      flips.push({ player: pc, ai: ac, war: true });
      if (!state.playerPile.length || !state.aiPile.length) {
        winner = state.playerPile.length ? "player" : state.aiPile.length ? "ai" : "split";
        break;
      }
      pc = state.playerPile.shift();
      ac = state.aiPile.shift();
      pot.push(pc, ac);
    }
    let bonus = false;
    if (winner === "split") {
      state.playerWon.push(...pot.slice(0, Math.floor(pot.length / 2)));
      state.aiWon.push(...pot.slice(Math.floor(pot.length / 2)));
    } else {
      const won = winner === "player" ? state.playerWon : state.aiWon;
      const lost = winner === "player" ? state.aiWon : state.playerWon;
      won.push(...pot);
      const wc = winner === "player" ? pc : ac;
      if (wc[1] === state.activeColor && lost.length) {
        won.push(lost.pop());
        bonus = true;
      }
    }
    state.activeColor = DUEL_COLORS[Math.floor(Math.random() * 4)];
    state.lastFlips = flips;
    state.lastWinner = winner;
    const finished = !state.playerPile.length || !state.aiPile.length;
    state.finished = finished;
    const finalWinner = finished
      ? state.playerWon.length > state.aiWon.length
        ? "player"
        : state.aiWon.length > state.playerWon.length
          ? "ai"
          : "tie"
      : null;
    return {
      flips,
      winner,
      bonus,
      playerPile: state.playerPile.length,
      aiPile: state.aiPile.length,
      playerWon: state.playerWon.length,
      aiWon: state.aiWon.length,
      activeColor: state.activeColor,
      finished,
      finalWinner,
    };
  }

  /* ---------- Boutique ---------- */
  const SHOP = {
    badge_vip: { name: "Badge VIP", emoji: "🎖️", description: "Un badge doré affiché à côté de ton coffre.", price: 500, currency: "jetons" },
    couronne_jemo: { name: "Couronne pour Jemo", emoji: "👑", description: "Jemo arbore une couronne royale.", price: 5, currency: "pieces" },
    theme_or: { name: "Thème Or massif", emoji: "✨", description: "Interface aux reflets dorés.", price: 8, currency: "pieces" },
    theme_neon: { name: "Thème Néon", emoji: "💜", description: "Ambiance casino de nuit, lumières néon.", price: 1, currency: "diamants" },
  };
  const CEMOJI = { jetons: "🎩", pieces: "🪙", diamants: "💎" };

  /* ---------- États de jeu ---------- */
  const games = {};

  /* ---------- Routeur /api ---------- */
  const R = {};
  R["/api/state"] = () => ({ ok: true, ...snapshot() });
  R["/api/recharge"] = () => {
    wallet.balance += 1000;
    saveWallet();
    return { ok: true, ...snapshot(), recharged: 1000 };
  };
  R["/api/reset"] = () => {
    wallet = { balance: 1000, pieces: 0, diamonds: 0, items: [], last_bonus: "" };
    saveWallet();
    Object.keys(games).forEach((k) => delete games[k]);
    return { ok: true, ...snapshot() };
  };
  R["/api/blackjack/deal"] = ({ bet }) => {
    if (!(Number.isInteger(bet) && bet > 0 && bet <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(bet);
    games.blackjack = bjStart(bet);
    return { ok: true, balance: wallet.balance, ...bjPublic(games.blackjack) };
  };
  R["/api/blackjack/action"] = ({ action }) => {
    const s = games.blackjack;
    if (!s) throw new Error("Aucune manche en cours.");
    if (s.phase !== "player") throw new Error("La manche est déjà terminée.");
    if (action === "hit") {
      s.player.push(s.deck.shift());
      if (handValue(s.player) > 21) settle(s, "lose", 0);
    } else if (action === "stand") {
      bjDealerPlays(s);
      bjSettleStand(s);
    } else if (action === "double") {
      if (s.player.length !== 2) throw new Error("Doubler n'est possible qu'avec deux cartes.");
      if (!debit(s.bet)) throw new Error("Solde insuffisant pour doubler.");
      s.bet *= 2;
      s.player.push(s.deck.shift());
      if (handValue(s.player) > 21) settle(s, "lose", 0);
      else {
        bjDealerPlays(s);
        bjSettleStand(s);
      }
    } else throw new Error("Action inconnue.");
    if (s.phase === "done") credit(s.return);
    return { ok: true, balance: wallet.balance, ...bjPublic(s) };
  };
  R["/api/baccarat/play"] = ({ bet_type, amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(amount);
    const r = baccaratPlay(bet_type, amount);
    credit(r.payout);
    return { ok: true, balance: wallet.balance, betType: bet_type, ...r };
  };
  R["/api/roulette/spin"] = ({ bet_type, value, amount, variant }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    if (!["eu", "us"].includes(variant || "eu")) throw new Error(`Variante inconnue : ${variant}`);
    const us = (variant || "eu") === "us";
    if (bet_type === "straight") {
      if (value === "00") {
        if (!us) throw new Error("Le 00 n'existe qu'en roulette américaine.");
      } else if (!(Number.isInteger(value) && value >= 0 && value <= 36)) throw new Error("Numéro attendu entre 0 et 36.");
    }
    debit(amount);
    const r = rouletteSpin(bet_type, value, amount, variant || "eu");
    credit(r.payout);
    return { ok: true, balance: wallet.balance, betType: bet_type, ...r };
  };

  /* ---------- Machine à sous ---------- */
  const SLOT_REELS = [
    ["🍒", 5, 6],
    ["🍋", 4, 8],
    ["🔔", 3, 12],
    ["⭐", 2, 20],
    ["7️⃣", 1, 50],
    ["💎", 1, 100],
  ];
  const SLOT_POOL = SLOT_REELS.flatMap(([sym, weight]) => Array(weight).fill(sym));
  R["/api/slots/spin"] = ({ amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(amount);
    const reels = [0, 0, 0].map(() => SLOT_POOL[Math.floor(Math.random() * SLOT_POOL.length)]);
    let payout = 0;
    if (reels[0] === reels[1] && reels[1] === reels[2]) {
      payout = amount * SLOT_REELS.find(([sym]) => sym === reels[0])[2];
    } else if (reels.filter((s) => s === "🍒").length === 2) {
      payout = amount * 2;
    }
    credit(payout);
    return { ok: true, balance: wallet.balance, reels, payout, won: payout > 0, mult: payout / amount };
  };

  /* ---------- Hi-Lo (Plus ou Moins) ---------- */
  const HILO_GAIN = 1.85;
  const hiloPotential = (s) => Math.floor(s.bet * Math.pow(HILO_GAIN, s.streak));
  function hiloPublic(s) {
    return { bet: s.bet, current: s.current, streak: s.streak, potential: hiloPotential(s), phase: s.phase, return: s.ret };
  }
  R["/api/hilo/start"] = ({ bet }) => {
    if (!(Number.isInteger(bet) && bet > 0 && bet <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(bet);
    const deck = newDeck();
    games.hilo = { bet, deck, current: deck.shift(), streak: 0, phase: "guess", ret: null };
    return { ok: true, balance: wallet.balance, ...hiloPublic(games.hilo) };
  };
  R["/api/hilo/guess"] = ({ direction }) => {
    const s = games.hilo;
    if (!s) throw new Error("Aucune manche en cours.");
    if (s.phase !== "guess") throw new Error("La manche est déjà terminée.");
    if (!["up", "down"].includes(direction)) throw new Error("Direction inconnue : 'up' ou 'down'.");
    if (!s.deck.length) {
      const fresh = newDeck().filter((c) => c[0] !== s.current[0] || c[1] !== s.current[1]);
      s.deck = fresh.length ? fresh : newDeck();
    }
    const nxt = s.deck.shift();
    const ci = RANKS.indexOf(s.current[0]);
    const ni = RANKS.indexOf(nxt[0]);
    const won = ni === ci || (direction === "up" ? ni > ci : ni < ci);
    if (!won) {
      s.phase = "done";
      s.ret = 0;
      delete games.hilo;
      return { ok: true, balance: wallet.balance, ...hiloPublic(s), won, next_card: nxt, streak: s.streak, return: 0 };
    }
    s.current = nxt;
    s.streak += 1;
    return { ok: true, balance: wallet.balance, ...hiloPublic(s), won, next_card: nxt, streak: s.streak, return: hiloPotential(s) };
  };
  R["/api/hilo/cashout"] = () => {
    const s = games.hilo;
    if (!s) throw new Error("Aucune manche en cours.");
    if (s.phase !== "guess") throw new Error("La manche est déjà terminée.");
    s.phase = "done";
    s.ret = hiloPotential(s);
    credit(s.ret);
    delete games.hilo;
    return { ok: true, balance: wallet.balance, ...hiloPublic(s) };
  };

  /* ---------- Bonus quotidien ---------- */
  R["/api/bonus"] = () => {
    const today = new Date().toISOString().slice(0, 10);
    if (wallet.last_bonus === today) return { ok: true, claimed: false, amount: 0, ...snapshot() };
    wallet.last_bonus = today;
    wallet.balance += 200;
    saveWallet();
    return { ok: true, claimed: true, amount: 200, ...snapshot() };
  };
  R["/api/poker/deal"] = ({ bet }) => {
    if (!(Number.isInteger(bet) && bet > 0 && bet <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(bet);
    const deck = newDeck();
    games.poker = { bet, hand: [deck.shift(), deck.shift(), deck.shift(), deck.shift(), deck.shift()], deck };
    return { ok: true, balance: wallet.balance, hand: games.poker.hand, phase: "draw" };
  };
  R["/api/poker/draw"] = ({ holds }) => {
    const s = games.poker;
    if (!s) throw new Error("Aucune main en cours.");
    holds = [...new Set((holds || []).map(Number))].sort();
    if (holds.some((i) => i < 0 || i > 4)) throw new Error("Index de carte invalide.");
    for (let i = 0; i < 5; i++) if (!holds.includes(i)) s.hand[i] = s.deck.shift();
    const [combination, multiplier] = pokerEvaluate(s.hand);
    const payout = s.bet * multiplier;
    credit(payout);
    delete games.poker;
    return { ok: true, balance: wallet.balance, hand: s.hand, combination, multiplier, payout };
  };
  R["/api/duel/new"] = () => {
    games.duel = duelNewGame();
    return { ok: true, playerPile: 22, aiPile: 22, playerWon: 0, aiWon: 0, activeColor: games.duel.activeColor, finished: false };
  };
  R["/api/duel/play"] = () => {
    if (!games.duel) throw new Error("Lance d'abord une nouvelle partie.");
    return { ok: true, ...duelPlay(games.duel) };
  };
  R["/api/bank/exchange"] = ({ direction, amount }) => {
    const table = {
      jetons_vers_pieces: ["jetons", 10, "pieces", 1],
      pieces_vers_jetons: ["pieces", 1, "jetons", 10],
      pieces_vers_diamants: ["pieces", 10, "diamants", 1],
      diamants_vers_pieces: ["diamants", 1, "pieces", 10],
      jetons_vers_diamants: ["jetons", 100, "diamants", 1],
      diamants_vers_jetons: ["diamants", 1, "jetons", 100],
    };
    const t = table[direction];
    if (!t) throw new Error("Sens d'échange inconnu.");
    if (!(Number.isInteger(amount) && amount > 0)) throw new Error("Quantité invalide.");
    const [src, sPer, dst, tPer] = t;
    const funds = { jetons: wallet.balance, pieces: wallet.pieces, diamants: wallet.diamonds };
    if (funds[src] < amount * sPer) throw new Error("Fonds insuffisants pour cet échange.");
    wallet[src === "jetons" ? "balance" : src] -= amount * sPer;
    wallet[dst === "jetons" ? "balance" : dst] += amount * tPer;
    saveWallet();
    return { ok: true, ...snapshot() };
  };
  R["/api/shop"] = () => ({
    ok: true,
    catalog: Object.entries(SHOP).map(([id, info]) => ({
      id,
      ...info,
      owned: wallet.items.includes(id),
      currency_emoji: CEMOJI[info.currency],
    })),
    ...snapshot(),
  });
  R["/api/shop/buy"] = ({ item_id }) => {
    const item = SHOP[item_id];
    if (!item) throw new Error("Objet inconnu.");
    if (wallet.items.includes(item_id)) throw new Error("Objet déjà possédé.");
    const funds = { jetons: wallet.balance, pieces: wallet.pieces, diamants: wallet.diamonds };
    if (funds[item.currency] < item.price) throw new Error("Fonds insuffisants pour cet achat.");
    wallet[item.currency === "jetons" ? "balance" : item.currency] -= item.price;
    wallet.items.push(item_id);
    saveWallet();
    return { ok: true, ...snapshot(), item: item_id };
  };

  const fakeResponse = (status, data) => ({
    status,
    ok: status < 400,
    json: async () => data,
  });

  const realFetch = window.fetch.bind(window);
  window.fetch = async function (url, opts = {}) {
    const path = String(url).replace(window.location.origin, "").split("?")[0];
    const handler = R[path];
    if (!handler) return realFetch(url, opts);
    let body = {};
    try {
      body = opts.body ? JSON.parse(opts.body) : {};
    } catch {}
    try {
      return fakeResponse(200, handler(body));
    } catch (e) {
      return fakeResponse(400, { ok: false, error: String(e.message || e) });
    }
  };

  return { snapshot };
})();
