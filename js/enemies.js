// La Nuée : types d'ennemis, apparition et comportements en vol libre.
import * as THREE from 'three';
import * as M from './models.js';
import { sfx } from './audio.js';
import { WINGMEN } from './data.js';
import { rand, clamp, pick, faceDir } from './game.js';

// v : vitesse max, fire : tirs par seconde à portée
export const ENEMY = {
  shard: { hp: 2, r: 3, score: 100, v: 64, fire: 0.2, scale: 2.1, make: M.makeShard },
  dart: { hp: 5, r: 3, score: 250, v: 78, fire: 0.55, scale: 1.7, make: M.makeDart },
  pod: { hp: 30, r: 7.5, score: 700, v: 6, fire: 0, scale: 2.1, make: M.makePod },
  mine: { hp: 2, r: 3, score: 120, v: 15, fire: 0, scale: 1.7, make: M.makeMine },
  colosse: { hp: 36, r: 6.5, score: 900, v: 34, fire: 0.3, scale: 1.7, make: M.makeColosse },
  turret: { hp: 10, r: 4, score: 300, v: 0, fire: 0.34, scale: 1.4, make: M.makeTurret },
  node: { hp: 75, r: 9, score: 2500, v: 0, fire: 0, scale: 1.5, make: M.makeNode },
  drone: { hp: 3, r: 4, score: 50, v: 0, fire: 0, scale: 1.7, make: M.makeDrone },
};
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();

