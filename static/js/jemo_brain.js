/* JemoBrain — le « cerveau » IA locale de Jemo.
   100 % hors-ligne : moteur d'intentions à score de mots-clés, bilingue
   FR/EN, mémoire de contexte (dernier sujet, prénom du joueur), petits
   services (calcul, dé, heure). Utilisé par jemo.js pour répondre au
   chat et pour la version anglaise des répliques d'événements. */
const JemoBrain = (() => {
  const norm = (text) =>
    String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[’']/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const pickFrom = (list) => list[Math.floor(Math.random() * list.length)];
  const L = () => (window.I18n ? I18n.lang : "fr");
  const isEn = () => L() === "en";

  /* ---------- Mémoire de conversation ---------- */
  const memory = { lastIntent: null, name: null, asks: 0 };

  /* ---------- Intentions : mots-clés FR + EN, réponses FR + EN ---------- */
  const INTENTS = [
    {
      id: "greeting",
      fr: ["bonjour", "salut", "coucou", "bonsoir", "hello", "hey", "yo"],
      en: ["hello", "hi", "hey", "good morning", "good evening"],
      frReplies: [
        "Salut{name} ! Prêt à tenter la chance ? Demande-moi une règle, ton solde, un conseil… ou lance un dé !",
        "Bonjour{name} ! La table est chaude, les jetons t'attendent. Que puis-je faire pour toi ?",
      ],
      enReplies: [
        "Hi{name}! Feeling lucky? Ask me for a rule, your balance, a tip… or roll a die!",
        "Hello{name}! The table is warm and the chips are waiting. What can I do for you?",
      ],
    },
    {
      id: "howareyou",
      fr: ["comment va", "la forme", "ca va", "comment te sens"],
      en: ["how are you", "how do you feel", "you ok"],
      frReplies: [
        "Nickel ! Cartes mélangées, roue huilée, sourire impeccable. Et toi ?",
        "Jamais mieux : je viens de battre 6 jeux de cartes rien que pour toi.",
      ],
      enReplies: [
        "Great! Cards shuffled, wheel oiled, smile polished. And you?",
        "Never better: I just shuffled 6 decks of cards, all for you.",
      ],
    },
    {
      id: "whoareyou",
      fr: ["qui es tu", "tu es qui", "ton nom", "ton prenom", "c est quoi jemo", "tu sais faire quoi", "que peux tu", "aide", "help"],
      en: ["who are you", "your name", "what can you do", "help"],
      frReplies: [
        "Je suis Jemo, le croupier-assistant du casino. Et je ne me contente pas de distribuer : je connais les règles des 29 jeux, ton solde, la banque, la boutique, je fais les calculs, je lance les dés et je raconte des blagues. Essaie : « règles de la roulette », « combien font 12×35 » ou « mon solde » !",
        "Jemo, de mon nom de scène. Croupier le jour, assistant de poche la nuit. Demande-moi une règle, un conseil, une anecdote… ou tape « aide ».",
      ],
      enReplies: [
        "I'm Jemo, the casino's dealer-assistant. I don't just deal cards: I know the rules of all 26 games, your balance, the bank, the shop — I can do math, roll dice and tell jokes. Try: “roulette rules”, “what's 12×35” or “my balance”!",
        "Jemo, stage name. Dealer by day, pocket assistant by night. Ask me for a rule, a tip, a fun fact… or type “help”.",
      ],
    },
    {
      id: "wallet",
      fr: ["solde", "combien j ai", "mes jetons", "mon argent", "ma fortune", "mon coffre", "il me reste"],
      en: ["balance", "how much do i have", "my chips", "my money", "my vault"],
      wallet: true,
    },
    {
      id: "bank",
      fr: ["banque", "echang", "convertir", "pieces", "diamants", "coffre", "taux"],
      en: ["bank", "exchange", "convert", "coins", "diamonds", "rate"],
      frReplies: [
        "À la banque 🏦 : 1 🪙 = 10 🎩 et 1 💎 = 100 🎩. Les boutons échangent dans les deux sens, et les 💎 servent aux objets de prestige en boutique.",
        "Le taux officiel de la maison : 1 💎 = 100 🪙 = 1000 🎩. La banque est ouverte 24 h/24, elle ne dort jamais.",
      ],
      enReplies: [
        "At the bank 🏦: 1 🪙 = 10 🎩 and 1 💎 = 100 🎩. The buttons exchange both ways, and 💎 buy prestige items in the shop.",
        "The official house rate: 1 💎 = 100 🪙 = 1000 🎩. The bank never sleeps.",
      ],
    },
    {
      id: "shop",
      fr: ["boutique", "acheter", "objet", "theme", "couronne", "badge", "vip", "lunettes"],
      en: ["shop", "buy", "item", "theme", "crown", "badge"],
      frReplies: [
        "La boutique 🛍️ propose 8 objets : badge VIP (500 🎩), ma couronne 👑 (5 🪙), thèmes Or, Néon, Minuit et Aurore, mes lunettes porte-bonheur 😎 (2 💎, elles doublent tes chances de prix surprise !) et des dés dorés 🎲 (4 🪙).",
        "Mon conseil boutique : les lunettes porte-bonheur 😎 — style ET prix surprise doublés. Le chic et la chance.",
      ],
      enReplies: [
        "The shop 🛍️ has 8 items: VIP badge (500 🎩), my crown 👑 (5 🪙), Gold, Neon, Midnight and Dawn themes, my lucky shades 😎 (2 💎 — they double your surprise-prize odds!) and golden dice 🎲 (4 🪙).",
        "My shop tip: the lucky shades 😎 — style AND doubled surprise prizes. Class and luck in one.",
      ],
    },
    {
      id: "bonus",
      fr: ["bonus", "cadeau", "gratuit", "offre", "serie de visite"],
      en: ["bonus", "gift", "free", "daily reward", "streak"],
      frReplies: [
        "Le bouton 🎁 t'offre 200 🎩 par jour. Et la fidélité paie : au 3e jour d'affilée, le bonus est DOUBLÉ (400 🎩) ! Ça monte jusqu'à 400, alors reviens chaque jour.",
      ],
      enReplies: [
        "The 🎁 button gives 200 🎩 a day. Loyalty pays: on the 3rd day in a row the bonus DOUBLES (400 🎩)! Come back every day.",
      ],
    },
    {
      id: "broke",
      fr: ["recharger", "plus de jetons", "ruine", "fauche", "plus rien", "casse de poches"],
      en: ["reload", "out of chips", "broke", "no chips left"],
      frReplies: [
        "Caisse vide ? Le bouton +1000 en haut ressert des jetons fictifs à volonté. Ici, la faillite n'existe pas !",
      ],
      enReplies: [
        "Empty pockets? The +1000 button refills your fictional chips. Bankruptcy doesn't exist here!",
      ],
    },
    {
      id: "tip",
      fr: ["conseil", "astuce", "strategie", "comment gagner", "bien jouer", "anecdote", "le saviez"],
      en: ["tip", "advice", "strategy", "how to win", "fun fact", "did you know"],
      tip: true,
    },
    {
      id: "joke",
      fr: ["blague", "drole", "fais moi rire", "marrant", "humour"],
      en: ["joke", "funny", "make me laugh"],
      frReplies: [
        "Pourquoi les fantômes ne jouent pas au casino ? Parce qu'ils ont peur des détecteurs de billets ! 👻",
        "Un joueur demande : « Vous êtes sûr que cette roue est équilibrée ? » — « Mais oui, elle penche pareil pour tout le monde ! »",
        "C'est quoi le comble pour un croupier ? Avoir un as dans la manche… et ne pas pouvoir le jouer !",
      ],
      enReplies: [
        "Why don't ghosts gamble? They're afraid of the money detectors! 👻",
        "A player asks: “Are you sure this wheel is balanced?” — “Of course, it leans the same way for everyone!”",
        "What's a dealer's dream? An ace up the sleeve… he's not allowed to play!",
      ],
    },
    {
      id: "thanks",
      fr: ["merci"],
      en: ["thank", "thanks", "thx"],
      frReplies: ["Avec plaisir ! C'est mon métier de veiller sur toi… et sur les jetons.", "De rien ! La table ne ferme jamais."],
      enReplies: ["My pleasure! Watching over you — and the chips — is my job.", "Anytime! The table never closes."],
    },
    {
      id: "bye",
      fr: ["au revoir", "bye", "bonne nuit", "a demain", "adieu"],
      en: ["bye", "good night", "see you", "goodbye"],
      frReplies: ["À bientôt{name} ! La table restera chaude et les jetons t'attendront.", "Bonne route ! Et n'oublie pas ton bonus 🎁 demain."],
      enReplies: ["See you soon{name}! The table stays warm and the chips will wait for you.", "Take care! Don't forget tomorrow's 🎁 bonus."],
    },
    {
      id: "love",
      fr: ["je taime", "tu es le meilleur", "tu es genial", "trop fort"],
      en: ["i love you", "you are the best", "you re amazing"],
      frReplies: ["Oh… moi aussi je t'apprécie beaucoup. Mais chut, ne le dis pas à la banque ! 💛", "Merci ! Entre nous, tu es mon joueur préféré."],
      enReplies: ["Oh… I like you a lot too. But hush, don't tell the bank! 💛", "Thanks! Between us, you're my favourite player."],
    },
    {
      id: "cheat",
      fr: ["triche", "arnaque", "nul", "stupide", "injuste", "bete"],
      en: ["cheat", "scam", "rigged", "stupid", "unfair"],
      frReplies: ["Moi, tricher ?! Un croupier ne triche jamais… il emballe juste la chance avec style !", "Je jure sur ma couronne (fictive) : tout est aléatoire ici. La chance fait un peu ce qu'elle veut…"],
      enReplies: ["Me, cheat?! A dealer never cheats… I just wrap luck up with style!", "I swear on my (fictional) crown: everything here is random. Luck, though, does as it pleases…"],
    },
    {
      id: "trophy",
      fr: ["trophee", "recompense", "medaille", "vitrine"],
      en: ["trophy", "award", "medal"],
      frReplies: ["Les trophées 🏆 : première partie, série de 5 victoires, jackpot, Memory parfait, cheval gagnant, joueur riche… Le bouton 🏆 en haut ouvre ta vitrine. Collectionne-les tous !"],
      enReplies: ["Trophies 🏆: first game, 5-win streak, jackpot, perfect Memory, winning horse, rich player… The 🏆 button up top opens your cabinet. Collect them all!"],
    },
    {
      id: "fullscreen",
      fr: ["plein ecran", "agrandi", "fullscreen"],
      en: ["full screen", "fullscreen", "bigger"],
      frReplies: ["Le bouton ⛶ en haut passe le casino en PLEIN ÉCRAN. Encore plus grand, encore plus beau !"],
      enReplies: ["The ⛶ button up top switches the casino to FULL SCREEN. Bigger and prettier!"],
    },
    {
      id: "profile",
      fr: ["profil", "pseudo", "prenom", "avatar", "mon nom"],
      en: ["profile", "nickname", "avatar", "my name"],
      frReplies: ["Ton pseudo s'affiche en haut, à côté du coffre. Touche-le pour changer d'avatar emoji ! C'est aussi là que je note ton prénom… pour te servir ton bonus avec le sourire."],
      enReplies: ["Your nickname shows up top, next to the vault. Tap it to change your emoji avatar! That's also where I keep your name… to serve your bonus with a smile."],
    },
    {
      id: "menu",
      fr: ["menu", "liste des jeux", "tous les jeux", "combien de jeux"],
      en: ["menu", "game list", "all games", "how many games"],
      frReplies: ["Le bouton 🎲 en haut ouvre le grand menu : 29 jeux ! Blackjack, roulette, poker, Plinko, Yam's, Memory, courses de chevaux, Crash, flipper… De quoi ne jamais s'ennuyer !"],
      enReplies: ["The 🎲 button up top opens the big menu: 26 games! Blackjack, roulette, poker, Plinko, Yam's, Memory, horse racing, Crash, pinball… You'll never get bored!"],
    },
    {
      id: "language",
      fr: ["anglais", "english", "traduire", "langue", "francais"],
      en: ["french", "francais", "language", "translate"],
      frReplies: ["Le bouton 🌐 dans la barre du haut bascule tout le casino en anglais (et me fait parler anglais !). Reclique dessus pour revenir au français."],
      enReplies: ["The 🌐 button in the top bar switches the whole casino back to French (and I switch too!). Tap it again for English."],
    },
    /* ---------- Règles des jeux ---------- */
    {
      id: "blackjack",
      fr: ["blackjack", "vingt et un", "21"],
      en: ["blackjack", "twenty one", "21"],
      frReplies: [
        "Au blackjack 🂡 : rapproche-toi de 21 sans dépasser. L'as vaut 1 ou 11, les figures 10. Tirer (T), rester (R), doubler (D). Naturel payé 3:2, le croupier s'arrête à 17.",
        "Astuce blackjack : si le croupier montre un 6, reste sur ta carte en dessous de 17 — il a de grandes chances de dépasser tout seul.",
      ],
      enReplies: [
        "Blackjack 🂡: get close to 21 without going over. Ace is 1 or 11, faces are 10. Hit (T), stand (R), double (D). Natural pays 3:2, dealer stands on 17.",
        "Blackjack tip: if the dealer shows a 6, stand on anything under 17 — odds are they'll bust on their own.",
      ],
    },
    {
      id: "baccarat",
      fr: ["baccarat", "punto", "banco"],
      en: ["baccarat", "punto", "banco"],
      frReplies: ["Au baccarat 💠 : parie Joueur (×2), Banque (×1,95) ou Égalité (×9). Les mains se comptent modulo 10 et les tirages suivent des règles fixes — ta seule décision, c'est la mise !"],
      enReplies: ["Baccarat 💠: bet Player (×2), Banker (×1.95) or Tie (×9). Hands count modulo 10 and draws follow fixed rules — your only decision is the bet!"],
    },
    {
      id: "poker",
      fr: ["poker", "jacks or better", "quinte flush"],
      en: ["poker", "jacks or better", "royal flush"],
      frReplies: ["Poker vidéo « Jacks or Better » ♠️ : garde tes cartes (touches 1-5), puis échange. Paire de valets ou mieux payée, jusqu'à ×250 pour la quinte flush royale !"],
      enReplies: ["Video poker “Jacks or Better” ♠️: hold your cards (keys 1-5), then draw. Jacks or better pays, up to ×250 for the royal flush!"],
    },
    {
      id: "roulette",
      fr: ["roulette"],
      en: ["roulette", "wheel"],
      frReplies: [
        "À la roulette 🎡 : numéro exact ×35, rouge/noir, pair/impair, 1-18/19-36 ×2, douzaine/colonne ×3. Le 0 (et le 00 en version 🇺🇸) fait perdre les paris extérieurs. La roue tourne en temps réel, regarde-la !",
      ],
      enReplies: [
        "Roulette 🎡: straight number ×35, red/black, even/odd, 1-18/19-36 ×2, dozen/column ×3. The 0 (and 00 in 🇺🇸 mode) kills outside bets. The wheel spins in real time — watch it!",
      ],
    },
    {
      id: "duel",
      fr: ["duel", "bataille", "uno"],
      en: ["duel", "war card", "uno"],
      frReplies: ["Le Duel ⚔️ : 22 cartes chacun, la plus forte remporte le pli, égalité = BATAILLE ! Gagne avec la couleur atout et tu me voles une carte. Prends ça !"],
      enReplies: ["The Duel ⚔️: 22 cards each, higher card wins the trick, tie = WAR! Win on the trump colour and you steal a card from me. Take that!"],
    },
    {
      id: "slots",
      fr: ["machine a sous", "slot", "rouleau"],
      en: ["slot machine", "slots", "reel"],
      frReplies: ["Machine à sous 🎰 : 3 rouleaux. Deux 🍒 = ×2, trois symboles de ×6 (cerises) à ×100 (trois 💎) ! Le jackpot fait trembler tout le casino."],
      enReplies: ["Slot machine 🎰: 3 reels. Two 🍒 = ×2, three of a kind from ×6 (cherries) to ×100 (three 💎)! The jackpot shakes the whole casino."],
    },
    {
      id: "hilo",
      fr: ["hi lo", "hilo", "plus ou moins", "plus haute", "plus basse"],
      en: ["hi lo", "hilo", "higher or lower"],
      frReplies: ["Hi-Lo ⬆️⬇️ : la prochaine carte sera-t-elle plus haute ou plus basse ? Égalité POUR toi, chaque bonne réponse ×1,85. Encaisse (E) avant que la chance ne tourne !"],
      enReplies: ["Hi-Lo ⬆️⬇️: will the next card be higher or lower? Ties go TO you, each win ×1.85. Cash out (E) before luck turns!"],
    },
    {
      id: "devine",
      fr: ["devine", "nombre secret", "devinette", "chiffre secret"],
      en: ["guess", "secret number", "riddle"],
      frReplies: ["« Devine le chiffre » 🔢 : je pense à un nombre entre 1 et 50, tu as 7 essais et je te dis « plus haut » ou « plus bas ». Trouvé au 1er essai : ×5 ! Au dernier : ×2."],
      enReplies: ["“Guess the number” 🔢: I'm thinking of a number between 1 and 50, you get 7 tries and I say “higher” or “lower”. First try: ×5! Last try: ×2."],
    },
    {
      id: "des",
      fr: ["duel de des", "des ", " dez", "dice", "des dor"],
      en: ["dice"],
      frReplies: [
        "Duel de dés ⚅ : 2 dés contre mes 2 dés, le total le plus fort gagne ×2 — un DOUBLE chez toi paie ×3 ! Égalité : remboursé.",
        "Yam's Express 🎲 : 5 dés, un lancer. Double paire ×1, brelan ×2, suite ×4, full ×5, carré ×10… et le fameux YAMS ×30 !",
      ],
      enReplies: [
        "Dice duel ⚅: your 2 dice against my 2, highest total wins ×2 — a DOUBLE pays ×3! Tie: refunded.",
        "Yam's Express 🎲: 5 dice, one roll. Two pairs ×1, trips ×2, straight ×4, full house ×5, four of a kind ×10… and the famous YAM'S ×30!",
      ],
    },
    {
      id: "golf",
      fr: ["solitaire", "golf"],
      en: ["solitaire", "golf"],
      frReplies: ["Solitaire Golf ⛳ : enchaîne les cartes du haut des colonnes juste au-dessus ou en dessous de la carte visible (l'As suit le Roi !). Bloqué ? Le talon change la carte. Table vidée : ×5 !"],
      enReplies: ["Golf Solitaire ⛳: chain cards from the column tops just above or below the visible card (Ace follows King!). Stuck? The stock flips a new one. Empty the table: ×5!"],
    },
    {
      id: "plinko",
      fr: ["plinko"],
      en: ["plinko"],
      frReplies: ["Plinko 🔻 : la bille rebondit dans 8 rangées de clous. Le centre paie ×0,2 (radin, je sais), les bords ×15 ! Les clous décident, moi je regarde."],
      enReplies: ["Plinko 🔻: the ball bounces through 8 rows of pegs. The centre pays ×0.2 (stingy, I know), the edges ×15! The pegs decide, I just watch."],
    },
    {
      id: "loto",
      fr: ["loto", "loterie", "tirage", "bingo"],
      en: ["bingo", "lottery", "loto"],
      frReplies: ["Loto 🎱 : coche 5 numéros parmi 30, je tire 5 numéros. 2 bons = ×3, 3 = ×12, 4 = ×100, carton plein = ×500 !"],
      enReplies: ["Bingo 🎱: pick 5 numbers out of 30, I draw 5. 2 hits = ×3, 3 = ×12, 4 = ×100, full house = ×500!"],
    },
    {
      id: "flip",
      fr: ["pile ou face", "piece qui tourne", "lancer une piece"],
      en: ["heads or tails", "coin flip", "flip a coin"],
      frReplies: ["Pile ou Face 🪙 : choisis ton côté, je lance la pièce. Bon côté = ×2. Simple, classique, efficace."],
      enReplies: ["Heads or Tails 🪙: pick a side, I flip the coin. Right side = ×2. Simple, classic, effective."],
    },
    {
      id: "chifoumi",
      fr: ["chifoumi", "pierre feuille", "pierre", "feuille", "ciseaux"],
      en: ["rock paper", "rock", "paper", "scissors"],
      frReplies: ["Chifoumi ✂️ : pierre-feuille-ciseaux contre moi. Gagné ×2, égalité remboursée. Et non, je ne regarde pas ta main !"],
      enReplies: ["Rock-paper-scissors ✂️ against me. Win ×2, tie refunded. And no, I'm not peeking at your hand!"],
    },
    {
      id: "memory",
      fr: ["memory", "paires"],
      en: ["memory", "pairs"],
      frReplies: ["Memory 🧠 : 12 cartes cachées, 6 paires à retrouver. Chaque paire encaissée = 1/3 de la mise, Memory complet = DOUBLE ! Tu peux encaisser quand tu veux."],
      enReplies: ["Memory 🧠: 12 hidden cards, 6 pairs to find. Each cashed pair = 1/3 of your bet, full board = DOUBLE! Cash out anytime."],
    },
    {
      id: "horses",
      fr: ["cheval", "chevaux", "course", "hippiq", "jockey"],
      en: ["horse", "horses", "race", "jockey"],
      frReplies: ["Course de chevaux 🏇 : 6 partants, touche la ligne de ton favori, mise… et que le meilleur gagne ! Vainqueur : ×5,5."],
      enReplies: ["Horse racing 🏇: 6 runners, tap your favourite's lane, bet… and may the best horse win! Winner: ×5.5."],
    },
    {
      id: "crash",
      fr: ["crash", "fusee", "fusée", "fuse"],
      en: ["crash", "rocket"],
      frReplies: ["Crash 🚀 : la fusée monte, le multiplicateur grimpe ×1,01, ×1,02… Choisis ton objectif (×1,5 à ×5) : si elle explose AVANT, tout est perdu ; si elle tient, gain = mise × objectif !"],
      enReplies: ["Crash 🚀: the rocket climbs, the multiplier ticks up ×1.01, ×1.02… Pick your goal (×1.5 to ×5): blow up before it and you lose everything; hold on and you win bet × goal!"],
    },
    {
      id: "scratch",
      fr: ["grattage", "gratter", "ticket"],
      en: ["scratch", "scratch card", "ticket"],
      frReplies: ["Grattage 🎟️ : achète un ticket, griffe les 3 cases (touche-les) et trouve 3 symboles identiques : 🍒 ×3, 🍋 ×5, 🔔 ×12… 💎 ×50 !"],
      enReplies: ["Scratch card 🎟️: buy a ticket, scratch the 3 panels (tap them) and match 3 symbols: 🍒 ×3, 🍋 ×5, 🔔 ×12… 💎 ×50!"],
    },
    {
      id: "fortune",
      fr: ["roue de la fortune", "fortune", "segments"],
      en: ["wheel of fortune", "fortune"],
      frReplies: ["Roue de la fortune 🎡 : 16 segments. Douze ne paient rien (le rouge du suspense !), deux ×0,5, un ×1, un ×2, un ×3… et un ×8 tout au bout !"],
      enReplies: ["Wheel of fortune 🎡: 16 segments. Twelve pay nothing (that red suspense!), two ×0.5, one ×1, one ×2, one ×3… and one ×8 right at the edge!"],
    },
    {
      id: "craps",
      fr: ["craps", "passe", "ne passe pas"],
      en: ["craps", "pass line", "don t pass"],
      frReplies: ["Craps 🎯 : au premier lancer, 7 ou 11 fait gagner la ligne Passe (×2), 2, 3, 12 perdent. Sinon on établit un « point » : relance le point avant le 7 ! En « Ne passe pas », c'est l'inverse (12 = remboursé)."],
      enReplies: ["Craps 🎯: first roll, 7 or 11 wins the Pass line (×2), 2, 3, 12 lose. Otherwise a “point” is set: roll the point again before a 7! On “Don't pass”, it's reversed (12 = push)."],
    },
    {
      id: "mines",
      fr: ["mines", "bombe", "creuser"],
      en: ["mines", "mine", "bomb", "dig"],
      frReplies: ["Mines 💣 : 9 cases, 3 mines cachées. Creuse (touche) une case : 2 chances sur 3 qu'elle soit sûre → ×1,4. Une mine ? Boum, tout est perdu !"],
      enReplies: ["Mines 💣: 9 cells, 3 hidden mines. Dig (tap) a cell: 2 out of 3 chances it's safe → ×1.4. Hit a mine? Boom, it's all gone!"],
    },
    {
      id: "pflash",
      fr: ["poker flash", "flash"],
      en: ["flash poker", "pflash"],
      frReplies: ["Poker flash 🃏 : je distribue 5 cartes, tu as parié sur la combinaison qui va sortir. Paire ×2, double paire ×3, brelan ×5, quinte ×20, couleur ×25 !"],
      enReplies: ["Flash poker 🃏: I deal 5 cards and you bet on which hand shows up. Pair ×2, two pairs ×3, trips ×5, straight ×20, flush ×25!"],
    },
    {
      id: "defi7",
      fr: ["defi 7", "defi7", "sept", "seven"],
      en: ["sevens", "seven out", "defi7"],
      frReplies: ["Défi 7 7️⃣ : deux dés. Plus de 7 (8-12) ×2, moins de 7 (2-6) ×2… et le 7 EXACT paie ×5, le pari des courageux !"],
      enReplies: ["Sevens 7️⃣: two dice. Over 7 (8-12) ×2, under 7 (2-6) ×2… and the EXACT 7 pays ×5, the brave bet!"],
    },
    {
      id: "parimp",
      fr: ["pair ou impair", "parimp", "impair"],
      en: ["odd or even", "parimp", "even or odd"],
      frReplies: ["Pair ou impair 🔢 : un nombre de 1 à 20 est tiré, tu paries pair ou impair, ×2 à chaque bonne réponse. La moitié du temps, c'est gagné — le reste, c'est du suspense !"],
      enReplies: ["Odd or even 🔢: a number from 1 to 20 is drawn, bet odd or even, ×2 each win. Half the time you win — the other half is suspense!"],
    },
    {
      id: "flipper",
      fr: ["flipper", "pinball", "boule", "bumper"],
      en: ["pinball", "flipper", "bumper"],
      frReplies: ["Le flipper 🕹️ : choisis la puissance du ressort (douce, moyenne, forte) et lance la boule. Chaque bumper touché = +3 % de bonus. Les couloirs du centre paient ×2 et ×1, les bords rien… et 9 bumpers défonnés = JACKPOT ×5 !"],
      enReplies: ["Pinball 🕹️: pick the plunger power (soft, medium, strong) and launch the ball. Every bumper hit = +3% bonus. Centre lanes pay ×2 and ×1, edges nothing… and 9+ bumpers smashed = JACKPOT ×5!"],
    },
    {
      id: "paris",
      fr: ["carnet de paris", "paris", "parier", "pari", "cote", "cotes", "bookmaker", "bulletin"],
      en: ["betting book", "bet", "bets", "odds", "bookmaker", "slip"],
      frReplies: [
        "Le carnet de paris 🧾 : coche une proposition sur le bulletin, mise, et valide ! Carte rouge ou noire \u00d71,9, c\u0153ur \u00d73,8, figure \u00d74, as \u00d711, somme de 7 \u00d75,5, double \u00d75,5, au moins un 6 \u00d73,1. Plus la cote est haute, plus \u00e7a paie\u2026 et plus c'est rare !",
        "Paris 🧾 : 8 propositions \u00e0 cotes, carte ou d\u00e9s. Le \u00d711 sur l'as est pour les gens optimistes. Moi, je suis croupier, pas devin !",
      ],
      enReplies: [
        "The betting book 🧾: tick a proposition on the slip, place your bet, and validate! Red or black card \u00d71.9, hearts \u00d73.8, face card \u00d74, ace \u00d711, sum of 7 \u00d75.5, doubles \u00d75.5, at least one 6 \u00d73.1. The higher the odds, the bigger the pay\u2026 and the rarer the win!",
        "Bets 🧾: 8 propositions with odds, card or dice. The \u00d711 ace bet is for optimists. I'm a dealer, not a fortune teller!",
      ],
    },
  ];

  const FALLBACKS = {
    fr: [
      "Hmm, là tu me dépasses ! Demande-moi plutôt les règles d'un jeu, ton solde, un calcul, un conseil ou une blague.",
      "Je ne suis qu'un croupier-IA, pas ChatGPT ! Essaie : « comment jouer au poker », « mon solde » ou « lance un dé ».",
      "Intéressant… mais parlons casino ! Je connais les 29 jeux, la banque, la boutique, le bonus 🎁 et quelques blagues.",
    ],
    en: [
      "Hmm, you lost me there! Ask me instead for a game's rules, your balance, some math, a tip or a joke.",
      "I'm just a dealer-AI, not ChatGPT! Try: “how to play poker”, “my balance” or “roll a die”.",
      "Interesting… but let's talk casino! I know all 26 games, the bank, the shop, the 🎁 bonus and a few jokes.",
    ],
  };

  /* ---------- Petits services « IA » ---------- */

  function walletLine() {
    const bal = document.getElementById("balance");
    const coffre = document.getElementById("coffre");
    if (isEn()) {
      return `You currently have ${bal ? bal.textContent : "?"} 🎩 chips, and your vault holds ${coffre ? coffre.textContent : "?"}. Looking wealthy!`;
    }
    return `Tu as actuellement ${bal ? bal.textContent : "?"} jetons 🎩, et ton coffre contient ${coffre ? coffre.textContent : "?"}. La fortune te va bien !`;
  }

  function tryMath(t) {
    const m = t.match(/(-?\d+(?:[.,]\d+)?)\s*([+\-x×*/:])\s*(-?\d+(?:[.,]\d+)?)/);
    if (!m) return null;
    const a = parseFloat(m[1].replace(",", "."));
    const b = parseFloat(m[3].replace(",", "."));
    const op = m[2];
    let res;
    if (op === "+") res = a + b;
    else if (op === "-") res = a - b;
    else if (op === "x" || op === "×" || op === "*") res = a * b;
    else res = b === 0 ? null : a / b;
    if (res === null || !isFinite(res)) return null;
    res = Math.round(res * 100) / 100;
    if (isEn()) return `Easy math: ${a} ${op === "x" || op === "×" ? "×" : op} ${b} = ${res}. Want me to bet on it? 😏`;
    return `Calcul express : ${a} ${op === "x" || op === "×" ? "×" : op} ${b} = ${res}. On parie là-dessus ? 😏`;
  }

  function tryName(t, raw) {
    const mfr = raw.match(/je m'?appelle\s+([\p{L}\- ]{2,20})/iu);
    const men = raw.match(/my name is\s+([\p{L}\- ]{2,20})/iu) || raw.match(/call me\s+([\p{L}\- ]{2,20})/iu);
    const m = mfr || men;
    if (!m) return null;
    const name = m[1].trim().split(" ")[0];
    memory.name = name.charAt(0).toUpperCase() + name.slice(1);
    if (isEn()) return `Pleasure to meet you, ${memory.name}! Noted in the big players' register. Now let's win some chips!`;
    return `Enchanté, ${memory.name} ! C'est noté au registre des grands joueurs. Maintenant, allons gagner des jetons !`;
  }

  function tryDie(t) {
    if (!/(lance|jette|tire).*(de\b|des\b|de\b)|roll.*(die|dice)|un de\b/.test(t)) return null;
    const n = 1 + Math.floor(Math.random() * 6);
    return isEn()
      ? `The die rolls across the table… it's a ${n} 🎲! That's my official answer.`
      : `Le dé roule sur la table… et c'est un ${n} 🎲 ! Voilà ma réponse officielle.`;
  }

  function tryTime(t) {
    if (!/(quelle heure|il est quelle heure|what time)/.test(t)) return null;
    const h = new Date().getHours(), mnt = new Date().getMinutes();
    return isEn()
      ? `It's ${h}:${String(mnt).padStart(2, "0")} — and here, it's always casino time!`
      : `Il est ${h} h ${String(mnt).padStart(2, "0")} — et ici, c'est toujours l'heure du casino !`;
  }

  /* ---------- Moteur d'intentions ---------- */

  function scoreIntent(intent, t) {
    let score = 0;
    const frKeys = isEn() ? intent.en : intent.fr;
    const otherKeys = isEn() ? intent.fr : intent.en;
    for (const k of frKeys) if (t.includes(k)) score += 2;
    for (const k of otherKeys) if (t.includes(k)) score += 1;
    return score;
  }

  function rulesOf(intent) {
    if (!intent) return null;
    const replies = isEn() ? intent.enReplies : intent.frReplies;
    if (!replies || !replies.length) return null;
    return pickFrom(replies);
  }

  function tryNameRecall(t) {
    const asks = /je m appelle comment|comment.*appelle|mon prenom|mon nom|qui je suis|tu te souviens|tu souviens|what s my name|whats my name|who am i|remember my name|do you know my name/.test(t);
    if (!asks) return null;
    if (memory.name) {
      return isEn()
        ? `You're ${memory.name}! I never forget a player 🧾. It's noted in the big players' register.`
        : `Tu t'appelles ${memory.name} ! Je n'oublie jamais un joueur 🧾. C'est not\u00e9 au registre des grands joueurs.`;
    }
    return isEn()
      ? "You haven't told me your name yet! Say \u201cmy name is \u2026\u201d and I'll remember it."
      : "Tu ne m'as pas encore donn\u00e9 ton pr\u00e9nom ! Dis-moi \u00ab je m'appelle \u2026 \u00bb et je le retiens.";
  }

  function respond(text) {
    const raw = String(text || "").trim();
    if (!raw) return null;
    const t = norm(raw);
    memory.asks += 1;

    const nameLine = tryName(t, raw);
    if (nameLine) return nameLine;

    const recall = tryNameRecall(t);
    if (recall) return recall;

    /* Question de suivi courte : « et au poker ? », « lui », « ça » */
    if (t.split(" ").length <= 3 && /^(et |and |lui |ça |ca |le |la |the )/.test(t + " ") && memory.lastIntent) {
      const again = rulesOf(memory.lastIntent);
      if (again) return again;
    }

    const math = tryMath(t);
    if (math) return math;
    const die = tryDie(t);
    if (die) return die;
    const time = tryTime(t);
    if (time) return time;

    let best = null, bestScore = 0;
    for (const intent of INTENTS) {
      const s = scoreIntent(intent, t);
      if (s > bestScore) {
        best = intent;
        bestScore = s;
      }
    }
    if (best && bestScore > 0) {
      memory.lastIntent = best;
      if (best.wallet) return walletLine();
      if (best.tip) return tip();
      return rulesOf(best);
    }

    /* Reprise de contexte : rien trouvé mais on avait déjà un sujet */
    if (memory.lastIntent && t.split(" ").length <= 2 && /^(oui|yes|ok|d accord|daccord|encore|again|more)\b/.test(t)) {
      return rulesOf(memory.lastIntent);
    }

    return pickFrom(FALLBACKS[L()]);
  }

  /* ---------- Anecdotes bilingues (rotation du haut-parleur) ---------- */
  const TIPS = {
    fr: [
      "LE SAVIEZ-TU ? Le 0 de la roulette n'est ni rouge ni noir : c'est lui qui fait vivre la maison !",
      "CONSEIL DE CROUPIER : au blackjack, le croupier s'arrête à 17 — reste sous 17 quand il montre un 6.",
      "ANECDOTE : le plus gros jackpot de l'histoire a été payé en 35 annuités. Ici, c'est immédiat… mais en jetons fictifs !",
      "CONSEIL : réclame ton bonus 🎁 chaque jour — au 3e jour d'affilée, il est DOUBLÉ !",
      "LE SAVIEZ-TU ? Au Plinko, la bille tombe le plus souvent au centre : les bords paient ×15 !",
      "ANECDOTE : le Yam's s'appelle ainsi depuis 1954, du cri de victoire « Yahtzee ! ».",
      "CONSEIL : au Hi-Lo, l'égalité est POUR toi. Encaisse (E) après deux bonnes réponses !",
      "ANECDOTE : les cartes à jouer viennent du tarot français du XVe siècle.",
      "CONSEIL : essaie un nouveau jeu chaque jour — les trophées 🏆 adorent les curieux !",
      "LE SAVIEZ-TU ? Au Crash, la fusée explose avant ×1,3 dans 40 % des lancers : ×1,5 est déjà un pari !",
      "ANECDOTE : au craps, le 7 est le chiffre le plus fréquent avec deux dés : 6 façons de le faire !",
      "CONSEIL : au flipper, le ressort moyen laisse la boule choisir… mais le ressort fort vise le centre ×2 !",
    ],
    en: [
      "DID YOU KNOW? The roulette 0 is neither red nor black: it's what keeps the house alive!",
      "DEALER'S TIP: in blackjack the dealer stands on 17 — stand under 17 when they show a 6.",
      "FUN FACT: the biggest jackpot in history was paid over 35 years. Here it's instant… but in fake chips!",
      "TIP: claim your 🎁 bonus every day — on the 3rd day in a row it DOUBLES!",
      "DID YOU KNOW? In Plinko the ball lands centre most often: the edges pay ×15!",
      "FUN FACT: Yam's is named after the 1954 victory cry “Yahtzee!”.",
      "TIP: in Hi-Lo ties go TO you. Cash out (E) after two good calls!",
      "FUN FACT: playing cards come from 15th-century French tarot.",
      "TIP: try a new game every day — trophies 🏆 love the curious!",
      "DID YOU KNOW? In Crash the rocket busts before ×1.3 in 40% of runs: even ×1.5 is a bet!",
      "FUN FACT: in craps, 7 is the most common two-dice total: 6 ways to make it!",
      "TIP: at pinball, the medium plunger lets the ball choose… but the strong plunger aims for the ×2 centre!",
    ],
  };
  let tipIndex = Math.floor(Math.random() * TIPS.fr.length);

  function tip() {
    if (!isEn()) return null; /* la version FR reste gérée par jemo.js */
    tipIndex = (tipIndex + 1) % TIPS.en.length;
    return TIPS.en[tipIndex];
  }

  /* ---------- Répliques d'événements en anglais (say) ---------- */
  const EVENTS_EN = {
    welcome: ["Welcome to Casino Quest Live! I'm Jemo, your personal dealer."],
    broke: ["Not a single chip left! Hit +1000 — the house hands out magic powder for free."],
    recharge: ["Here are 1000 fresh chips! Spend them wisely… or don't."],
    bonus: ["And here's {amount} chips of daily bonus! On the house, obviously."],
    bonus_already: ["The bonus was already claimed today! Come back tomorrow, I'll be here."],
    bonus_streak: ["{streak}-day visiting streak! The bonus keeps growing… it DOUBLES at 3 days!"],
    big_win: ["HUGE! {amount} chips in one go! I'm calling security… to escort you to the VIP exit!"],
    prize: ["SURPRISE PRIZE! {amount} chips just fell from the ceiling! Enjoy!"],
    trophy: ["Trophy unlocked: {name}! It will shine in your cabinet."],
    profile_saved: ["Welcome officially, {name}! That nickname suits you."],
    bank_exchange: ["Transaction recorded! The bank thanks you."],
    shop_buy: ["Excellent choice! You're going to make people jealous."],
    blackjack_win: ["BLACKJACK! Paid 3:2, as tradition demands. Bravo!"],
    blackjack_bust: ["Oh, over 21… the deck was against you, trust me."],
    blackjack_win_simple: ["And that's a win! The dealer bows."],
    blackjack_lose: ["Lost… the dealer had a hot hand."],
    blackjack_push: ["Tie! Nobody cries, your bet is back."],
    baccarat_win: ["Well bet! The bank bows to your flair.", "Right call! Cash it in!"],
    baccarat_lose: ["The bank wins… as it often does, apparently. Rematch is close!", "Not this time. Baccarat cards are loyal to no one!"],
    baccarat_player: ["Player wins! Good instinct."],
    baccarat_banker: ["The bank wins… as it often does, apparently."],
    baccarat_tie: ["Perfect tie! The rarest bet, paid 9 times!"],
    poker_royal: ["THE ROYAL FLUSH! ×250! I'm staying calm… barely!"],
    poker_big: ["Straight flush or quads, what a hand! The table can't believe it."],
    poker_good: ["Full house, flush… solid play! Well done."],
    poker_small: ["Paid pair! Small win, but a win all the same."],
    poker_none: ["Nothing at all… the next hand will be the good one, I'm sure!"],
    roulette_zero: ["Zero! Nobody wins… except the house. My apologies."],
    roulette_win: ["And the number is in! Well played!"],
    roulette_lose: ["Lost… the ball didn't listen to you."],
    slots_win: ["The reels like you! Cash it in, cash it in!"],
    slots_jackpot: ["JACKPOT!!! The whole casino hears your coins! Splendid!"],
    slots_lose: ["Missed! The reels are moody today."],
    hilo_win: ["Well guessed! Keep going or cash out, you're the boss."],
    hilo_lose: ["Ah, one card too far… that's the game!"],
    hilo_cashout: ["Cashed out like a pro! Caution pays."],
    duel_win: ["The trick is yours! Keep it up."],
    duel_lose: ["This round is mine! Don't worry, it turns fast."],
    duel_war: ["WAR! We flip again, may the best one win!"],
    duel_bonus: ["With the trump colour on top! What a card steal!"],
    duel_final_win: ["You win the duel! Hats off… I mean, crowns off!"],
    duel_final_lose: ["The duel is mine this time! Rematch anytime."],
    devine_win: ["Found it! My number held no secrets for you."],
    devine_lose: ["Missed! My number was well hidden. Another go?"],
    des_win: ["Your dice are hot! Well played."],
    des_lose: ["My dice are loyal to the dealer! Sorry… sort of."],
    des_push: ["Perfect tie! Everyone takes their dice back."],
    plinko_win: ["The ball loves you! Beautiful trajectory."],
    plinko_edge: ["THE EDGE! ×15! I didn't believe it anymore!"],
    plinko_lose: ["The centre… the centre is stingy. Try again!"],
    yams_win: ["Nice combination! Lady Luck smiles on you."],
    yams_big: ["INCREDIBLE! Even the dealers stand up to watch!"],
    yams_lose: ["No combination… the dice are shy today."],
    loto_win: ["Good numbers! Bingo smiles on you!"],
    loto_lose: ["Not your draw… the numbers are pranksters."],
    flip_win: ["The coin answers you! Well seen."],
    flip_lose: ["The other side! The coin is 50-50, I promise."],
    chifoumi_win: ["You read my game! Hats off."],
    chifoumi_lose: ["Point for Jemo! No cheating at rock-paper-scissors."],
    chifoumi_push: ["Same idea, both of us! Great minds."],
    memory_win: ["All the pairs! What a memory! Hats off."],
    memory_cashout: ["Cashed out! Knowing when to stop with your pairs, that's smart."],
    horses_win: ["Your horse wins! The jockey winks at you."],
    horses_lose: ["It wasn't the right horse… the next race is close!"],
    /* Nouveaux jeux */
    crash_win: ["The rocket held on! Bet × {target} collected, magnificent nerves of steel!"],
    crash_boom: ["BOOM! The rocket exploded before your goal… the sky keeps the chips."],
    scratch_win: ["Three matching symbols! Scratch is generous tonight."],
    scratch_jackpot: ["THREE DIAMONDS! ×50! The whole casino heard the scratching!"],
    scratch_lose: ["No match… the ink was stubborn. Another ticket?"],
    roue_win: ["The wheel stops on a winning segment! Well played!"],
    roue_big: ["×8!! The wheel of fortune bows to you!"],
    roue_lose: ["Nothing, nada, zero… that's roulette's little sister for you. Try again!"],
    craps_win: ["Winner on the line! The dice roll in your favour."],
    craps_lose: ["Seven out! The table sighs… come back to the line!"],
    craps_push: ["Twelve on Don't Pass: bar the dice, bet refunded!"],
    mines_safe: ["Safe cell! You've got a prospector's touch."],
    mines_boom: ["BOOOOM! A mine… the field keeps your chips."],
    pflash_win: ["The right combination! Your bet paid off handsomely."],
    pflash_lose: ["Not the combination you bet on… the cards are jokers."],
    defi7_win: ["Seven, done right! The dice obey you."],
    defi7_lose: ["Not the right zone… the dice have no memory, nor mercy."],
    parimp_win: ["Right parity! Half the time it works, every time."],
    parimp_lose: ["Wrong parity! The other half of the time, that's the game."],
    paris_win: ["Winning ticket! The book owes {amount} chips, and the house always pays."],
    paris_lose: ["Losing ticket... the slip closes, but the next odds await you."],
    flipper_win: ["The ball loved your plunger! Bonus collected."],
    flipper_jackpot: ["PINBALL JACKPOT! 9+ bumpers smashed! The arcade salutes you!"],
    flipper_lose: ["Straight into the gutter… the ball chose chaos. Replay!"],
  };

  function event(eventName, vars) {
    if (!isEn()) return null;
    let line = EVENTS_EN[eventName];
    if (!line) return null;
    line = pickFrom([].concat(line));
    if (vars) for (const [k, v] of Object.entries(vars)) line = line.replaceAll(`{${k}}`, v);
    return line;
  }

  function greeting() {
    return isEn()
      ? "Hi! 🎩 I'm Jemo, your talking dealer! Ask me for a game's rules, your balance, a tip… or a joke! I can even do math and roll dice."
      : "Coucou ! 🎩 Je suis Jemo, ton croupier qui parle ! Demande-moi les règles d'un jeu, ton solde, un conseil… ou une blague ! Je sais même faire des calculs et lancer des dés.";
  }

  const api = { respond, event, tip, greeting };
  window.JemoBrain = api; /* exposition explicite pour jemo.js et app.js */
  return api;
})();
