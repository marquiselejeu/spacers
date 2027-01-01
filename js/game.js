// Moteur de jeu : vol libre, tirs, objectifs, ailiers. Les ennemis, les boss et l'affichage
// tête haute sont dans enemies.js, boss.js et hud.js.
import * as THREE from 'three';
import * as M from './models.js';
import { Particles, Blasts } from './fx.js';
import { World } from './world.js';
import { input, consume, readAxes } from './input.js';
import { sfx, playMusic } from './audio.js';
import { WINGMEN } from './data.js';
import { loadout } from './shop.js';
import { enemiesMixin } from './enemies.js';
import { bossMixin } from './boss.js';
import { hudMixin } from './hud.js';

export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

const CRUISE = 42, BOOST = 96, TURN = 1.45, PITCH = 1.15, MAXP = 1.25;
const UTURN_T = 0.95, ROLL_T = 0.55;
const LIMIT = 600;                        // rayon de la zone de combat
export const WING_COLORS = { roc: 0x5fe08a, etincelle: 0xff9a3c, boulon: 0xffd23f };
const WING_SLOTS = { roc: [-12, -1, -24], etincelle: [13, 1, -28], boulon: [3, 7, -38] };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
const eul = new THREE.Euler(0, 0, 0, 'YXZ'), q1 = new THREE.Quaternion();
const DEFAULT_LOOK = { sky1: '#0a1630', sky2: '#250b3a', neb1: '#1f6fb0', neb2: '#9a2a8a', fog: '#0a1430', rocks: 0.35, planet: '#c86b3c' };

// segment [a,b] contre sphère (c,r)
export function segHit(a, b, c, r) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const acx = c.x - a.x, acy = c.y - a.y, acz = c.z - a.z;
  const ab2 = abx * abx + aby * aby + abz * abz || 1e-6;
  const t = clamp((acx * abx + acy * aby + acz * abz) / ab2, 0, 1);
  const dx = a.x + abx * t - c.x, dy = a.y + aby * t - c.y, dz = a.z + abz * t - c.z;
  return dx * dx + dy * dy + dz * dz <= r * r;
}
// oriente un vaisseau (nez vers -z) selon une direction
export function faceDir(obj, d, bank = 0) {
  eul.set(Math.asin(clamp(d.y, -1, 1)), Math.atan2(-d.x, -d.z), bank); obj.quaternion.setFromEuler(eul);
}

export class Game {
  constructor(canvas, ui, hooks) {
    this.canvas = canvas; this.ui = ui; this.hooks = hooks;
    this.view = 'cockpit';
    this.mobile = input.touch;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.mobile, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, this.mobile ? 1.5 : 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(65, 1, 0.5, 1500);
    this.camQ = new THREE.Quaternion();
    this.state = 'attract'; this.cache = {}; this.axes = { x: 0, y: 0 }; this.lastHud = {};
    this.center = new THREE.Vector3();
    this.setup();
    this.initHud();
    this.resize();
    addEventListener('resize', () => this.resize());
    addEventListener('orientationchange', () => setTimeout(() => this.resize(), 300));
  }