export const enemiesMixin = {
  acquire(kind) {
    const mesh = (this.pool[kind] ||= []).pop() || ENEMY[kind].make();
    mesh.scale.setScalar(ENEMY[kind].scale); mesh.visible = true; this.scene.add(mesh);
    return mesh;
  },
  releaseEnemy(e) { this.scene.remove(e.mesh); (this.pool[e.kind] ||= []).push(e.mesh); },

  addEnemy(kind, pos, ai, extra = {}) {
    const k = ENEMY[kind], diff = 1 + ((this.mission.ord || 1) - 1) * 0.16;
    const e = {
      kind, ai, alive: true, t: 0, hp: k.hp, r: k.r, score: k.score, v: k.v * rand(0.92, 1.08), fire: k.fire * diff,
      pos: pos.clone(), vel: new THREE.Vector3(), ph: rand(0, 6.28), modeT: 0, counts: true, tgt: this.player, ...extra,
    };
    e.mesh = this.acquire(kind); e.mesh.position.copy(e.pos);
    this.enemies.push(e);
    return e;
  },

  // Vague : { k: type, n, from: 'front'|'left'|'right'|'behind'|'any', tgt: 'ally' }
  spawnWave(w) {
    const P = this.player, ally = w.tgt === 'ally' ? this.allies.filter(x => x.alive) : [];
    const from = !w.from || w.from === 'any' ? null : w.from;
    let ang = P.yaw + ({ front: rand(-0.35, 0.35), left: 1.5, right: -1.5, behind: Math.PI }[from] ?? rand(-2.2, 2.2));
    const o = ally.length ? pick(ally).pos : P.pos, dist = w.k === 'mine' ? 130 : from === 'behind' ? 95 : 165;
    if (ally.length && !from) ang = rand(0, 6.28);
    c.set(o.x - Math.sin(ang) * dist, clamp(o.y + rand(-25, 30), this.center.y - 80, this.center.y + 80), o.z - Math.cos(ang) * dist);
    const sp = w.k === 'mine' ? 75 : w.k === 'pod' || w.k === 'colosse' ? 40 : 26;
    for (let i = 0; i < w.n; i++) {
      if (this.enemies.length > (this.mobile ? 42 : 55)) break;
      a.set(c.x + rand(-sp, sp), c.y + rand(-sp, sp) * 0.5, c.z + rand(-sp, sp));
      let tgt = P;
      if (ally.length && Math.random() < (w.k === 'colosse' ? 0.9 : 0.55)) tgt = pick(ally);
      else if (['shard', 'dart'].includes(w.k) && Math.random() < 0.28) { const ws = this.wing.filter(x => !x.out); if (ws.length) tgt = pick(ws); }
      this.addEnemy(w.k, a, { mine: 'mine', pod: 'pod', turret: 'turret' }[w.k] || 'hunt', { tgt, counts: w.k !== 'mine' });
    }
    this.lastSpawn = this.phT;
    if (from === 'left' || from === 'right' || from === 'behind') {
      this.hooks.warn({ left: '◀ Contacts à gauche', right: 'Contacts à droite ▶', behind: 'Contacts derrière toi' }[from]);
      if (from !== 'behind' && !this.mission.solo) this.chatter('flank_' + from, 'flank', 20, true);
      if (from === 'behind') this.hooks.tip('demitour');
    }
  },

  // Structures à détruire d'une phase « destroy »
  spawnTargets(ph) {
    for (const s of ph.targets) {
      a.set(...s.at).add(this.origin); this.world.clearSphere(a, s.k === 'node' ? 45 : 30);
      const e = this.addEnemy(s.k, a, s.k === 'pod' ? 'pod' : 'static', { isTarget: true, ...(s.hp ? { hp: s.hp } : {}) });
      this.phTargets.push(e);
      for (let i = 0; i < (s.turrets || 0); i++) {
        const an = (i / s.turrets) * 6.28 + rand(0, 1);
        b.set(a.x + Math.cos(an) * 30, a.y + rand(-16, 16), a.z + Math.sin(an) * 30);
        this.addEnemy('turret', b, 'turret', { counts: false });
      }
      for (let i = 0; i < (s.guard || 0); i++) this.addEnemy('shard', b.copy(a).add(d.set(rand(-25, 25), rand(-15, 15), rand(-25, 25))), 'hunt', { counts: false, home: e });
    }
  },

  updateEnemies(dt) {
    const P = this.player;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) { this.releaseEnemy(e); this.enemies.splice(i, 1); continue; }
      e.t += dt; e.modeT -= dt;
      const dP = e.pos.distanceTo(P.pos);
      let goal = null, look = P.pos, max = e.v, acc = 2.1, ride = 0;
      switch (e.ai) {
        case 'hunt': {
          // les gardiens restent près de leur structure tant que le joueur est loin
          const g = e.home?.alive && dP > 130 ? e.home : e.tgt && e.tgt.alive !== false && !e.tgt.out ? e.tgt : P;
          if (g !== P && dP < 45 && Math.random() < dt * 0.35) e.tgt = P;
          if (g === P) {
            if (e.modeT <= 0) {
              const r = Math.random();
              if (e.kind === 'dart') { e.mode = e.mode === 'tail' ? 'front' : 'tail'; e.modeT = e.mode === 'tail' ? rand(5, 7) : rand(3.5, 5); }
              else { e.mode = r < 0.62 ? 'front' : r < 0.84 ? 'pass' : 'side'; e.modeT = e.mode === 'pass' ? 2.4 : rand(2.4, 4.5); }
              const near = e.kind === 'colosse' ? 70 : 38;
              e.gz = rand(near, near + 38); e.gx = rand(-26, 26); e.gy = rand(-14, 16);
            }
            goal = a.copy(P.pos); ride = 0.85;
            if (e.mode === 'tail') goal.addScaledVector(P.fwd, -34).addScaledVector(P.right, Math.sin(e.t * 1.4 + e.ph) * 12).addScaledVector(P.up, 4 + Math.cos(e.t) * 5);
            else if (e.mode === 'pass') { goal.addScaledVector(P.fwd, -26).addScaledVector(P.right, Math.sign(e.gx || 1) * 9 + e.gx * 0.3).addScaledVector(P.up, e.gy * 0.6); ride = 0.2; }
            else if (e.mode === 'side') goal.addScaledVector(P.fwd, 22).addScaledVector(P.right, Math.sign(e.gx || 1) * 48).addScaledVector(P.up, e.gy);
            else goal.addScaledVector(P.fwd, e.gz).addScaledVector(P.right, e.gx + Math.sin(e.t * 1.2 + e.ph) * 7).addScaledVector(P.up, e.gy + Math.cos(e.t * 1.5 + e.ph) * 5);
          } else {
            e.ang = (e.ang ?? e.ph) + dt * 0.75;
            const rr = (g.half || 0) * 0.7 + (e.kind === 'colosse' ? 42 : 26);
            goal = a.set(g.pos.x + Math.cos(e.ang) * rr, g.pos.y + Math.sin(e.t * 0.9 + e.ph) * 12, g.pos.z + Math.sin(e.ang) * rr); look = g.pos;
          }
          // près du bord de la zone, ils ramènent le combat vers le centre
          if (g === P) { b.subVectors(this.center, P.pos).setY(0); const o = b.length(); if (o > 260) goal.addScaledVector(b, Math.min(70, (o - 260) * 0.4) / o); }
          if (dP > 190 && g === P) max *= 2; // jamais longtemps hors de portée
          break;
        }
        case 'tailw': {
          const w = e.wing; if (!w || w.out) { e.ai = 'hunt'; break; }
          goal = a.copy(w.pos).addScaledVector(w.vel, -0.16).add(b.set(Math.sin(e.t * 2.3) * 2, 2 + Math.cos(e.t * 1.7), 0)); max = 120; acc = 4; look = w.pos;
          if (Math.random() < dt * 2.5) this.spawnEB(e.pos, d.subVectors(w.pos, e.pos).normalize(), 95, { cosmetic: true });
          break;
        }
        case 'pod':
          e.spawnT = (e.spawnT ?? 2) - dt;
          if (e.spawnT <= 0 && dP < 260 && this.enemies.length < 34) {
            e.spawnT = 7;
            for (let k = 0; k < 3; k++) this.addEnemy('shard', b.copy(e.pos).add(d.set(rand(-5, 5), rand(-5, 5), rand(-5, 5))), 'hunt', { counts: false });
          }
          e.mesh.userData.spin.rotation.y += dt * 0.6;
          e.mesh.userData.glow.material.opacity = 0.4 + Math.sin(e.t * 5) * 0.2;
          break;
        case 'mine':
          if (dP < 42) { goal = P.pos; acc = 1.4; }
          e.mesh.userData.blink.material.opacity = Math.sin(e.t * (dP < 42 ? 22 : 8)) > 0 ? 1 : 0.3;
          if (dP < 6.5 && P.alive) { this.killEnemy(e, false); this.hurtPlayer(16, 'mine'); continue; }
          break;
        case 'static':
          if (e.mesh.userData.spin) { e.mesh.userData.spin.rotation.y += dt * 0.8; e.mesh.userData.glow.material.opacity = 0.35 + Math.sin(e.t * 4) * 0.15; }
          break;
        case 'dummy': // cible d'entraînement
          if (e.back && dP > 210) { e.pos.copy(P.pos).addScaledVector(P.fwd, d.subVectors(e.pos, P.pos).dot(P.fwd) > 0 ? 110 : -80).addScaledVector(P.right, rand(-16, 16)); break; }
          if (dP > 260 || (e.ahead && d.subVectors(e.pos, P.pos).dot(P.fwd) < -60 && e.t > 4)) { e.t = 0; e.pos.copy(P.pos).addScaledVector(P.fwd, 130).addScaledVector(P.right, rand(-30, 30)); }
          break;
      }
      if (goal) {
        b.subVectors(goal, e.pos).multiplyScalar(1.25).addScaledVector(P.vel, ride);
        if (e.kind !== 'mine') this.avoidRocks(e.pos, b);
        b.clampLength(0, max);
        e.vel.lerp(b, Math.min(1, dt * acc));
      } else e.vel.multiplyScalar(Math.max(0, 1 - dt));
      e.pos.addScaledVector(e.vel, dt);
      const m = e.mesh; m.position.copy(e.pos);
      if (e.kind === 'dart') { if (e.mode === 'tail' || e.ai === 'tailw' || dP < 120) d.subVectors(look, e.pos).normalize(); else d.copy(e.vel).normalize(); faceDir(m, d, Math.sin(e.t * 2) * 0.4); }
      else if (e.kind === 'shard') { m.userData.spin.rotation.z += dt * 4; m.lookAt(look); }
      else if (e.kind === 'colosse' || e.kind === 'turret') m.lookAt(look);
      else if (e.kind === 'mine' || e.kind === 'drone') { m.rotation.y += dt; m.rotation.x += dt * 0.5; }
      if (e.hitT > 0) { e.hitT -= dt; m.scale.setScalar(ENEMY[e.kind].scale * (1 + Math.max(0, e.hitT) * 2.5)); }

      // tirs
      if (e.fire && e.ai !== 'tailw' && P.alive && this.outroT < 0) {
        const tgt = e.ai === 'turret' || !e.tgt || e.tgt.alive === false || e.tgt.out ? P : e.tgt, dT = e.pos.distanceTo(tgt.pos);
        const range = e.kind === 'turret' ? 160 : 135;
        if (dT < range && dT > 10) {
          let rate = e.fire;
          if (tgt === P && d.subVectors(e.pos, P.pos).dot(P.fwd) < 0) rate *= 0.45; // moins de tirs dans le dos
          if (Math.random() < rate * dt) this.enemyShoot(e, tgt);
        }
      }
      // collision avec le joueur
      if (P.alive && dP < e.r + 1.4) {
        if (['pod', 'node', 'colosse', 'turret'].includes(e.kind)) { d.subVectors(P.pos, e.pos).normalize(); P.pos.copy(e.pos).addScaledVector(d, e.r + 1.8); this.hurtPlayer(10, 'ram'); }
        else if (e.kind === 'drone') this.killEnemy(e, true);
        else if (this.hurtPlayer(8, 'ram')) this.killEnemy(e, false);
      }
    }
  },

  enemyShoot(e, tgt = this.player) {
    const n = e.kind === 'colosse' ? 3 : e.kind === 'turret' ? 3 : 1, sp = 74 + (this.mission.ord || 1) * 4;
    for (let i = 0; i < n; i++) {
      const go = () => {
        if (!e.alive) return;
        const dist = e.pos.distanceTo(tgt.pos), err = dist * 0.03;
        d.copy(tgt.pos); if (tgt.vel) d.addScaledVector(tgt.vel, dist / sp * (tgt === this.player ? 0.8 : 1));
        d.x += rand(-err, err); d.y += rand(-err, err); d.z += rand(-err, err);
        this.spawnEB(e.pos, d.sub(e.pos).normalize(), sp, tgt.isPlayer || tgt.max && tgt.half ? { dmg: e.kind === 'colosse' ? 10 : 6, size: e.kind === 'colosse' ? 3.8 : 2.6 } : { cosmetic: true });
        if (dist < 140) sfx.enemyShot();
      };
      if (i) this.after(i * 0.16, go); else go();
    }
  },

  spawnEB(pos, dir, speed, o = {}) {
    const k = this.eb.find(k => !k.on); if (!k) return;
    k.on = true; k.cosmetic = !!o.cosmetic; k.life = 3.6; k.dmg = o.dmg || 7;
    k.m.position.copy(pos); k.prev.copy(pos); k.vel.copy(dir).multiplyScalar(speed);
    k.m.material.color.set(o.cosmetic ? 0xff3030 : 0xff4fd8);
    k.m.scale.setScalar(o.cosmetic ? 1.4 : o.size || 2.6); k.m.visible = true;
  },

  killEnemy(e, byPlayer, by = 'player') {
    if (!e.alive) return;
    e.alive = false;
    const big = ['pod', 'colosse', 'node'].includes(e.kind), P = this.player;
    this.explosion(e.pos, e.kind === 'dart' ? 0xc04aff : e.kind === 'drone' ? 0xffb050 : 0xff4fd8, e.kind === 'node' ? 3.2 : big ? 2.2 : 1.1);
    if (e.kind === 'node') sfx.big();
    if (e.dangerOf) this.dangerEnd(e, byPlayer && by === 'player');
    if (!byPlayer || by !== 'player') {
      if (WINGMEN.includes(by)) { this.chat.wkills++; if (this.chat.wkills % 7 === 3) this.chatter('wkill_' + by, 'wkill', 18); }
      return;
    }
    this.combo++; this.comboT = 4;
    this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
    this.stats.score += e.score * Math.min(8, 1 + Math.floor(this.combo / 5)); this.stats.kills++;
    if (e.kind === 'drone') return;
    this.dropGem(e.pos, { shard: 2, dart: 5, pod: 15, colosse: 18, node: 30, turret: 5, mine: 1 }[e.kind] || 1);
    this.chat.killsSince++;
    if (this.combo === 12 || this.combo === 30) this.chatter(pick(['streak_roc', 'streak_etincelle', 'streak_boulon']), 'streak', 0);
    else if (this.chat.killsSince > 18 && Math.random() < 0.3) { this.chat.killsSince = 0; this.chatter(pick(['praise_roc', 'praise_etincelle', 'praise_boulon']), 'praise', 25); }
    const r = Math.random(), low = P.shield < P.max * 0.55;
    if (e.kind === 'pod' || e.kind === 'colosse' || e.kind === 'node') this.dropPickup(e.pos, low ? 'shield' : P.tier < 3 ? 'laser' : 'bomb');
    else if (e.kind === 'dart' && r < 0.22) this.dropPickup(e.pos, pick(['shield', 'bomb', 'laser']));
    else if (r < (low ? 0.12 : 0.05)) this.dropPickup(e.pos, low ? 'shield' : pick(['shield', 'bomb', 'laser']));
  },
};
