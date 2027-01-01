// Entraînement au simulateur et pastilles d'aide affichées pendant les missions.
import * as THREE from 'three';
import { input } from './input.js';

const v = new THREE.Vector3();
const rand = (a, b) => a + Math.random() * (b - a);
// d : ordinateur, t : téléphone
export const txt = o => (typeof o === 'string' ? o : input.touch ? o.t : o.d);

const ahead = (g, z, x = 0, y = 0) => v.copy(g.player.pos).addScaledVector(g.player.fwd, z).addScaledVector(g.player.right, x).addScaledVector(g.player.up, y);
const drone = (g, z, x, y, o) => { const e = g.addEnemy('drone', ahead(g, z, x, y), 'dummy', { ahead: true, ...o }); g.world.clearSphere(e.pos, 30); return e; };
const left = (g, n) => { const k = g.tu.list.filter(e => !e.alive).length; return k >= n ? true : `${k}/${n}`; };

export const TUTORIAL = {
  id: 'tuto', ord: 1, solo: true, name: 'Entraînement', place: 'Simulateur du Vigilant', music: 'menu',
  look: { sky1: '#06222e', sky2: '#0a2a4a', neb1: '#1a8aa0', neb2: '#2a5ac8', fog: '#062030', rocks: 0.12, planet: null },
  phases: [
    {
      type: 'tuto', goal: 'Traverse les anneaux', title: 'Piloter', radio: [[0.5, 't_hello']],
      text: { d: 'Ton vaisseau avance tout seul. Déplace la <b>souris</b> (ou les <b>flèches</b>) pour tourner où tu veux, même complètement. Suis les losanges jaunes et traverse les 4 anneaux.',
        t: 'Ton vaisseau avance tout seul. Le <b>joystick</b> sous ton pouce gauche le fait tourner où tu veux, même complètement. Suis les losanges jaunes et traverse les 4 anneaux.' },
      setup(g) { g.tu = { n: 0, yaw: g.player.yaw }; },
      check(g) {
        if (!g.rings.length) {
          if (g.tu.last) { g.tu.n++; g.tu.last = false; }
          if (g.tu.n >= 4) return true;
          const s = [0, 1, -1, 1][g.tu.n]; g.tu.last = true;
          const p = ahead(g, 105, s * 62, g.tu.n === 2 ? 18 : 0).clone(); g.addRing(p, v.subVectors(p, g.player.pos).normalize().clone());
        }
        return `${g.tu.n}/4`;
      },
    },
    {
      type: 'tuto', goal: 'Détruis les drones', title: 'Tirer', radio: [[0.3, 't_fire']],
      text: { d: 'Maintiens le <b>clic gauche</b> (ou <b>Espace</b>) pour tirer, tes munitions sont infinies. Dès que le viseur passe au <b class="r">rouge</b>, la cible est verrouillée et tes tirs se corrigent seuls.',
        t: 'Garde le bouton <b>Feu</b> appuyé pour tirer, tes munitions sont infinies. Dès que le viseur passe au <b class="r">rouge</b>, la cible est verrouillée et tes tirs se corrigent seuls.' },
      setup(g) { g.tu = { list: [drone(g, 110, 0, 0), drone(g, 125, -32, 8), drone(g, 125, 34, -6), drone(g, 145, 12, 16)] }; },
      check: g => left(g, 4),
    },
    {
      type: 'tuto', goal: 'Rejoins l’anneau en boostant', title: 'Booster', radio: [[0.3, 't_boost']],
      text: { d: 'Maintiens <b>Maj</b> pour le boost : tu vas deux fois plus vite, tant que la jauge orange tient. Elle se recharge seule. Atteins l’anneau au loin.',
        t: 'Garde le bouton <b>Boost</b> appuyé : tu vas deux fois plus vite, tant que la jauge orange tient. Elle se recharge seule. Atteins l’anneau au loin.' },
      setup(g) { g.tu = { b: g.stats.boostT }; const p = ahead(g, 300).clone(); g.addRing(p, g.player.fwd.clone()); },
      check(g) { if (g.rings.length) return ''; if (g.stats.boostT - g.tu.b > 0.6) return true; const p = ahead(g, 260).clone(); g.addRing(p, g.player.fwd.clone()); return ''; },
    },
    {
      type: 'tuto', goal: 'Retourne-toi et détruis les drones', title: 'Faire demi-tour', radio: [[0.3, 't_uturn']],
      text: { d: 'Des drones sont derrière toi. Appuie sur <b>R</b> (ou <b>clic molette</b>) pour faire demi-tour d’un coup. Les <b class="m">flèches</b> au bord de l’écran et le <b>radar</b> montrent toujours où sont les ennemis.',
        t: 'Des drones sont derrière toi. Touche <b>Demi-tour</b> pour te retourner d’un coup. Les <b class="m">flèches</b> au bord de l’écran et le <b>radar</b> montrent toujours où sont les ennemis.' },
      setup(g) { g.tu = { u: g.stats.uturns, list: [drone(g, -70, -14, 0, { ahead: false, back: true }), drone(g, -85, 14, 6, { ahead: false, back: true })] }; },
      check(g) { const r = left(g, 2); return r === true && g.stats.uturns === g.tu.u ? 'fais un demi-tour' : r; },
    },
    {
      type: 'tuto', goal: 'Fais 2 tonneaux sous le feu', title: 'Esquiver', radio: [[0.3, 't_roll']],
      text: { d: 'On te tire dessus ! Appuie sur <b>E</b> (ou <b>C</b>) pour un <b>tonneau</b> : tu te décales sur le côté et les tirs rebondissent. Il sert aussi à sortir de la ligne d’un rayon.',
        t: 'On te tire dessus ! Touche <b>Tonneau</b> : tu te décales sur le côté et les tirs rebondissent. Il sert aussi à sortir de la ligne d’un rayon.' },
      setup(g) { g.tu = { r: g.stats.rolls, t: 1.5, d: drone(g, 90, 0, 6, { hp: 9999 }) }; },
      check(g, dt) {
        const k = g.tu; k.t -= dt; if (!k.d.alive) k.d = drone(g, 100, 0, 6, { hp: 9999 });
        if (k.t <= 0) { k.t = 0.9; const p = g.player; if (k.d.pos.distanceTo(p.pos) < 220) g.spawnEB(k.d.pos, v.copy(p.pos).addScaledVector(p.vel, k.d.pos.distanceTo(p.pos) / 80 * 0.9).sub(k.d.pos).normalize().clone(), 80); }
        const n = g.stats.rolls - k.r; return n >= 2 ? true : `${n}/2`;
      },
      end(g) { if (g.tu.d.alive) { g.tu.d.hp = 0; g.killEnemy(g.tu.d, false); } },
    },
    {
      type: 'tuto', goal: 'Fais exploser le groupe', title: 'Arme secondaire', radio: [[0.3, 't_bomb']],
      text: { d: 'Huit drones groupés : idéal pour ton arme secondaire. Vise et fais <b>clic droit</b> (ou <b>B</b>). Ses charges sont limitées, garde-les pour les gros paquets et les boss.',
        t: 'Huit drones groupés : idéal pour ton arme secondaire. Vise et touche <b>Torpille</b>. Ses charges sont limitées, garde-les pour les gros paquets et les boss.' },
      setup(g) {
        g.player.bombs = Math.max(2, g.player.bombs); const c = ahead(g, 130).clone(); g.world.clearSphere(c, 50);
        g.tu = { b: g.stats.bombs, list: Array.from({ length: 8 }, () => g.addEnemy('drone', v.copy(c).add({ x: rand(-16, 16), y: rand(-10, 10), z: rand(-16, 16) }), 'dummy', { ahead: false })) };
      },
      check(g) { if (!g.player.bombs && !g.bombs.length) g.player.bombs = 1; const r = left(g, 5); return r === true && g.stats.bombs === g.tu.b ? 'utilise l’arme secondaire' : r; },
      end(g) { for (const e of g.tu.list) if (e.alive) g.killEnemy(e, false); },
    },
    {
      type: 'tuto', goal: 'Sauve Étincelle', title: 'Protéger l’escadrille', radio: [[0.3, 't_wing']],
      text: 'Parfois, un ailier est pris en chasse : un <b class="r">carré rouge</b> marque son poursuivant. Abats-le avant la fin du compte à rebours pour gagner 1 500 points et garder ton ailier en vol.',
      setup(g) {
        const w = g.wing.find(w => w.id === 'etincelle'); g.tu = { w, s: g.stats.saved };
        w.solo = false; w.out = false; w.mesh.visible = true; w.hp = 100; w.pos.copy(ahead(g, 45, 20)); w.vel.copy(g.player.vel); g.startDanger('etincelle');
      },
      check(g) { const w = g.tu.w; if (g.stats.saved > g.tu.s) return true; if (w.danger) w.danger.t = Math.max(w.danger.t, 8); else { w.hp = 100; g.startDanger('etincelle'); } return ''; },
    },
  ],
  outro: [[0.8, 't_end']],
};

