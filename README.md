# Spacers · Escadrille Comète

Jeu de tir spatial en 3D qui se joue dans le navigateur, sur ordinateur et sur téléphone (en paysage).
Tu pilotes Comète 1 avec trois ailiers, Roc, Étincelle et Boulon, qui parlent à la radio. Les missions te mènent contre la Nuée, jusqu'à la Reine-Prisme.

**Jouer :** https://marquiselejeu.github.io/spacers/

## Commandes

- **Ordinateur :** tu pilotes à la souris (clic gauche pour tirer, clic droit pour une bombe) ou au clavier (flèches, ZQSD ou WASD, Espace pour tirer, B pour une bombe, Maj pour un tonneau). V change la vue, Échap met en pause. Pour virer, pousse contre le bord de l'écran.
- **Téléphone :** un joystick sous le pouce gauche, un bouton Feu à garder appuyé, et deux boutons Tonneau et Bombe. Tu peux aussi piloter en inclinant le téléphone (à activer dans les options).

## Organisation

- `index.html` : les écrans, le HUD et les styles.
- `js/data.js` : les personnages, les répliques radio, les missions et leurs vagues.
- `js/game.js` : le moteur (vol, tirs, ennemis, ailiers, boss).
- `js/main.js` : l'enchaînement des écrans, la radio et la sauvegarde.
- `js/audio.js` : les sons, la musique et les voix.
- `js/input.js` : les commandes.
- `js/models.js` et `js/fx.js` : les modèles 3D et les effets.
- `assets/` : les illustrations (portraits, briefings, écrans).
- `tests/` : les scripts de test automatiques (Puppeteer).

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

Ouvre ensuite http://localhost:8123/.
