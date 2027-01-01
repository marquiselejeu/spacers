// Boss en vol libre : on peut en faire le tour, ils se tournent vers le joueur.
import * as THREE from 'three';
import * as M from './models.js';
import { sfx, playMusic } from './audio.js';
import { rand, clamp, pick } from './game.js';

const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Quaternion(), o = new THREE.Object3D();
// scale : taille, turn : vitesse de rotation vers le joueur, v : déplacement, keep : distance recherchée, hull : [demi-longueur, rayon] solide
const KINDS = {
  sentinelle: { make: M.makeSentinelle, scale: 1.7, turn: 0.9, v: 16, keep: 75, hull: [0, 8], score: 15000, rate: 2.4, core: 'm1_core', atk: ['aimed', 'ring', 'aimed', 'spawn', 'spread'] },
  croiseur: { make: M.makeCroiseur, scale: 1.9, turn: 0.35, v: 14, keep: 90, hull: [34, 8], score: 20000, rate: 2.1, core: 'm2_core', atk: ['spread', 'beam', 'ally', 'darts', 'ring', 'ally', 'beam'] },
  spectre: { make: M.makeSpectre, scale: 1.5, turn: 5, v: 88, keep: 0, hull: [0, 5], score: 22000, rate: 1.7, core: 'm4_core', ace: true, atk: ['aimed', 'spread', 'aimed', 'mines'] },
  reine: { make: M.makeReine, scale: 1.8, turn: 0.45, v: 0, keep: 0, hull: [0, 11], score: 30000, rate: 1.85, core: 'm3_core', atk: ['ring', 'beam', 'spread', 'spawn', 'aimed', 'beam', 'ring2', 'darts'] },
};

