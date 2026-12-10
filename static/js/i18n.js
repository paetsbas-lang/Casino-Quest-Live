/* Mode bilingue FR/EN — Casino Quest Live.
   Le dictionnaire traduit les textes de l'interface ; I18n.t(text) sert
   aussi aux messages dynamiques de app.js. La langue est mémorisée
   dans localStorage ("cql-lang") et l'ONGLET 🌐 de la barre du haut
   bascule instantanément. */
const I18n = (() => {
  const EN = {
    /* ---------- Barre du haut & panneaux ---------- */
    "Statistiques": "Statistics",
    "Trophées": "Trophies",
    "Menu des jeux": "Games menu",
    "Plein écran": "Full screen",
    "Bonus quotidien": "Daily bonus",
    "🌐 EN": "🌐 FR",
    "Coups joués :": "Rounds played:",
    "Plus gros gain :": "Biggest win:",
    "Série en cours :": "Current streak:",
    "Meilleure série :": "Best streak:",
    "🎲 Tous les jeux du casino": "🎲 All the casino games",
    "Fermer": "Close",
    "Action principale": "Main action",
    "Tirer": "Hit",
    "Rester": "Stand",
    "Doubler": "Double",
    "Garder une carte": "Hold a card",
    "Nouvelle partie": "New game",
    "Plus haute": "Higher",
    "Plus basse": "Lower",
    "Encaisser": "Cash out",

    /* ---------- Onglets ---------- */
    "🎲 Casino Quest Live": "🎲 Casino Quest Live",
    "♣️ Blackjack": "♣️ Blackjack",
    "♣️ Baccarat": "♣️ Baccarat",
    "♠️ Poker": "♠️ Video poker",
    "🎡 Roulette": "🎡 Roulette",
    "⚔️ Duel": "⚔️ Duel",
    "🎲 Machine à sous": "🎲 Slot machine",
    "⬆️ Hi-Lo": "⬆️ Hi-Lo",
    "🔢 Devine": "🔢 Guess",
    "⚅ Dés": "⚅ Dice duel",
    "⛳ Solitaire": "⛳ Solitaire",
    "🔻 Plinko": "🔻 Plinko",
    "🎲 Yam's": "🎲 Yam's",
    "🎱 Loto": "🎱 Bingo",
    "🪙 Pile ou Face": "🪙 Heads or Tails",
    "✂️ Chifoumi": "✂️ Rock-paper",
    "🧠 Memory": "🧠 Memory",
    "🏇 Chevaux": "🏇 Horses",
    "🚀 Crash": "🚀 Crash",
    "🎟️ Grattage": "🎟️ Scratch",
    "🎡 Roue": "🎡 Wheel",
    "🎯 Craps": "🎯 Craps",
    "💣 Mines": "💣 Mines",
    "🃏 Poker flash": "🃏 Flash poker",
    "7️⃣ Défi 7": "7️⃣ Sevens",
    "🔢 Pair ou impair": "🔢 Odd or even",
    "🕹️ Flipper": "🕹️ Pinball",
    "🧾 Paris": "🧾 Book",
    "🏦 Banque": "🏦 Bank",
    "🛍️ Boutique": "🛍️ Shop",

    /* ---------- Boutons & libellés communs ---------- */
    "Mise :": "Bet:",
    "Distribuer": "Deal",
    "Échanger": "Draw",
    "Lancer la roue": "Spin the wheel",
    "Lancer !": "Spin!",
    "Lancer les dés !": "Roll the dice!",
    "Lancer les 5 dés !": "Roll all 5 dice!",
    "Lâcher la bille !": "Drop the ball!",
    "Talon": "Stock",
    "Retourner !": "Flip!",
    "Tirage !": "Draw!",
    "Course !": "Race!",
    "Envoyer": "Send",
    "Commencer": "Start",
    "Deviner": "Guess",
    "Décoller !": "Blast off!",
    "Acheter un ticket 🎟️": "Buy a ticket 🎟️",
    "Tourner la roue !": "Spin the wheel!",
    "Lancer la boule !": "Launch the ball!",
    "Passe ✅": "Pass ✅",
    "Ne passe pas 🚫": "Don't pass 🚫",
    "Pair 🟢": "Even 🟢",
    "Impair 🟣": "Odd 🟣",
    "Pile": "Heads",
    "Face": "Tails",
    "✊ Pierre": "✊ Rock",
    "✋ Feuille": "✋ Paper",
    "✌️ Ciseaux": "✌️ Scissors",
    "🇪🇺 Européenne": "🇪🇺 European",
    "🇺🇸 Américaine (00)": "🇺🇸 American (00)",
    "Rouge": "Red",
    "Noir": "Black",
    "Pair": "Even",
    "Impair": "Odd",
    "Joueur (×2)": "Player (×2)",
    "Banque (×1,95)": "Banker (×1.95)",
    "Égalité (×9)": "Tie (×9)",
    "Plus de 7 ⬆️": "Over 7 ⬆️",
    "Moins de 7 ⬇️": "Under 7 ⬇️",
    "Exactement 7 🎯 ×5": "Exactly 7 🎯 ×5",
    "Le carnet de paris : choisis une proposition, mise, et croise les doigts !": "The betting book: pick a proposition, place your bet, and cross your fingers!",
    "Valider le pari 🎫": "Place bet 🎫",
    "Choisis d'abord une mise.": "Choose a bet first.",
    "Coche une proposition sur le carnet.": "Tick a proposition on the slip.",
    "Le croupier résout le pari…": "The dealer is settling the bet...",
    "Carte rouge": "Red card",
    "Carte noire": "Black card",
    "Cœur": "Hearts",
    "la carte est un ♥": "the card is a ♥",
    "Figure": "Face card",
    "J, Q ou K": "J, Q or K",
    "As": "Ace",
    "l'as, n'importe la couleur": "the ace, any suit",
    "Somme de 7": "Sum of 7",
    "deux dés totalisent 7": "two dice add up to 7",
    "Double": "Doubles",
    "les deux dés sont identiques": "both dice are identical",
    "Au moins un 6": "At least one 6",
    "sur les deux dés": "across the two dice",
    "Ressort doux": "Soft plunger",
    "Ressort moyen": "Medium plunger",
    "Ressort fort": "Strong plunger",

    /* ---------- Labels de table ---------- */
    "Croupier": "Dealer",
    "Toi": "You",
    "Jemo": "Jemo",
    "Banque": "Banker",
    "Joueur": "Player",
    "Dégagées": "Cleared",
    "En jeu": "At stake",
    "Série :": "Streak:",
    "Gain en jeu :": "Pot in play:",
    "VS": "VS",
    "Atout : rouge": "Trump: red",
    "Atout : jaune": "Trump: yellow",
    "Atout : vert": "Trump: green",
    "Atout : bleu": "Trump: blue",
    "tas": "pile",
    "gagnées": "won",

    /* ---------- Messages de bienvenue / statiques ---------- */
    "Place ta mise pour commencer.": "Place your bet to start.",
    "Choisis ton pari.": "Choose your bet.",
    "Touche une carte pour la garder, puis échange.": "Tap a card to hold it, then draw.",
    "Choisis ton pari puis lance la roue.": "Pick your bet then spin the wheel.",
    "Nouvelle partie, puis retourne une carte !": "New game, then flip a card!",
    "Choisis ta mise et lance les rouleaux !": "Pick your bet and spin the reels!",
    "Place ta mise : une carte va être tirée.": "Place your bet: a card is about to be drawn.",
    "Bienvenue à la banque : 1 🪙 = 10 🎩, 1 💎 = 100 🎩.": "Welcome to the bank: 1 🪙 = 10 🎩, 1 💎 = 100 🎩.",
    "Des objets de prestige, payables en 🎩 🪙 💎.": "Prestige items, payable in 🎩 🪙 💎.",
    "Jemo pense à un nombre entre 1 et 50. Trouve-le en 7 essais : plus tu vas vite, plus tu gagnes (×5 au 1er essai) !": "Jemo is thinking of a number between 1 and 50. Find it in 7 tries: the faster you get it, the more you win (×5 on the first try)!",
    "Deux dés contre deux dés de Jemo : le total le plus fort gagne ×2 (×3 avec un double) !": "Two dice against Jemo's two dice: highest total wins ×2 (×3 with a double)!",
    "Vide les 5 colonnes : chaque carte jouée doit être juste au-dessus ou en dessous de la carte visible !": "Clear the 5 columns: each card you play must be right above or below the visible card!",
    "La bille rebondit dans les clous : les bords paient ×15, le centre presque rien !": "The ball bounces through the pegs: edges pay ×15, the centre almost nothing!",
    "5 dés, un lancer : vise le Yam's (5 dés identiques, ×30) !": "5 dice, one roll: aim for the Yam's (5 of a kind, ×30)!",
    "Coche 5 numéros, puis lance le tirage : 5 bons numéros = ×500 !": "Pick 5 numbers, then draw: 5 good numbers = ×500!",
    "Pile ou face ? Trouve le bon côté : ×2 !": "Heads or tails? Find the right side: ×2!",
    "Pierre, feuille ou ciseaux contre Jemo : gagné ×2, égalité remboursée !": "Rock, paper or scissors against Jemo: win ×2, tie refunded!",
    "Retrouve les 6 paires de cartes : ×2 si tu vas au bout !": "Find the 6 pairs of cards: ×2 if you go all the way!",
    "Choisis ton cheval, mise, et que la course commence !": "Pick your horse, bet, and let the race begin!",
    "Choisis ton objectif de multiplicateur, lance la fusée… et prie pour qu'elle ne explose pas avant !": "Pick your multiplier goal, launch the rocket… and pray it doesn't blow up first!",
    "Trois symboles identiques font gagner : la 💎 paie ×50 !": "Three matching symbols win: 💎 pays ×50!",
    "16 segments, des gains jusqu'à ×8 : tourne la roue de la fortune !": "16 segments, prizes up to ×8: spin the wheel of fortune!",
    "Les vraies règles du craps : 7 ou 11 au premier lancer = gagné en Passe !": "Real craps rules: 7 or 11 on the first roll = Pass line wins!",
    "9 cases, 3 mines cachées : creuse une case sûre et gagne ×1,4 !": "9 cells, 3 hidden mines: dig a safe cell and win ×1.4!",
    "Parie sur la combinaison de tes 5 cartes : la Couleur paie ×25 !": "Bet on your 5-card hand: the Flush pays ×25!",
    "Deux dés : plus de 7, moins de 7, ou le 7 exact qui paie ×5 !": "Two dice: over 7, under 7, or the exact 7 that pays ×5!",
    "Un nombre de 1 à 20 sera tiré : pair ou impair ? ×2 !": "A number from 1 to 20 will be drawn: odd or even? ×2!",
    "Lance la boule avec la puissance choisie : chaque bumper touché ajoute un bonus, tout défonner = JACKPOT !": "Launch the ball with your chosen power: every bumper hit adds a bonus, smash them all = JACKPOT!",
    "Discussion avec Jemo": "Chat with Jemo",
    "Parle à Jemo…": "Talk to Jemo…",

    /* ---------- Messages dynamiques courants (app.js) ---------- */
    "Mise invalide ou solde insuffisant.": "Invalid bet or insufficient balance.",
    "Erreur inattendue": "Unexpected error",
    "Code PIN requis ou invalide.": "PIN required or invalid.",
    "Solde insuffisant !": "Not enough chips!",
    "Choisis d'abord un cheval !": "Pick a horse first!",
    "Coche d'abord 5 numéros !": "First pick 5 numbers!",
  };

  let lang = "fr";
  try { lang = localStorage.getItem("cql-lang") || "fr"; } catch (e) { /* stockage indisponible */ }

  function t(text) {
    if (lang !== "en") return text;
    return EN[text] || text;
  }

  const SELECTOR = "#tabs .tab, .btn, .chip, .message, .label, .paytable span, .stats-panel span, #kbd-legend span, .games-menu-head span, .jemo-chat-head span, .jemo-form button, .duel-scores span, .duel-color, .hilo-status span, .memory-status, .bank-vault span, .slot-paytable span, #games-menu .games-menu-item span:last-child, .craps-point, .pf-label, .d7-total, .parimp-verdict, .fortune-result, .player-name";

  function translateTextNode(node) {
    const raw = node.nodeValue;
    const trimmed = raw.trim();
    if (!trimmed) return;
    const translated = EN[trimmed];
    if (translated && translated !== trimmed) {
      node.nodeValue = raw.replace(trimmed, translated);
    }
  }

  function apply() {
    document.documentElement.lang = lang;
    if (lang !== "en") return;
    document.querySelectorAll(SELECTOR).forEach((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(translateTextNode);
    });
  }

  function setLang(next) {
    lang = next === "en" ? "en" : "fr";
    try { localStorage.setItem("cql-lang", lang); } catch (e) { /* silencieux */ }
    if (lang === "en") apply();
    else window.location.reload();
    document.dispatchEvent(new CustomEvent("cql:lang", { detail: { lang } }));
    const btn = document.getElementById("btn-lang");
    if (btn) btn.textContent = lang === "en" ? "🌐 FR" : "🌐 EN";
  }

  function init() {
    const btn = document.getElementById("btn-lang");
    if (btn) {
      btn.textContent = lang === "en" ? "🌐 FR" : "🌐 EN";
      btn.addEventListener("click", () => setLang(lang === "en" ? "fr" : "en"));
    }
    if (lang === "en") apply();
  }

  init();

  const api = { t, apply, setLang, get lang() { return lang; } };
  window.I18n = api; /* exposition explicite : les const globales ne créent pas de propriété window */
  return api;
})();

/* Raccourci global pour les messages dynamiques. */
function T(text) {
  return I18n.t(text);
}