  setup() {
    const s = this.scene;
    this.world = new World(s, this.mobile);
    this.particles = new Particles(s);
    this.blasts = new Blasts(s);
    this.ship = M.makeLance(0x38e8ff); s.add(this.ship);
    this.player = {
      pos: new THREE.Vector3(), vel: new THREE.Vector3(), q: new THREE.Quaternion(), fwd: new THREE.Vector3(0, 0, -1), right: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0),
      yaw: 0, pitch: 0, bank: 0, ix: 0, iy: 0, speed: CRUISE, alive: false, shield: 100, roll: 0, ut: null, inv: 0, boostE: 1, strafe: 0, isPlayer: true,
    };
    this.wing = WINGMEN.map(id => {
      const mesh = M.makeLance(WING_COLORS[id]); s.add(mesh);
      return { id, mesh, pos: new THREE.Vector3(...WING_SLOTS[id]), vel: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, -1), bank: 0, hp: 100, out: false, cd: 0, ph: rand(0, 6), danger: null, tgt: null };
    });
    // pools de tirs
    this.pb = []; this.eb = [];
    const boxG = new THREE.BoxGeometry(0.16, 0.16, 3.4);
    const pMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    this.pbMats = { player: pMat(0x8ff4ff), roc: pMat(0x8fffb0), etincelle: pMat(0xffc080), boulon: pMat(0xffe880) };
    for (let i = 0; i < 170; i++) {
      const m = new THREE.Mesh(boxG, this.pbMats.player); m.visible = false;
      const gl = M.glowSprite(0x38e8ff, 1.6, 0.55); m.add(gl); s.add(m);
      this.pb.push({ m, gl, on: false, prev: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, dmg: 1, owner: null, hitSet: null });
    }
    for (let i = 0; i < 260; i++) {
      const m = M.glowSprite(0xff4fd8, 2.4); m.visible = false;
      m.add(M.glowSprite(0xffffff, 0.45)); s.add(m);
      this.eb.push({ m, on: false, vel: new THREE.Vector3(), life: 0, prev: new THREE.Vector3(), dmg: 7 });
    }
    this.enemies = []; this.pickups = []; this.gems = []; this.bombs = []; this.allies = []; this.rings = [];
    this.pool = {}; this.timers = [];
    this.setupBeams();
  }

  resize() {
    const w = innerWidth, h = innerHeight, asp = w / h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = asp;
    this.baseFov = clamp(2 * Math.atan(Math.tan((92 * Math.PI / 180) / 2) / asp) * 180 / Math.PI, 56, 92);
    this.camera.fov = this.baseFov; this.camera.updateProjectionMatrix();
    this.particles.setScale(h * this.renderer.getPixelRatio());
    this.w = w; this.h = h;
    this.resizeHud();
  }

  // ---------------------------------------------------------------- partie
  start(mission, phase = 0, load = loadout({})) {
    this.mission = mission; this.load = load;
    this.clearAll();
    const P = this.player;
    P.pos.set(0, 0, 0); P.yaw = P.pitch = P.bank = P.ix = P.iy = P.strafe = 0; P.ut = null; P.auto = false;
    Object.assign(P, { shield: load.maxShield, max: load.maxShield, tier: 1, bombs: load.bombs, roll: 0, rollCd: 0, inv: 2, fireCd: 0, alive: true, rollDir: 1, speed: CRUISE, boostE: 1, boosting: false, tired: false, regenT: 0 });
    if (phase > 0) { P.tier = 2; P.bombs = load.bombs + 1; }
    this.orient(0); this.camQ.copy(P.q);
    this.ship.userData.paint(load.paint.hull, load.paint.trim);
    this.pbMats.player.color.set(load.weapon.color);
    this.world.setLook(mission.look, P.pos);
    this.center.set(0, 0, -120);
    this.stats = { score: 0, kills: 0, shots: 0, hits: 0, saved: 0, dangers: 0, damage: 0, maxCombo: 0, gems: 0, uturns: 0, rolls: 0, boostT: 0, bombs: 0 };
    this.combo = 0; this.comboT = 0; this.t = 0; this.idleT = 0;
    this.chat = { cd: 4, last: {}, hurt: false, lowT: 0, killsSince: 0, wkills: 0 };
    this.shake = 0; this.dmgFlash = 0; this.endT = 0; this.outroT = -1; this.lock = null;
    this.wing.forEach(w => {
      Object.assign(w, { hp: 100, out: false, danger: null, tgt: null, busy: false, solo: !!mission.solo });
      w.mesh.visible = !mission.solo; w.out = !!mission.solo;
      w.pos.set(...WING_SLOTS[w.id]); w.vel.set(0, 0, -CRUISE); w.dir.set(0, 0, -1);
    });
    this.spawnAllies(mission);
    for (const k of ['pause', 'bomb', 'roll', 'uturn']) input[k] = false;
    this.state = 'play';
    this.phases = mission.phases; this.phI = -1;
    playMusic(mission.music || 'm1');
    this.ui.root.classList.toggle('convoy', this.allies.length > 0);
    this.ui.root.classList.toggle('solo', !!mission.solo);
    this.lastHud = {};
    this.nextPhase(phase);
  }

  spawnAllies(mission) {
    for (const a of mission.allies || []) {
      if (a.kind === 'cargo') {
        const m = M.makeCargo(); m.position.set(...a.at); m.scale.setScalar(1.9); this.scene.add(m);
        this.allies.push({ m, pos: m.position, kind: 'cargo', hp: a.hp || 100, max: a.hp || 100, alive: true, r: 6, half: 12, vel: new THREE.Vector3(0, 0, -(a.speed || 0)), ph: rand(0, 6), name: 'Cargo' });
      } else {
        const m = this.world.vigilant; m.visible = true; m.position.set(...a.at); m.rotation.set(0, 0, 0); m.scale.setScalar(1.9);
        this.allies.push({ m, pos: m.position, kind: 'vigilant', hp: a.hp, max: a.hp, alive: true, r: 15, half: 72, vel: new THREE.Vector3(), ph: 0, name: 'Vigilant' });
        this.world.clearSphere(m.position, 110);
      }
    }
  }

  clearAll() {
    for (const e of this.enemies) this.releaseEnemy(e);
    this.enemies = []; this.timers = [];
    this.pb.forEach(b => { b.on = false; b.m.visible = false; });
    this.eb.forEach(b => { b.on = false; b.m.visible = false; });
    for (const l of [this.pickups, this.gems, this.bombs, this.rings]) { l.forEach(p => this.scene.remove(p.m)); l.length = 0; }
    this.allies.forEach(a => { if (a.kind === 'cargo') this.scene.remove(a.m); }); this.allies = [];
    this.beams.forEach(l => { l.on = false; l.m.visible = false; });
    if (this.boss) { this.scene.remove(this.boss.root); this.boss = null; }
    this.particles.clear(); this.blasts.clear();
    this.ui.bossBar.classList.remove('show');
    this.clearHud();
  }

  // ---------------------------------------------------------------- objectifs
  // Une mission est une suite de phases (voir data.js). Chaque phase a un but affiché à l'écran.
  nextPhase(i = this.phI + 1) {
    if (i >= this.phases.length && this.mission.endless) this.phases.push(this.mission.endless(i));
    if (i >= this.phases.length) return this.beginOutro();
    const ph = this.ph = this.phases[i], first = this.phI < 0;
    this.phI = i; this.phT = 0; this.phTargets = []; this.phSpawned = 0; this.lastSpawn = 0;
    this.phEv = [
      ...(ph.radio || []).map(([t, id]) => ({ t, f: () => this.hooks.radio(id, 2) })),
      ...(ph.danger || []).map(([t, who]) => ({ t, f: () => this.startDanger(who) })),
      ...(ph.waves || []).map(w => ({ t: w.t, wave: true, f: () => this.spawnWave(w) })),
    ].sort((a, b) => a.t - b.t);
    // les positions des missions sont relatives à la zone de combat, qui a pu se déplacer avec le joueur
    this.origin = this.allies.length ? new THREE.Vector3() : new THREE.Vector3(this.center.x, 0, this.center.z + 120);
    this.goalPos = ph.at ? new THREE.Vector3(...ph.at).add(this.origin) : null;
    if (ph.type === 'destroy') this.spawnTargets(ph);
    if (ph.type === 'boss') this.spawnBoss(ph.boss, ph);
    if (ph.type === 'tuto') ph.setup?.(this);
    if (!first) { if (ph.type !== 'tuto') { sfx.objective(); this.hooks.warn(ph.title || ph.goal); } }
    if (i > 0 && !first && !this.mission.solo && !this.mission.endless) this.player.shield = Math.min(this.player.max, this.player.shield + this.player.max * 0.25);
    if (i > 0 && !first) for (const a of this.allies) if (a.alive) a.hp = Math.min(a.max, a.hp + a.max * 0.15);
    if (i > 0 && this.mission.endless) { this.player.shield = Math.min(this.player.max, this.player.shield + this.player.max * 0.2); if (i % 2 === 0) this.player.bombs = Math.min(6, this.player.bombs + 1); }
    this.hooks.phase?.(ph, i);
  }

  updatePhase(dt) {
    const ph = this.ph; if (!ph) return;
    this.phT += dt;
    while (this.phEv.length && this.phEv[0].t <= this.phT) this.phEv.shift().f();
    const wavesLeft = this.phEv.some(e => e.wave);
    const foes = this.foes = this.enemies.reduce((n, e) => n + (e.alive && e.counts ? 1 : 0), 0);
    let done = false;
    switch (ph.type) {
      case 'waves': done = !wavesLeft && (foes === 0 || (foes <= 2 && this.phT - this.lastSpawn > 30)); this.goalTxt = foes ? `${ph.goal} · ${foes}` : ph.goal; break;
      case 'reach': done = this.player.pos.distanceTo(this.goalPos) < (ph.r || 45); this.goalTxt = ph.goal; break;
      case 'destroy': { const n = this.phTargets.filter(e => !e.alive).length; done = n >= this.phTargets.length; this.goalTxt = `${ph.goal} · ${n}/${this.phTargets.length}`; break; }
      case 'defend': { const left = Math.max(0, ph.time - this.phT); done = left <= 0; this.goalTxt = `${ph.goal} · ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`; break; }
      case 'boss': done = this.bossDone; this.goalTxt = ph.goal; break;
      case 'tuto': { const r = ph.check(this, dt); done = r === true; this.goalTxt = ph.goal + (typeof r === 'string' && r ? ' · ' + r : ''); break; }
    }
    if (done) { this.ph = null; this.bossDone = false; ph.end?.(this); this.nextPhase(); }
  }

  beginOutro() {
    this.ph = null; this.goalPos = null; this.goalTxt = 'Mission accomplie'; this.outroT = 0; this.player.inv = 999;
    for (const e of this.enemies) if (e.alive) this.killEnemy(e, false);
    this.outro = [...(this.mission.outro || [])];
  }

  after(t, f) { this.timers.push({ t, f }); }

  // ---------------------------------------------------------------- boucle
  frame(dt) {
    dt = Math.min(dt, 0.05);
    if (this.state === 'play') this.update(dt);
    else if (this.state === 'attract' || this.state === 'hangar') this.updateAttract(dt);
    else if (this.state === 'dead' || this.state === 'won') this.updateAfter(dt);
    this.renderer.render(this.scene, this.camera);
  }

  attract(mode = 'attract', paint) {
    if (this.state !== 'attract' && this.state !== 'hangar') { this.clearAll(); this.world.setLook(DEFAULT_LOOK, v1.set(0, 0, 0)); this.t = 0; }
    else if (!this.attractInit) { this.attractInit = true; this.world.setLook(DEFAULT_LOOK, v1.set(0, 0, 0)); this.t = 0; }
    this.state = mode; this.ship.visible = true;
    if (paint) this.ship.userData.paint(paint.hull, paint.trim);
    this.camera.fov = this.baseFov; this.camera.updateProjectionMatrix();
    this.wing.forEach(w => { w.mesh.visible = mode === 'attract'; });
  }

  updateAttract(dt) {
    this.t += dt;
    const t = this.t, c = this.player.pos;
    if (this.state === 'hangar') {
      // l'atelier : le vaisseau tourne, décalé à gauche du panneau
      this.player.vel.set(0, 0, 0); c.set(0, 0, 0);
      this.world.update(dt, c, this.player.vel);
      this.ship.position.set(0, 0, 0); eul.set(0.12, t * 0.5, 0); this.ship.quaternion.setFromEuler(eul);
      this.flicker([this.ship]);
      const side = this.w > this.h;
      const sx = this.w / this.h > 1.95 ? 3.9 : 2.7;
      this.camera.position.set(side ? sx : 0, 2.1, side ? 6.4 : 9); this.camera.lookAt(side ? sx - 0.2 : 0, side ? 0 : -2.2, 0);
      this.particles.update(dt, 0); return;
    }
    this.player.vel.set(0, 0, -40); c.addScaledVector(this.player.vel, dt);
    this.world.update(dt, c, this.player.vel);
    for (const k of this.world.rocks) if (k.on && Math.hypot(k.pos.x - c.x, k.pos.y - c.y) < k.r + 22) k.pos.y += 40 + k.r;
    this.ship.position.set(Math.sin(t * 0.5) * 1.5, Math.sin(t * 0.7) * 0.8, 0).add(c);
    eul.set(Math.sin(t * 0.7) * 0.08, 0, Math.sin(t * 0.5) * 0.25); this.ship.quaternion.setFromEuler(eul);
    this.wing.forEach((w, i) => {
      const s = WING_SLOTS[w.id];
      w.mesh.position.set(s[0] * 0.42 + Math.sin(t * 0.6 + i) * 1.2, s[1] * 0.4 + Math.sin(t * 0.9 + i * 2) * 0.8, s[2] * 0.25 + 3).add(c);
      eul.set(0, 0, Math.sin(t * 0.6 + i) * 0.3); w.mesh.quaternion.setFromEuler(eul);
    });
    this.flicker([this.ship, ...this.wing.map(w => w.mesh)]);
    const a = t * 0.12;
    this.camera.position.set(Math.sin(a) * 16, 4 + Math.sin(t * 0.2) * 2, 12 + Math.cos(a) * 6).add(c);
    this.camera.lookAt(c.x, c.y, c.z - 6);
    this.particles.update(dt, 0);
  }

  flicker(ships, k = 1) { for (const s of ships) for (const f of s.userData.flames) f.scale.setScalar((1.1 + Math.random() * 0.6) * k); }

  updateAfter(dt) {
    const P = this.player;
    this.world.update(dt, this.camera.position, P.vel);
    this.particles.update(dt, 0); this.blasts.update(dt, 0);
    this.endT -= dt;
    if (this.state === 'won') {
      // l'escadrille s'éloigne devant la caméra
      P.speed += dt * 60; P.pos.addScaledVector(P.fwd, P.speed * dt); this.ship.position.copy(P.pos); this.ship.quaternion.copy(P.q);
      this.wing.forEach(w => { if (!w.out) { w.pos.addScaledVector(P.fwd, P.speed * 1.05 * dt); w.mesh.position.copy(w.pos); faceDir(w.mesh, P.fwd); } });
      this.flicker([this.ship, ...this.wing.map(w => w.mesh)], 1.6);
      this.camera.position.addScaledVector(P.fwd, 20 * dt);
    }
    if (this.endT <= 0 && !this.endSent) { this.endSent = true; this.hooks.onEnd(this.result); }
  }

  update(dt) {
    if (consume('pause')) { this.hooks.onPause(); return; }
    this.t += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) { const k = this.timers[i]; if ((k.t -= dt) <= 0) { this.timers.splice(i, 1); k.f(); } }
    this.updatePlayer(dt);
    if (this.outroT >= 0) {
      this.outroT += dt;
      while (this.outro.length && this.outro[0][0] <= this.outroT) this.hooks.radio(this.outro.shift()[1], 2);
      if (this.outroT > ((this.mission.outro || []).at(-1)?.[0] || 0) + 4.5) return this.finish(true);
    } else this.updatePhase(dt);
    if (this.state !== 'play') return;
    this.world.update(dt, this.player.pos, this.player.vel);
    this.updateAllies(dt);
    this.updateWingmen(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    if (this.state !== 'play') return;
    this.updateBullets(dt);
    this.updatePickups(dt);
    this.updateBombs(dt);
    this.updateRings(dt);
    this.particles.update(dt, 0);
    this.blasts.update(dt, 0);
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    this.chat.cd -= dt;
    if (this.state !== 'play') return;
    this.updateCamera(dt);
    this.updateHud(dt);
  }

  // ---------------------------------------------------------------- joueur
  orient(roll) {
    const P = this.player;
    eul.set(P.pitch, P.yaw, 0); P.q.setFromEuler(eul);
    P.fwd.set(0, 0, -1).applyQuaternion(P.q); P.right.set(1, 0, 0).applyQuaternion(P.q); P.up.set(0, 1, 0).applyQuaternion(P.q);
    eul.set(P.pitch, P.yaw, P.bank + roll); this.ship.quaternion.setFromEuler(eul);
    this.ship.position.copy(P.pos);
  }

  updatePlayer(dt) {
    const P = this.player, L = this.load;
    if (!P.alive) return;
    readAxes(this.axes);
    const k = Math.min(1, dt * (input.mode === 'mouse' ? 10 : 7));
    P.ix += (this.axes.x - P.ix) * k; P.iy += (this.axes.y - P.iy) * k;
    P.rollCd -= dt; P.inv -= dt;

    if (this.mission.solo) this.center.copy(P.pos); // simulateur : pas de limite
    else if (!this.allies.length && (this.mission.endless || ['waves', 'boss'].includes(this.ph?.type))) { this.center.x += (P.pos.x - this.center.x) * dt * 0.6; this.center.z += (P.pos.z - this.center.z) * dt * 0.6; }
    // limite de zone : message, puis demi-tour automatique
    const out = Math.hypot(P.pos.x - this.center.x, P.pos.z - this.center.z), high = P.pos.y - this.center.y;
    if (out > LIMIT) { if (!this.outWarn) { this.outWarn = true; this.hooks.warn('Limite de la zone de combat'); this.hooks.tip('zone'); } }
    else if (out < LIMIT - 60) this.outWarn = false;
    if (out > LIMIT + 90 && !P.auto && !P.ut) { P.auto = true; this.hooks.warn('Pilote automatique : retour au combat'); }
    if (P.auto) {
      const want = Math.atan2(-(this.center.x - P.pos.x), -(this.center.z - P.pos.z)), d = wrapA(want - P.yaw);
      P.ix = clamp(-d * 2, -1.4, 1.4); P.iy = clamp(-P.pitch * 2, -1, 1);
      if (Math.abs(d) < 0.3) P.auto = false;
    }

    // demi-tour
    if (consume('uturn') && !P.ut && !P.auto) {
      P.ut = { t: 0, y0: P.yaw, p0: P.pitch, dir: P.ix > 0.1 ? -1 : P.ix < -0.1 ? 1 : this.uturnSide() };
      this.stats.uturns++; sfx.roll();
    }
    // boost
    const wantB = input.boost && !P.tired;
    P.boosting = wantB && P.boostE > 0;
    if (P.boosting) { P.boostE = Math.max(0, P.boostE - dt / (2.8 * L.boost)); this.stats.boostT += dt; if (P.boostE === 0) P.tired = true; }
    else { P.boostE = Math.min(1, P.boostE + dt / 5); if (P.boostE > 0.25 && !input.boost || P.boostE > 0.6) P.tired = false; }
    if (P.boosting && !this.wasB) sfx.boost(); this.wasB = P.boosting;
    const cruise = CRUISE * (0.6 + 0.4 * L.engine);
    P.speed += ((P.boosting ? BOOST * (0.6 + 0.4 * L.engine) : cruise) - P.speed) * Math.min(1, dt * (P.boosting ? 4 : 1.8));

    if (P.ut) {
      const u = P.ut; u.t += dt; const f = Math.min(1, u.t / UTURN_T), e = f * f * (3 - 2 * f);
      P.yaw = u.y0 + u.dir * Math.PI * e; P.pitch = u.p0 * (1 - e);
      P.bank += (u.dir * 1.15 * Math.sin(f * Math.PI) - P.bank) * Math.min(1, dt * 10);
      if (f >= 1) { P.ut = null; P.yaw = wrapA(P.yaw); }
    } else {
      const t = P.boosting ? 0.72 : 1;
      P.yaw = wrapA(P.yaw - P.ix * TURN * L.engine * t * dt);
      P.pitch = clamp(P.pitch + P.iy * PITCH * L.engine * t * dt, -MAXP, MAXP);
      if (Math.abs(P.iy) < 0.08) P.pitch *= Math.exp(-dt * 0.55); // retour doux à l'horizontale
      if (high > 130 && P.pitch > -0.3) P.pitch -= dt * 1.3; if (high < -130 && P.pitch < 0.3) P.pitch += dt * 1.3;
      P.bank += (-P.ix * 0.62 - P.bank) * Math.min(1, dt * 7);
    }
    // tonneau : esquive latérale, les tirs rebondissent
    if (consume('roll') && P.rollCd <= 0) {
      P.roll = ROLL_T; P.rollCd = 1.05; P.rollDir = P.ix < -0.05 ? 1 : P.ix > 0.05 ? -1 : Math.random() < 0.5 ? 1 : -1;
      this.stats.rolls++; sfx.roll();
    }
    if (P.roll > 0) P.roll -= dt;
    P.strafe += ((P.roll > 0 ? -P.rollDir * 42 : 0) - P.strafe) * Math.min(1, dt * 12);
    const rollA = P.roll > 0 ? (1 - P.roll / ROLL_T) * Math.PI * 2 * P.rollDir : 0;
    this.rollA = rollA;
    this.orient(rollA);
    P.vel.copy(P.fwd).multiplyScalar(P.speed).addScaledVector(P.right, P.strafe);
    P.pos.addScaledVector(P.vel, dt); this.ship.position.copy(P.pos);
    this.collideWorld();

    // auto-réparation
    P.regenT += dt;
    if (L.regen && P.regenT > 5 && P.shield < P.max) P.shield = Math.min(P.max, P.shield + L.regen * dt);

    const s = this.ship;
    s.visible = this.view !== 'cockpit' && !(P.inv > 0 && P.inv < 5 && P.roll <= 0 && Math.floor(P.inv * 14) % 2 === 0);
    this.flicker([s], P.boosting ? 2.1 : 1);
    if (this.view !== 'cockpit' && Math.random() < 0.8) {
      v1.copy(P.pos).addScaledVector(P.fwd, -2.6);
      this.particles.emit(v1.x + rand(-0.4, 0.4), v1.y, v1.z + rand(-0.4, 0.4), P.vel.x * 0.5, P.vel.y * 0.5, P.vel.z * 0.5, this.col(P.boosting ? 0x60d0ff : 0xff8a2a), P.boosting ? 2 : 1.1, 0.25, 0);
    }
    this.updateAim();
    P.fireCd -= dt;
    if ((input.fire || input.autoFire) && P.fireCd <= 0) { this.firePlayer(); P.fireCd = L.weapon.cd; }
    if (consume('bomb')) this.fireSecondary();
  }

  // le demi-tour part du côté où se trouve le plus d'ennemis
  uturnSide() {
    let s = 0; for (const e of this.enemies) if (e.alive) s += v1.subVectors(e.pos, this.player.pos).dot(this.player.right) > 0 ? 1 : -1;
    return s > 0 ? -1 : 1;
  }

  collideWorld() {
    const P = this.player;
    for (const k of this.world.rocks) {
      if (!k.on || k.vis < 1) continue;
      const d = k.pos.distanceTo(P.pos), m = k.r * 0.95 + 1.2;
      if (d < m) {
        v1.subVectors(P.pos, k.pos).normalize(); P.pos.addScaledVector(v1, m - d + 0.5);
        if (this.hurtPlayer(12, 'rock')) this.damageRock(k, 6);
      }
    }
    for (const a of this.allies) if (a.alive) {
      const z = clamp(P.pos.z, a.pos.z - a.half, a.pos.z + a.half); v1.set(a.pos.x, a.pos.y, z);
      const d = v1.distanceTo(P.pos), m = a.r + 1.5;
      if (d < m) { v2.subVectors(P.pos, v1).normalize(); P.pos.addScaledVector(v2, m - d); }
    }
    this.collideBoss?.();
    this.ship.position.copy(P.pos);
  }

  col(hex) { return this.cache[hex] || (this.cache[hex] = new THREE.Color(hex)); }

  // ---------------------------------------------------------------- visée
  // this.aimBase : direction du viseur. this.lock : cible verrouillée la plus proche de l'axe.
  updateAim() {
    const P = this.player, b = this.aimBase || (this.aimBase = new THREE.Vector3());
    if (input.mode === 'mouse') {
      const tf = Math.tan(this.camera.fov * Math.PI / 360);
      b.set(input.mx * tf * this.camera.aspect, input.my * tf, -1).applyQuaternion(this.camera.quaternion).normalize();
      if (this.view !== 'cockpit') b.multiplyScalar(170).add(this.camera.position).sub(P.pos).normalize();
    } else b.set(P.ix * 0.17, P.iy * 0.13, -1).normalize().applyQuaternion(P.q);
    let best = null, bestS = Math.cos((this.mobile ? 13 : input.mode === 'mouse' ? 8 : 11) * Math.PI / 180);
    const S = this.load.weapon.speed;
    const test = (o, pos, vel, r) => {
      v1.subVectors(pos, P.pos); const d = v1.length(); if (d > 240 || d < 1) return;
      const c = v1.dot(b) / d + Math.min(0.02, r / d * 0.12) - d * 0.00002;
      if (c > bestS) { bestS = c; best = { o, pos, d, r, lead: v3.copy(pos).addScaledVector(vel, d / (S + P.speed)).clone() }; }
    };
    for (const e of this.enemies) if (e.alive) test(e, e.pos, e.vel, e.r);
    if (this.boss?.entered) for (const p of this.boss.parts) if (p.alive && (!p.core || this.boss.exposed)) test(p, p.wp, this.boss.vel, p.r);
    this.lock = best;
    this.aim = this.aim || new THREE.Vector3();
    if (best) this.aim.subVectors(best.lead, P.pos).normalize(); else this.aim.copy(b);
  }

  firePlayer() {
    const P = this.player, L = this.load, w = L.weapon, T = P.tier;
    let guns; // [décalage latéral, écart angulaire]
    if (w.id === 'eventail') guns = Array.from({ length: 3 + T * 2 }, (_, i) => [0, (i - (2 + T * 2) / 2) * 0.055]);
    else if (w.id === 'plasma') guns = T === 1 ? [[0, 0]] : T === 2 ? [[-1.3, 0], [1.3, 0]] : [[0, 0], [-1.8, -0.03], [1.8, 0.03]];
    else guns = T === 1 ? [[this.altGun = -(this.altGun || 1.1), 0]] : T === 2 ? [[-1.1, 0], [1.1, 0]] : [[-1.1, 0], [1.1, 0], [-0.6, -0.06], [0.6, 0.06]];
    const mult = L.power * (w.id === 'plasma' && T > 1 ? 0.72 : 1);
    for (const [ox, an] of guns) {
      v2.copy(this.aim); if (an) v2.addScaledVector(P.right, an).normalize();
      v3.copy(P.pos).addScaledVector(P.fwd, 2).addScaledVector(P.right, ox).addScaledVector(P.up, this.view === 'cockpit' ? -0.6 : -0.1);
      const b = this.spawnPB(v3, v2, 'player', w.dmg * mult, w.speed + P.speed);
      if (b) { b.life = w.life || 0.85; b.homing = w.homing && this.lock ? { o: this.lock.o, k: w.homing } : null; b.pierce = !!w.pierce; b.hitSet = w.pierce ? new Set() : null; b.m.scale.set(w.size, w.size, w.size > 2 ? 1 : 1); b.gl.material.color.set(w.color); }
      this.stats.shots++;
    }
    sfx.laser(w.id === 'plasma' ? 4 : T);
  }

  spawnPB(pos, dir, owner, dmg, speed = 230) {
    const b = this.pb.find(b => !b.on); if (!b) return null;
    Object.assign(b, { on: true, owner, dmg, life: 0.8, homing: null, pierce: false, hitSet: null });
    b.m.material = this.pbMats[owner]; b.gl.material.color.set(owner === 'player' ? 0x38e8ff : WING_COLORS[owner]);
    b.m.position.copy(pos); b.prev.copy(pos); b.m.scale.setScalar(1);
    b.vel.copy(dir).multiplyScalar(speed);
    b.m.lookAt(pos.x + dir.x, pos.y + dir.y, pos.z + dir.z);
    b.m.visible = true;
    return b;
  }

  // ---------------------------------------------------------------- arme secondaire
  fireSecondary() {
    const P = this.player, id = this.load.secondary.id;
    if (!P.alive) return;
    if (P.bombs <= 0) { sfx.click(); return; }
    P.bombs--; this.stats.bombs++;
    if (id === 'onde') {
      this.blasts.spawn(P.pos, 0x8ff4ff, 13, this.camera); this.blasts.spawn(P.pos, 0xffffff, 8, this.camera);
      this.flash(); sfx.big(); this.shake = 1; this.areaHit(P.pos, 75, 9);
    } else if (id === 'essaim') {
      const list = [...this.enemies.filter(e => e.alive && v1.subVectors(e.pos, P.pos).dot(P.fwd) > -20 && e.pos.distanceTo(P.pos) < 220).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos))];
      if (this.boss?.entered) list.unshift(...this.boss.parts.filter(p => p.alive && (!p.core || this.boss.exposed)).map(p => p));
      for (let i = 0; i < 6; i++) this.after(i * 0.07, () => {
        const m = M.glowSprite(0xffb050, 2.2); m.add(M.glowSprite(0xffffff, 0.5)); m.position.copy(P.pos); this.scene.add(m);
        this.bombs.push({ m, missile: true, t: 0, tgt: list.length ? list[i % list.length] : null, vel: P.fwd.clone().multiplyScalar(P.speed + 50).addScaledVector(P.right, (i % 2 ? 1 : -1) * rand(20, 45)).addScaledVector(P.up, rand(5, 35)) });
        sfx.wingLaser();
      });
      sfx.bomb();
    } else {
      const m = M.glowSprite(0xffd080, 4); m.add(M.glowSprite(0xffffff, 0.4)); m.position.copy(P.pos); this.scene.add(m);
      this.bombs.push({ m, t: 0, vel: this.aim.clone().multiplyScalar(165 + P.speed), tgt: this.lock?.o });
      sfx.bomb();
    }
    if (Math.random() < 0.4) this.chatter(pick(['bomb_etincelle', 'bomb_boulon']), 'bomb', 20);
  }

  updateBombs(dt) {
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i], p = b.m.position, prev = v4.copy(p);
      b.t += dt;
      const tp = b.tgt?.alive ? b.tgt.wp || b.tgt.pos : null;
      if (tp) { const s = b.missile ? 150 : b.vel.length(); v1.subVectors(tp, p).normalize().multiplyScalar(s); b.vel.lerp(v1, Math.min(1, dt * (b.missile ? 5 : 2))); }
      p.addScaledVector(b.vel, dt);
      b.m.scale.setScalar(b.missile ? 2.2 : 4 + Math.sin(b.t * 40));
      this.particles.emit(p.x, p.y, p.z, rand(-2, 2), rand(-2, 2), rand(-2, 2), this.col(0xffb050), b.missile ? 1.2 : 1.6, 0.4);
      let boom = b.t > (b.missile ? 2.6 : 1.1);
      const q = p.clone(); const near = (c, r) => segHit(prev, q, c, r);
      if (!boom) for (const e of this.enemies) if (e.alive && near(e.pos, e.r + 2)) { boom = true; break; }
      if (!boom && this.boss?.entered) for (const k of this.boss.parts) if (k.alive && near(k.wp, k.r + 2)) { boom = true; break; }
      if (boom) {
        if (b.missile) { this.areaHit(p, 9, 9, false); this.explosion(p, 0xffb050, 1); }
        else this.detonate(p.clone());
        this.scene.remove(b.m); this.bombs.splice(i, 1);
      }
    }
  }

  detonate(p) {
    this.particles.burst(p, 0xffd080, 140, 48, 5, 1.2); this.particles.burst(p, 0xffffff, 60, 28, 4, 0.6);
    this.blasts.spawn(p, 0xffd080, 6, this.camera); this.blasts.spawn(p, 0xffffff, 3.5, this.camera);
    sfx.big(); this.shake = Math.max(this.shake, 1.1); this.flash();
    this.areaHit(p, 42, 16);
  }
  areaHit(p, R, dmg, clear = true) {
    const k = this.load.power;
    for (const e of [...this.enemies]) if (e.alive && e.pos.distanceTo(p) < R + e.r) { e.hp -= dmg * k; e.hitT = 0.1; if (e.hp <= 0) this.killEnemy(e, true); }
    if (this.boss?.entered) for (const part of this.boss.parts) if (part.alive && part.wp.distanceTo(p) < R + part.r) this.hitPart(part, dmg * 0.8 * k);
    for (const r of this.world.rocks) if (r.on && r.vis === 1 && r.pos.distanceTo(p) < R * 0.6 + r.r) this.damageRock(r, dmg);
    if (clear) for (const b of this.eb) if (b.on && b.m.position.distanceTo(p) < R + 10) { b.on = false; b.m.visible = false; }
  }
  flash() { const f = this.ui.flash; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

  damageRock(k, n) {
    k.hp -= n;
    if (k.hp > 0) return false;
    this.explosion(k.pos, 0xc0a080, Math.min(2.4, k.r / 4));
    if (Math.random() < 0.3) this.dropGem(k.pos, 5);
    this.world.recycle(k, this.player.pos);
    return true;
  }

  // ---------------------------------------------------------------- dégâts joueur
  hurtPlayer(n, src) {
    const P = this.player;
    if (!P.alive || P.inv > 0 || this.outroT >= 0) return false;
    if ((P.roll > 0 || P.ut) && src === 'bullet') return false;
    P.shield -= n; this.stats.damage += n; (this.stats.by ||= {})[src] = (this.stats.by[src] || 0) + n; P.regenT = 0;
    if (this.mission.solo) P.shield = Math.max(25, P.shield); // l'entraînement ne se perd pas
    P.inv = src === 'bullet' ? 0.35 : 0.8; this.shake = Math.max(this.shake, src === 'bullet' ? 0.45 : 0.8); this.dmgFlash = 1;
    sfx.hurt();
    this.particles.burst(P.pos, 0x8ff4ff, 20, 18, 1.4, 0.4);
    this.hooks.tip('esquive');
    if (this.mission.solo) return true;
    const f = P.shield / P.max;
    if (f < 0.5 && !this.chat.hurt) { this.chat.hurt = true; this.chatter(pick(['hurt_roc', 'hurt_boulon']), 'hurt', 0, true); }
    if (f < 0.28) { this.hooks.tip('bouclier'); if (this.t > this.chat.lowT) { this.chat.lowT = this.t + 25; this.chatter(pick(['low_varga', 'low_etincelle']), 'low', 0, true); } }
    if (P.shield <= 0) this.playerDie();
    return true;
  }

  playerDie() {
    const P = this.player;
    P.alive = false; P.shield = 0; this.ship.visible = false;
    this.explosion(P.pos, 0x8ff4ff, 2.5); this.explosion(P.pos, 0xff8a2a, 2);
    sfx.big(); this.finish(false);
  }

  finish(win, reason) {
    const s = this.stats, m = this.mission;
    const acc = s.shots ? Math.min(1, s.hits / s.shots) : 0;
    const out = m.solo ? 0 : this.wing.filter(w => w.out).length, allies = this.allies.filter(c => c.alive).length;
    const bonus = win ? Math.round(this.player.shield / this.player.max * 10000 + (3 - out) * 3000 + s.saved * 2000 + this.allies.reduce((n, c) => n + (c.alive ? 4000 * c.hp / c.max : 0), 0)) : 0;
    const total = s.score + bonus, R = m.ranks || [1e9, 1e9, 1e9];
    const rank = !win ? '—' : total >= R[0] ? 'S' : total >= R[1] ? 'A' : total >= R[2] ? 'B' : 'C';
    const credits = Math.round(total / (win ? 110 : 160)) + s.gems;
    this.result = { win, reason, mission: m, score: s.score, bonus, total, kills: s.kills, acc, saved: s.saved, dangers: s.dangers, out, rank, phase: this.phI, allies, credits, gems: s.gems, maxCombo: s.maxCombo };
    this.state = win ? 'won' : 'dead';
    this.endT = win ? 2.4 : 2.6; this.endSent = false;
    this.ui.bossBar.classList.remove('show'); this.clearHud();
    this.beams.forEach(l => { l.on = false; l.m.visible = false; });
    if (win) {
      playMusic('win'); this.ship.visible = true;
      const P = this.player; if (this.view === 'cockpit') P.pos.addScaledVector(P.fwd, 7).addScaledVector(P.up, -1.5);
      this.camera.quaternion.copy(P.q);
    }
  }

  explosion(p, color, size = 1) {
    this.particles.burst(p, color, 26 * size, 18 * size, 2.6 * size, 0.7);
    this.particles.burst(p, 0xffe0a0, 14 * size, 10 * size, 3.4 * size, 0.45);
    this.particles.burst(p, 0xffffff, 6 * size, 24 * size, 1.6, 0.3);
    this.blasts.spawn(p, color, size * 1.15, this.camera);
    const d = p.distanceTo(this.player.pos);
    if (d < 260) sfx.explode(Math.min(2, size) * (d < 90 ? 1 : 0.5));
    if (size > 1.5 && d < 120) this.shake = Math.max(this.shake, 0.4 * size);
  }

  // ---------------------------------------------------------------- tirs
  updateBullets(dt) {
    const P = this.player, boss = this.boss?.entered ? this.boss : null;
    for (const b of this.pb) {
      if (!b.on) continue;
      const c = b.m.position, a = b.prev.copy(c);
      if (b.homing) {
        const o = b.homing.o, tp = o.alive ? o.wp || o.pos : null;
        if (tp) { const s = b.vel.length(); v1.subVectors(tp, c).normalize().multiplyScalar(s); b.vel.lerp(v1, Math.min(1, dt * b.homing.k)).normalize().multiplyScalar(s); v1.copy(c).add(b.vel); b.m.lookAt(v1); }
      }
      c.addScaledVector(b.vel, dt); b.life -= dt;
      if (b.life <= 0) { b.on = false; b.m.visible = false; continue; }
      const mine = b.owner === 'player'; let hit = false;
      for (const e of this.enemies) {
        if (!e.alive || (!mine && e.dangerOf) || b.hitSet?.has(e)) continue;
        if (segHit(a, c, e.pos, e.r + 0.4)) {
          e.hp -= b.dmg; e.hitT = 0.08; hit = true; b.hitSet?.add(e);
          this.particles.burst(c, mine ? 0x8ff4ff : WING_COLORS[b.owner], 5, 10, 1.2, 0.2);
          if (mine) { this.stats.hits++; this.hitMark = 0.12; }
          if (e.hp <= 0) this.killEnemy(e, true, b.owner); else if (mine) sfx.hit();
          break;
        }
      }
      if (!hit && boss) for (const p of boss.parts) {
        if (!p.alive || b.hitSet?.has(p) || !segHit(a, c, p.wp, p.r)) continue;
        hit = true; b.hitSet?.add(p);
        if (p.core && !boss.exposed) { this.particles.burst(c, 0xff80e0, 4, 12, 1.4, 0.2); break; }
        if (mine) { this.stats.hits++; this.hitMark = 0.12; }
        this.hitPart(p, mine ? b.dmg : 0.3 * this.load.wing);
        this.particles.burst(c, 0xffffff, 4, 10, 1.2, 0.2); break;
      }
      if (!hit && mine) for (const k of this.world.rocks) if (k.on && k.vis === 1 && segHit(a, c, k.pos, k.r * 0.95)) {
        this.particles.burst(c, 0xc0a080, 4, 9, 1.4, 0.3); this.damageRock(k, b.dmg); b.on = false; b.m.visible = false; break;
      }
      if (hit && !b.pierce) { b.on = false; b.m.visible = false; }
    }
    for (const b of this.eb) {
      if (!b.on) continue;
      const p = b.m.position; b.prev.copy(p); p.addScaledVector(b.vel, dt); b.life -= dt;
      if (b.life <= 0) { b.on = false; b.m.visible = false; continue; }
      if (b.cosmetic) continue;
      if (P.alive && segHit(b.prev, p, P.pos, P.roll > 0 ? 2.6 : 1.25)) {
        if (P.roll > 0) { this.particles.burst(p, 0x8ff4ff, 8, 14, 1, 0.25); sfx.hit(); this.stats.deflect = (this.stats.deflect || 0) + 1; }
        else this.hurtPlayer(b.dmg, 'bullet');
        b.on = false; b.m.visible = false; continue;
      }
      for (const a of this.allies) {
        if (!a.alive) continue;
        const z = clamp(p.z, a.pos.z - a.half, a.pos.z + a.half);
        if ((p.x - a.pos.x) ** 2 + (p.y - a.pos.y) ** 2 + (p.z - z) ** 2 < (a.r + 1) ** 2) { this.hitAlly(a, b.dmg * 0.22); b.on = false; b.m.visible = false; break; }
      }
    }
  }

  // ---------------------------------------------------------------- bonus et éclats
  dropPickup(pos, kind) {
    const colors = { shield: 0x38e8ff, laser: 0xff9a3c, bomb: 0xffe060 };
    const m = M.glowSprite(colors[kind], 5);
    const key = 'icon_' + kind; // une seule texture d'icône par type
    if (!this.cache[key]) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText({ shield: 'S', laser: 'L', bomb: 'T' }[kind], 32, 34);
      this.cache[key] = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false, transparent: true });
    }
    const icon = new THREE.Sprite(this.cache[key]); icon.scale.setScalar(0.6); m.add(icon);
    m.position.copy(pos); this.scene.add(m);
    this.pickups.push({ m, kind, t: 0 });
    this.hooks.tip('bonus');
  }
  dropGem(pos, n) {
    if (this.gems.length > 40) { this.stats.gems += n; return; }
    const m = M.glowSprite(0xff8af0, 2.2); m.add(M.glowSprite(0xffffff, 0.4)); m.position.copy(pos); this.scene.add(m);
    this.gems.push({ m, n, t: 0, v: new THREE.Vector3(rand(-14, 14), rand(-14, 14), rand(-14, 14)) });
  }

  updatePickups(dt) {
    const P = this.player;
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i], p = g.m.position; g.t += dt;
      if (g.t < 0.5) p.addScaledVector(g.v, dt);
      else { const d = p.distanceTo(P.pos); v1.subVectors(P.pos, p).normalize(); p.addScaledVector(v1, Math.min(d, (P.speed + 60 + g.t * 50) * dt)); if (d < 4) { this.stats.gems += g.n; sfx.gem(); this.scene.remove(g.m); this.gems.splice(i, 1); } }
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i], p = k.m.position; k.t += dt;
      const d = p.distanceTo(P.pos);
      if (d < 26 && P.alive) { v1.subVectors(P.pos, p).normalize(); p.addScaledVector(v1, Math.min(d, (P.speed + 45) * dt)); }
      k.m.scale.setScalar(5 + Math.sin(k.t * 8) * 0.7);
      if (d < 4 && P.alive) {
        if (k.kind === 'shield') { P.shield = Math.min(P.max, P.shield + 35); this.chatter('pick_shield', 'pick_shield', 40); this.hooks.warn('Bouclier +35'); }
        if (k.kind === 'laser') { P.tier = Math.min(3, P.tier + 1); this.chatter('pick_laser', 'pick_laser', 40); this.hooks.warn(P.tier === 3 ? 'Puissance de feu maximale' : 'Canons supplémentaires'); }
        if (k.kind === 'bomb') { P.bombs = Math.min(6, P.bombs + 1); this.chatter('pick_bomb', 'pick_bomb', 40); this.hooks.warn('+1 ' + this.load.secondary.name); }
        sfx.pickup(); this.particles.burst(p, 0xffffff, 16, 10, 1.2, 0.35);
        this.scene.remove(k.m); this.pickups.splice(i, 1);
      } else if (k.t > 22) { this.scene.remove(k.m); this.pickups.splice(i, 1); }
    }
  }

  // anneaux d'entraînement
  addRing(p, dir) { const m = M.makeRing(10); m.position.copy(p); m.lookAt(v1.copy(p).add(dir)); this.scene.add(m); this.world.clearSphere(p, 40); const r = { m, pos: m.position, done: false }; this.rings.push(r); return r; }
  updateRings() {
    const P = this.player;
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      if (r.pos.distanceTo(P.pos) < 11) { r.done = true; sfx.pickup(); this.particles.burst(r.pos, 0x38e8ff, 40, 24, 2, 0.6); this.scene.remove(r.m); this.rings.splice(i, 1); }
    }
  }

  // ---------------------------------------------------------------- ailiers
  startDanger(who) {
    const w = this.wing.find(w => w.id === who && !w.out);
    if (!w || w.danger || !this.player.alive) return;
    const e = this.addEnemy('dart', v1.copy(w.pos).addScaledVector(w.dir, -18), 'tailw', { wing: w, hp: 6, score: 500, dangerOf: w });
    w.danger = { e, t: 20 };
    this.stats.dangers++;
    this.hooks.radio('danger_' + who, 3); this.hooks.tip('ailier');
    sfx.alarm();
  }
  dangerEnd(e, saved) {
    const w = e.dangerOf; if (!w || !w.danger) return;
    w.danger = null; e.dangerOf = null;
    if (saved) { this.stats.saved++; this.stats.score += 1500; this.hooks.radio('saved_' + w.id, 3); this.hooks.warn('Ailier sauvé +1500'); }
  }

  updateWingmen(dt) {
    const P = this.player;
    for (const w of this.wing) {
      if (w.solo) continue;
      if (w.out) {
        if (w.mesh.visible) { // touché : il décroche en fumant
          w.outT = (w.outT || 0) + dt; w.pos.addScaledVector(w.vel, dt * 1.4); w.pos.y += dt * 14; w.mesh.position.copy(w.pos); w.mesh.rotateZ(dt * 3);
          if (Math.random() < 0.7) this.particles.emit(w.pos.x, w.pos.y, w.pos.z, rand(-1, 1), rand(-1, 1), 0, this.col(0x888888), 2.5, 0.9);
          if (w.outT > 5) { w.mesh.visible = false; w.outT = 0; }
        }
        continue;
      }
      const t = this.t + w.ph, dP = w.pos.distanceTo(P.pos);
      w.think = (w.think || 0) - dt;
      if (w.tgt && (!w.tgt.alive || dP > 210)) w.tgt = null;
      if (w.think <= 0) {
        w.think = rand(0.6, 1.4);
        if (!w.tgt && !w.danger && dP < 170) {
          // priorité à ce qui vise un allié, puis au plus proche de l'ailier
          let best = null, bs = 200;
          for (const e of this.enemies) { if (!e.alive || e.dangerOf || e.kind === 'mine') continue; const s = e.pos.distanceTo(w.pos) * (e.tgt && !e.tgt.isPlayer ? 0.6 : 1) + e.pos.distanceTo(P.pos) * 0.4 + rand(0, 40); if (s < bs) { bs = s; best = e; } }
          w.tgt = best;
          if (best && !w.busy) { w.busy = true; w.busyT = this.t; if (!this.boss) this.chatter('sortie_' + w.id, 'sortie', 24); }
          else if (!best && w.busy) { w.busy = false; if (this.t - w.busyT > 8) this.chatter('back_' + w.id, 'back', 20); }
        }
      }
      const g = v1;
      let max = 74;
      if (w.danger) {
        // il zigzague devant le joueur pour lui présenter son poursuivant
        g.copy(P.pos).addScaledVector(P.fwd, 62).addScaledVector(P.right, Math.sin(t * 1.1) * 26).addScaledVector(P.up, Math.sin(t * 1.7) * 12); max = 88;
        w.danger.t -= dt;
        if (w.danger.t <= 0) { const e = w.danger.e; w.danger = null; e.dangerOf = null; e.ai = 'hunt'; this.wingHit(w, 45); }
      } else if (w.tgt) {
        g.copy(w.tgt.pos).addScaledVector(v2.subVectors(w.pos, w.tgt.pos).normalize(), 26);
        g.x += Math.sin(t * 1.3) * 16; g.y += Math.cos(t * 1.6) * 9; g.z += Math.cos(t * 1.1) * 16;
      } else if (this.boss?.entered) {
        const c = this.boss.root.position; g.set(c.x + Math.cos(t * 0.5) * 62, c.y + Math.sin(t * 0.8) * 22, c.z + Math.sin(t * 0.5) * 62);
      } else { const s = WING_SLOTS[w.id]; g.set(s[0] + Math.sin(t * 0.7) * 3, s[1] + Math.sin(t * 0.9) * 2, s[2]).applyQuaternion(P.q).add(P.pos); max = 130; }
      v2.subVectors(g, w.pos).multiplyScalar(1.3); if (!w.tgt) v2.addScaledVector(P.vel, 0.9);
      if (dP > 160) max = 150;
      this.avoidRocks(w.pos, v2);
      v2.clampLength(0, max);
      v3.copy(w.vel); w.vel.lerp(v2, Math.min(1, dt * 2.2)); w.pos.addScaledVector(w.vel, dt);
      // orientation : vers la cible en combat, sinon dans le sens du vol
      if (w.tgt) v4.subVectors(w.tgt.pos, w.pos); else if (this.boss?.entered && !w.danger) v4.subVectors(this.boss.root.position, w.pos); else v4.copy(w.vel);
      if (v4.lengthSq() > 1) { v4.normalize(); const turn = v4.x * w.dir.z - v4.z * w.dir.x; w.dir.lerp(v4, Math.min(1, dt * 4)).normalize(); w.bank += (clamp(turn * 3, -1, 1) - w.bank) * Math.min(1, dt * 4); }
      w.mesh.position.copy(w.pos); faceDir(w.mesh, w.dir, w.bank);
      w.cd -= dt;
      if (w.cd <= 0 && !w.danger && P.alive) {
        let tp = w.tgt?.pos, tv = w.tgt?.vel;
        if (!tp && this.boss?.entered) { const ps = this.boss.parts.filter(p => p.alive && (!p.core || this.boss.exposed)); if (ps.length) { tp = pick(ps).wp; tv = this.boss.vel; } }
        if (tp && tp.distanceTo(w.pos) < 120) {
          w.cd = rand(0.3, 0.65);
          v4.copy(tp).addScaledVector(tv, tp.distanceTo(w.pos) / 230).sub(w.pos).normalize();
          v4.x += rand(-0.045, 0.045); v4.y += rand(-0.045, 0.045); v4.z += rand(-0.045, 0.045); v4.normalize();
          this.spawnPB(v3.copy(w.pos).addScaledVector(v4, 2), v4, w.id, 0.55 * this.load.wing);
          if (dP < 90) sfx.wingLaser();
        }
      }
    }
    this.flicker(this.wing.filter(w => !w.out).map(w => w.mesh), 1.2);
  }
  avoidRocks(pos, v) {
    for (const k of this.world.rocks) {
      if (!k.on) continue;
      const dx = pos.x - k.pos.x, dy = pos.y - k.pos.y, dz = pos.z - k.pos.z, m = k.r + 9, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < m * m) { const d = Math.sqrt(d2) || 1, f = (m - d) / d * 9; v.x += dx * f; v.y += dy * f; v.z += dz * f; }
    }
  }
  wingHit(w, n) {
    w.hp -= n / this.load.wing;
    this.particles.burst(w.pos, 0xffb060, 30, 14, 2, 0.6); sfx.explode(1);
    if (w.hp <= 0) { w.out = true; w.danger = null; w.tgt = null; w.outT = 0; this.hooks.radio('out_' + w.id, 3); }
    else this.hooks.radio('hit_' + w.id, 3);
  }

  // ---------------------------------------------------------------- alliés à protéger
  updateAllies(dt) {
    if (!this.allies.length) return;
    let n = 0; v1.set(0, 0, 0);
    for (const a of this.allies) {
      if (!a.alive) continue;
      a.pos.addScaledVector(a.vel, dt);
      if (a.kind === 'cargo') {
        a.m.rotation.z = Math.sin(this.t * 0.4 + a.ph) * 0.03;
        a.m.userData.beacon.material.opacity = Math.sin(this.t * 4 + a.ph) > 0 ? 1 : 0.2;
        for (const k of this.world.rocks) if (k.on && Math.abs(k.pos.x - a.pos.x) < k.r + 14 && Math.abs(k.pos.y - a.pos.y) < k.r + 14 && Math.abs(k.pos.z - a.pos.z) < k.r + 40) k.pos.y += (k.pos.y > a.pos.y ? 20 : -20) * dt;
      }
      v1.add(a.pos); n++;
    }
    if (n) { v1.multiplyScalar(1 / n); this.center.lerp(v1, Math.min(1, dt)); }
  }
  hitAlly(a, n) {
    if (this.outroT >= 0 || !a.alive) return;
    a.hp -= n; a.hitT = 0.3;
    if (Math.random() < 0.5) this.particles.burst(a.m.position, 0xffb060, 5, 8, 1.5, 0.3);
    const v = a.kind === 'vigilant';
    if (this.t > (this.chat.allyT || 0)) { this.chat.allyT = this.t + 20; this.hooks.radio(v ? 'vig_hit' : 'cargo_hit', 2); }
    if (a.hp <= 0) {
      a.alive = false; a.hp = 0;
      this.explosion(a.m.position, 0xffa040, v ? 5 : 3); sfx.big();
      if (!v) this.scene.remove(a.m); else a.m.visible = false;
      if (this.allies.some(k => k.alive)) this.hooks.radio('cargo_lost', 3);
      else { this.hooks.warn(v ? 'Le Vigilant est perdu' : 'Convoi détruit'); this.finish(false, v ? 'vigilant' : 'convoy'); }
    }
  }

  // ---------------------------------------------------------------- caméra
  updateCamera(dt) {
    const P = this.player, c = this.camera;
    this.shake = Math.max(0, this.shake - dt * 2.2);
    const sh = this.shake * this.shake;
    const fov = this.baseFov + (P.boosting ? 9 : 0);
    if (Math.abs(c.fov - fov) > 0.05) { c.fov += (fov - c.fov) * Math.min(1, dt * 5); c.updateProjectionMatrix(); }
    if (this.view === 'cockpit') {
      eul.set(P.pitch, P.yaw, P.bank * 0.42 + this.rollA * 0.999); c.quaternion.setFromEuler(eul);
      c.position.copy(P.pos).addScaledVector(P.up, 0.35);
      this.camQ.copy(P.q);
    } else {
      this.camQ.slerp(P.q, Math.min(1, dt * 7));
      c.quaternion.copy(this.camQ); q1.setFromAxisAngle(v1.set(0, 0, 1), P.bank * 0.18); c.quaternion.multiply(q1);
      c.position.set(P.ix * 1.8, 3.9 + P.iy * 0.9, 14.5 + (P.boosting ? 2.5 : 0)).applyQuaternion(this.camQ).add(P.pos);
    }
    if (sh > 0) { const k = sh * (this.view === 'cockpit' ? 0.012 : 0.02); eul.set(rand(-k, k), rand(-k, k), rand(-k, k)); q1.setFromEuler(eul); c.quaternion.multiply(q1); }
    c.updateMatrixWorld();
  }

  setView(v) {
    this.view = v;
    this.ui.root.classList.toggle('cockpit', v === 'cockpit');
    if (this.state === 'play') this.ship.visible = v !== 'cockpit';
  }

  // ---------------------------------------------------------------- radio
  chatter(id, type, cooldown = 15, force = false) {
    if (this.mission.solo) return;
    const now = this.t;
    if (!force && this.chat.cd > 0) return;
    if ((this.chat.last[type] || -1e9) + cooldown > now) return;
    this.chat.last[type] = now; this.chat.cd = 6;
    this.hooks.radio(id, 1);
  }
}
Object.assign(Game.prototype, enemiesMixin, bossMixin, hudMixin);
