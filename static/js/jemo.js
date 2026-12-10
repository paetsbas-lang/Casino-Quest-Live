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
    baccarat_win: [
      "Bien parié ! La banque s'incline devant ton flair.",
      "Le bon cheval… euh, la bonne main ! Encaisse !",
      "Tu lis le baccarat comme un livre ouvert !",
    ],
    baccarat_lose: [
      "La banque gagne… comme souvent, il paraît. La revanche est proche !",
      "Pas cette fois. Les cartes du baccarat sont fidèles à personne !",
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
    bonus_streak: [
      "Série de {streak} jours de visite ! Le bonus monte, monte… à {streak} jours il est DOUBLÉ !",
      "{streak} jours d'affilée ! La maison te considère presque comme de la famille.",
    ],
    devine_win: [
      "Trouvé ! Mon nombre n'avait aucun secret pour toi.",
      "Bravo ! Cerveau decalculateur ! Le prochain sera plus dur, je le promets.",
    ],
    devine_lose: [
      "Raté ! Mon nombre était bien caché. On retente ?",
      "Perdu ! Je garde mon secret… pour cette fois.",
    ],
    des_win: [
      "Tes dés sont chauds ! Bien joué.",
      "Le total le plus fort, et de loin ! Encaisse.",
    ],
    des_lose: [
      "Mes dés sont fidèles au croupier ! Désolé… enfin un peu.",
      "Perdu ! Les dés n'ont aucune mémoire, ni pitié.",
    ],
    des_push: ["Égalité parfaite ! Tout le monde reprend ses dés."],
    plinko_win: [
      "La bille t'aime ! Belle trajectoire.",
      "Les clous ont décidé de te gâter !",
    ],
    plinko_edge: [
      "LE BORD ! ×15 ! Je n'y croyais plus !",
      "La case magique ! Tout le casino applaudit la bille !",
    ],
    plinko_lose: [
      "Le centre… le centre est radin. Retente !",
      "La bille a choisi la misère. Ça tourne, ça tourne !",
    ],
    yams_win: [
      "Belle combinaison ! Le hasard te sourit.",
      "Ces dés dorés te portent chance, on dirait !",
    ],
    yams_big: [
      "INCROYABLE ! Même les croupiers se lèvent pour voir !",
      "La combinaison du siècle ! Garde ces dés précieusement !",
    ],
    yams_lose: [
      "Aucune combinaison… les dés sont têtus aujourd'hui.",
      "Rien du tout ! Le prochain lancer sera le bon, tu verras.",
    ],
    loto_win: [
      "Des bons numéros ! Le loto te sourit !",
      "Coche, tire, gagne : quelle formule gagnante !",
    ],
    loto_lose: [
      "Pas ton tirage… les numéros sont farceurs.",
      "Presque ! Enfin, presque, c'est pas gagné, hein.",
    ],
    flip_win: [
      "La pièce te répond ! Bien vu.",
      "Pile ou face, tu connais la chanson : gagné !",
    ],
    flip_lose: [
      "L'autre côté ! La pièce est partagée 50-50, promis.",
      "Raté ! Même moi je ne sais jamais de quel côté elle va tomber.",
    ],
    chifoumi_win: [
      "Tu as lu dans mon jeu ! Chapeau.",
      "Pierre battue, feuille battue… je m'incline !",
    ],
    chifoumi_lose: [
      "Et hop, point pour Jemo ! Le chifoumi, ça ne se bidouille pas.",
      "Ma main était plus rapide ! Revanche ?",
    ],
    chifoumi_push: ["Même idée tous les deux ! Grands esprits."],
    memory_win: [
      "Toutes les paires ! Quelle mémoire ! Chapeau bas.",
      "Mémoire d'acier ! Rien ne t'échappe.",
    ],
    memory_cashout: [
      "Encaissé ! Savoir s'arrêter avec ses paires, c'est malin.",
      "Belle moisson de paires ! À bientôt pour une revanche.",
    ],
    horses_win: [
      "Ton cheval gagne ! Le jockey te fait un clin d'œil.",
      "Première place ! Tu as l'œil pour les purs-sangs.",
    ],
    horses_lose: [
      "Ce n'était pas le bon cheval… la prochaine course est proche !",
      "Mon favori a gagné, désolé ! Rejoue, le peloton repart.",
    ],
    crash_win: [
      "La fusée a tenu le choc ! Objectif ×{target} atteint, nerves d'acier !",
      "Atterrissage réussi… enfin, pas d'atterrissage, justement ! Encaisse !",
    ],
    crash_boom: [
      "BOUM ! Explosée avant ton objectif… le ciel garde les jetons.",
      "La fusée a choisi de partir en fumée. Ça arrive aux meilleures agences spatiales !",
    ],
    scratch_win: [
      "Trois symboles identiques ! Le grattage est généreux ce soir.",
      "Bien gratté ! La pièce de 1 centime n'a jamais autant rapporté.",
    ],
    scratch_jackpot: [
      "TROIS DIAMANTS ! ×50 ! Tout le casino a entendu ton grattage !",
      "Le ticket en or ! Même les gratte-ciel sont jaloux de ce grattage !",
    ],
    scratch_lose: [
      "Aucune combinaison… l'encre était têtue.",
      "Rien du tout… la cire d'argent n'a rien voulu savoir. Retente un ticket !",
    ],
    roue_win: [
      "La roue s'arrête sur un segment gagnant ! Bien joué !",
      "Segment payant ! La fortune tourne pour toi ce soir.",
    ],
    roue_big: [
      "×8 !! LA ROUE TE COURONNE ! Même le 0 est venu applaudir !",
      "Le segment magique ! Je n'avais jamais vu la roue aussi généreuse !",
    ],
    roue_lose: [
      "Rien, nada, zéro… c'est ça, la petite sœur de la roulette.",
      "Le segment rouge du suspense… Retente, elle finit toujours par tourner !",
    ],
    craps_win: [
      "Gagnant sur la ligne ! Les dés roulent pour toi.",
      "La table de craps t'applaudit ! Bien joué.",
    ],
    craps_lose: [
      "Sept out ! La table soupire… reviens sur la ligne !",
      "Le redoutable 7 est passé par là. Rejoue, les dés n'ont pas de mémoire !",
    ],
    craps_push: [
      "Douze en Ne passe pas : barre aux dés, mise remboursée !",
      "Le 12, l'ennemi des deux camps. Personne ne gagne, personne ne pleure.",
    ],
    mines_safe: [
      "Case sûre ! Tu as le toucher d'un prospecteur d'or.",
      "Ni vue ni connue, la mine était ailleurs ! Encaisse.",
    ],
    mines_boom: [
      "BOUUM ! Une mine… le champ garde tes jetons.",
      "Aïe ! La case piégée. Heureusement, c'est fictif, sinon ça ferait mal !",
    ],
    pflash_win: [
      "La bonne combinaison ! Ton pari a bien vieilli.",
      "Tu paries, les cartes obéissent. Quel flair !",
    ],
    pflash_lose: [
      "Pas la combinaison espérée… les cartes font les farceuses.",
      "Si proche ! Enfin, non, mais presque. Retente !",
    ],
    defi7_win: [
      "Sept, tout simplement ! Les dés t'obéissent.",
      "Le 7, le chiffre magique des dés ! Bien parié.",
    ],
    defi7_lose: [
      "Pas la bonne zone… les dés n'ont ni mémoire ni pitié.",
      "Le 7 t'a échappé ! C'est le chiffre le plus capricieux, paraît-il.",
    ],
    parimp_win: [
      "Bonne parité ! Une fois sur deux ça marche, et cette fois c'était la bonne !",
      "Pair ou impair, tu as l'œil !",
    ],
    parimp_lose: [
      "Mauvaise parité ! L'autre fois sur deux, c'est le jeu.",
      "Raté d'un reste de division euclidienne ! Retente !",
    ],
    paris_win: [
      "Paris gagnant ! Le carnet te doit {amount} jetons, et la maison paie toujours.",
      "Bien vu le bookmaker ! Tu connais tes probabilités mieux que moi.",
    ],
    paris_lose: [
      "Paris perdant… le carnet se referme, mais la prochaine cote t'attend.",
      "Raté ! C'est ça, les paris : on ne gagne qu'en remettant sa chance en jeu.",
    ],
    flipper_win: [
      "La boule a adoré ton ressort ! Bonus encaissé.",
      "Bumpers bien malmenés ! Le flipper te sourit.",
    ],
    flipper_jackpot: [
      "JACKPOT FLIPPER ! 9 bumpers défoncés ! La salle d'arcade te salue !",
      "TILT ! Enfin presque : le jackpot du flipper est à toi !",
    ],
    flipper_lose: [
      "Droite dans le couloir vide… la boule a choisi le chaos.",
      "Zéro bumper au mauvais endroit ! Rejoue, le ressort est avec toi.",
    ],
    prize: [
      "PRIX SURPRISE ! {amount} jetons tombés du plafond ! Profite !",
      "La maison est de bonne humeur : {amount} jetons pour toi, gratuitement !",
    ],
    trophy: [
      "Trophée débloqué : {name} ! Il va briller dans ta vitrine.",
      "Bravo ! Le trophée {name} est à toi, tu peux être fier !",
    ],
    profile_saved: [
      "Bienvenue officiellement, {name} ! Ce pseudo te va très bien.",
      "{name}… noté au registre des grands joueurs !",
    ],
    tips: [
      "LE SAVIEZ-TU ? Le 0 de la roulette n'est ni rouge ni noir : c'est lui qui fait vivre la maison !",
      "CONSEIL DE CROUPIER : au blackjack, le croupier s'arrête à 17 — reste sur ta carte en dessous de 17 quand il montre un 6.",
      "ANECDOTE : le plus gros jackpot de l'histoire a été payé en 35 annuités. Ici, c'est immédiat… mais en jetons fictifs !",
      "CONSEIL : réclame ton bonus 🎁 chaque jour — au 3e jour d'affilée, il est DOUBLÉ !",
      "LE SAVIEZ-TU ? Au Plinko, la bille tombe le plus souvent au centre : vise les bords pour les gros multiplicateurs !",
      "ANECDOTE : le Yam's s'appelle ainsi depuis 1954, du cri de victoire des inventeurs… « Yahtzee ! »",
      "CONSEIL : au Hi-Lo, l'égalité est POUR toi. Encaisse (E) après deux bonnes réponses, c'est la sagesse !",
      "ANECDOTE : les cartes à jouer d'aujourd'hui viennent du tarot français du XVe siècle. Le roi de cœur qui se plante une épée dans la tête, tu connais ?",
      "CONSEIL : essaie un nouveau jeu chaque jour — les trophées 🏆 adorent les curieux !",
      "LE SAVIEZ-TU ? Au Memory ici, chaque paire encaissée vaut un tiers de la mise. Le Memory complet paie le double !",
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
    /* Mode anglais : le cerveau IA fournit la réplique traduite. */
    let line = window.JemoBrain ? JemoBrain.event(event, vars) : null;
    if (!line) {
      line = pick(event);
      if (!line) return;
    }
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
    {
      test: /(devine|nombre secret|devinette|chiffre secret)/,
      replies: [
        "« Devine le chiffre » 🔢 : je pense à un nombre entre 1 et 50, tu as 7 essais et je te dis « plus haut » ou « plus bas ». Trouvé au 1er essai : ×5 ! Au dernier : ×2.",
      ],
    },
    {
      test: /(de(s|z)|des |dé|dés|dice)/,
      replies: [
        "Le Duel de dés ⚄ : toi et moi lançons 2 dés chacun, le total le plus fort gagne ×2 — et un DOUBLE chez toi paie ×3 ! En cas d'égalité, mise remboursée.",
        "Yam's Express 🎲 : 5 dés, un lancer. Double paire ×1, brelan ×2, suite ×4, full ×5, carré ×10… et le fameux YAMS ×30 !",
      ],
    },
    {
      test: /(solitaire|golf)/,
      replies: [
        "Solitaire Casino ⛳ : enchaîne les cartes du haut des colonnes juste au-dessus ou en dessous de la carte visible (l'As suit le Roi !). Bloqué ? Le talon change la carte visible. Table vidée : ×5 !",
      ],
    },
    {
      test: /plinko/,
      replies: [
        "Plinko 🔻 : la bille rebondit dans 8 rangées de clous. Le centre paie ×0,2 (radin, je sais), les bords ×15 ! Plus tu vises loin, plus c'est risqué.",
      ],
    },
    {
      test: /(loto|loterie|tirage)/,
      replies: [
        "Loto Express 🎱 : coche 5 numéros parmi 30, je tire 5 numéros. 2 bons = ×3, 3 bons = ×12, 4 bons = ×100 et le carton plein = ×500 !",
      ],
    },
    {
      test: /(pile|face|piece qui tourne|lancer une piece)/,
      replies: [
        "Pile ou Face 🪙 : choisis ton côté, je lance la pièce. Bon côté = ×2, c'est simple, c'est classique, c'est efficace !",
      ],
    },
    {
      test: /(chifoumi|pierre|feuille|ciseaux)/,
      replies: [
        "Chifoumi ✂️ : pierre-feuille-ciseaux contre moi. Gagné ×2, égalité remboursée. Et non, je ne regarde pas ta main, je n'ai pas d'yeux… enfin, si, mais je triche pas !",
      ],
    },
    {
      test: /memory|paires/,
      replies: [
        "Memory 🧠 : 12 cartes cachées, 6 paires à retrouver. Chaque paire encaissée vaut un tiers de la mise, et le Memory complet paie le DOUBLE ! Encaisse quand tu veux.",
      ],
    },
    {
      test: /(cheval|chevaux|course|hippiq|jockey)/,
      replies: [
        "Course de chevaux 🏇 : 6 partants, touche la ligne de ton favori, mise… et que le meilleur gagne ! Ton cheval vainqueur : ×5,5 !",
      ],
    },
    {
      test: /(trophee|trophy|recompense|medaille)/,
      replies: [
        "Les trophées 🏆 : première partie, série de 5 victoires, jackpot, Memory parfait, cheval gagnant… Le bouton 🏆 en haut ouvre ta vitrine. Collectionne-les tous !",
      ],
    },
    {
      test: /(plein ecran|fullscreen|agrandi)/,
      replies: [
        "Le bouton ⛶ en haut passe le casino en PLEIN ÉCRAN. Encore plus grand, encore plus beau !",
      ],
    },
    {
      test: /(profil|pseudo|prenom|avatar)/,
      replies: [
        "Ton profil : ton pseudo s'affiche en haut à côté du coffre. Touche-le pour changer d'avatar emoji ! Tu peux le définir à ta première visite.",
      ],
    },
    {
      test: /(menu|liste des jeux|tous les jeux)/,
      replies: [
        "Le bouton 🎲 en haut ouvre le grand menu : 29 jeux au total ! Blackjack, roulette, poker, Plinko, Yam's, Memory, courses de chevaux… De quoi ne jamais s'ennuyer !",
      ],
    },
    {
      test: /(anecdote|le saviez|savoir|histoire du casino|culture)/,
      replies: ["__TIP__"],
    },
  ];

  const FALLBACKS = [
    "Hmm, là tu me dépasses ! Demande-moi plutôt les règles d'un jeu, ton solde, un conseil ou une blague.",
    "Je ne suis qu'un croupier, pas un génie ! Essaie : « comment jouer au poker » ou « mon solde ».",
    "Intéressant… mais parlons casino ! Je connais les règles, la banque, la boutique, le bonus 🎁 et quelques blagues.",
  ];

  function respond(text) {
    /* 1) Cerveau IA local bilingue (intentions scorées, mémoire, calculs…). */
    if (window.JemoBrain) {
      const brainReply = JemoBrain.respond(text);
      if (brainReply) return brainReply;
    }
    /* 2) Filet de sécurité : les règles historiques du croupier. */
    const t = normalize(text);
    for (const rule of REPLIES) {
      if (rule.test.test(t)) {
        const reply = pickFrom(rule.replies);
        if (reply === "__WALLET__") return walletSummary();
        if (reply === "__TIP__") return pickFrom(pools.tips);
        return reply;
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
      addMsg("jemo", window.JemoBrain ? JemoBrain.greeting() : "Coucou ! 🎩 Je suis Jemo, ton croupier qui parle ! Demande-moi les règles d'un jeu, ton solde, un conseil… ou une blague !");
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

  /* Conseil ou anecdote du moment, toutes les 100 secondes si personne ne me lit */
  let tipIndex = Math.floor(Math.random() * pools.tips.length);
  setInterval(() => {
    if (document.hidden) return;
    const jemo = document.getElementById("jemo");
    if (jemo && jemo.classList.contains("speaking")) return;
    const chatPanel = document.getElementById("jemo-chat");
    if (chatPanel && !chatPanel.classList.contains("hidden")) return;
    tipIndex = (tipIndex + 1) % pools.tips.length;
    const enTip = window.JemoBrain ? JemoBrain.tip() : null;
    show(enTip || pools.tips[tipIndex]);
  }, 100000);

  document.querySelector(".jemo-avatar")?.addEventListener("click", () => toggleChat());
  document.getElementById("jemo-close")?.addEventListener("click", () => toggleChat(false));
  document.getElementById("jemo-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!chatInput) return;
    chat(chatInput.value);
    chatInput.value = "";
  });

  const api = { say, chat, toggleChat, respond };
  window.Jemo = api; /* exposition explicite : const top-level ne cree pas window.Jemo */
  return api;
})();