export const bossMixin = {
  setupBeams() {
    this.beams = [];
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff3060, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.visible = false; m.frustumCulled = false; this.scene.add(m);
      this.beams.push({ m, on: false, t: 0, dir: new THREE.Vector3(), org: null });
    }
  },

  spawnBoss(kind, ph = {}) {
    const K = KINDS[kind], B = K.make(), P = this.player;
    const root = new THREE.Group(), spin = B.group; root.add(spin); root.scale.setScalar(K.scale);
    Object.assign(B, { kind, K, root, spin, vel: new THREE.Vector3(), entered: false, t: 0, atk: 3, exposed: false, phase: 1, queue: [], mode: 'front', modeT: 4, name: ph.name || B.name, hpMul: ph.hp || 1 });
    // il arrive du côté du centre de la zone, à bonne distance du joueur
    a.subVectors(this.center, P.pos).setY(0); if (a.length() < 60) a.copy(P.fwd).setY(0.01); a.normalize();
    B.home = P.pos.clone().addScaledVector(a, kind === 'reine' ? 190 : 160); B.home.y = clamp(P.pos.y, this.center.y - 20, this.center.y + 20);
    root.position.copy(B.home).addScaledVector(a, 220);
    this.world.clearSphere(B.home, 70);
    this.scene.add(root);
    B.parts.forEach(p => { p.hp *= B.hpMul; p.alive = true; p.max = p.hp; p.r *= K.scale; p.wp = new THREE.Vector3(); p.vel = B.vel; });
    B.maxHp = B.parts.reduce((s, p) => s + p.hp, 0);
    this.boss = B; this.bossDone = false;
    playMusic('boss');
    this.ui.bossName.textContent = B.name; this.ui.bossBar.classList.add('show');
    this.hooks.warn('Alerte : ' + B.name); this.hooks.tip('boss');
    sfx.alarm();
  },

  updateBoss(dt) {
    const B = this.boss; if (!B) return;
    if (B.dead) { this.updateBossDeath(dt); return; }
    const P = this.player, K = B.K, g = B.root, pos = g.position;
    B.t += dt; B.modeT -= dt;
    if (!B.entered) {
      B.vel.subVectors(B.home, pos).multiplyScalar(1.3); pos.addScaledVector(B.vel, dt);
      if (pos.distanceTo(B.home) < 12) B.entered = true;
    } else if (K.ace) {
      // duel : il alterne face à face, prise en chasse et fuite
      if (B.modeT <= 0) { B.mode = { front: 'tail', tail: 'run', run: 'front' }[B.mode]; B.modeT = { front: rand(6, 8), tail: rand(5, 7), run: 3.2 }[B.mode]; B.ox = rand(-30, 30); if (B.mode === 'tail') { this.hooks.warn('Il est derrière toi !'); this.hooks.tip('demitour'); } }
      a.copy(P.pos);
      if (B.mode === 'front') a.addScaledVector(P.fwd, 62).addScaledVector(P.right, Math.sin(B.t * 0.9) * 32).addScaledVector(P.up, Math.cos(B.t * 1.2) * 14);
      else if (B.mode === 'tail') a.addScaledVector(P.fwd, -42).addScaledVector(P.right, Math.sin(B.t * 1.1) * 14).addScaledVector(P.up, 8);
      else a.addScaledVector(P.fwd, 110).addScaledVector(P.right, B.ox * 3).addScaledVector(P.up, 25);
      b.subVectors(a, pos).multiplyScalar(1.2).addScaledVector(P.vel, 0.85); this.avoidRocks(pos, b); b.clampLength(0, K.v);
      B.vel.lerp(b, Math.min(1, dt * 2)); pos.addScaledVector(B.vel, dt);
    } else {
      const ally = this.allies.find(x => x.alive);
      const focus = ally && B.kind === 'croiseur' ? ally.pos : P.pos;
      b.subVectors(focus, pos); const d = b.length();
      b.normalize().multiplyScalar(clamp((d - K.keep - (focus === P.pos ? 0 : 40)) * 0.3, -K.v * 0.5, K.v)); b.y += Math.sin(B.t * 0.55) * 3;
      B.vel.lerp(b, Math.min(1, dt * 0.8)); pos.addScaledVector(B.vel, dt);
    }
    pos.y = clamp(pos.y, this.center.y - 90, this.center.y + 90);
    // se tourne vers le joueur
    o.position.copy(pos); o.lookAt(P.pos); g.quaternion.slerp(o.quaternion, Math.min(1, dt * K.turn));
    if (B.ring) B.ring.rotation.z += dt * 0.4;
    if (B.kind === 'reine') B.spin.rotation.z += dt * 0.08 * B.phase;
    if (B.kind === 'sentinelle') B.spin.rotation.z += dt * 0.25;
    if (K.ace) B.spin.rotation.z = Math.sin(B.t * 1.3) * 0.6;
    g.updateMatrixWorld(true);
    for (const p of B.parts) {
      if (!p.alive) continue;
      p.mesh.getWorldPosition(p.wp);
      if (!p.core) p.mesh.rotation.y += dt * 1.5;
      if (p.hitT > 0) { p.hitT -= dt; p.mesh.scale.setScalar(1 + Math.max(0, p.hitT) * 2); }
    }
    const core = B.parts[0];
    core.mesh.rotation.y += dt * 0.5; core.mesh.rotation.x += dt * 0.3;
    if (core.shield) core.shield.visible = !B.exposed;
    if (!B.exposed && !B.parts.some(p => !p.core && p.alive)) {
      B.exposed = true; B.phase = 2;
      if (!this.mission.endless) this.hooks.radio(K.core, 3);
      this.hooks.warn('Cœur exposé !');
    }
    if (B.kind === 'reine' && B.exposed && B.phase === 2 && core.hp < core.max * 0.5) { B.phase = 3; if (!this.mission.endless) this.hooks.radio('m3_reine2', 3); }

    if (B.entered && P.alive) {
      B.atk -= dt;
      const d = pos.distanceTo(P.pos);
      if (B.atk <= 0 && d < 260) {
        this.bossAttack(B, pick(K.atk));
        B.atk = K.rate / (B.phase === 1 ? 1 : B.phase === 2 ? 1.25 : 1.55) + rand(0, 0.6);
      }
      for (let i = B.queue.length - 1; i >= 0; i--) { const k = B.queue[i]; if ((k.t -= dt) <= 0) { B.queue.splice(i, 1); k.f(); } }
    }
    this.updateBeams(dt);
    const hp = B.parts.reduce((s, p) => s + Math.max(0, p.hp), 0);
    this.ui.bossFill.style.width = (100 * hp / B.maxHp).toFixed(1) + '%';
  },

  collideBoss() {
    const B = this.boss, P = this.player; if (!B || B.dead || !B.entered) return;
    const [half, r] = B.K.hull;
    c.copy(B.root.position);
    if (half) { a.set(1, 0, 0).applyQuaternion(B.root.quaternion); c.addScaledVector(a, clamp(b.subVectors(P.pos, c).dot(a), -half, half)); }
    const d = c.distanceTo(P.pos);
    if (d < r + 1.5) { b.subVectors(P.pos, c).normalize(); P.pos.addScaledVector(b, r + 2 - d); this.hurtPlayer(10, 'ram'); }
  },

  bossAttack(B, kind) {
    const P = this.player, core = B.parts[0], sp = 74 + (this.mission.ord || 1) * 4;
    const src = () => { const l = B.parts.filter(p => p.alive && !p.core); return l.length && Math.random() < 0.7 ? pick(l).wp : core.wp; };
    const lead = (s, k = 0.8) => { const d = s.distanceTo(P.pos); return a.copy(P.pos).addScaledVector(P.vel, d / sp * k).sub(s).normalize(); };
    const shot = (s, v, o) => { this.spawnEB(s, v, sp, { size: 3, ...o }); sfx.enemyShot(); };
    if (kind === 'ally' && !this.allies.some(x => x.alive)) kind = 'aimed';
    switch (kind) {
      case 'aimed': for (let i = 0; i < 5; i++) B.queue.push({ t: i * 0.14, f: () => { const s = src(); shot(s, lead(s)); } }); break;
      case 'ally': {
        const l = this.allies.filter(x => x.alive), t = pick(l);
        for (let i = 0; i < 6; i++) B.queue.push({ t: i * 0.16, f: () => { const s = src(); shot(s, a.copy(t.pos).sub(s).normalize(), { dmg: 10 }); } });
        break;
      }
      case 'spread': {
        const s = src().clone(), v = lead(s).clone(); b.set(0, 1, 0).cross(v).normalize(); const side = b.clone();
        for (let i = -3; i <= 3; i++) shot(s, c.copy(v).addScaledVector(side, i * 0.085).normalize());
        break;
      }
      case 'ring': case 'ring2':
        for (let r = 0; r < (kind === 'ring2' ? 2 : 1); r++) B.queue.push({ t: r * 0.5, f: () => {
          // anneaux concentriques autour de la trajectoire du joueur : un passage reste libre au milieu
          const v = lead(core.wp, 0.9).clone(), s1 = new THREE.Vector3(0, 1, 0).cross(v).normalize(), s2 = new THREE.Vector3().crossVectors(v, s1);
          for (let i = 0; i < 20; i++) { const an = i * 0.628 + r * 0.3, rad = i < 10 ? 0.075 : 0.17; shot(core.wp, c.copy(v).addScaledVector(s1, Math.cos(an) * rad).addScaledVector(s2, Math.sin(an) * rad).normalize()); }
        } });
        break;
      case 'spawn': if (this.enemies.length < 20) for (let i = 0; i < 4; i++) this.addEnemy('shard', b.copy(core.wp).add(c.set(rand(-12, 12), rand(-8, 8), rand(-8, 8))), 'hunt', { counts: false }); break;
      case 'darts': if (this.enemies.length < 20) this.spawnWave({ k: 'dart', n: 2, from: 'behind' }); break;
      case 'mines': for (let i = 0; i < 4; i++) B.queue.push({ t: i * 0.35, f: () => this.addEnemy('mine', b.copy(B.root.position), 'mine', { counts: false }) }); break;
      case 'beam': {
        const l = this.beams.find(l => !l.on); if (!l) break;
        Object.assign(l, { on: true, t: 0, fired: false, org: pick(B.parts.filter(p => p.alive)) });
        l.dir.subVectors(P.pos, l.org.wp).normalize(); l.m.visible = true; sfx.charge(); this.hooks.warn('Rayon ! Dégage de la ligne');
        if (!this.chat.beamTold && this.mission.id === 2) { this.chat.beamTold = true; this.hooks.radio('m2_laser', 3); }
        break;
      }
    }
  },

  // Rayon : suit le joueur pendant la charge, se fige, puis tire.
  updateBeams(dt) {
    const P = this.player;
    for (const l of this.beams) {
      if (!l.on) continue;
      l.t += dt;
      const s = l.org.wp, tele = l.t < 1.5;
      if (l.t < 0.95) { a.copy(P.pos).addScaledVector(P.vel, 0.5).sub(s).normalize(); l.dir.lerp(a, Math.min(1, dt * 5)).normalize(); }
      const len = 420, th = tele ? 0.35 : 3.4 + Math.sin(l.t * 60) * 0.5;
      l.m.scale.set(th, th, len); l.m.position.copy(s).addScaledVector(l.dir, len / 2); l.m.lookAt(b.copy(l.m.position).add(l.dir));
      l.m.material.color.set(tele ? 0xff3060 : 0xffa0d0); l.m.material.opacity = tele ? 0.45 + Math.sin(l.t * 30) * 0.3 : 0.8;
      if (!tele && !l.fired) { l.fired = true; sfx.beam(); this.shake = Math.max(this.shake, 0.4); }
      if (!tele && P.alive) {
        b.subVectors(P.pos, s); const k = b.dot(l.dir);
        if (k > 0 && k < len && b.addScaledVector(l.dir, -k).length() < 3.2) this.hurtPlayer(22, 'laser');
      }
      if (l.t > 2.6 || !this.boss) { l.on = false; l.m.visible = false; }
    }
  },

  hitPart(p, n) {
    const B = this.boss; if (!p.alive || !B || B.dead || (p.core && !B.exposed)) return;
    p.hp -= n; p.hitT = 0.06;
    if (p.hp > 0) { if (Math.random() < 0.3) sfx.hit(); return; }
    p.alive = false;
    this.explosion(p.wp, 0xff6ae8, p.core ? 3 : 2.2);
    if (p.core) return this.killBoss();
    this.stats.score += 2500; p.mesh.visible = false; sfx.big();
    this.dropGem(p.wp, 15); this.dropPickup(p.wp, this.player.shield < this.player.max * 0.6 ? 'shield' : this.player.tier < 3 ? 'laser' : 'bomb');
  },

  killBoss() {
    const B = this.boss; B.dead = true; B.dying = 2.8;
    this.stats.score += B.K.score; for (let i = 0; i < 8; i++) this.dropGem(B.root.position, 10);
    this.beams.forEach(l => { l.on = false; l.m.visible = false; });
    for (const e of this.enemies) if (e.alive) this.killEnemy(e, false);
    for (const k of this.eb) { k.on = false; k.m.visible = false; }
    this.ui.bossBar.classList.remove('show'); this.player.inv = Math.max(this.player.inv, 6);
  },

  updateBossDeath(dt) {
    const B = this.boss; B.dying -= dt;
    B.root.rotateZ(dt * 0.6); B.root.position.y -= dt * 4;
    if (Math.random() < dt * 14) this.explosion(a.copy(B.root.position).add(b.set(rand(-22, 22), rand(-14, 14), rand(-22, 22))).clone(), pick([0xff6ae8, 0xffffff, 0xffb060]), rand(1.4, 2.6));
    if (B.dying > 0) return;
    const p = B.root.position.clone();
    this.explosion(p, 0xffffff, 6); this.particles.burst(p, 0xff6ae8, 300, 80, 7, 1.8);
    sfx.big(); this.shake = 1.6; this.flash();
    this.scene.remove(B.root); this.boss = null; this.bossDone = true;
    if (this.mission.endless) playMusic(this.mission.music);
  },
};
