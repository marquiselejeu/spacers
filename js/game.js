// Moteur de jeu : vol en couloir, tirs, ennemis, ailiers, boss.
import * as THREE from 'three';
import * as M from './models.js';
import { Particles, Blasts } from './fx.js';
import { input, consume, pollInput } from './input.js';
import { sfx, playMusic } from './audio.js';
import { WINGMEN } from './data.js';

const W = 52;                 // vitesse d'approche du décor (unités/s)
const PB_SPEED = 250;         // vitesse des tirs joueur
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpV3 = new THREE.Vector3();
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

const ENEMY = {
  shard: { hp: 1, r: 2.4, score: 100, make: M.makeShard, fire: 0.17 },
  dart: { hp: 4, r: 2.4, score: 250, make: M.makeDart, fire: 0.7 },
  pod: { hp: 16, r: 4.5, score: 600, make: M.makePod, fire: 0 },
  mine: { hp: 2, r: 2.2, score: 150, make: M.makeMine, fire: 0 },
};
const SCALE = { shard: 1.8, dart: 1.4, pod: 1.3, mine: 1.35 };
const WING_SLOTS = { roc: [-6.5, 0.5, -13], etincelle: [6.5, 1.2, -15], boulon: [0, 4.6, -21] };
const WING_COLORS = { roc: 0x5fe08a, etincelle: 0xff9a3c, boulon: 0xffd23f };

// segment [a,b] contre sphère (c,r)
function segHit(a, b, c, r) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const acx = c.x - a.x, acy = c.y - a.y, acz = c.z - a.z;
  const ab2 = abx * abx + aby * aby + abz * abz || 1e-6;
  const t = clamp((acx * abx + acy * aby + acz * abz) / ab2, 0, 1);
  const dx = a.x + abx * t - c.x, dy = a.y + aby * t - c.y, dz = a.z + abz * t - c.z;
  return dx * dx + dy * dy + dz * dz <= r * r;
}

export class Game {
  constructor(canvas, ui, hooks) {
    this.canvas = canvas; this.ui = ui; this.hooks = hooks;
    this.camX = 0; this.camV = 0; this.camLean = 0;   // virage du couloir
    this.view = 'cockpit';                             // 'cockpit' | 'ext'
    this.mobile = input.touch;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.mobile, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, this.mobile ? 1.5 : 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(65, 1, 0.5, 1500);
    this.B = { x: 12, y: 7 };
    this.state = 'attract';
    this.setupWorld();
    this.resize();
    addEventListener('resize', () => this.resize());
    addEventListener('orientationchange', () => setTimeout(() => this.resize(), 300));
    this.cache = {};
  }

