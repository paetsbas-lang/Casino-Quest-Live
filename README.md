# 🎰 Casino Quest Live

Casino **fictif** jouable sur tablette **et ordinateur** : **29 jeux** — blackjack,
baccarat, poker vidéo, roulette (européenne et américaine), Duel (bataille + Uno),
machine à sous, Hi-Lo, Plinko, Yam's, Loto, Memory, courses de chevaux, Crash 🚀,
Grattage 🎟️, Roue de la fortune 🎡, Craps 🎯, Mines 💣, Poker flash 🃏, Défi 7 7️⃣,
Pair ou impair 🔢, Flipper 🕹️, Carnet de paris 🧾 et plus — avec un portefeuille multi-devises
**sans aucune valeur réelle** (🎩 jetons, 🪙 pièces, 💎 diamants), une **banque**, une
**boutique** (8 objets), un **bonus quotidien doublé en série de visites**, des
**trophées** 🏆, un **profil joueur**, des **prix surprise** et le croupier **Jemo**,
assistant conversationnel bilingue (FR/EN 🌐) à IA locale. L'application s'installe sur
l'écran d'accueil de la tablette comme une vraie app (PWA).

## Tester tout de suite sans serveur

Ouvrez simplement **`standalone.html`** dans un navigateur (double-clic, ou envoyez-le
sur la tablette). Toute l'application y est embarquée : jeux, banque, boutique, Jemo.
Le portefeuille est sauvegardé dans le navigateur (localStorage). Pour le régénérer
après modification du code :

```bash
python3 scripts/build_standalone.py
```

## Lancer l'application

```bash
pip install -r requirements.txt
python app.py
```

Puis ouvrir http://127.0.0.1:5000 sur l'ordinateur, ou depuis la tablette sur le
même réseau Wi-Fi :

```bash
python app.py  # remplacer par :
flask --app app run --host 0.0.0.0 --port 5000
```

et ouvrir `http://IP-DU-PC:5000` dans le navigateur de la tablette.

## Installer comme une app sur la tablette

1. Ouvrir l'application dans le navigateur de la tablette.
2. **iPad (Safari)** : menu Partager → « Sur l'écran d'accueil ».
3. **Android (Chrome)** : menu ⋮ → « Installer l'application ».

L'app s'ouvre alors en plein écran avec sa propre icône, comme une application native.

## Jeux et règles

| Jeu | Règles maison |
|---|---|
| 🃏 Blackjack | Croupier reste sur 17, blackjack payé 3:2, doublement possible |
| 🎴 Baccarat | Punto banco, commission banque 5 %, égalité payée 8:1 |
| ♠️ Poker | Poker vidéo « Jacks or Better », quinte flush royale ×250 |
| 🎡 Roulette | Européenne (zéro unique) **ou américaine** (double zéro 00), pleins payés 35:1 |
| ⚔️ Duel | Bataille + Uno contre Jemo : Jokers, batailles et couleur atout |
| 🎰 Machine à sous | 3 rouleaux animés : paires de 🍒 ×2 jusqu'au jackpot 3×💎 ×100 |
| ⬆️ Hi-Lo | Plus haute ou plus basse : chaque bonne réponse ×1,85, encaissez quand vous voulez |
| 🔢 Devine | Trouve le nombre de Jemo (1-50, 7 essais) : ×5 au premier coup |
| ⚅ Duel de dés | 2 dés contre Jemo : victoire ×2, double ×3 |
| ⛳ Solitaire Golf | Chaînez ±1 sur la carte visible, table vidée ×5 |
| 🔻 Plinko | La bille rebondit : bords ×15, centre ×0,2 |
| 🎲 Yam's Express | 5 dés, un lancer : Yams ×30, carré ×10, full ×5 |
| 🎱 Loto Express | 5 numéros sur 30 : carton plein ×500 |
| 🪙 Pile ou Face | Le bon côté ×2 |
| ✂️ Chifoumi | Pierre-feuille-ciseaux contre Jemo, gagné ×2 |
| 🧠 Memory | 6 paires : chacune vaut ⅓ de la mise, tout finir double |
| 🏇 Chevaux | 6 partants, ton favori gagne ×5,5 |
| 🚀 Crash | La fusée monte : atteins ton objectif ×1,5 à ×5 avant l'explosion |
| 🎟️ Grattage | 3 cases à gratter : 3 💎 = ×50 |
| 🎡 Roue de la fortune | 16 segments, jusqu'à ×8 |
| 🎯 Craps | Les vraies règles : passe / ne passe pas |
| 💣 Mines | 9 cases, 3 mines : case sûre ×1,4 |
| 🃏 Poker flash | Parie la combinaison de 5 cartes : couleur ×25 |
| 7️⃣ Défi 7 | Plus de 7, moins de 7, ou 7 exact ×5 |
| 🔢 Pair ou impair | Nombre de 1 à 20 : bon côté ×2 |
| 🕹️ Flipper | Boule animée, 12 bumpers bonus, jackpot si 9+ défonnés |
| 🧾 Carnet de paris | 8 propositions à cotes (carte ou dés) : rouge ×1.9, as ×11… |
| 🏦 Banque | Échanges 1 🪙 = 10 🎩 et 1 💎 = 100 🎩 |
| 🛍️ Boutique | 8 objets : badge VIP, couronne de Jemo, 4 thèmes, 😎 porte-bonheur, 🎲 dés dorés |
| 🎁 Bonus quotidien | +200 🎩/jour ; au 3ᵉ jour d'affilée, il est DOUBLÉ |
| 🏆 Trophées | 15 trophées à collectionner (bouton 🏆 en haut) |

