# 🎰 Casino Quest Live

Casino **fictif** jouable sur tablette **et ordinateur** : blackjack, baccarat, poker
vidéo, roulette (européenne **et américaine**), **Duel** (bataille + Uno contre Jemo),
**machine à sous** et **Hi-Lo**, avec un portefeuille multi-devises
**sans aucune valeur réelle** (🎩 jetons, 🪙 pièces, 💎 diamants), une **banque** pour
faire les échanges, une **boutique** d'objets cosmétiques, un **bonus quotidien** et le
croupier **Jemo** qui commente vos coups. L'application s'installe sur l'écran d'accueil
de la tablette comme une vraie app (PWA).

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
| 🏦 Banque | Échanges 1 🪙 = 10 🎩 et 1 💎 = 100 🎩 |
| 🛍️ Boutique | Objets cosmétiques : badge VIP, couronne de Jemo, thèmes Or et Néon |
| 🎁 Bonus quotidien | +200 🎩 offerts une fois par jour (bouton 🎁 en haut) |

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

Touchez l'avatar de Jemo (en bas à gauche) pour ouvrir une **fenêtre de discussion** :
il répond en français aux questions sur les règles des jeux, votre solde, la banque,
la boutique, le bonus quotidien, et il donne des conseils ou des blagues. Tout
fonctionne hors ligne (aucun service externe), dans l'app comme dans `standalone.html`.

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
