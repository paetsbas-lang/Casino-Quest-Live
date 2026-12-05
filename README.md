# 🎰 Casino Quest Live

Casino **fictif** jouable sur tablette : blackjack, baccarat, poker vidéo, roulette
européenne et **Duel** (bataille + Uno contre Jemo), avec un portefeuille multi-devises
**sans aucune valeur réelle** (🎩 jetons, 🪙 pièces, 💎 diamants), une **banque** pour
faire les échanges, une **boutique** d'objets cosmétiques et le croupier **Jemo** qui
commente vos coups. L'application s'installe sur l'écran d'accueil de la tablette
comme une vraie app (PWA).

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
| 🎡 Roulette | Européenne (zéro unique), pleins payés 35:1 |
| ⚔️ Duel | Bataille + Uno contre Jemo : Jokers, batailles et couleur atout |
| 🏦 Banque | Échanges 1 🪙 = 10 🎩 et 1 💎 = 100 🎩 |
| 🛍️ Boutique | Objets cosmétiques : badge VIP, couronne de Jemo, thèmes Or et Néon |

## Version ordinateur

L'interface s'adapte automatiquement aux grands écrans (tables plus vastes, cartes
plus grandes, effets de survol). Sur ordinateur, des raccourcis clavier sont
disponibles : `Espace` action principale, `T` tirer, `R` rester, `D` doubler,
`1-5` garder une carte au poker, `N` nouvelle partie de Duel.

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
