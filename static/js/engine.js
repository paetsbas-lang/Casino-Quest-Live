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
    return { player, banker, playerTotal: pt, bankerTotal: bt, winner, payout, betType };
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
    badge_vip: { name: "Badge VIP", emoji: "🏅️", description: "Un badge doré affiché à côté de ton coffre.", price: 500, currency: "jetons" },
    couronne_jemo: { name: "Couronne pour Jemo", emoji: "👑", description: "Jemo arbore une couronne royale.", price: 5, currency: "pieces" },
    theme_or: { name: "Thème Or massif", emoji: "✨", description: "Interface aux reflets dorés.", price: 8, currency: "pieces" },
    theme_neon: { name: "Thème Néon", emoji: "💜", description: "Ambiance casino de nuit, lumières néon.", price: 1, currency: "diamants" },
    porte_bonheur: { name: "Jemo Porte-Bonheur", emoji: "😎", description: "Jemo chausse ses lunettes noires et double tes chances de prix surprise !", price: 2, currency: "diamants" },
    theme_minuit: { name: "Thème Minuit", emoji: "🌌", description: "Table de jeu sous les étoiles, bleu nuit profond.", price: 3, currency: "pieces" },
    theme_aurore: { name: "Thème Aurore", emoji: "🌅", description: "Le casino au petit matin, reflets cuivrés.", price: 6, currency: "pieces" },
    des_dore: { name: "Dés dorés", emoji: "🎲", description: "Des dés luisants d'or pour le Yam's et le duel de dés.", price: 4, currency: "pieces" },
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

  /* ---------- Bonus quotidien (série de visites : jusqu'à doublé) ---------- */
  const BONUS_BASE = 200;
  R["/api/bonus"] = () => {
    const today = new Date().toISOString().slice(0, 10);
    if (wallet.last_bonus === today) return { ok: true, claimed: false, amount: 0, streak: wallet.bonus_streak, ...snapshot() };
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    wallet.bonus_streak = wallet.last_bonus === yesterday ? (wallet.bonus_streak || 0) + 1 : 1;
    const gain = Math.min(BONUS_BASE * 2, BONUS_BASE + 50 * (wallet.bonus_streak - 1));
    wallet.last_bonus = today;
    wallet.balance += gain;
    saveWallet();
    return { ok: true, claimed: true, amount: gain, streak: wallet.bonus_streak, ...snapshot() };
  };

  /* ---------- Profil du joueur ---------- */
  R["/api/profile"] = ({ name, avatar }) => {
    wallet.name = String(name || "").trim().slice(0, 30);
    wallet.avatar = String(avatar || "").trim().slice(0, 4);
    saveWallet();
    return { ok: true, ...snapshot() };
  };

  /* ---------- Prix surprise ---------- */
  R["/api/prize"] = () => {
    const lucky = wallet.items.includes("porte_bonheur");
    const amount = lucky ? 80 + Math.floor(Math.random() * 521) : 40 + Math.floor(Math.random() * 361);
    wallet.balance += amount;
    saveWallet();
    return { ok: true, amount, ...snapshot() };
  };

  /* ---------- Devine le chiffre ---------- */
  const DEVINE_MAX = 50;
  const DEVINE_TRIES = 7;
  R["/api/devine/start"] = ({ bet }) => {
    if (!(Number.isInteger(bet) && bet > 0 && bet <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(bet);
    games.devine = { bet, target: 1 + Math.floor(Math.random() * DEVINE_MAX), tries_left: DEVINE_TRIES, history: [], phase: "play", return: 0 };
    return { ok: true, balance: wallet.balance, bet, tries_left: DEVINE_TRIES, history: [], phase: "play", return: 0, target: null };
  };
  R["/api/devine/guess"] = ({ value }) => {
    const s = games.devine;
    if (!s) throw new Error("Lance d'abord une partie.");
    if (s.phase !== "play") throw new Error("La partie est déjà terminée.");
    if (!(Number.isInteger(value) && value >= 1 && value <= DEVINE_MAX)) throw new Error(`Choisis un nombre entre 1 et ${DEVINE_MAX}.`);
    s.tries_left -= 1;
    if (value === s.target) {
      s.phase = "done";
      s.return = Math.floor(s.bet * (2 + 0.5 * s.tries_left));
      s.history.push([value, "egal"]);
      delete games.devine;
      return { ok: true, balance: wallet.balance, hint: "egal", phase: "done", won: true, return: s.return, target: s.target, tries_left: s.tries_left, history: s.history };
    }
    const hint = value < s.target ? "plus_haut" : "plus_bas";
    s.history.push([value, hint]);
    if (s.tries_left <= 0) {
      s.phase = "done";
      s.return = 0;
      delete games.devine;
      return { ok: true, balance: wallet.balance, hint, phase: "done", won: false, return: 0, target: s.target, tries_left: 0, history: s.history };
    }
    return { ok: true, balance: wallet.balance, hint, phase: "play", won: false, return: 0, tries_left: s.tries_left, history: s.history };
  };

  /* ---------- Duel de dés ---------- */
  R["/api/des/play"] = ({ amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(amount);
    const roll = () => [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
    const player = roll();
    const jemo = roll();
    const pt = player[0] + player[1];
    const jt = jemo[0] + jemo[1];
    let result, payout;
    if (pt === jt) {
      result = "push"; payout = amount;
    } else if (pt > jt) {
      result = "win"; payout = player[0] === player[1] ? amount * 3 : amount * 2;
    } else {
      result = "lose"; payout = 0;
    }
    credit(payout);
    return { ok: true, balance: wallet.balance, player, jemo, playerTotal: pt, jemoTotal: jt, result, payout };
  };

  /* ---------- Solitaire Casino (Golf) ---------- */
  const golfAdjacent = (a, b) => {
    const ia = RANKS.indexOf(a);
    const ib = RANKS.indexOf(b);
    const diff = Math.abs(ia - ib);
    return diff === 1 || diff === RANKS.length - 1;
  };
  function golfPublic(s) {
    const mult = s.cleared === 25 ? 5 : 4 * s.cleared / 25;
    return { bet: s.bet, columns: s.columns, waste: s.waste, stock: s.stock.length, cleared: s.cleared, phase: s.phase, return: s.return, potential: Math.floor(s.bet * mult) };
  }
  R["/api/golf/start"] = ({ bet }) => {
    if (!(Number.isInteger(bet) && bet > 0 && bet <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(bet);
    const deck = newDeck();
    const columns = [0, 1, 2, 3, 4].map((i) => deck.slice(i * 5, i * 5 + 5));
    games.golf = { bet, columns, waste: deck[25], stock: deck.slice(26), cleared: 0, phase: "play", return: null };
    return { ok: true, balance: wallet.balance, ...golfPublic(games.golf) };
  };
  R["/api/golf/play"] = ({ action, col }) => {
    const s = games.golf;
    if (!s) throw new Error("Lance d'abord une partie.");
    if (s.phase !== "play") throw new Error("La manche est terminée.");
    if (action === "cashout") {
      s.phase = "done";
      s.return = s.cleared === 25 ? s.bet * 5 : Math.floor(s.bet * 4 * s.cleared / 25);
      credit(s.return);
      delete games.golf;
      return { ok: true, balance: wallet.balance, ...golfPublic(s), finished: true, return: s.return };
    }
    if (action === "stock") {
      if (!s.stock.length) throw new Error("Le talon est vide.");
      s.waste = s.stock.shift();
      return { ok: true, balance: wallet.balance, ...golfPublic(s), waste: s.waste };
    }
    const c = Number(col);
    if (!(Number.isInteger(c) && c >= 0 && c <= 4)) throw new Error("Colonne invalide.");
    const pile = s.columns[c];
    if (!pile.length) throw new Error("Cette colonne est vide.");
    const card = pile[pile.length - 1];
    if (!golfAdjacent(card[0], s.waste[0])) throw new Error("Cette carte n'est ni juste au-dessus ni juste en dessous de la carte visible.");
    pile.pop();
    s.waste = card;
    s.cleared += 1;
    const finished = s.columns.every((p) => !p.length);
    if (finished) {
      s.phase = "done";
      s.return = s.bet * 5;
      credit(s.return);
      delete games.golf;
      return { ok: true, balance: wallet.balance, ...golfPublic(s), finished: true, card, return: s.return };
    }
    return { ok: true, balance: wallet.balance, ...golfPublic(s), card, finished: false };
  };

  /* ---------- Plinko ---------- */
  const PLINKO_MULTS = [15, 4, 1, 0.5, 0.2, 0.5, 1, 4, 15];
  R["/api/plinko/drop"] = ({ amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(amount);
    const path = [0, 0, 0, 0, 0, 0, 0, 0].map(() => Math.floor(Math.random() * 2));
    const bucket = path.reduce((a, b) => a + b, 0);
    const payout = Math.floor(amount * PLINKO_MULTS[bucket]);
    credit(payout);
    return { ok: true, balance: wallet.balance, path, bucket, mult: PLINKO_MULTS[bucket], payout };
  };

  /* ---------- Yam's Express ---------- */
  function yamsEvaluate(dice) {
    const counts = {};
    dice.forEach((v) => (counts[v] = (counts[v] || 0) + 1));
    const desc = Object.values(counts).sort((a, b) => b - a);
    const uniq = [...new Set(dice)].sort((a, b) => a - b);
    if (desc[0] === 5) return ["Yams", 30];
    if (desc[0] === 4) return ["Carré", 10];
    if (desc[0] === 3 && desc[1] === 2) return ["Full", 5];
    if (JSON.stringify(uniq) === JSON.stringify([1, 2, 3, 4, 5]) || JSON.stringify(uniq) === JSON.stringify([2, 3, 4, 5, 6])) return ["Grande suite", 4];
    if (desc[0] === 3) return ["Brelan", 2];
    if (desc[0] === 2 && desc[1] === 2) return ["Double paire", 1];
    return [null, 0];
  }
  R["/api/yams/roll"] = ({ amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(amount);
    const dice = [0, 0, 0, 0, 0].map(() => 1 + Math.floor(Math.random() * 6));
    const [combination, mult] = yamsEvaluate(dice);
    const payout = amount * mult;
    credit(payout);
    return { ok: true, balance: wallet.balance, dice, combination, mult, payout, won: payout > 0 };
  };

  /* ---------- Loto Express ---------- */
  const LOTO_MULTS = [0, 0, 3, 12, 100, 500];
  R["/api/loto/play"] = ({ picks, amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    if (!Array.isArray(picks) || picks.length !== 5) throw new Error("Choisis exactement 5 numéros.");
    const clean = [...new Set(picks.map(Number))];
    if (clean.length !== 5 || !clean.every((p) => Number.isInteger(p) && p >= 1 && p <= 30)) throw new Error("Numéros distincts entre 1 et 30 attendus.");
    debit(amount);
    const pool = Array.from({ length: 30 }, (_, i) => i + 1);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const drawn = pool.slice(0, 5).sort((a, b) => a - b);
    const hits = drawn.filter((n) => clean.includes(n)).length;
    const payout = amount * LOTO_MULTS[hits];
    credit(payout);
    return { ok: true, balance: wallet.balance, picks: [...clean].sort((a, b) => a - b), drawn, hits, mult: LOTO_MULTS[hits], payout, won: payout > 0 };
  };

  /* ---------- Pile ou Face ---------- */
  R["/api/flip/play"] = ({ choice, amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    if (!["pile", "face"].includes(choice)) throw new Error("Choisis pile ou face.");
    debit(amount);
    const side = Math.random() < 0.5 ? "pile" : "face";
    const won = side === choice;
    const payout = won ? amount * 2 : 0;
    credit(payout);
    return { ok: true, balance: wallet.balance, side, won, payout };
  };

  /* ---------- Chifoumi ---------- */
  const RPS_MOVES = ["pierre", "feuille", "ciseaux"];
  const RPS_BEATS = { pierre: "ciseaux", feuille: "pierre", ciseaux: "feuille" };
  R["/api/chifoumi/play"] = ({ move, amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    if (!RPS_MOVES.includes(move)) throw new Error("Coup inconnu : pierre, feuille ou ciseaux.");
    debit(amount);
    const jemo = RPS_MOVES[Math.floor(Math.random() * 3)];
    let result, payout;
    if (move === jemo) { result = "push"; payout = amount; }
    else if (RPS_BEATS[move] === jemo) { result = "win"; payout = amount * 2; }
    else { result = "lose"; payout = 0; }
    credit(payout);
    return { ok: true, balance: wallet.balance, player: move, jemo, result, payout };
  };

  /* ---------- Memory ---------- */
  function memoryPublic(s) {
    return { bet: s.bet, revealed: s.revealed, pairs: s.pairs, moves: s.moves, phase: s.phase, return: s.return, potential: Math.floor(s.bet * s.pairs / 3) };
  }
  R["/api/memory/start"] = ({ bet }) => {
    if (!(Number.isInteger(bet) && bet > 0 && bet <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(bet);
    const ranks = ["A", "K", "Q", "J", "10", "9"];
    const cards = [];
    ranks.forEach((r, i) => {
      cards.push([r, SUITS[i % 4]]);
      cards.push([r, SUITS[(i + 1) % 4]]);
    });
    shuffle(cards);
    games.memory = { bet, cards, revealed: Array(12).fill(false), first: null, pairs: 0, moves: 0, phase: "play", return: null };
    return { ok: true, balance: wallet.balance, ...memoryPublic(games.memory) };
  };
  R["/api/memory/pick"] = ({ index }) => {
    const s = games.memory;
    if (!s) throw new Error("Lance d'abord une partie.");
    if (s.phase !== "play") throw new Error("La manche est terminée.");
    const i = Number(index);
    if (!(Number.isInteger(i) && i >= 0 && i <= 11)) throw new Error("Carte invalide.");
    if (s.revealed[i] || s.first === i) throw new Error("Cette carte est déjà retournée.");
    const card = s.cards[i];
    if (s.first === null) {
      s.first = i;
      return { ok: true, balance: wallet.balance, ...memoryPublic(s), first: i, card, matched: false, phase: "play" };
    }
    const first = s.first;
    const firstCard = s.cards[first];
    s.first = null;
    s.moves += 1;
    if (firstCard[0] === card[0]) {
      s.revealed[first] = true;
      s.revealed[i] = true;
      s.pairs += 1;
      if (s.pairs === 6) {
        s.phase = "done";
        s.return = s.bet * 2;
        credit(s.return);
        delete games.memory;
        return { ok: true, balance: wallet.balance, ...memoryPublic(s), first, card, second: i, matched: true, phase: "done", return: s.return };
      }
      return { ok: true, balance: wallet.balance, ...memoryPublic(s), first, card, second: i, matched: true, phase: "play", pairs: s.pairs };
    }
    return { ok: true, balance: wallet.balance, ...memoryPublic(s), first, card, second: i, matched: false, phase: "play", pairs: s.pairs };
  };
  R["/api/memory/cashout"] = () => {
    const s = games.memory;
    if (!s) throw new Error("Lance d'abord une partie.");
    if (s.phase !== "play") throw new Error("La manche est terminée.");
    s.phase = "done";
    s.return = Math.floor(s.bet * s.pairs / 3);
    credit(s.return);
    delete games.memory;
    return { ok: true, balance: wallet.balance, ...memoryPublic(s) };
  };

  /* ---------- Course de chevaux ---------- */
  R["/api/horses/race"] = ({ horse, amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    if (!(Number.isInteger(horse) && horse >= 1 && horse <= 6)) throw new Error("Choisis un cheval entre 1 et 6.");
    debit(amount);
    const positions = [0, 0, 0, 0, 0, 0];
    const snapshots = [[...positions]];
    let winner = null;
    for (let round = 0; round < 200 && winner === null; round++) {
      for (let i = 0; i < 6; i++) if (positions[i] < 12) positions[i] += 1 + Math.floor(Math.random() * 3);
      snapshots.push([...positions]);
      if (Math.max(...positions) >= 12) winner = positions.indexOf(Math.max(...positions)) + 1;
    }
    const won = winner === horse;
    const payout = won ? Math.floor(amount * 5.5) : 0;
    credit(payout);
    return { ok: true, balance: wallet.balance, horse, winner, snapshots, won, payout };
  };

  /* ---------- Mini-jeux casino-v2 + Flipper ---------- */
  const CRASH_TARGETS = { x15: 1.5, x2: 2, x3: 3, x5: 5 };
  R["/api/crash/play"] = ({ target, amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    if (!(target in CRASH_TARGETS)) throw new Error("Objectif inconnu : x15, x2, x3 ou x5.");
    debit(amount);
    const goal = CRASH_TARGETS[target];
    let crashAt;
    if (Math.random() < 0.4) crashAt = Math.round((1 + Math.random() * 0.3) * 100) / 100;
    else crashAt = Math.round((1 + Math.random() * 4) * 100) / 100;
    const survived = crashAt >= goal;
    const payout = survived ? Math.floor(amount * goal) : 0;
    credit(payout);
    return { ok: true, balance: wallet.balance, target: goal, crash_at: crashAt, survived, payout };
  };

  const SCRATCH_REELS = [["🍒", 30, 3], ["🍋", 10, 5], ["🔔", 5, 12], ["💎", 1, 50]];
  const SCRATCH_POOL = SCRATCH_REELS.flatMap(([sym, weight]) => Array(weight).fill(sym));
  R["/api/scratch/play"] = ({ amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(amount);
    const symbols = [0, 0, 0].map(() => SCRATCH_POOL[Math.floor(Math.random() * SCRATCH_POOL.length)]);
    let mult = 0;
    if (symbols[0] === symbols[1] && symbols[1] === symbols[2]) mult = SCRATCH_REELS.find(([sym]) => sym === symbols[0])[2];
    const payout = amount * mult;
    credit(payout);
    return { ok: true, balance: wallet.balance, symbols, mult, payout, won: payout > 0 };
  };

  const FORTUNE_SEGMENTS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0.5, 1, 2, 3, 8];
  R["/api/roue/play"] = ({ amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(amount);
    const index = Math.floor(Math.random() * FORTUNE_SEGMENTS.length);
    const mult = FORTUNE_SEGMENTS[index];
    const payout = Math.floor(amount * mult);
    credit(payout);
    return { ok: true, balance: wallet.balance, index, mult, payout, won: payout > 0 };
  };

  R["/api/craps/play"] = ({ side, amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    if (!["pass", "dont_pass"].includes(side)) throw new Error("Côté inconnu : passe ou ne passe pas.");
    debit(amount);
    const rolls = [];
    let point = null, payout = 0;
    for (let i = 0; i < 100; i++) {
      const r = 1 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6);
      rolls.push(r);
      if (point === null) {
        if (side === "pass") {
          if (r === 7 || r === 11) { payout = amount * 2; break; }
          if (r === 2 || r === 3 || r === 12) break;
          point = r;
        } else {
          if (r === 2 || r === 3) { payout = amount * 2; break; }
          if (r === 12) { payout = amount; break; }
          if (r === 7 || r === 11) break;
          point = r;
        }
      } else {
        if (r === 7) { payout = side === "dont_pass" ? amount * 2 : 0; break; }
        if (r === point) { payout = side === "pass" ? amount * 2 : 0; break; }
      }
    }
    if (payout === 0 && point !== null && rolls.length >= 100) payout = amount;
    credit(payout);
    const result = payout > amount ? "win" : payout === 0 ? "lose" : "push";
    return { ok: true, balance: wallet.balance, rolls, point, payout, result };
  };

  const MINES_GRID = 9, MINES_COUNT = 3, MINES_MULT = 1.4;
  R["/api/mines/play"] = ({ pick, amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    if (!(Number.isInteger(pick) && pick >= 0 && pick < MINES_GRID)) throw new Error("Choisis une case entre 1 et 9.");
    debit(amount);
    const cells = Array.from({ length: MINES_GRID }, (_, i) => i);
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    const bombs = cells.slice(0, MINES_COUNT).sort((a, b) => a - b);
    const hit = bombs.includes(pick);
    const payout = hit ? 0 : Math.floor(amount * MINES_MULT);
    credit(payout);
    return { ok: true, balance: wallet.balance, pick, bombs, hit, payout };
  };

  R["/api/pflash/play"] = ({ choice, amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    const PFLASH = { paire: [1, 2], double_paire: [2, 3], brelan: [3, 5], quinte: [4, 20], couleur: [5, 25] };
    if (!(choice in PFLASH)) throw new Error("Pari inconnu : paire, double_paire, brelan, quinte ou couleur.");
    debit(amount);
    const deck = newDeck();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const hand = deck.splice(0, 5);
    const counts = {}, suits = new Set(), values = [];
    for (const [rank, suit] of hand) {
      counts[rank] = (counts[rank] || 0) + 1;
      suits.add(suit);
      values.push(RANKS.indexOf(rank));
    }
    values.sort((a, b) => a - b);
    const shape = Object.values(counts).sort((a, b) => b - a);
    const flush = suits.size === 1;
    const straight = new Set(values).size === 5 && values[4] - values[0] === 4;
    let level = 0;
    if (shape[0] === 2) level = 1;
    if (shape.length > 1 && shape[0] === 2 && shape[1] === 2) level = 2;
    if (shape[0] === 3) level = 3;
    if (straight) level = 4;
    if (flush) level = 5;
    const [need, mult] = PFLASH[choice];
    const won = level >= need;
    const payout = won ? amount * mult : 0;
    credit(payout);
    const labels = ["Carte haute", "Paire", "Double paire", "Brelan", "Quinte", "Couleur"];
    return { ok: true, balance: wallet.balance, hand, label: labels[level], level, won, payout };
  };

  R["/api/defi7/play"] = ({ choice, amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    if (!["more", "less", "exact"].includes(choice)) throw new Error("Pari inconnu : plus, moins ou exactement 7.");
    debit(amount);
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
    const total = a + b;
    let won, mult;
    if (choice === "more") { won = total >= 8; mult = 2; }
    else if (choice === "less") { won = total <= 6; mult = 2; }
    else { won = total === 7; mult = 5; }
    const payout = won ? amount * mult : 0;
    credit(payout);
    return { ok: true, balance: wallet.balance, dice: [a, b], total, won, mult, payout };
  };

  R["/api/parimp/play"] = ({ choice, amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    if (!["pair", "impair"].includes(choice)) throw new Error("Choisis pair ou impair.");
    debit(amount);
    const number = 1 + Math.floor(Math.random() * 20);
    const won = (number % 2 === 0) === (choice === "pair");
    const payout = won ? amount * 2 : 0;
    credit(payout);
    return { ok: true, balance: wallet.balance, number, won, payout };
  };

  const FLIPPER_LANES = [0, 1, 2, 1, 0];
  const FLIPPER_POWERS = { douce: [0.35, 0.3, 0.2, 0.1, 0.05], moyenne: [0.15, 0.25, 0.3, 0.2, 0.1], puissante: [0.05, 0.1, 0.2, 0.3, 0.35] };
  const PARIS_PROPS = [
    { id: "rouge", label: "Carte rouge", detail: "\u2665 ou \u2666", odds: 1.9, kind: "card" },
    { id: "noir", label: "Carte noire", detail: "\u2660 ou \u2663", odds: 1.9, kind: "card" },
    { id: "coeur", label: "C\u0153ur", detail: "la carte est un \u2665", odds: 3.8, kind: "card" },
    { id: "figure", label: "Figure", detail: "J, Q ou K", odds: 4.0, kind: "card" },
    { id: "as", label: "As", detail: "l'as, n'importe la couleur", odds: 11.0, kind: "card" },
    { id: "somme7", label: "Somme de 7", detail: "deux d\u00e9s totalisent 7", odds: 5.5, kind: "dice" },
    { id: "double", label: "Double", detail: "les deux d\u00e9s sont identiques", odds: 5.5, kind: "dice" },
    { id: "six", label: "Au moins un 6", detail: "sur les deux d\u00e9s", odds: 3.1, kind: "dice" },
  ];
  R["/api/flipper/launch"] = ({ power, amount }) => {
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    if (!(power in FLIPPER_POWERS)) throw new Error("Puissance inconnue : douce, moyenne ou puissante.");
    debit(amount);
    const weights = FLIPPER_POWERS[power];
    const r = Math.random();
    let lane = weights.length - 1, acc = 0;
    for (let i = 0; i < weights.length; i++) { acc += weights[i]; if (r < acc) { lane = i; break; } }
    const bumpers = [];
    for (let i = 0; i < 12; i++) if (Math.random() < 0.4) bumpers.push(i);
    const base = Math.floor(amount * FLIPPER_LANES[lane]);
    const bonus = Math.floor(amount * 0.03) * bumpers.length;
    const jackpot = bumpers.length >= 9;
    const jackpotGain = jackpot ? Math.floor(amount * 5) : 0;
    const payout = base + bonus + jackpotGain;
    credit(payout);
    return { ok: true, balance: wallet.balance, power, lane, bumpers, hits: bumpers.length, base, bonus, jackpot, jackpot_gain: jackpotGain, payout, won: payout > 0 };
  };

  R["/api/paris/play"] = ({ choice, amount }) => {
    const prop = PARIS_PROPS.find((p) => p.id === choice);
    if (!prop) throw new Error("Pari inconnu : choisis une proposition du carnet.");
    if (!(Number.isInteger(amount) && amount > 0 && amount <= wallet.balance)) throw new Error("Mise invalide ou solde insuffisant.");
    debit(amount);
    if (prop.kind === "card") {
      const [rank, suit] = newDeck().shift();
      let won;
      if (choice === "rouge") won = suit === "\u2665" || suit === "\u2666";
      else if (choice === "noir") won = suit === "\u2660" || suit === "\u2663";
      else if (choice === "coeur") won = suit === "\u2665";
      else if (choice === "figure") won = ["J", "Q", "K"].includes(rank);
      else won = rank === "A";
      const payout = won ? Math.round(amount * prop.odds) : 0;
      credit(payout);
      return { ok: true, balance: wallet.balance, prop: choice, label: prop.label, odds: prop.odds, kind: "card", card: [rank, suit], dice: null, won, payout, detail: `Carte tir\u00e9e : ${rank}${suit}` };
    }
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
    let won;
    if (choice === "somme7") won = a + b === 7;
    else if (choice === "double") won = a === b;
    else won = a === 6 || b === 6;
    const payout = won ? Math.round(amount * prop.odds) : 0;
    credit(payout);
    return { ok: true, balance: wallet.balance, prop: choice, label: prop.label, odds: prop.odds, kind: "dice", card: null, dice: [a, b], won, payout, detail: `D\u00e9s : ${a} + ${b} = ${a + b}` };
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

  const realFetch = typeof window.fetch === "function"
    ? window.fetch.bind(window)
    : async () => { throw new Error("Réseau indisponible"); };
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