## Version ordinateur et tablette

L'interface s'adapte automatiquement aux grands écrans (tables plus vastes, cartes
plus grandes, effets de survol) comme aux tablettes tactiles, y compris en mode
paysage. Sur ordinateur, des raccourcis clavier sont disponibles : `Espace` action
principale, `T` tirer, `R` rester, `D` doubler, `1-5` garder une carte au poker,
`N` nouvelle partie de Duel, `H` plus haute, `B` plus basse et `E` encaisser au Hi-Lo.

## Animations et effets

- Cartes qui volent depuis le sabot à chaque distribution.
- **Roue de roulette qui tourne en temps réel** : 5 tours complets et le numéro gagnant
  s'arrête sous le pointeur doré.
- Rouleaux de la machine à sous qui tourbillonnent puis se bloquent l'un après l'autre.
- Pluie de confettis sur les gros gains et le jackpot.
- Effets sonores générés en direct (Web Audio), désactivables en coupant le son.
- Jemo commente les jackpots, les séries de Hi-Lo, le bonus quotidien et plus encore.

## Jemo, l'assistant conversationnel

Touchez l'avatar de Jemo (en bas à gauche) pour ouvrir une **fenêtre de discussion**.
Son **IA locale (JemoBrain)** répond aux questions sur les règles des **29 jeux**, votre
solde, la banque, la boutique, le bonus ; elle fait les **calculs** (« combien font 12×35 »),
lance un dé, donne conseils, anecdotes et blagues, et se souvient de votre prénom.
Tout fonctionne **hors ligne** (aucun service externe), dans l'app comme dans `standalone.html`.

## Mode anglais 🌐

Le bouton **🌐 EN** dans la barre du haut bascule instantanément toute l'application —
interface, messages et Jemo — en anglais. Recliquez pour revenir au français ; la
langue choisie est mémorisée d'une visite à l'autre.

## Trophées, profil et prix surprise

- **Trophées 🏆** : première partie, série de victoires, jackpot, Memory parfait,
  jackpot grattage, roi du flipper… à collectionner dans la vitrine.
- **Profil** : touchez votre pseudo en haut pour changer d'avatar emoji.
- **Prix surprise** : à certains moments, la maison fait tomber des jetons du plafond
  (chances doublées avec les lunettes 😎 de la boutique).

## Verrou PIN (hébergement en ligne)

Pour rendre l'app accessible uniquement avec un code (hébergement sur Render,
Railway, un VPS, etc.) :

```bash
CASINO_PIN=1234 python app.py
```

Au premier chargement, l'app demande le code et s'en souvient pour la session.

## Stockage

Le coffre (jetons, pièces, diamants, objets) est sauvegardé dans `data/wallet.json`
(créé automatiquement). Dans `standalone.html`, il est sauvegardé dans le navigateur.
Les statistiques locales (coups joués, plus gros gain, séries) sont stockées sur
l'appareil. Le bouton « +1000 » recharge le portefeuille ; « l'argent » est purement
fictif.

## Développement

```bash
pip install flask pytest
pytest            # lance la suite de tests
python scripts/gen_icons.py   # régénère les icônes PWA
```
