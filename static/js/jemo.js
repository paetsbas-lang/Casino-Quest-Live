/* Jemo, le croupier-animateur de Casino Quest Live. */
const Jemo = (() => {
  const bubble = () => document.getElementById("jemo-text");
  let hideTimer = null;
  let lastLine = "";

  const pools = {
    welcome: [
      "Bienvenue au Casino Quest Live ! Je suis Jemo, ton croupier attitré.",
      "Rebonsoir ! La table t'attendait, {name}… enfin, comment tu t'appelles déjà ?",
      "Les jetons sont neufs, la roue est huilée : c'est parti !",
    ],
    bet_placed: [
      "Joli geste, on regarde ça de près…",
      "Le pari est pris. Que le meilleur gagne… ou pas !",
      "Bien noté. Je te préviens, la maison ne dort jamais.",
    ],
    blackjack_win: [
      "BLACKJACK ! Payé 3:2, comme le veut la tradition. Bravo !",
      "Le 21 parfait ! Même moi je m'y attendais pas.",
      "Vingt-et-un d'un coup ! La table t'applaudit.",
    ],
    blackjack_bust: [
      "Oh, dépassé 21… La donne était contre toi, crois-moi.",
      "Oups, tu cramponnes trop de cartes ! Ça arrive aux meilleurs.",
      "Plus de 21 : la maison encaisse avec le sourire.",
    ],
    blackjack_win_simple: [
      "Et c'est gagné ! Le croupier s'incline.",
      "Tu bats la banque ce coup-ci. Ne t'habitue pas trop !",
      "Gagné ! La chance te sourit ce soir.",
    ],
    blackjack_lose: [
      "Perdu… Le croupier avait la main chaude.",
      "Pas cette fois. La revanche, c'est par là.",
      "La maison gagne, mais rien n'est fini !",
    ],
    blackjack_push: [
      "Égalité ! Personne ne pleure, ta mise est de retour.",
      "Match nul avec le croupier. On rejoue ça ?",
    ],
    baccarat_player: [
      "Le joueur l'emporte ! Bien vu d'avoir suivi ton instinct.",
      "Punto gagne ! Ça sent la soirée réussie.",
    ],
    baccarat_banker: [
      "La banque gagne… comme souvent, il paraît.",
      "Banco pour la banque ! Le 5 % de commission, c'est la tradition.",
    ],
    baccarat_tie: [
      "Égalité parfaite ! Le pari le plus rare, payé 9 fois !",
      "Nul ne l'avait vu venir : égalité !",
    ],
    poker_royal: [
      "LA QUINTE FLUSH ROYALE ! ×250 ! Je reste calme… à peine !",
      "C'est LA main de l'année ! Bravo, splendide !",
    ],
    poker_big: [
      "Quinte flush ou carré, quelle main ! La table ne s'en remet pas.",
      "Ça, c'est du poker ! Encaisse tes jetons.",
    ],
    poker_good: [
      "Full, couleur… du solide ! Bien joué.",
      "Belle combinaison ! La machine tremble.",
    ],
    poker_small: [
      "Paire payée ! Petit gain, mais gain quand même.",
      "C'est pris, c'est pris. On continue ?",
    ],
    poker_none: [
      "Rien du tout… La prochaine main sera la bonne, j'en suis sûr !",
      "Pas de combinaison. Garde la tête haute, ça tourne vite ici.",
    ],
    roulette_zero: [
      "Zéro ! Personne ne gagne… sauf la maison. Mille excuses.",
      "Le fameux zéro vert ! Il nous aime pas, celui-là.",
    ],
    roulette_win: [
      "Et le numéro est tombé ! Bien joué !",
      "C'est gagné ! La roue te porte chance ce soir.",
      "Gagné ! Tu vois, je disais que ça allait tourner.",
    ],
    roulette_lose: [
      "Perdu… la bille ne t'a pas écouté.",
      "Pas cette fois. La roue tourne encore, c'est l'essentiel !",
    ],
    broke: [
      "Plus un seul jeton ! Utilise le bouton +1000, la maison te refile de la poudre de perlimpinpin.",
      "Caisse vide ! Un petit rechargement et on repart à fond.",
    ],
    duel_win: [
      "Et le pli est à toi ! Continue comme ça.",
      "Bien retourné ! Tes cartes sont solides.",
      "Gagné ! La bataille te sourit.",
    ],
    duel_lose: [
      "Cette manche pour moi ! Ne t'inquiète, ça tourne vite.",
      "Hop, pli pour Jemo ! Le duel est loin d'être fini.",
      "Mes cartes étaient plus fortes cette fois !",
    ],
    duel_war: [
      "BATAILLE ! On retourne à nouveau, que le meilleur gagne !",
      "Égalité ! J'adore ces moments de tension…",
    ],
    duel_bonus: [
      "Avec la couleur atout en plus ! Vol de carte magistral !",
      "L'atout te sert bien ! Une carte de plus dans ton escarcelle.",
    ],
    duel_final_win: [
      "Tu remportes le duel ! Chapeau… euh, je l'ai déjà, la couronne alors !",
      "Victoire totale ! Reviens quand tu veux pour la revanche.",
    ],
    duel_final_lose: [
      "Le duel est à moi cette fois ! Rematch quand tu veux.",
      "Et voilà, la couronne reste à la maison !",
    ],
    bank_exchange: [
      "Transaction enregistrée ! La banque vous remercie.",
      "Change fait, Monsieur-Madame ! Besoin d'autre chose ?",
      "Le coffre bouge, j'adore ça !",
    ],
    shop_buy: [
      "Excellent choix ! Tu vas faire des jaloux.",
      "Achat validé ! Le prestige, ça n'a pas de prix… si, justement.",
      "Voilà un bel achat ! Ça brille, non ?",
    ],
    recharge: [
      "Voilà 1000 jetons tout frais ! Dépense-les avec sagesse… ou pas.",
      "La banque t'offre de nouveaux jetons. Ça ne se verra jamais en vrai, ça !",
    ],
    slots_win: [
      "Les rouleaux te sourient ! Encaisse, encaisse !",
      "Deux cerises bien placées, voilà une belle garniture !",
      "Gagné ! Cette machine me suspecte de tricher… enfin non, enfin si !",
    ],
    slots_jackpot: [
      "JACKPOT !!! Tout le casino entend tes pièces ! Splendide !",
      "Le jackpot ! Je le voyais dans tes yeux depuis le début !",
      "Incroyable ! Même la roue s'est arrêtée pour regarder !",
    ],
    slots_lose: [
      "Raté ! Les rouleaux sont capricieux aujourd'hui.",
      "Presque ! Enfin… presque, c'est pas gagné, hein.",
      "La machine garde ton jeton bien au chaud. Retente !",
    ],
    hilo_win: [
      "Bien deviné ! On continue ou on encaisse, c'est toi le chef.",
      "Bonne lecture des cartes ! La série monte…",
      "Exact ! Tu sens l'odeur des cartes, c'est rare.",
    ],
    hilo_lose: [
      "Ah, la carte de trop… C'est le jeu !",
      "Perdu ! Mais quelle série quand même !",
      "La suivante était invisible, je le jure. Retente ta chance !",
    ],
    hilo_cashout: [
      "Encaissé comme un pro ! La prudence paie.",
      "Tu connais le dicton : un jeton encaissé vaut mieux que deux qui tournent.",
      "Belle sortie ! Savoir s'arrêter, c'est ça, un vrai joueur.",
    ],
    bonus: [
      "Et voilà {amount} jetons de bonus quotidien ! Offerts par la maison, évidemment.",
      "Le cadeau du jour : {amount} jetons ! Reviens demain pour le prochain.",
    ],
    bonus_already: [
      "Le bonus a déjà été pris aujourd'hui ! Reviens demain, je serai là.",
      "Un seul bonus par jour ! La maison est généreuse, mais pas folle.",
    ],
    big_win: [
      "ENORME ! {amount} jetons d'un coup ! J'appelle la sécurité… pour t'escorter vers la sortie VIP !",
      "{amount} jetons ! Je sors le champagne (fictif) !",
    ],
  };

  function pick(event) {
    const pool = pools[event];
    if (!pool) return null;
    let line = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && line === lastLine) {
      line = pool[(pool.indexOf(line) + 1) % pool.length];
    }
    lastLine = line;
    return line;
  }

  function show(text) {
    const el = bubble();
    if (!el) return;
    el.textContent = text;
    const jemo = document.getElementById("jemo");
    jemo.classList.add("speaking");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => jemo.classList.remove("speaking"), 6000);
  }

  function say(event, vars) {
    let line = pick(event);
    if (!line) return;
    if (vars) {
      for (const [key, value] of Object.entries(vars)) {
        line = line.replaceAll(`{${key}}`, value);
      }
    }
    show(line);
  }

  /* ---------- Assistant conversationnel ---------- */

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[’']/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  const pickFrom = (list) => list[Math.floor(Math.random() * list.length)];

  function walletSummary() {
    const bal = document.getElementById("balance");
    const coffre = document.getElementById("coffre");
    return `Tu as actuellement ${bal ? bal.textContent : "?"} jetons 🎩, et ton coffre contient ${coffre ? coffre.textContent : "?"}. La fortune te va bien !`;
  }

  const REPLIES = [
    {
      test: /(bonjour|salut|coucou|bonsoir|hello|\bhey\b|\byo\b)\b/,
      replies: [
        "Salut toi ! Prêt à tenter la chance ? Demande-moi une règle, ton solde, ou juste un conseil !",
        "Bonjour ! La table est chaude et les jetons t'attendent. Que puis-je pour toi ?",
      ],
    },
    {
      test: /comment (ca|\u00e7a) va|la forme|comment te sens/,
      replies: [
        "Nickel ! Les cartes sont mélangées, la roue est huilée et mon sourire est impeccable. Et toi ?",
        "Très bien, merci ! Je n'ai jamais été aussi bien entouré que par des jetons.",
      ],
    },
    {
      test: /qui es[- ]tu|ton (nom|pr[ée]nom|histoire)|tappelles|cest quoi jemo|tu es qui/,
      replies: [
        "Je suis Jemo, le croupier-assistant du Casino Quest Live. Je distribue les cartes, je fais tourner la roue, et depuis peu je bavarde avec toi !",
        "Jemo, de mon nom de scène. Croupier le jour, confident de joueurs la nuit.",
      ],
    },
    {
      test: /(aide|help|que sais[- ]tu|que peux[- ]tu|quoi demander|sujets)/,
      replies: [
        "Je peux t'expliquer les règles (blackjack, roulette, poker, baccarat, duel, machine à sous, Hi-Lo), te donner ton solde, la banque, la boutique, un conseil ou une blague. Essaie : « règles de la roulette » !",
        "Pose-moi une question sur un jeu (« comment jouer au blackjack ? »), sur ton solde, le bonus 🎁, la boutique… ou demande-moi une blague !",
      ],
    },
    {
      test: /blackjack|vingt[- ]et[- ]un|21 ?$/,
      replies: [
        "Au blackjack 🃏 : rapproche-toi de 21 sans dépasser. L'as vaut 1 ou 11, les figures 10. Tu peux tirer (T), rester (R) ou doubler (D). Un blackjack naturel est payé 3:2, et le croupier s'arrête à 17.",
        "Blackjack : la banque tire jusqu'à 17. Si tu dépasses 21, c'est perdu, même si le croupier déborde après. Doubler double ta mise pour une seule carte supplémentaire !",
      ],
    },
    {
      test: /roulette/,
      replies: [
        "À la roulette 🎡 : mises sur un numéro exact (×35 !) ou en extérieur : rouge/noir, pair/impair, 1-18/19-36 (×2), douzaine/colonne (×3). Le 0 — et le 00 en version 🇺🇸 américaine — fait perdre les paris extérieurs. La roue tourne vraiment, regarde-la !",
        "Roulette : choisis ta mise, puis une case du tapis ou un bouton extérieur, et lance la roue. Le numéro gagnant s'arrête sous le pointeur doré !",
      ],
    },
    {
      test: /poker/,
      replies: [
        "Poker vidéo « Jacks or Better » ♠️ : choisis ta mise, touche les cartes à GARDER, puis échange les autres. Une paire de valets ou mieux est payée, jusqu'à ×250 pour la quinte flush royale !",
        "Au poker vidéo, la patience paie : garde tes paires hautes et tente tes couleurs. Le tableau des gains est affiché au-dessus de la main.",
      ],
    },
    {
      test: /baccarat|punto|banco/,
      replies: [
        "Au baccarat 🂴 : parie sur Joueur (×2), Banque (×1,95) ou Égalité (×9). Les mains se comptent modulo 10 et le tirage suit des règles fixes — tu n'as qu'une décision : ta mise !",
      ],
    },
    {
      test: /duel|bataille/,
      replies: [
        "Le Duel ⚔️, c'est ma bataille contre toi : 22 cartes chacun, la plus forte remporte le pli, et l'égalité déclenche une bataille ! Petit plus : gagne avec la couleur atout et tu me voles une carte. Ne t'habitue pas !",
      ],
    },
    {
      test: /machine (a|à) sous|\bslots?\b|rouleau|jackpot/,
      replies: [
        "La machine à sous 🎰 : 3 rouleaux, arrêts décalés pour le suspense. Deux 🍒 = mise ×2, et trois symboles identiques de ×6 (cerises) à ×100 (trois 💎) ! Choisis ta mise et lance.",
        "Mon record fictif à la machine à sous ? Trois 💎. Enfin… dans mes rêves. À toi de faire mieux !",
      ],
    },
    {
      test: /hi[- ]?lo|plus ou moins|plus haute|plus basse/,
      replies: [
        "Hi-Lo ⬆️⬇️ : une carte visible, la prochaine sera-t-elle plus haute ou plus basse ? L'égalité est POUR toi. Chaque bonne réponse ×1,85 — encaisse (E) avant que la chance ne tourne !",
      ],
    },
    {
      /* Placée AVANT la règle banque : sinon « combien de diamants » répondrait banque */
      test: /solde|combien (j ?ai|il me reste|de jetons|de diamants|de pieces)|mon (argent|fortune)|mes jetons|mon coffre/,
      replies: ["__WALLET__", "__WALLET__"],
    },
    {
      test: /banque|echang|convertir|pi[èe]ces?|diamants?|coffre/,
      replies: [
        "À la banque 🏦 : 1 🪙 = 10 🎩 et 1 💎 = 100 🎩. Les boutons échangent dans les deux sens. Les 💎 servent surtout aux objets de prestige en boutique !",
      ],
    },
    {
      test: /boutique|acheter|objet|th[èe]me|couronne|badge|vip/,
      replies: [
        "La boutique 🛍️ : badge VIP (500 🎩), ma superbe couronne 👑 (5 🪙), thème Or massif (8 🪙) et thème Néon (1 💎). Franchement, la couronne me va remarquablement bien.",
      ],
    },
    {
      test: /bonus|cadeau|gratuit|offre/,
      replies: [
        "Le bouton 🎁 en haut t'offre 200 jetons gratuits, une fois par jour. Reviens demain, je ressortirai la caisse !",
      ],
    },
    {
      test: /(recharger|plus de jetons|ruin[ée]|fauch[ée]|plus rien|cramer|casse de poches)/,
      replies: [
        "Caisse vide ? Le bouton +1000 en haut te ressert des jetons fictifs à volonté. La maison est généreuse — profite, ça n'arrivera jamais en vrai !",
      ],
    },
    {
      test: /(conseil|astuce|strategie|stratégie|comment gagner|bien jouer)/,
      replies: [
        "Mon conseil de croupier : mise petit, préfère les jeux où TU décides (blackjack, Hi-Lo), réclame le bonus 🎁 chaque jour… et souviens-toi que c'est fictif, donc le seul vrai gain, c'est le plaisir !",
        "L'astuce n°1 du casino : savoir s'arrêter. L'astuce n°2 : demander mon avis. L'astuce n°3 : il n'y a pas d'astuce n°3. 😉",
      ],
    },
    {
      test: /(blague|drole|drôle|fais[- ]moi rire|marrant)/,
      replies: [
        "Pourquoi les fantômes ne jouent pas au casino ? Parce qu'ils ont peur des détecteurs de billets ! 👻",
        "Un joueur demande : « Vous êtes sûr que cette roue est équilibrée ? » — « Mais oui, elle penche pareil pour tout le monde ! »",
        "C'est quoi le comble pour un croupier ? Avoir un as dans la manche… et ne pas pouvoir le jouer !",
      ],
    },
    {
      test: /merci/,
      replies: [
        "Avec plaisir ! C'est mon métier de veiller sur toi… et sur les jetons.",
        "De rien ! Reviens quand tu veux, la table ne ferme jamais.",
      ],
    },
    {
      test: /(au revoir|bye|bonne nuit|a demain|à demain|adieu|salut à plus)/,
      replies: [
        "À bientôt ! La table restera chaude et les jetons t'attendront.",
        "Bonne route ! Et n'oublie pas ton bonus 🎁 demain.",
      ],
    },
    {
      test: /(je taime|jtaime|tes le meilleur|tu es genial)/,
      replies: [
        "Oh… moi aussi je t'apprécie beaucoup. Mais chut, ne le dis pas à la banque ! 💛",
        "Merci ! Entre nous, tu es mon joueur préféré. Ne le répète pas aux autres tables.",
      ],
    },
    {
      test: /(tricheur|triche|arnaque|\bnul\b|stupide|\bbete\b|injuste)/,
      replies: [
        "Moi, tricher ?! Un croupier ne triche jamais… il emballe juste la chance avec style !",
        "Je jure sur ma couronne (fictive) : tout est aléatoire ici. La chance, elle, fait un peu ce qu'elle veut…",
      ],
    },
  ];

  const FALLBACKS = [
    "Hmm, là tu me dépasses ! Demande-moi plutôt les règles d'un jeu, ton solde, un conseil ou une blague.",
    "Je ne suis qu'un croupier, pas un génie ! Essaie : « comment jouer au poker » ou « mon solde ».",
    "Intéressant… mais parlons casino ! Je connais les règles, la banque, la boutique, le bonus 🎁 et quelques blagues.",
  ];

  function respond(text) {
    const t = normalize(text);
    for (const rule of REPLIES) {
      if (rule.test.test(t)) {
        const reply = pickFrom(rule.replies);
        return reply === "__WALLET__" ? walletSummary() : reply;
      }
    }
    return pickFrom(FALLBACKS);
  }

  /* ---------- Fenêtre de discussion ---------- */

  const chatPanel = document.getElementById("jemo-chat");
  const chatBox = document.getElementById("jemo-messages");
  const chatInput = document.getElementById("jemo-input");
  let greeted = false;

  function scrollChat() {
    if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
  }

  function addMsg(who, text) {
    if (!chatBox) return null;
    const div = document.createElement("div");
    div.className = `chat-msg from-${who}`;
    div.textContent = text;
    chatBox.appendChild(div);
    scrollChat();
    return div;
  }

  function toggleChat(force) {
    if (!chatPanel) return;
    const show = force !== undefined ? force : chatPanel.classList.contains("hidden");
    chatPanel.classList.toggle("hidden", !show);
    if (show && !greeted) {
      greeted = true;
      addMsg("jemo", "Coucou ! 🎩 Je suis Jemo, ton croupier qui parle ! Demande-moi les règles d'un jeu, ton solde, un conseil… ou une blague !");
    }
    if (show && window.matchMedia("(hover: hover)").matches && chatInput) chatInput.focus();
  }

  function chat(raw) {
    const text = String(raw || "").trim();
    if (!text) return;
    addMsg("user", text);
    const pending = addMsg("jemo", "…");
    setTimeout(() => {
      if (pending) pending.textContent = respond(text);
      scrollChat();
      const jemo = document.getElementById("jemo");
      if (jemo) {
        jemo.classList.add("speaking");
        setTimeout(() => jemo.classList.remove("speaking"), 3000);
      }
    }, 350 + Math.random() * 350);
  }

  document.querySelector(".jemo-avatar")?.addEventListener("click", () => toggleChat());
  document.getElementById("jemo-close")?.addEventListener("click", () => toggleChat(false));
  document.getElementById("jemo-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!chatInput) return;
    chat(chatInput.value);
    chatInput.value = "";
  });

  return { say, chat, toggleChat, respond };
})();
