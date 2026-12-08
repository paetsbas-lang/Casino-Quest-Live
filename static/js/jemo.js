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

  return { say };
})();
