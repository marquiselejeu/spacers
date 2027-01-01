# Spacers · Escadrille Comète

Jeu de tir spatial en 3D qui se joue dans le navigateur, sur ordinateur et sur téléphone (en paysage).
Tu pilotes Comète 1 avec trois ailiers, Roc, Étincelle et Boulon, qui parlent à la radio. Cinq missions te mènent contre la Nuée, jusqu'à la Reine-Prisme. Il y a aussi un entraînement, une patrouille sans fin et un atelier pour améliorer ton vaisseau.

**Jouer :** https://marquiselejeu.github.io/spacers/

## Commandes

Le vaisseau avance tout seul et vole librement dans toutes les directions.

| Action | Ordinateur | Téléphone |
| --- | --- | --- |
| Tourner | souris, flèches, ZQSD ou WASD | joystick (ou inclinaison, dans les options) |
| Tirer | clic gauche ou Espace | Feu |
| Boost | Maj | Boost |
| Demi-tour | R ou clic molette | Demi-tour |
| Tonneau | E ou C | Tonneau |
| Arme secondaire | clic droit ou B | bouton jaune |
| Vue cockpit ou extérieure | V | options |
| Pause | Échap | ❚❚ |

## Organisation

- `index.html` : les écrans, le HUD et les styles.
- `js/data.js` : les personnages, les répliques radio, les missions et leurs phases (format expliqué dans le fichier).
- `js/tuto.js` : l'entraînement et les pastilles d'aide.
- `js/shop.js` : les améliorations, les armes, les livrées et leurs prix.
- `js/game.js` : le moteur (vol, objectifs, tirs, ailiers), avec `enemies.js`, `boss.js`, `hud.js` et `world.js`.
- `js/main.js` : l'enchaînement des écrans, la radio, l'atelier et la sauvegarde.
- `js/audio.js`, `js/input.js`, `js/models.js`, `js/fx.js` : les sons, les commandes, les modèles 3D et les effets.
- `assets/` : les illustrations (portraits, briefings, écrans).
- `tests/` : les tests automatiques (Playwright).

Three.js est chargé depuis un CDN, il n'y a rien à compiler.

## Voix enregistrées

Chaque réplique a un identifiant dans `js/data.js`. Pour remplacer la voix de synthèse :
1. Dépose les fichiers dans `assets/voices/<identifiant>.mp3`.
2. Liste ces identifiants dans `assets/voices/manifest.json`, par exemple `["m1_start_roc", "danger_roc"]`.

Le jeu leur applique alors un filtre radio.

## Tester en local

```
python3 -m http.server 8123
```

Ouvre ensuite http://localhost:8123/. Tests automatiques :

```
node tests/ui.mjs desk       # parcours complet avec de vraies entrées (ou phone)
node tests/missions.mjs all  # un pilote automatique joue toutes les missions
node tests/shots.mjs phone   # captures de tous les écrans (ou desk)
```