// Pastilles : chaque conseil ne s'affiche qu'une fois, au moment où il sert.
export const TIPS = {
  objectif: 'Le <b class="y">losange jaune</b> montre ton objectif et sa distance. Le but en cours est écrit en haut de l’écran.',
  fleches: { d: 'Plus personne devant ? Suis les <b class="m">flèches roses</b> : elles pointent vers les ennemis. <b>R</b> fait demi-tour.', t: 'Plus personne devant ? Suis les <b class="m">flèches roses</b> : elles pointent vers les ennemis. Le bouton <b>Demi-tour</b> te retourne d’un coup.' },
  demitour: { d: 'Ennemis dans ton dos : appuie sur <b>R</b> pour faire demi-tour.', t: 'Ennemis dans ton dos : touche <b>Demi-tour</b>.' },
  esquive: { d: 'Touché ! Le tonneau (<b>E</b>) renvoie les tirs et te décale sur le côté.', t: 'Touché ! Le bouton <b>Tonneau</b> renvoie les tirs et te décale sur le côté.' },
  bonus: 'Bonus largué ! <b>S</b> répare le bouclier, <b>L</b> ajoute des canons, <b>T</b> recharge l’arme secondaire. Passe à côté pour l’attirer.',
  bouclier: 'Bouclier faible : cherche un bonus <b>S</b>, et prends de la distance avec le boost.',
  ailier: 'Un ailier est en danger : abats l’ennemi dans le <b class="r">carré rouge</b> avant la fin du compte à rebours.',
  boss: 'Un boss ! Détruis d’abord les cristaux <b class="y">cerclés de jaune</b>. Son cœur devient alors vulnérable.',
  zone: 'Tu sors de la zone de combat. Si tu continues, le pilote automatique te ramènera.',
  torpille: { d: 'Beaucoup d’ennemis d’un coup ? <b>Clic droit</b> ou <b>B</b> lance ton arme secondaire.', t: 'Beaucoup d’ennemis d’un coup ? Lance ton <b>arme secondaire</b>, le bouton jaune.' },
  eclats: 'Les éclats <b class="m">◆</b> des ennemis viennent à toi. Ils servent à améliorer ton vaisseau à l’atelier, entre deux missions.',
};