  // ---------------------------------------------------------------- monde
  setupWorld() {
    const s = this.scene;
    this.hemi = new THREE.HemisphereLight(0x8fb8ff, 0x301040, 1.2); s.add(this.hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-0.6, 1, 0.5); s.add(sun);
    const rim = new THREE.DirectionalLight(0xff60d0, 0.9); rim.position.set(0.8, -0.4, -1); s.add(rim);
    s.fog = new THREE.Fog(0x0b1430, 130, 430);

    // ciel nébuleux
    this.skyU = { c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, n1: { value: new THREE.Color() }, n2: { value: new THREE.Color() }, t: { value: 0 } };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.skyU,
      vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
        uniform vec3 c1,c2,n1,n2; uniform float t; varying vec3 vP;
        float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
        float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
        float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.1;a*=.5;}return v;}
        void main(){ vec3 p=vP; float g=p.y*.5+.5; vec3 col=mix(c2,c1,g);
          float a=fbm(p*2.2+vec3(0.,0.,t*.01)); float b=fbm(p*3.7-vec3(t*.008,0.,0.)+4.);
          col+=n1*pow(a,2.6)*1.25+n2*pow(b,3.)*1.15;
          float st=step(.9985,h(floor(p*260.)))*.55; col+=vec3(st);
          gl_FragColor=vec4(col,1.);}`,
    }));
    s.add(sky); this.sky = sky;

    // planète
    this.planet = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), new THREE.MeshStandardMaterial({ color: 0xc86b3c, roughness: 1, fog: false }));
    this.planet.position.set(-330, -120, -760); s.add(this.planet);
    const atm = M.glowSprite(0x6ab0ff, 380, 0.25); atm.material.fog = false; this.planet.add(atm);

    // étoiles filantes (traînées de vitesse)
    const N = 420, sp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { sp[i * 3] = rand(-160, 160); sp[i * 3 + 1] = rand(-110, 110); sp[i * 3 + 2] = rand(-600, 20); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0x9fb8d8, size: 1.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.55 }));
    s.add(this.stars);
    const LN = 36, lp = new Float32Array(LN * 6);
    for (let i = 0; i < LN; i++) this.resetStreak(lp, i, rand(-300, 20));
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    this.streaks = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending }));
    s.add(this.streaks);

    // astéroïdes de décor
    this.decor = [];
    for (let i = 0; i < 34; i++) {
      const m = M.makeAsteroid(rand(2.5, 9));
      this.placeDecor(m, rand(-420, 0)); s.add(m);
      this.decor.push({ m, spin: new THREE.Vector3(rand(-0.6, 0.6), rand(-0.6, 0.6), rand(-0.6, 0.6)) });
    }
    // arches cristallines
    this.arches = [];
    for (let i = 0; i < 6; i++) { const a = M.makeArch(); a.position.set(0, 0, -i * 75 - 60); a.visible = false; s.add(a); this.arches.push(a); }
    // porte-vaisseaux au loin
    this.vigilant = M.makeVigilant(); this.vigilant.position.set(95, -30, -330); this.vigilant.rotation.y = 0.1; this.vigilant.visible = false; s.add(this.vigilant);

    this.particles = new Particles(s);
    this.blasts = new Blasts(s);

    // joueur
    this.ship = M.makeLance(0x38e8ff); s.add(this.ship);
    this.player = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), target: new THREE.Vector3() };

    // ailiers
    this.wing = WINGMEN.map(id => {
      const mesh = M.makeLance(WING_COLORS[id]); s.add(mesh);
      return { id, mesh, pos: new THREE.Vector3(...WING_SLOTS[id]), vel: new THREE.Vector3(), hp: 100, out: false, cd: rand(0.3, 1), ph: rand(0, 6), danger: null };
    });

    // pools de tirs
    this.pb = []; this.eb = [];
    const boxG = new THREE.BoxGeometry(0.16, 0.16, 3.2);
    const pMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    this.pbMats = { player: pMat(0x8ff4ff), roc: pMat(0x8fffb0), etincelle: pMat(0xffc080), boulon: pMat(0xffe880) };
    for (let i = 0; i < 180; i++) {
      const m = new THREE.Mesh(boxG, this.pbMats.player); m.visible = false;
      const gl = M.glowSprite(0x38e8ff, 1.6, 0.55); m.add(gl);
      s.add(m); this.pb.push({ m, gl, on: false, prev: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, dmg: 1, owner: null });
    }
    for (let i = 0; i < 320; i++) {
      const m = M.glowSprite(0xff4fd8, 2.0); m.visible = false;
      const core = M.glowSprite(0xffffff, 0.8); m.add(core);
      s.add(m); this.eb.push({ m, on: false, vel: new THREE.Vector3(), life: 0, prev: new THREE.Vector3() });
    }
    // réticule 3D
    this.enemies = []; this.pickups = []; this.bombs = []; this.cargos = []; this.lasers = [];
    this.pool = { shard: [], dart: [], pod: [], mine: [], rock: [] };

    // lasers de boss (2)
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff3060, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.visible = false; s.add(m);
      this.lasers.push({ m, on: false, t: 0, dir: 'h', v: 0 });
    }
  }

  resetStreak(a, i, z) {
    const ang = Math.random() * Math.PI * 2, rr = rand(14, 45);
    const x = (this.camX || 0) + Math.cos(ang) * rr, y = Math.sin(ang) * rr * 0.7;
    a.set([x, y, z, x, y, z + rand(4, 10)], i * 6);
  }
  placeDecor(m, z) {
    let x, y;
    do { x = rand(-150, 150); y = rand(-70, 70); } while (Math.abs(x) < 26 && Math.abs(y) < 18);
    m.position.set(x + (this.camX || 0), y, z);
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    const asp = w / h;
    this.camera.aspect = asp;
    this.camera.fov = clamp(2 * Math.atan(Math.tan((82 * Math.PI / 180) / 2) / asp) * 180 / Math.PI, 58, 92);
    this.camera.updateProjectionMatrix();
    this.B = asp < 1 ? { x: 7, y: 8.5 } : { x: 12.5, y: 7.2 };
    this.particles.setScale(h * this.renderer.getPixelRatio());
    this.w = w; this.h = h;
  }

  applyLook(m) {
    const L = m ? m.look : { sky1: '#0a1630', sky2: '#250b3a', neb1: '#1f6fb0', neb2: '#9a2a8a', fog: '#0a1430', rocks: 0.6, planet: '#c86b3c' };
    this.skyU.c1.value.set(L.sky1); this.skyU.c2.value.set(L.sky2);
    this.skyU.n1.value.set(L.neb1); this.skyU.n2.value.set(L.neb2);
    this.scene.fog.color.set(L.fog);
    this.planet.visible = !!L.planet; if (L.planet) this.planet.material.color.set(L.planet);
    const nr = Math.round(this.decor.length * (L.rocks ?? 0.6));
    this.decor.forEach((d, i) => (d.m.visible = i < nr));
    this.arches.forEach(a => (a.visible = !!L.arches));
    this.vigilant.visible = !!L.convoy;
  }

  // ---------------------------------------------------------------- partie
  start(mission, fromBoss = false) {
    this.mission = mission;
    this.applyLook(mission);
    this.clearAll();
    const P = this.player;
    this.camX = this.camV = this.camLean = 0;
    P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.target.set(0, 0, 0);
    Object.assign(P, { shield: 100, weapon: fromBoss ? 2 : 1, bombs: fromBoss ? 3 : 2, roll: 0, rollCd: 0, inv: 2, fireCd: 0, alive: true, rollDir: 1 });
    this.ship.visible = true;
    this.stats = { score: 0, kills: 0, shots: 0, hits: 0, saved: 0, dangers: 0, damage: 0, maxCombo: 0 };
    this.combo = 0; this.comboT = 0;
    this.t = fromBoss ? mission.bossTime - 2 : 0;
    this.evI = 0;
    while (fromBoss && this.evI < mission.timeline.length && mission.timeline[this.evI].t < this.t) this.evI++;
    this.boss = null; this.bossDone = false; this.outroT = -1; this.outI = 0;
    this.reachedBoss = fromBoss;
    this.chat = { cd: 4, last: {} , hurt: false, lowT: 0, killsSince: 0, wkills: 0 };
    this.shake = 0; this.dmgFlash = 0;
    this.sortieT = 10;
    this.wing.forEach(w => {
      w.sortie = null;
      w.hp = 100; w.out = false; w.danger = null; w.mesh.visible = true;
      w.pos.set(...WING_SLOTS[w.id]); w.vel.set(0, 0, 0);
    });
    // convoi
    this.cargos.forEach(c => this.scene.remove(c.m)); this.cargos = []; this.convoyX = 0;
    if (mission.look.convoy) {
      [[-9.5, -11, -46], [0, -12.5, -64], [9.5, -11, -46]].forEach((p, i) => {
        const m = M.makeCargo(); m.position.set(...p); this.scene.add(m);
        this.cargos.push({ m, hp: 100, alive: true, base: new THREE.Vector3(...p), ph: i * 2 });
      });
    }
    input.pause = input.bomb = input.roll = false; // touches pressées sur les écrans de menu
    this.state = 'play';
    playMusic(fromBoss ? 'boss' : 'm' + mission.id);
    this.ui.root.classList.toggle('convoy', !!mission.look.convoy);
    this.lastHud = {};
  }

  clearAll() {
    for (const e of this.enemies) this.releaseEnemy(e);
    this.enemies = [];
    this.pb.forEach(b => { b.on = false; b.m.visible = false; });
    this.eb.forEach(b => { b.on = false; b.m.visible = false; });
    this.pickups.forEach(p => this.scene.remove(p.m)); this.pickups = [];
    this.bombs.forEach(b => this.scene.remove(b.m)); this.bombs = [];
    this.lasers.forEach(l => { l.on = false; l.m.visible = false; });
    if (this.boss) { this.scene.remove(this.boss.group); this.boss = null; }
    this.particles.clear(); this.blasts.clear();
    this.ui.bossBar.classList.remove('show');
    this.ui.markers.innerHTML = '';
  }

  attract() {
    this.applyLook(null);
    this.camX = this.camV = this.camLean = 0;
    this.clearAll();
    this.cargos.forEach(c => this.scene.remove(c.m)); this.cargos = [];
    this.state = 'attract';
    this.ship.visible = true;
    this.wing.forEach(w => { w.mesh.visible = true; w.out = false; });
    this.t = 0;
  }

  // ---------------------------------------------------------------- boucle
  frame(dt) {
    dt = Math.min(dt, 0.05);
    this.skyU.t.value += dt;
    if (this.state === 'play') this.update(dt);
    else if (this.state === 'attract') this.updateAttract(dt);
    else if (this.state === 'dead' || this.state === 'won') this.updateAfter(dt);
    this.renderer.render(this.scene, this.camera);
  }

  scrollWorld(dt, speed = W) {
    const sp = this.stars.geometry.attributes.position, a = sp.array;
    const cx = this.camX || 0;
    for (let i = 2; i < a.length; i += 3) {
      a[i] += speed * 2.2 * dt; if (a[i] > 25) a[i] -= 620;
      const r = a[i - 2] - cx; if (r > 160) a[i - 2] -= 320; else if (r < -160) a[i - 2] += 320;
    }
    sp.needsUpdate = true;
    // le ciel, la planète et le porte-vaisseaux suivent la caméra (parallaxe lointaine)
    this.sky.position.x = cx;
    this.planet.position.x = cx * 0.75 - 330;
    this.vigilant.position.x = cx * 0.85 + 95;
    const lp = this.streaks.geometry.attributes.position, l = lp.array;
    for (let i = 0; i < l.length / 6; i++) {
      l[i * 6 + 2] += speed * 3 * dt; l[i * 6 + 5] += speed * 3 * dt;
      if (l[i * 6 + 2] > 20) this.resetStreak(l, i, -300);
    }
    lp.needsUpdate = true;
    for (const d of this.decor) {
      if (!d.m.visible) continue;
      d.m.position.z += speed * 0.9 * dt;
      d.m.rotation.x += d.spin.x * dt; d.m.rotation.y += d.spin.y * dt;
      if (d.m.position.z > 40) this.placeDecor(d.m, -420);
      const r = d.m.position.x - cx; if (r > 160) d.m.position.x -= 320; else if (r < -160) d.m.position.x += 320;
    }
    for (const a of this.arches) {
      if (!a.visible) continue;
      a.position.z += speed * dt; a.rotation.z += dt * 0.05;
      a.position.x += (cx - a.position.x) * Math.min(1, dt * 0.8); // le tunnel suit le virage
      if (a.position.z > 30) a.position.z -= 450;
    }
  }

  updateAttract(dt) {
    this.t += dt;
    this.scrollWorld(dt, 40);
    const t = this.t;
    this.ship.position.set(Math.sin(t * 0.5) * 1.5, Math.sin(t * 0.7) * 0.8, 0);
    this.ship.rotation.set(Math.sin(t * 0.7) * 0.08, 0, Math.sin(t * 0.5) * 0.25);
    this.wing.forEach((w, i) => {
      const s = WING_SLOTS[w.id];
      w.mesh.position.set(s[0] * 0.8 + Math.sin(t * 0.6 + i) * 1.2, s[1] * 0.6 + Math.sin(t * 0.9 + i * 2) * 0.8, s[2] * 0.5 + 4);
      w.mesh.rotation.set(0, 0, Math.sin(t * 0.6 + i) * 0.3);
    });
    this.flicker([this.ship, ...this.wing.map(w => w.mesh)]);
    const a = t * 0.12;
    this.camera.position.set(Math.sin(a) * 16, 4 + Math.sin(t * 0.2) * 2, 12 + Math.cos(a) * 6);
    this.camera.lookAt(0, 0, -6);
    this.particles.update(dt, 0);
  }

  flicker(ships) {
    for (const s of ships) for (const f of s.userData.flames) f.scale.setScalar(1.1 + Math.random() * 0.6);
  }

  updateAfter(dt) {
    // la caméra continue de filer après la mort / la victoire
    this.scrollWorld(dt, this.state === 'won' ? W * 1.6 : W * 0.4);
    this.particles.update(dt, W * 0.4);
    this.blasts.update(dt, W * 0.4);
    this.endT -= dt;
    if (this.state === 'won') {
      const P = this.player;
      P.pos.z -= dt * (20 + (2 - this.endT) * 30); P.pos.y += dt * 3;
      this.ship.position.copy(P.pos); this.ship.rotation.set(0.15, 0, 0);
      this.wing.forEach(w => { if (!w.out) { w.pos.z -= dt * 40; w.mesh.position.copy(w.pos); } });
      this.flicker([this.ship, ...this.wing.map(w => w.mesh)]);
    }
    if (this.endT <= 0 && !this.endSent) { this.endSent = true; this.hooks.onEnd(this.result); }
  }

  update(dt) {
    const P = this.player, m = this.mission;
    // pause
    if (consume('pause')) { this.hooks.onPause(); return; }

    // --- timeline ---
    // le temps continue pendant le boss : ses répliques (m1_boss2, m3_reine1…) sont dans la timeline
    this.t += dt;
    const tl = m.timeline;
    while (this.evI < tl.length && tl[this.evI].t <= this.t) this.runEvent(tl[this.evI++]);
    if (this.bossDone) {
      this.outroT += dt;
      while (this.outI < m.outro.length && m.outro[this.outI].t <= this.outroT) this.runEvent(m.outro[this.outI++]);
      if (this.outroT > (m.outro.at(-1)?.t || 0) + 4.5) return this.finish(true);
    }

    this.scrollWorld(dt);
    this.updatePlayer(dt);
    this.updateWingmen(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateBullets(dt);
    this.updatePickups(dt);
    this.updateBombs(dt);
    this.updateCargos(dt);
    this.particles.update(dt, W * 0.3);
    this.blasts.update(dt, W * 0.3);

    // combo
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    this.chat.cd -= dt;
    this.updateCamera(dt);
    this.updateHud(dt);
  }

  // ---------------------------------------------------------------- joueur
  updatePlayer(dt) {
    const P = this.player, B = this.B;
    pollInput();
    if (!P.alive) return;
    let maxV = 26;
    const analog = input.mode === 'keys' || input.mode === 'stick';
    if (analog) {
      tmpV.set(input.ax, input.ay, 0);
      if (tmpV.lengthSq() > 1) tmpV.normalize();
      P.vel.x += (tmpV.x * 20 - P.vel.x) * Math.min(1, dt * 9);
      P.vel.y += (tmpV.y * 20 - P.vel.y) * Math.min(1, dt * 9);
      P.target.copy(P.pos);
    } else {
      if (input.mode === 'mouse') {
        P.target.set(this.camX + input.mx * B.x * 1.12, input.my * B.y * 1.15, 0);
      } else {
        const g = (B.x * 2) / (this.w * 0.5);
        P.target.x += input.tdx * g; P.target.y -= input.tdy * g * 1.05;
        input.tdx = input.tdy = 0;
      }
      P.target.x = clamp(P.target.x, this.camX - B.x, this.camX + B.x); P.target.y = clamp(P.target.y, -B.y, B.y);
      const k = input.mode === 'touch' ? 11 : 7;
      P.vel.x = clamp((P.target.x - P.pos.x) * k, -maxV * 1.2, maxV * 1.2);
      P.vel.y = clamp((P.target.y - P.pos.y) * k, -maxV * 1.2, maxV * 1.2);
    }
    // tonneau
    P.rollCd -= dt; P.inv -= dt;
    if (consume('roll') && P.rollCd <= 0) {
      P.roll = 0.55; P.rollCd = 1.1; P.rollDir = P.vel.x >= 0 ? -1 : 1;
      sfx.roll();
    }
    if (P.roll > 0) {
      P.roll -= dt;
      const push = (P.vel.x === 0 ? -P.rollDir : Math.sign(P.vel.x)) * 14;
      if (analog) P.vel.x += push * dt * 8; else P.target.x = clamp(P.target.x + push * dt, this.camX - B.x, this.camX + B.x);
    }
    // --- virage : pousser contre le bord fait tourner tout le couloir ---
    const rel = P.pos.x - this.camX, dir = Math.sign(rel);
    const pushing = analog ? (Math.sign(input.ax) === dir && Math.abs(input.ax) > 0.45)
      : input.mode === 'mouse' ? Math.abs(input.mx) > 0.78 && Math.sign(input.mx) === dir
      : input.touchCount > 0;
    const edge = clamp((Math.abs(rel) - B.x * 0.6) / (B.x * 0.4), 0, 1);
    const want = pushing ? dir * 24 * edge : 0;
    this.camV += (want - this.camV) * Math.min(1, dt * 4);
    const dx = this.camV * dt;
    this.camX += dx; P.pos.x += dx; P.target.x += dx;
    P.pos.x = clamp(P.pos.x + P.vel.x * dt, this.camX - B.x, this.camX + B.x);
    P.pos.y = clamp(P.pos.y + P.vel.y * dt, -B.y, B.y);

    const s = this.ship;
    s.position.copy(P.pos);
    const rollA = P.roll > 0 ? (1 - P.roll / 0.55) * Math.PI * 2 * P.rollDir : 0;
    s.rotation.set(P.vel.y * 0.022, -P.vel.x * 0.012 - this.camV * 0.018, -P.vel.x * 0.035 - this.camV * 0.03 + rollA);
    this.flicker([s]);
    s.visible = this.view === 'cockpit' ? false : P.inv > 0 && P.inv < 5 && P.roll <= 0 ? Math.floor(P.inv * 14) % 2 === 0 : true;
    // traînée moteur
    if (this.view !== 'cockpit' && Math.random() < 0.8) {
      this.particles.emit(P.pos.x + rand(-0.4, 0.4), P.pos.y - 0.1, 2.4, 0, 0, W * 0.5, this.col(0xff8a2a), 1.1, 0.25, 0);
    }

    // tir
    P.fireCd -= dt;
    const firing = input.fire || input.autoFire;
    if (firing && P.fireCd <= 0) { this.firePlayer(); P.fireCd = 0.1; }
    if (consume('bomb')) this.fireBomb();
  }

  col(hex) { return this.cache[hex] || (this.cache[hex] = new THREE.Color(hex)); }

  aimDir(from) {
    // assistance de visée : vise l'ennemi le plus proche de l'axe
    let best = null, bestCos = 0.982;
    const test = (p, bonus = 0) => {
      const dz = p.z - from.z;
      if (dz > (bonus ? -3 : -8) || dz < -200) return;
      tmpV2.subVectors(p, from).normalize();
      const c = -tmpV2.z + bonus;
      if (c > bestCos) { bestCos = c; best = p; }
    };
    // les dards qui collent un ailier sont tout près : cône plus large pour pouvoir les sauver
    for (const e of this.enemies) if (e.alive) test(e.pos, e.ai === 'tail' ? 0.07 : 0);
    if (this.boss && this.boss.entered) for (const p of this.boss.parts) if (p.alive && (!p.core || this.boss.exposed)) test(p.wp);
    this.locked = !!best;
    if (best) return tmpV3.subVectors(best, from).normalize();
    return tmpV3.set(this.player.vel.x * 0.004 + this.camV * 0.012, this.player.vel.y * 0.004, -1).normalize();
  }

  firePlayer() {
    const P = this.player;
    const dir = this.aimDir(P.pos).clone();
    const guns = P.weapon === 1 ? [[0, 0.1, 0]] : P.weapon === 2 ? [[-1.1, -0.15, 0], [1.1, -0.15, 0]] : [[-1.1, -0.15, 0], [1.1, -0.15, 0], [-0.6, 0, -0.07], [0.6, 0, 0.07]];
    for (const g of guns) {
      const d = dir.clone();
      if (g[2]) d.x += g[2], d.normalize();
      this.spawnPB(tmpV.set(P.pos.x + g[0], P.pos.y + g[1] - (this.view === 'cockpit' ? 0.55 : 0), P.pos.z - 2), d, 'player', 1);
      this.stats.shots++;
    }
    sfx.laser(P.weapon);
  }

  spawnPB(pos, dir, owner, dmg) {
    const b = this.pb.find(b => !b.on); if (!b) return;
    b.on = true; b.owner = owner; b.dmg = dmg; b.life = 0.9;
    b.m.material = this.pbMats[owner]; b.gl.material.color.set(owner === 'player' ? 0x38e8ff : WING_COLORS[owner]);
    b.m.position.copy(pos); b.prev.copy(pos);
    b.vel.copy(dir).multiplyScalar(owner === 'player' ? PB_SPEED : 200);
    b.m.lookAt(pos.x + dir.x, pos.y + dir.y, pos.z + dir.z);
    b.m.visible = true;
  }

  fireBomb() {
    const P = this.player;
    if (P.bombs <= 0 || !P.alive) return;
    P.bombs--;
    const m = M.glowSprite(0xffd080, 4); const core = M.glowSprite(0xffffff, 1.6); m.add(core);
    m.position.copy(P.pos); this.scene.add(m);
    this.bombs.push({ m, vel: new THREE.Vector3(0, 0, -115), t: 0 });
    sfx.bomb();
    if (Math.random() < 0.4) this.chatter(pick(['bomb_etincelle', 'bomb_boulon']), 'bomb', 20);
  }

  updateBombs(dt) {
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.t += dt; b.m.position.addScaledVector(b.vel, dt);
      b.m.scale.setScalar(4 + Math.sin(b.t * 40));
      this.particles.emit(b.m.position.x, b.m.position.y, b.m.position.z + 1, rand(-2, 2), rand(-2, 2), 30, this.col(0xffb050), 1.6, 0.4);
      let boom = b.m.position.z < -70;
      if (!boom) for (const e of this.enemies) if (e.alive && e.pos.distanceTo(b.m.position) < e.r + 2) { boom = true; break; }
      if (!boom && this.boss?.entered) for (const p of this.boss.parts) if (p.alive && p.wp.distanceTo(b.m.position) < p.r + 2) { boom = true; break; }
      if (boom) { this.detonate(b.m.position.clone()); this.scene.remove(b.m); this.bombs.splice(i, 1); }
    }
  }

  detonate(p) {
    const R = 28;
    this.particles.burst(p, 0xffd080, 140, 40, 4, 1.2);
    this.particles.burst(p, 0xffffff, 60, 25, 3, 0.6);
    this.blasts.spawn(p, 0xffd080, 4, this.camera);
    this.blasts.spawn(p, 0xffffff, 2.5, this.camera);
    sfx.big(); this.shake = Math.max(this.shake, 1.2);
    this.ui.flash.classList.remove('go'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('go');
    for (const e of this.enemies) if (e.alive && e.pos.distanceTo(p) < R) this.killEnemy(e, true);
    if (this.boss?.entered) for (const part of this.boss.parts) if (part.alive && part.wp.distanceTo(p) < R + part.r) this.hitPart(part, 12);
    for (const b of this.eb) if (b.on && b.m.position.distanceTo(p) < R + 6) { b.on = false; b.m.visible = false; }
  }

  // ---------------------------------------------------------------- dégâts joueur
  hurtPlayer(n, src) {
    const P = this.player;
    if (!P.alive || P.inv > 0 || this.bossDone) return false;
    if (P.roll > 0 && src === 'bullet') return false;
    P.shield -= n; this.stats.damage += n;
    P.inv = 0.7; this.shake = Math.max(this.shake, 0.6); this.dmgFlash = 1;
    sfx.hurt();
    this.particles.burst(P.pos, 0x8ff4ff, 20, 18, 1.4, 0.4);
    if (P.shield < 50 && !this.chat.hurt) { this.chat.hurt = true; this.chatter(pick(['hurt_roc', 'hurt_boulon']), 'hurt', 0, true); }
    if (P.shield < 25 && this.t > this.chat.lowT) { this.chat.lowT = this.t + 25; this.chatter(pick(['low_varga', 'low_etincelle']), 'low', 0, true); }
    if (P.shield <= 0) this.playerDie();
    return true;
  }

  playerDie() {
    const P = this.player;
    P.alive = false; P.shield = 0;
    this.ship.visible = false;
    this.explosion(P.pos, 0x8ff4ff, 2.5);
    this.explosion(P.pos, 0xff8a2a, 2);
    sfx.big();
    this.finish(false);
  }

  finish(win) {
    const s = this.stats, m = this.mission;
    const acc = s.shots ? Math.min(1, s.hits / s.shots) : 0;
    const out = this.wing.filter(w => w.out).length;
    let bonus = 0;
    if (win) bonus = Math.round(this.player.shield * 100 + (3 - out) * 3000 + s.saved * 2000 + (this.cargos.filter(c => c.alive).length * 4000));
    const total = s.score + bonus;
    const rank = !win ? '—' : total >= m.ranks[0] ? 'S' : total >= m.ranks[1] ? 'A' : total >= m.ranks[2] ? 'B' : 'C';
    this.result = { win, mission: m, score: s.score, bonus, total, kills: s.kills, acc, saved: s.saved, dangers: s.dangers, out, rank, reachedBoss: this.reachedBoss, cargos: this.cargos.filter(c => c.alive).length, maxCombo: s.maxCombo };
    this.state = win ? 'won' : 'dead';
    this.endT = win ? 2.2 : 2.6; this.endSent = false;
    this.ui.bossBar.classList.remove('show');
    this.ui.markers.innerHTML = '';
    this.lasers.forEach(l => { l.on = false; l.m.visible = false; });
    if (win) { playMusic('win'); this.ship.visible = true; if (this.view === 'cockpit') this.player.pos.add(tmpV.set(0, -1, -5)); }
  }

  // ---------------------------------------------------------------- événements
  runEvent(ev) {
    if (ev.type === 'radio') this.hooks.radio(ev.id, 2);
    else if (ev.type === 'wave') this.spawnWave(ev);
    else if (ev.type === 'danger') this.startDanger(ev.who);
    else if (ev.type === 'boss') this.spawnBoss(ev.boss);
  }

  acquire(kind, r = 1) {
    const pool = this.pool[kind];
    let mesh = pool.pop();
    if (!mesh) mesh = kind === 'rock' ? M.makeAsteroid(1) : ENEMY[kind].make();
    mesh.scale.setScalar(kind === 'rock' ? r : SCALE[kind] || 1);
    mesh.visible = true; this.scene.add(mesh);
    return mesh;
  }
  releaseEnemy(e) { e.mesh.visible = false; this.scene.remove(e.mesh); this.pool[e.kind].push(e.mesh); }

  addEnemy(kind, pos, ai, extra = {}) {
    const d = ENEMY[kind] || { hp: 6, r: 3, score: 150, fire: 0 };
    const diff = 1 + (this.mission.id - 1) * 0.25;
    const e = {
      kind, ai, alive: true, t: 0, hp: d.hp, r: d.r, score: d.score,
      fire: d.fire * diff, pos: pos.clone(), base: pos.clone(), vz: W, ph: rand(0, 6.28),
      mesh: null, target: null, ...extra,
    };
    e.mesh = this.acquire(kind, extra.size || 1);
    e.mesh.position.copy(e.pos);
    this.enemies.push(e);
    return e;
  }

  // Les vagues apparaissent devant la direction actuelle ; « side » les place sur un flanc.
  spawnWave(ev) {
    const before = this.enemies.length;
    this.spawnWaveCore(ev);
    const side = ev.side === 'left' ? -1 : ev.side === 'right' ? 1 : 0;
    const off = this.camX + side * 58;
    for (let i = before; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      e.pos.x += off; e.base.x += off; if (e.cx !== undefined) e.cx += off;
      if (side) e.flank = true;
    }
    if (side) { this.hooks.warn(side < 0 ? '◀ Contacts à gauche' : 'Contacts à droite ▶'); this.hooks.radio(side < 0 ? 'flank_left' : 'flank_right', 2); }
  }

  spawnWaveCore(ev) {
    const B = this.B, n = ev.n || 5, z0 = -190;
    const tgt = ev.target === 'cargo';
    const opt = (o) => Object.assign({ cargoBias: tgt }, o);
    const P = this.player.pos;
    switch (ev.pattern) {
      case 'v': {
        const cx = rand(-B.x * 0.5, B.x * 0.5), cy = rand(-2, B.y * 0.6);
        for (let i = 0; i < n; i++) {
          const k = i - (n - 1) / 2;
          this.addEnemy('shard', tmpV.set(cx + k * 2.8, cy - Math.abs(k) * 0.4, z0 - Math.abs(k) * 5), 'fly',
            opt({ wx: 1.2, wfx: 1.5, wy: 0.6, wfy: 2, vz: W * 1.05 }));
        }
        break;
      }
      case 'line': {
        const y = ev.y ?? rand(-3, 3);
        for (let i = 0; i < n; i++) {
          const x = -B.x + (2 * B.x * i) / Math.max(1, n - 1);
          this.addEnemy('shard', tmpV.set(x, y, z0 - i * 3), 'fly', opt({ wy: 2.5, wfy: 2.2, ph: i * 0.6, vz: W }));
        }
        break;
      }
      case 'sine': {
        const x = ev.x ?? 0;
        for (let i = 0; i < n; i++)
          this.addEnemy('shard', tmpV.set(x, rand(-1, 2), z0 - i * 7), 'fly', opt({ wx: B.x * 0.55, wfx: 1.7, wy: 2, wfy: 1.1, ph: i * 0.55, vz: W * 1.1 }));
        break;
      }
      case 'circle': {
        const cx = rand(-B.x * 0.4, B.x * 0.4), cy = rand(-B.y * 0.3, B.y * 0.4);
        for (let i = 0; i < n; i++)
          this.addEnemy('shard', tmpV.set(cx, cy, z0), 'ring', opt({ cx, cy, rr: 5.5, ang: (i / n) * Math.PI * 2, w: 1.4, vz: W * 0.95 }));
        break;
      }
      case 'swarm': {
        for (let i = 0; i < n; i++)
          this.addEnemy('shard', tmpV.set(rand(-B.x * 1.1, B.x * 1.1), rand(-B.y, B.y), z0 - rand(0, 70)),
            Math.random() < 0.3 ? 'hover' : 'fly', opt({ wx: rand(0, 2), wfx: rand(1, 3), wy: rand(0, 2), wfy: rand(1, 3), vz: W * rand(0.9, 1.25), zStop: rand(-50, -30), hold: rand(3, 6) }));
        break;
      }
      case 'hover': {
        for (let i = 0; i < n; i++)
          this.addEnemy('shard', tmpV.set(rand(-B.x, B.x), rand(-B.y * 0.8, B.y), z0 - i * 6), 'hover',
            opt({ zStop: rand(-48, -28), hold: rand(4.5, 7), fireMul: 3.2, vz: W * 1.2 }));
        break;
      }
      case 'darts': {
        this.hooks.warn('Contact arrière');
        for (let i = 0; i < n; i++)
          this.addEnemy('dart', tmpV.set(rand(-B.x, B.x), rand(-B.y, B.y), 26 + i * 6), 'pass', opt({ zStop: rand(-48, -34), hold: rand(3, 5) }));
        break;
      }
      case 'pods': {
        for (let i = 0; i < n; i++)
          this.addEnemy('pod', tmpV.set(n === 1 ? 0 : -B.x * 0.6 + (1.2 * B.x * i) / (n - 1), rand(-1, B.y * 0.6), z0 - i * 10), 'pod', opt({ zStop: rand(-70, -58), hold: 12, spawnT: 1.5 }));
        break;
      }
      case 'mines': {
        for (let i = 0; i < n; i++)
          this.addEnemy('mine', tmpV.set(rand(-B.x, B.x), rand(-B.y, B.y), z0 - i * 14), 'drift', opt({ vz: W * 0.85 }));
        break;
      }
      case 'asteroids': {
        for (let i = 0; i < n; i++) {
          const s = rand(1.0, 1.4);
          this.addEnemy('rock', tmpV.set(rand(-B.x, B.x), rand(-B.y, B.y), z0 - i * 12), 'drift',
            { size: s * 2.6, hp: 6, r: s * 2.6, score: 150, vz: W * 0.9, big: true, spin: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)) });
        }
        break;
      }
    }
  }

  // ---------------------------------------------------------------- ennemis
  updateEnemies(dt) {
    const P = this.player;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) { this.releaseEnemy(e); this.enemies.splice(i, 1); continue; }
      e.t += dt;
      const t = e.t;
      switch (e.ai) {
        case 'fly':
          e.base.z += e.vz * dt * (e.base.z > -85 ? 0.5 : 1); // ralentissent à portée de tir
          e.pos.set(e.base.x + (e.wx || 0) * Math.sin((e.wfx || 1) * t + e.ph), e.base.y + (e.wy || 0) * Math.sin((e.wfy || 1) * t + e.ph * 1.3), e.base.z);
          break;
        case 'ring':
          e.base.z += e.vz * dt * (e.base.z > -85 ? 0.5 : 1); e.ang += e.w * dt;
          e.pos.set(e.cx + Math.cos(e.ang) * e.rr, e.cy + Math.sin(e.ang) * e.rr, e.base.z);
          break;
        case 'hover':
          if (!e.phase) { e.base.z += e.vz * dt; if (e.base.z >= e.zStop) { e.phase = 1; e.ht = 0; } }
          else if (e.phase === 1) { e.ht += dt; if (e.ht > e.hold) { e.phase = 2; e.exit = Math.random() < 0.5 ? 'up' : 'rush'; } }
          else { if (e.exit === 'up') { e.base.y += 25 * dt; e.base.z -= 15 * dt; if (e.base.y > 30) e.alive = false; } else e.base.z += W * 1.6 * dt; }
          e.pos.set(e.base.x + Math.sin(t * 1.3 + e.ph) * 3, e.base.y + Math.sin(t * 1.9 + e.ph) * 1.6, e.base.z);
          break;
        case 'pass':
          if (!e.phase) {
            e.base.z -= 85 * dt;
            if (e.base.z <= e.zStop) { e.phase = 1; e.ht = 0; }
          } else if (e.phase === 1) {
            e.ht += dt;
            e.base.x += (P.pos.x - e.base.x) * dt * 0.6; e.base.y += (P.pos.y - e.base.y) * dt * 0.6;
            if (e.ht > e.hold) e.phase = 2;
          } else e.base.z += W * 1.5 * dt;
          e.pos.set(e.base.x + Math.sin(t * 2 + e.ph) * 2, e.base.y + Math.cos(t * 1.7) * 1.2, e.base.z);
          break;
        case 'pod':
          if (!e.phase) { e.base.z += e.vz * 0.8 * dt; if (e.base.z >= e.zStop) { e.phase = 1; e.ht = 0; } }
          else if (e.phase === 1) {
            e.ht += dt; e.spawnT -= dt;
            if (e.spawnT <= 0 && this.enemies.length < 70) {
              e.spawnT = 2.6;
              for (let k = 0; k < 3; k++) {
                const c = this.addEnemy('shard', e.pos, 'fly', { wx: rand(1, 3), wfx: 2, wy: rand(1, 2), wfy: 2.4, vz: W * 0.9, cargoBias: e.cargoBias });
                c.base.x += rand(-3, 3); c.base.y += rand(-3, 3);
              }
            }
            if (e.ht > e.hold) e.phase = 2;
          } else e.base.y += 20 * dt, e.base.z -= 10 * dt, e.base.y > 35 && (e.alive = false);
          e.pos.set(e.base.x + Math.sin(t * 0.7) * 2, e.base.y + Math.sin(t) * 1, e.base.z);
          e.mesh.userData.spin.rotation.y += dt * 0.6;
          e.mesh.userData.glow.material.opacity = 0.4 + Math.sin(t * 5) * 0.2;
          break;
        case 'drift':
          e.base.z += e.vz * dt;
          if (e.dv) { e.base.x += e.dv.x * dt; e.base.y += e.dv.y * dt; }
          e.pos.copy(e.base);
          if (e.kind === 'mine') e.mesh.userData.blink.material.opacity = Math.sin(t * 10) > 0 ? 1 : 0.3;
          break;
        case 'skirm': {
          e.ang += e.w * dt;
          const a = e.anchor;
          e.pos.set(a.x + Math.cos(e.ang) * e.rr, a.y + Math.sin(e.ang * 1.3) * e.rr * 0.5, a.z + Math.sin(e.ang) * e.rr * 0.6);
          const w = e.skirm;
          if (w && !w.out && Math.random() < dt * 1.2) this.spawnEB(e.pos, tmpV2.subVectors(w.pos, e.pos).normalize(), 55, true);
          break;
        }
        case 'tail': {
          const w = e.wing;
          tmpV.set(Math.sin(t * 2.3) * 1.6, 0.6 + Math.cos(t * 1.7) * 0.8, 6.5);
          e.pos.lerp(tmpV.add(w.pos), Math.min(1, dt * (e.t < 1.2 ? 2 : 5)));
          if (Math.random() < dt * 2.5) this.spawnEB(e.pos, tmpV2.subVectors(w.pos, e.pos).normalize(), 60, true);
          break;
        }
      }
      e.mesh.position.copy(e.pos);
      if (e.kind === 'rock') { e.mesh.rotation.x += e.spin.x * dt; e.mesh.rotation.y += e.spin.y * dt; }
      else if (e.kind === 'shard') { e.mesh.userData.spin.rotation.z += dt * 4; e.mesh.lookAt(tmpV.set(P.pos.x, P.pos.y, e.pos.z + 50)); }
      else if (e.kind === 'dart') {
        const look = e.ai === 'pass' && !e.phase ? tmpV.set(e.pos.x, e.pos.y, e.pos.z - 10) : e.ai === 'tail' ? tmpV.copy(e.wing.pos) : tmpV.set(P.pos.x, P.pos.y, e.pos.z + 30);
        e.mesh.lookAt(look);
      } else if (e.kind === 'mine') { e.mesh.rotation.y += dt; e.mesh.rotation.x += dt * 0.7; }
      if (e.hitT > 0) { e.hitT -= dt; e.mesh.scale.setScalar((e.size || SCALE[e.kind] || 1) * (1 + Math.max(0, e.hitT) * 3)); }

      // tirs ennemis
      if (e.fire && e.ai !== 'tail' && e.pos.z > -165 && e.pos.z < -22 && P.alive) {
        const rate = e.fire * (e.ai === 'hover' && e.phase === 1 ? (e.fireMul || 2) : 1);
        if (Math.random() < rate * dt) this.enemyShoot(e);
      }
      // collision avec le joueur
      if (P.alive && Math.abs(e.pos.z - P.pos.z) < e.r + 1.2 && e.pos.distanceTo(P.pos) < e.r + 0.9) {
        if (e.kind === 'mine') { this.killEnemy(e, false); this.hurtPlayer(18, 'mine'); }
        else if (e.kind === 'pod') this.hurtPlayer(15, 'ram');
        else if (this.hurtPlayer(e.kind === 'rock' ? 15 : 12, 'ram')) this.killEnemy(e, false);
      }
      // mines : explosion de proximité
      if (e.kind === 'mine' && e.alive && e.pos.z > -6 && e.pos.distanceTo(P.pos) < 4.2) { this.killEnemy(e, false); this.hurtPlayer(14, 'mine'); }
      // sortie de l'écran
      if ((e.pos.z > 16 || Math.abs(e.pos.x - this.camX) > 150) && e.ai !== 'tail' && !(e.ai === 'pass' && !e.phase)) { e.alive = false; if (e.dangerOf) this.dangerEnd(e, false); }
    }
  }

  enemyShoot(e) {
    let target = this.player.pos;
    if (e.cargoBias && this.cargos.length && Math.random() < 0.55) {
      const alive = this.cargos.filter(c => c.alive);
      if (alive.length) target = pick(alive).m.position;
    }
    const lead = target === this.player.pos ? tmpV2.copy(this.player.vel).multiplyScalar(0.35) : tmpV2.set(0, 0, 0);
    const dir = tmpV.copy(target).add(lead).sub(e.pos).normalize();
    this.spawnEB(e.pos, dir, 44 + this.mission.id * 4);
    sfx.enemyShot();
  }

  spawnEB(pos, dir, speed, cosmetic = false) {
    const b = this.eb.find(b => !b.on); if (!b) return;
    b.on = true; b.cosmetic = cosmetic; b.life = 6;
    b.m.position.copy(pos); b.prev.copy(pos); b.vel.copy(dir).multiplyScalar(speed);
    b.m.material.color.set(cosmetic ? 0xff3030 : 0xff4fd8);
    b.m.scale.setScalar(cosmetic ? 1.2 : 2.0);
    b.m.visible = true;
  }

  killEnemy(e, byPlayer, by = 'player') {
    if (!e.alive) return;
    e.alive = false;
    const big = e.kind === 'pod' || (e.kind === 'rock' && e.big);
    this.explosion(e.pos, e.kind === 'rock' ? 0xc0a080 : e.kind === 'dart' ? 0xc04aff : 0xff4fd8, big ? 2 : 1);
    if (e.kind === 'rock' && e.big) {
      for (let k = 0; k < 3; k++) {
        const s = rand(0.9, 1.3);
        this.addEnemy('rock', e.pos, 'drift', { size: s, hp: 2, r: s * 1.1, score: 50, vz: W * 0.9, dv: new THREE.Vector3(rand(-6, 6), rand(-5, 5), 0), spin: new THREE.Vector3(rand(-2, 2), rand(-2, 2), 0) });
      }
    }
    if (e.dangerOf) this.dangerEnd(e, byPlayer && by === 'player');
    if (byPlayer && by === 'player') {
      this.combo++; this.comboT = 2.2;
      this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
      const mult = Math.min(8, 1 + Math.floor(this.combo / 6));
      this.stats.score += e.score * mult; this.stats.kills++;
      this.chat.killsSince++;
      if (this.combo === 14 || this.combo === 40) this.chatter(pick(['streak_roc', 'streak_etincelle', 'streak_boulon']), 'streak', 0);
      else if (this.chat.killsSince > 22 && Math.random() < 0.3) { this.chat.killsSince = 0; this.chatter(pick(['praise_roc', 'praise_etincelle', 'praise_boulon']), 'praise', 25); }
      // butin
      const r = Math.random();
      if (e.kind === 'pod') this.dropPickup(e.pos, this.player.weapon < 3 ? 'laser' : (this.player.shield < 70 ? 'shield' : 'bomb'));
      else if (e.kind === 'dart' && r < 0.15) this.dropPickup(e.pos, pick(['shield', 'bomb', 'laser']));
      else if (e.kind === 'shard' && r < 0.035) this.dropPickup(e.pos, pick(['shield', 'shield', 'bomb', 'laser']));
    } else if (by !== 'player' && WINGMEN.includes(by)) {
      this.chat.wkills++;
      if (this.chat.wkills % 7 === 3) this.chatter('wkill_' + by, 'wkill', 18);
    }
  }

  explosion(p, color, size = 1) {
    this.particles.burst(p, color, 26 * size, 16 * size, 2.2 * size, 0.7);
    this.particles.burst(p, 0xffe0a0, 14 * size, 9 * size, 3 * size, 0.45);
    this.particles.burst(p, 0xffffff, 6 * size, 22 * size, 1.4, 0.3);
    this.blasts.spawn(p, color, size, this.camera);
    sfx.explode(Math.min(2, size));
    if (size > 1.5) this.shake = Math.max(this.shake, 0.5 * size);
  }

  // ---------------------------------------------------------------- tirs
  updateBullets(dt) {
    const P = this.player;
    for (const b of this.pb) {
      if (!b.on) continue;
      b.prev.copy(b.m.position);
      b.m.position.addScaledVector(b.vel, dt);
      b.life -= dt;
      if (b.life <= 0 || b.m.position.z < -260) { b.on = false; b.m.visible = false; continue; }
      const a = b.prev, c = b.m.position;
      let hit = false;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (b.owner !== 'player' && e.ai === 'tail') continue;
        if (segHit(a, c, e.pos, e.r + 0.3)) {
          e.hp -= b.dmg; e.hitT = 0.08; hit = true;
          this.particles.burst(c, b.owner === 'player' ? 0x8ff4ff : WING_COLORS[b.owner], 5, 10, 1, 0.2);
          if (b.owner === 'player') this.stats.hits++;
          if (e.hp <= 0) this.killEnemy(e, true, b.owner); else sfx.hit();
          break;
        }
      }
      if (!hit && this.boss?.entered) {
        for (const p of this.boss.parts) {
          if (!p.alive) continue;
          if (segHit(a, c, p.wp, p.r)) {
            hit = true;
            if (p.core && !this.boss.exposed) { this.particles.burst(c, 0xff80e0, 4, 12, 1, 0.2); break; }
            if (b.owner === 'player') this.stats.hits++;
            this.hitPart(p, b.owner === 'player' ? 1 : 0.35);
            this.particles.burst(c, 0xffffff, 4, 10, 1, 0.2);
            break;
          }
        }
      }
      if (hit) { b.on = false; b.m.visible = false; }
    }
    for (const b of this.eb) {
      if (!b.on) continue;
      b.prev.copy(b.m.position);
      b.m.position.addScaledVector(b.vel, dt);
      b.life -= dt;
      const p = b.m.position;
      if (b.life <= 0 || p.z > 20 || Math.abs(p.x - this.camX) > 90 || Math.abs(p.y) > 60) { b.on = false; b.m.visible = false; continue; }
      if (b.cosmetic) continue;
      if (P.alive && segHit(b.prev, p, P.pos, P.roll > 0 ? 1.6 : 0.95)) {
        if (P.roll > 0) { this.particles.burst(p, 0x8ff4ff, 8, 14, 1, 0.25); sfx.hit(); }
        else this.hurtPlayer(7, 'bullet');
        b.on = false; b.m.visible = false; continue;
      }
      for (const c of this.cargos) {
        if (c.alive && segHit(b.prev, p, c.m.position, 4.2)) {
          this.hitCargo(c, 4); b.on = false; b.m.visible = false; break;
        }
      }
    }
  }

  // ---------------------------------------------------------------- ramassables
  dropPickup(pos, kind) {
    const colors = { shield: 0x38e8ff, laser: 0xff9a3c, bomb: 0xffe060 };
    const m = M.glowSprite(colors[kind], 3.4);
    // une seule texture d'icône par type (sinon une texture GPU fuit à chaque bonus)
    const key = 'icon_' + kind;
    if (!this.cache[key]) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText({ shield: 'S', laser: 'L', bomb: 'B' }[kind], 32, 34);
      this.cache[key] = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false, transparent: true });
    }
    const icon = new THREE.Sprite(this.cache[key]);
    icon.scale.setScalar(0.6); m.add(icon);
    m.position.copy(pos); this.scene.add(m);
    this.pickups.push({ m, kind, t: 0 });
  }

  updatePickups(dt) {
    const P = this.player;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i];
      k.t += dt;
      const p = k.m.position;
      p.z += W * 0.55 * dt;
      const d = p.distanceTo(P.pos);
      if (d < 9 && P.alive) p.lerp(P.pos, Math.min(1, dt * 6));
      k.m.scale.setScalar(3.2 + Math.sin(k.t * 8) * 0.5);
      if (d < 2.4 && P.alive) {
        if (k.kind === 'shield') { P.shield = Math.min(100, P.shield + 35); this.chatter('pick_shield', 'pick_shield', 40); }
        if (k.kind === 'laser') { P.weapon = Math.min(3, P.weapon + 1); this.chatter('pick_laser', 'pick_laser', 40); this.hooks.warn(P.weapon === 2 ? 'Lasers jumelés' : 'Lasers en éventail'); }
        if (k.kind === 'bomb') { P.bombs = Math.min(5, P.bombs + 1); this.chatter('pick_bomb', 'pick_bomb', 40); }
        sfx.pickup();
        this.particles.burst(p, 0xffffff, 16, 10, 1.2, 0.35);
        this.scene.remove(k.m); this.pickups.splice(i, 1);
      } else if (p.z > 15) { this.scene.remove(k.m); this.pickups.splice(i, 1); }
    }
  }

  // ---------------------------------------------------------------- ailiers
  startDanger(who) {
    const w = this.wing.find(w => w.id === who && !w.out);
    if (!w || w.danger || !this.player.alive) return;
    const e = this.addEnemy('dart', tmpV.copy(w.pos).add(tmpV2.set(rand(-4, 4), 3, 18)), 'tail', { wing: w, hp: 5, score: 500, dangerOf: w });
    w.danger = { e, t: w.sortie ? 15 : 11 };
    this.stats.dangers++;
    this.hooks.radio('danger_' + who, 3);
    sfx.alarm();
  }

  dangerEnd(e, saved) {
    const w = e.dangerOf; if (!w || !w.danger) return;
    w.danger = null; e.dangerOf = null;
    if (saved) { this.stats.saved++; this.stats.score += 1500; this.hooks.radio('saved_' + w.id, 3); this.hooks.warn('Ailier sauvé +1500'); }
  }

  updateWingmen(dt) {
    const P = this.player;
    const targets = this.enemies.filter(e => e.alive && e.ai !== 'tail' && e.ai !== 'skirm' && e.pos.z < -18 && e.pos.z > -170);
    // les ailiers partent régulièrement combattre leur propre groupe d'ennemis
    this.sortieT -= dt;
    if (this.sortieT <= 0 && !this.boss && !this.bossDone && P.alive) {
      this.sortieT = rand(14, 22);
      const free = this.wing.filter(w => !w.out && !w.danger && !w.sortie);
      if (free.length && this.wing.filter(w => w.sortie).length < 2) this.startSortie(pick(free));
    }
    for (const w of this.wing) {
      if (w.out) {
        if (w.mesh.visible) {
          w.pos.y += dt * 10; w.pos.z += dt * 30; w.mesh.position.copy(w.pos); w.mesh.rotation.z += dt * 3;
          if (Math.random() < 0.7) this.particles.emit(w.pos.x, w.pos.y, w.pos.z, rand(-1, 1), rand(-1, 1), 0, this.col(0x666666), 2.5, 0.8);
          if (w.pos.z > 20) w.mesh.visible = false;
        }
        continue;
      }
      const s = WING_SLOTS[w.id], t = this.t + w.ph;
      const danger = !!w.danger;
      const amp = danger ? 5 : 2;
      tmpV.set(this.camX + (P.pos.x - this.camX) * 0.45 + s[0] + Math.sin(t * (danger ? 1.6 : 0.7)) * amp, P.pos.y * 0.4 + s[1] + Math.sin(t * (danger ? 2.1 : 0.9)) * amp * 0.6, s[2] + Math.sin(t * 0.5) * 2);
      if (this.boss?.entered) tmpV.z -= 6;
      const so = w.sortie;
      if (so) {
        so.t += dt;
        const mine = this.enemies.filter(e => e.alive && e.skirm === w);
        if (so.phase === 'fight') {
          // vol en cercle autour du combat
          tmpV.set(so.a.x + Math.cos(t * 0.9) * 12, so.a.y + Math.sin(t * 1.3) * 5, so.a.z + Math.sin(t * 0.9) * 9);
          if (!mine.length || so.t > 20 || this.boss) {
            so.phase = 'back';
            for (const e of mine) { e.ai = 'fly'; e.base.copy(e.pos); e.vz = W; e.wx = e.wy = 0; }
            if (!mine.length) this.chatter('back_' + w.id, 'back', 8);
          } else {
            w.fcd = (w.fcd ?? 0) - dt;
            if (w.fcd <= 0) {
              w.fcd = rand(0.3, 0.6);
              const e = pick(mine);
              const d = tmpV2.subVectors(e.pos, w.pos).normalize();
              d.x += rand(-0.05, 0.05); d.y += rand(-0.05, 0.05); d.normalize();
              this.spawnPB(tmpV3.copy(w.pos), d, w.id, 1);
            }
          }
        } else if (w.pos.distanceTo(tmpV) < 4) w.sortie = null;
      }
      const ox = w.pos.x;
      w.pos.lerp(tmpV, Math.min(1, dt * (so ? 1.1 : 1.8)));
      const vx = (w.pos.x - ox) / Math.max(dt, 1e-3);
      w.mesh.position.copy(w.pos);
      w.mesh.rotation.set(0, so ? Math.atan2(-(tmpV.x - w.pos.x), -(tmpV.z - w.pos.z)) * 0.6 : 0, -vx * 0.06);
      if (danger) {
        w.danger.t -= dt;
        if (w.danger.t <= 0) {
          const e = w.danger.e; w.danger = null; e.dangerOf = null;
          e.ai = 'pass'; e.phase = 2; e.base.copy(e.pos);
          this.wingHit(w, 45);
        }
      }
      // tir
      w.cd -= dt;
      if (w.cd <= 0 && targets.length && P.alive && !so) {
        w.cd = rand(0.45, 1.0);
        const e = pick(targets);
        if (e.pos.z < w.pos.z - 6) {
          const d = tmpV2.subVectors(e.pos, w.pos).normalize();
          d.x += rand(-0.03, 0.03); d.y += rand(-0.03, 0.03); d.normalize();
          this.spawnPB(tmpV3.copy(w.pos).add(tmpV.set(0, 0, -2)), d, w.id, 1);
          sfx.wingLaser();
        }
      }
    }
    this.flicker(this.wing.filter(w => !w.out).map(w => w.mesh));
  }

  startSortie(w) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const a = new THREE.Vector3(this.camX + side * rand(28, 48), rand(-3, 8), rand(-115, -70));
    w.sortie = { a, t: 0, phase: 'fight' };
    for (let i = 0; i < 4; i++) {
      this.addEnemy('shard', tmpV.copy(a), 'skirm', { anchor: a, rr: rand(5, 9), ang: rand(0, 6.28), w: rand(0.7, 1.3), fire: 0, hp: 2, score: 150, skirm: w });
    }
    this.hooks.radio('sortie_' + w.id, 2);
  }

  wingHit(w, n) {
    w.hp -= n;
    this.particles.burst(w.pos, 0xffb060, 30, 14, 2, 0.6);
    sfx.explode(1);
    if (w.hp <= 0) {
      w.out = true; w.danger = null; w.sortie = null;
      this.hooks.radio('out_' + w.id, 3);
    } else this.hooks.radio('hit_' + w.id, 3);
  }

  // ---------------------------------------------------------------- convoi
  updateCargos(dt) {
    for (const c of this.cargos) {
      if (!c.alive) continue;
      this.convoyX += (this.camX - this.convoyX) * Math.min(1, dt * 0.9);
      c.m.position.set(this.convoyX + c.base.x + Math.sin(this.t * 0.4 + c.ph) * 0.8, c.base.y + Math.sin(this.t * 0.7 + c.ph) * 0.4, c.base.z);
      c.m.rotation.z = Math.sin(this.t * 0.4 + c.ph) * 0.03;
      c.m.userData.beacon.material.opacity = (Math.sin(this.t * 4 + c.ph) > 0) ? 1 : 0.2;
      if (c.hitT > 0) c.hitT -= dt;
    }
  }

  hitCargo(c, n) {
    c.hp -= n; c.hitT = 0.3;
    this.particles.burst(c.m.position, 0xffb060, 6, 8, 1.5, 0.3);
    if (this.t > (this.chat.cargoT || 0)) { this.chat.cargoT = this.t + 18; this.hooks.radio('cargo_hit', 2); }
    if (c.hp <= 0) {
      c.alive = false;
      this.explosion(c.m.position, 0xffa040, 3);
      sfx.big();
      this.scene.remove(c.m);
      if (this.cargos.some(k => k.alive)) this.hooks.radio('cargo_lost', 3);
      else { this.hooks.warn('Convoi détruit'); this.finish(false); this.result.reason = 'convoy'; }
    }
  }

  // ---------------------------------------------------------------- boss
  spawnBoss(kind) {
    const make = { sentinelle: M.makeSentinelle, croiseur: M.makeCroiseur, reine: M.makeReine }[kind];
    const b = make();
    b.kind = kind;
    b.group.position.set(this.camX, 3, -330); b.cx = this.camX;
    this.scene.add(b.group);
    b.parts.forEach(p => { p.alive = true; p.max = p.hp; p.wp = new THREE.Vector3(); });
    b.maxHp = b.parts.reduce((s, p) => s + p.hp, 0);
    b.entered = false; b.t = 0; b.atk = 3; b.exposed = false; b.phase = 1; b.queue = [];
    b.baseZ = kind === 'reine' ? -82 : kind === 'croiseur' ? -66 : -58;
    this.boss = b;
    this.reachedBoss = true;
    playMusic('boss');
    this.ui.bossName.textContent = b.name;
    this.ui.bossBar.classList.add('show');
    this.hooks.warn('Alerte : ' + b.name);
    sfx.alarm();
  }

  updateBoss(dt) {
    const b = this.boss; if (!b || b.dead) { if (b?.dying) this.updateBossDeath(dt); return; }
    b.t += dt;
    const g = b.group;
    if (!b.entered) {
      g.position.z += (b.baseZ - g.position.z) * Math.min(1, dt * 1.2);
      if (g.position.z > b.baseZ - 3) b.entered = true;
    } else {
      b.cx += (this.camX - b.cx) * Math.min(1, dt * 0.7); // le boss reste face à l'escadrille
      g.position.x = b.cx + Math.sin(b.t * 0.35) * (b.kind === 'croiseur' ? 4 : 7);
      g.position.y = 3 + Math.sin(b.t * 0.55) * 2.5;
      g.position.z = b.baseZ + Math.sin(b.t * 0.3) * 6;
    }
    if (b.ring) b.ring.rotation.z += dt * 0.4;
    if (b.kind === 'reine') g.rotation.z += dt * 0.08 * b.phase;
    if (b.kind === 'sentinelle') g.rotation.z += dt * 0.2;
    g.updateMatrixWorld(true);
    for (const p of b.parts) {
      if (!p.alive) continue;
      p.mesh.getWorldPosition(p.wp);
      if (!p.core) p.mesh.rotation.y += dt * 1.5;
      if (p.hitT > 0) { p.hitT -= dt; p.mesh.scale.setScalar(1 + p.hitT * 2); }
    }
    const core = b.parts[0];
    core.mesh.rotation.y += dt * 0.5; core.mesh.rotation.x += dt * 0.3;
    if (core.shield) core.shield.visible = !b.exposed;
    // phase
    const others = b.parts.filter(p => !p.core && p.alive).length;
    if (!b.exposed && others === 0) {
      b.exposed = true; b.phase = 2;
      this.hooks.radio({ sentinelle: 'm1_core', croiseur: 'm2_core', reine: 'm3_core' }[b.kind], 3);
      this.hooks.warn('Cœur exposé !');
    }
    if (b.kind === 'reine' && b.exposed && b.phase === 2 && core.hp < core.max * 0.5) { b.phase = 3; this.hooks.radio('m3_reine2', 3); }

    // attaques
    if (b.entered && this.player.alive) {
      b.atk -= dt;
      if (b.atk <= 0) {
        const list = {
          sentinelle: ['aimed', 'ring', 'aimed', 'spawn', 'spread'],
          croiseur: ['spread', 'laser', 'aimedCargo', 'darts', 'ring', 'laser'],
          reine: ['ring', 'laser', 'spread', 'spawn', 'aimed', 'laser', 'ring2'],
        }[b.kind];
        const a = pick(list);
        this.bossAttack(b, a);
        const base = { sentinelle: 2.3, croiseur: 2.1, reine: 1.8 }[b.kind];
        b.atk = base / (b.phase === 1 ? 1 : b.phase === 2 ? 1.3 : 1.65) + rand(0, 0.6);
      }
      for (let i = b.queue.length - 1; i >= 0; i--) {
        const q = b.queue[i]; q.t -= dt;
        if (q.t <= 0) { q.fn(); b.queue.splice(i, 1); }
      }
    }
    this.updateLasers(dt);
    // barre de vie
    const hp = b.parts.reduce((s, p) => s + Math.max(0, p.hp), 0);
    this.ui.bossFill.style.width = (100 * hp / b.maxHp).toFixed(1) + '%';
  }

  bossAttack(b, a) {
    const core = b.parts[0];
    const src = () => { const alive = b.parts.filter(p => p.alive && !p.core); return alive.length && Math.random() < 0.7 ? pick(alive).wp : core.wp; };
    const P = this.player;
    const sp = 40 + this.mission.id * 4;
    switch (a) {
      case 'aimed':
        for (let i = 0; i < 5; i++) b.queue.push({ t: i * 0.13, fn: () => { const s = src(); this.spawnEB(s, tmpV.subVectors(P.pos, s).normalize(), sp + 6); sfx.enemyShot(); } });
        break;
      case 'aimedCargo': {
        const alive = this.cargos.filter(c => c.alive);
        const tg = alive.length ? pick(alive).m.position : P.pos;
        for (let i = 0; i < 6; i++) b.queue.push({ t: i * 0.15, fn: () => { const s = src(); this.spawnEB(s, tmpV.subVectors(tg, s).normalize(), sp); sfx.enemyShot(); } });
        break;
      }
      case 'spread': {
        const s = src().clone();
        const d = tmpV2.subVectors(P.pos, s).normalize();
        for (let i = -3; i <= 3; i++) { const v = d.clone(); v.x += i * 0.07; v.normalize(); this.spawnEB(s, v, sp); }
        sfx.enemyShot();
        break;
      }
      case 'ring': case 'ring2': {
        // spirale de tirs centrée sur la position actuelle du joueur
        const rings = a === 'ring2' ? 2 : 1;
        for (let r = 0; r < rings; r++) b.queue.push({
          t: r * 0.5, fn: () => {
            const s = core.wp, n = 20, dz = -s.z + P.pos.z;
            const cx = P.pos.x, cy = P.pos.y, rot = Math.random() * 6.28;
            for (let i = 0; i < n; i++) {
              const an = rot + i * 0.9 + r * 0.45, rad = 2 + (i / n) * 9;
              const v = tmpV.set(cx + Math.cos(an) * rad - s.x, cy + Math.sin(an) * rad * 0.75 - s.y, dz).normalize();
              this.spawnEB(s, v, sp * 0.9);
            }
            sfx.enemyShot();
          },
        });
        break;
      }
      case 'spawn':
        for (let i = 0; i < 4; i++) {
          const e = this.addEnemy('shard', core.wp, 'fly', { wx: rand(2, 4), wfx: 1.8, wy: rand(1, 3), wfy: 2, vz: W * 0.8 });
          e.base.x += rand(-8, 8); e.base.y += rand(-5, 5);
        }
        break;
      case 'darts':
        this.spawnWave({ pattern: 'darts', n: 2 });
        break;
      case 'laser': {
        const l = this.lasers.find(l => !l.on); if (!l) break;
        l.on = true; l.t = 0; l.dir = Math.random() < 0.55 ? 'h' : 'v';
        l.v = l.dir === 'h' ? P.pos.y : P.pos.x;
        l.m.visible = true;
        sfx.charge();
        if (!this.chat.laserTold && this.mission.id === 2) { this.chat.laserTold = true; this.hooks.radio('m2_laser', 3); }
        break;
      }
    }
  }

  updateLasers(dt) {
    const P = this.player;
    for (const l of this.lasers) {
      if (!l.on) continue;
      l.t += dt;
      const m = l.m;
      const tele = l.t < 1.25, active = l.t >= 1.25 && l.t < 2.6;
      const thick = tele ? 0.12 : 1.6 + Math.sin(l.t * 60) * 0.25;
      const z0 = this.boss ? this.boss.group.position.z : -90;
      const len = -z0 + 3; // s'arrête juste derrière le joueur : sinon le rayon traverse la caméra et masque l'écran
      if (l.dir === 'h') { m.scale.set(90, thick, len); m.position.set(this.camX, l.v, z0 + len / 2); }
      else { m.scale.set(thick, 60, len); m.position.set(l.v, 0, z0 + len / 2); }
      m.material.color.set(tele ? 0xff3060 : 0xffa0d0);
      m.material.opacity = tele ? 0.45 + Math.sin(l.t * 30) * 0.3 : 0.85;
      if (l.t >= 1.25 && !l.fired) { l.fired = true; sfx.beam(); this.shake = Math.max(this.shake, 0.4); }
      if (active && P.alive) {
        const d = l.dir === 'h' ? Math.abs(P.pos.y - l.v) : Math.abs(P.pos.x - l.v);
        if (d < 1.4) this.hurtPlayer(22, 'laser');
        for (const c of this.cargos) if (c.alive && l.dir === 'v' && Math.abs(c.m.position.x - l.v) < 2.5 && Math.random() < dt * 2) this.hitCargo(c, 6);
      }
      if (l.t >= 2.6) { l.on = false; l.fired = false; m.visible = false; }
    }
  }

  hitPart(p, n) {
    if (!p.alive) return;
    const b = this.boss;
    if (p.core && !b.exposed) return;
    p.hp -= n; p.hitT = 0.06;
    if (p.hp <= 0) {
      p.alive = false;
      this.explosion(p.wp, 0xff6ae8, p.core ? 3 : 2);
      this.stats.score += p.core ? 0 : 2500;
      if (!p.core) { p.mesh.visible = false; sfx.big(); this.dropPickup(p.wp, this.player.shield < 60 ? 'shield' : 'bomb'); }
      else this.killBoss();
    } else if (Math.random() < 0.3) sfx.hit();
  }

  killBoss() {
    const b = this.boss;
    b.dead = true; b.dying = 2.8;
    this.stats.score += { sentinelle: 15000, croiseur: 20000, reine: 30000 }[b.kind];
    this.lasers.forEach(l => { l.on = false; l.m.visible = false; });
    for (const e of this.enemies) if (e.alive && e.kind !== 'rock') this.killEnemy(e, false);
    for (const bl of this.eb) { bl.on = false; bl.m.visible = false; }
    this.ui.bossBar.classList.remove('show');
    this.player.inv = 99;
  }

  updateBossDeath(dt) {
    const b = this.boss;
    b.dying -= dt;
    b.group.rotation.z += dt * 0.6;
    b.group.position.y -= dt * 2;
    if (Math.random() < dt * 14) {
      const p = b.parts[0].wp.clone().add(tmpV.set(rand(-14, 14), rand(-10, 10), rand(-4, 4)));
      this.explosion(p, pick([0xff6ae8, 0xffffff, 0xffb060]), rand(1, 2.2));
    }
    if (b.dying <= 0) {
      this.explosion(b.parts[0].wp, 0xffffff, 5);
      this.particles.burst(b.parts[0].wp, 0xff6ae8, 300, 60, 5, 1.6);
      sfx.big(); this.shake = 2;
      this.ui.flash.classList.remove('go'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('go');
      this.scene.remove(b.group);
      this.boss = null;
      this.bossDone = true; this.outroT = 0;
    }
  }

  // ---------------------------------------------------------------- caméra & HUD
  updateCamera(dt) {
    const P = this.player.pos, c = this.camera;
    if (this.view === 'cockpit') return this.cockpitCamera(dt);
    const cx = this.camX, tx = cx + (P.x - cx) * 0.55, ty = P.y * 0.5 + 2.6;
    c.position.x += (tx - c.position.x) * Math.min(1, dt * 5);
    c.position.y += (ty - c.position.y) * Math.min(1, dt * 5);
    c.position.z = 13.5;
    this.shake = Math.max(0, this.shake - dt * 2.2);
    const sh = this.shake * this.shake * 0.8;
    this.camLean += (this.camV - this.camLean) * Math.min(1, dt * 3);
    c.lookAt(cx + (P.x - cx) * 0.75 + this.camLean * 0.9 + rand(-sh, sh), P.y * 0.62 + 0.8 + rand(-sh, sh), -40);
    c.rotateZ(-this.camLean * 0.008);
  }

  cockpitCamera(dt) {
    const Pl = this.player, P = Pl.pos, c = this.camera;
    this.shake = Math.max(0, this.shake - dt * 2.2);
    const sh = this.shake * this.shake * 0.35;
    this.camLean += (this.camV - this.camLean) * Math.min(1, dt * 3);
    c.position.set(P.x + rand(-sh, sh), P.y + 0.35 + rand(-sh, sh), 0.2);
    c.lookAt(P.x + Pl.vel.x * 0.25 + this.camLean * 0.8, P.y + 0.35 + Pl.vel.y * 0.2, -40);
    const rollA = Pl.roll > 0 ? (1 - Pl.roll / 0.55) * Math.PI * 2 * Pl.rollDir : 0;
    c.rotateZ(-Pl.vel.x * 0.012 - this.camLean * 0.01 + rollA);
  }

  setView(v) {
    this.view = v;
    this.ui.root.classList.toggle('cockpit', v === 'cockpit');
    if (this.state === 'play') this.ship.visible = v !== 'cockpit';
  }

  project(v) {
    tmpV.copy(v).project(this.camera);
    return { x: (tmpV.x * 0.5 + 0.5) * this.w, y: (-tmpV.y * 0.5 + 0.5) * this.h, behind: tmpV.z > 1 };
  }

  setText(key, el, v) { if (this.lastHud[key] !== v) { this.lastHud[key] = v; el.textContent = v; } }

  updateHud(dt) {
    const u = this.ui, P = this.player, s = this.stats;
    this.setText('score', u.score, s.score.toLocaleString('fr-FR'));
    const mult = Math.min(8, 1 + Math.floor(this.combo / 6));
    this.setText('combo', u.combo, this.combo >= 6 ? `×${mult}  ·  ${this.combo} combo` : '');
    const sh = Math.max(0, Math.round(P.shield));
    if (this.lastHud.sh !== sh) { this.lastHud.sh = sh; u.shieldFill.style.width = sh + '%'; u.shield.classList.toggle('low', sh < 30); }
    this.setText('bombs', u.bombs, '●'.repeat(P.bombs) + '○'.repeat(Math.max(0, 3 - P.bombs)));
    this.setText('weapon', u.weapon, ['', 'Laser', 'Laser ×2', 'Laser ×4'][P.weapon]);
    // ailiers
    this.wing.forEach((w, i) => {
      const k = `w${i}`, v = w.out ? -1 : Math.round(w.hp) + (w.danger ? 1000 : 0);
      if (this.lastHud[k] !== v) {
        this.lastHud[k] = v;
        const el = u.wings[i];
        el.classList.toggle('out', w.out); el.classList.toggle('danger', !!w.danger);
        el.querySelector('i').style.width = (w.out ? 0 : w.hp) + '%';
      }
    });
    // convoi
    if (this.cargos.length) {
      this.cargos.forEach((c, i) => {
        const v = Math.max(0, Math.round(c.hp));
        if (this.lastHud['c' + i] !== v) { this.lastHud['c' + i] = v; u.cargos[i].style.width = v + '%'; u.cargos[i].parentNode.classList.toggle('dead', !c.alive); }
      });
    }
    // progression
    const prog = this.boss ? 1 : Math.min(1, this.t / this.mission.bossTime);
    if (Math.abs((this.lastHud.prog || 0) - prog) > 0.004) { this.lastHud.prog = prog; u.progFill.style.width = (prog * 100).toFixed(1) + '%'; }
    // réticule
    const aimFrom = P.pos;
    this.aimDir(aimFrom);
    const rp = this.project(tmpV3.multiplyScalar(45).add(aimFrom));
    u.reticle.style.transform = `translate(${rp.x}px, ${rp.y}px)`;
    u.reticle.classList.toggle('lock', this.locked);
    u.reticle.style.display = P.alive ? '' : 'none';
    // dégâts
    if (this.dmgFlash > 0) { this.dmgFlash = Math.max(0, this.dmgFlash - dt * 2.5); }
    u.damage.style.opacity = Math.max(this.dmgFlash * 0.8, P.shield < 25 && P.alive ? 0.25 + Math.sin(this.t * 6) * 0.15 : 0);
    // marqueurs de danger
    let html = '';
    for (const w of this.wing) {
      if (!w.danger) continue;
      const p = this.project(w.danger.e.pos);
      const x = clamp(p.x, 30, this.w - 30), y = clamp(p.y, 90, this.h - 60);
      html += `<div class="mk" style="transform:translate(${x}px,${y}px)"><b></b><span>${w.id === 'roc' ? 'Roc' : w.id === 'etincelle' ? 'Étincelle' : 'Boulon'} · ${Math.ceil(w.danger.t)} s</span></div>`;
    }
    if (html !== this.lastHud.mk) { this.lastHud.mk = html; u.markers.innerHTML = html; }
    // flèches vers les ennemis hors écran (à poursuivre en virant)
    let nl = 0, nr = 0;
    for (const e of this.enemies) {
      if (!e.alive || e.kind === 'rock' || e.pos.z > -6) continue;
      const p = this.project(e.pos);
      if (p.x < 0) nl++; else if (p.x > this.w) nr++;
    }
    const off = nl + '|' + nr;
    if (off !== this.lastHud.off) {
      this.lastHud.off = off;
      u.offL.textContent = nl ? `◀ ${nl}` : ''; u.offL.classList.toggle('show', nl > 0);
      u.offR.textContent = nr ? `${nr} ▶` : ''; u.offR.classList.toggle('show', nr > 0);
    }
  }

  // ---------------------------------------------------------------- radio
  chatter(id, type, cooldown = 15, force = false) {
    const now = this.t;
    if (!force && this.chat.cd > 0) return;
    if ((this.chat.last[type] || -1e9) + cooldown > now) return;
    this.chat.last[type] = now; this.chat.cd = 6;
    this.hooks.radio(id, 1);
  }
}
