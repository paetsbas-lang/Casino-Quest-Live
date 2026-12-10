# 🗺️ Feuille de route — Casino Quest Live

Issue de la liste de souhaits du joueur. Tout est livré en jeu fictif : aucun argent réel, aucun
serveur externe, aucun contenu réservé aux adultes.

## Jeux

- [x] Blackjack, Baccarat, Poker vidéo, Roulette (européenne + américaine)
- [x] Machine à sous, Hi-Lo, Duel (Uno × Bataille) contre Jemo
- [x] Devine le chiffre (7 essais, ×5 au premier coup)
- [x] Duel de dés, Yam's Express, Loto Express, Pile ou Face, Chifoumi, Memory, Course de chevaux
- [x] Solitaire Golf (5 colonnes, talon, ×5 table vide)
- [x] Plinko (bille à clous, bords ×15)
- [x] **Nouveaux (inspirés du fichier « casino-v2 »)** : Crash 🚀, Grattage 🎟️,
      Roue de la fortune 🎡, Craps 🎯, Mines 💣, Poker flash 🃏, Défi 7 7️⃣, Pair ou impair 🔢
- [x] **Flipper 🕹️** : boule animée, 12 bumpers lumineux, 5 couloirs, 3 puissances de ressort,
      bonus par bumper, jackpot si 9 bumpers défonnés
- [x] **Menu des jeux** : bouton 🎲 dans la barre du haut, 28 tuiles colorées
      (une couleur par jeu, comme les tuiles du fichier casino-v2)

## Jemo

- [x] Croupier animé (avatar SVG : tête, yeux, bouche, lunettes, couronne, nœud papillon)
- [x] Assistant conversationnel : chat avec questions/réponses
- [x] **IA locale boostée (JemoBrain)** : moteur d'intentions à score de mots-clés,
      mémoire de conversation (dernier sujet, prénom du joueur), calculs (« combien font 12×35 »),
      lancer de dé, heure, anecdotes — 100 % hors-ligne, aucun service externe
- [x] Répliques pour les 28 jeux + trophées, prix, profil, bonus, banque, boutique
- [x] Conseils et anecdotes de casino en rotation (toutes les 100 s)
- [x] Réponses aux règles de chaque jeu (« règles du craps » ?)

## Économie et progression

- [x] Portefeuille unique partagé entre tous les jeux (🎩 jetons / 🪙 pièces / 💎 diamants)
- [x] Banque avec échanges dans les deux sens
- [x] Boutique (8 objets : badge VIP, couronne, thèmes Or/Néon/Minuit/Aurore,
      lunettes porte-bonheur 😎, dés dorés 🎲)
- [x] Bonus quotidien avec **série de visites** : au 3ᵉ jour d'affilée le bonus est doublé
- [x] Prix surprise à certains moments (1 chance sur 12, doublée avec 😎, cooldown 5 min)
- [x] Profil joueur : pseudo + avatar emoji (toucher le pseudo en haut)

## Progression et confort

- [x] 15 trophées (première partie, série de victoires, jackpot, Memory parfait, jockey,
      jackpot grattage, roi du flipper…)
- [x] Statistiques (coups joués, plus gros gain, séries)
- [x] Effets sonores Web Audio (sans fichiers)
- [x] Animations fun : fusée qui monte + explosion, roue conique animée, dés qui roulent,
      pièces qui tournent, confettis, cartes qui se distribuent…
- [x] Mode plein écran (bouton ⛶)
- [x] Version tablette (tactile, gros boutons) et ordinateur (survol + raccourcis clavier)
- [x] **Mode anglais** 🌐 : toute l'interface, les messages et Jemo basculent FR ↔ EN
      (langue mémorisée)
- [x] Verrou PIN optionnel (variable d'environnement `CASINO_PIN`)
- [x] PWA installable + `standalone.html` testable sans serveur
- [x] Correcteur de bugs silencieux (BugLog local : journalise les erreurs JS, rafraîchit
      le solde automatiquement si besoin, sans sons parasites)

## Idées pour plus tard (non démarré)

- [ ] Roulettes supplémentaires (multiball, mini-roulette)
- [ ] Classement local des meilleurs scores
- [ ] Quêtes journalières (« joue 3 jeux différents »)
