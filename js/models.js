// Modèles 3D low poly générés en code.
import * as THREE from 'three';

const std = (color, emissive = 0x000000, ei = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: ei, flatShading: true, roughness: 0.55, metalness: 0.25, ...extra });
const glowMat = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

// Texture de halo partagée (dégradé radial)
let glowTex = null;
export function getGlowTex() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.8)');
  gr.addColorStop(0.6, 'rgba(255,255,255,0.18)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
export function glowSprite(color, scale = 1, opacity = 1) {
  const m = new THREE.SpriteMaterial({ map: getGlowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity });
  const s = new THREE.Sprite(m); s.scale.setScalar(scale);
  return s;
}

function tri(points, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

// ---------- Chasseur classe « Lance » ----------
export function makeLance(accent = 0x38e8ff) {
  const g = new THREE.Group();
  const hull = std(0xe9e4d6, 0x000000, 0);
  const dark = std(0x2a3346);
  const trim = glowMat(0x38e8ff);
  const acc = glowMat(accent);

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3.4, 6), hull);
  body.rotation.x = -Math.PI / 2; body.position.z = -0.4; g.add(body);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 1.0, 6), hull);
  back.rotation.x = Math.PI / 2; back.position.z = 1.6; g.add(back);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    std(0x0b3a5a, 0x1a8fd0, 0.6, { metalness: 0.8, roughness: 0.2 }));
  cockpit.scale.set(1, 0.8, 2.0); cockpit.position.set(0, 0.28, -0.1); g.add(cockpit);

  const wingMat = new THREE.MeshStandardMaterial({ color: 0xdcd6c6, flatShading: true, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.2 });
  for (const s of [-1, 1]) {
    g.add(tri([[0.35 * s, 0, -0.6], [2.5 * s, -0.25, 1.3], [0.4 * s, 0, 1.6]], wingMat));
    g.add(tri([[0.35 * s, 0.02, -0.6], [2.5 * s, -0.23, 1.3], [1.3 * s, 0.25, 0.6]], wingMat));
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.3), trim);
    tip.position.set(2.45 * s, -0.25, 0.9); g.add(tip);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.16), acc);
    stripe.position.set(1.3 * s, 0.02, 0.9); stripe.rotation.y = -0.45 * s; stripe.rotation.z = -0.1 * s; g.add(stripe);
    const fin = tri([[0.35 * s, 0.2, 0.8], [0.6 * s, 1.1, 1.8], [0.4 * s, 0.2, 1.9]], wingMat);
    g.add(fin);
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.8, 6), dark);
    eng.rotation.x = Math.PI / 2; eng.position.set(0.42 * s, -0.08, 1.9); g.add(eng);
    const flame = glowSprite(0xff8a2a, 1.3); flame.position.set(0.42 * s, -0.08, 2.4); g.add(flame);
    g.userData.flames = (g.userData.flames || []).concat(flame);
  }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.2), trim);
  nose.position.set(0, 0.3, -1.2); g.add(nose);
  g.userData.paint = (h, t) => { hull.color.set(h); wingMat.color.set(h).multiplyScalar(0.92); trim.color.set(t); acc.color.set(t); };
  return g;
}

// ---------- Ennemis de la Nuée ----------
const crystal = (c = 0xd02aa8, e = 0xff2fd0, ei = 0.55) =>
  std(c, e, ei, { metalness: 0.4, roughness: 0.25 });

export function makeShard() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.0, 0), crystal());
  core.scale.set(0.75, 0.75, 1.7); g.add(core);
  const blade = crystal(0x6a1a8a, 0x9a2aff, 0.4);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.TetrahedronGeometry(0.7, 0), blade);
    const a = (i / 3) * Math.PI * 2;
    b.position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.3); b.scale.set(0.6, 0.6, 1.4);
    g.add(b);
  }
  g.add(glowSprite(0xff3fd8, 2.6, 0.75));
  g.userData.spin = core;
  return g;
}

export function makeDart() {
  const g = new THREE.Group();
  const mat = crystal(0x8a1ac8, 0xb04aff, 0.6);
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), mat);
  body.scale.set(0.5, 0.35, 2.4); g.add(body);
  const wm = new THREE.MeshStandardMaterial({ color: 0x4a0a6a, emissive: 0xff2fd0, emissiveIntensity: 0.35, flatShading: true, side: THREE.DoubleSide });
  for (const s of [-1, 1]) g.add(tri([[0, 0, -1.2], [2.2 * s, 0, 1.6], [0.3 * s, 0, 1.2]], wm));
  const eye = glowSprite(0xff4040, 1.4); eye.position.z = -1.6; g.add(eye);
  g.add(glowSprite(0xc04aff, 3.2, 0.5));
  return g;
}

export function makePod() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 0), crystal(0x7a1060, 0xff2fa0, 0.5));
  g.add(core);
  const spikeM = crystal(0xd04ab8, 0xff6ae0, 0.5);
  const ico = new THREE.IcosahedronGeometry(1, 0).getAttribute('position');
  for (let i = 0; i < ico.count; i += 3) {
    const v = new THREE.Vector3().fromBufferAttribute(ico, i).normalize();
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.0, 4), spikeM);
    sp.position.copy(v.clone().multiplyScalar(2.6));
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    g.add(sp);
  }
  const glow = glowSprite(0xff3fb0, 8, 0.6); g.add(glow);
  g.userData.glow = glow; g.userData.spin = core;
  return g;
}

export function makeMine() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), std(0x3a0a20, 0xff2050, 0.4));
  g.add(core);
  const m = std(0x8a1a3a, 0xff3060, 0.3);
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const d of dirs) {
    const v = new THREE.Vector3(...d);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.2, 4), m);
    sp.position.copy(v.clone().multiplyScalar(1.1));
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); g.add(sp);
  }
  const blink = glowSprite(0xff2050, 3, 0.9); g.add(blink);
  g.userData.blink = blink;
  return g;
}

const rockMats = [std(0x6b5e55), std(0x55504c), std(0x7a6a5a)];
export function makeAsteroid(r = 3, seed = Math.random()) {
  const geo = new THREE.IcosahedronGeometry(r, 1);
  const p = geo.getAttribute('position');
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!map.has(key)) map.set(key, 0.75 + Math.random() * 0.45);
    const k = map.get(key);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.85, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, rockMats[Math.floor(seed * 3) % 3]);
}

// Colosse : gros bombardier blindé
export function makeColosse() {
  const g = new THREE.Group();
  const mat = crystal(0x4a1060, 0xa02aff, 0.4), hot = crystal(0xff50c0, 0xff60d0, 0.9);
  const body = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), mat); body.scale.set(1.3, 0.8, 1.6); g.add(body);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), mat); arm.scale.set(1, 1, 3.6); arm.position.set(3.4 * s, -0.3, 0.8); arm.rotation.y = -0.25 * s; g.add(arm);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), hot); tip.position.set(3 * s, -0.3, 3.4); g.add(tip);
  }
  const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), hot); eye.position.z = 3; g.add(eye);
  g.add(glowSprite(0xc04aff, 7, 0.5));
  return g;
}

// Tourelle cristalline, fixée sur un rocher
export function makeTurret() {
  const g = new THREE.Group();
  const rock = makeAsteroid(2.6); rock.position.z = -2; g.add(rock);
  const gun = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), crystal(0xe040a0, 0xff4fb0, 0.8)); gun.scale.set(0.8, 0.8, 2.6); gun.position.z = 1.4; g.add(gun);
  g.add(glowSprite(0xff4fd8, 4, 0.7));
  return g;
}

// Brouilleur / nœud de la ruche : grande structure à détruire
export function makeNode() {
  const g = new THREE.Group();
  const spire = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), crystal(0x7a1a9a, 0xb040ff, 0.6)); spire.scale.set(3, 11, 3); g.add(spire);
  const rings = new THREE.Group();
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(5.5 - Math.abs(i - 1) * 1.4, 0.35, 4, 16), crystal(0x3a0a3a, 0xff40d0, 0.8)); r.rotation.x = Math.PI / 2; r.position.y = (i - 1) * 4.5; rings.add(r); }
  g.add(rings);
  const glow = glowSprite(0xff3fd8, 20, 0.5); g.add(glow);
  g.userData.spin = rings; g.userData.glow = glow;
  return g;
}

// Drone d'entraînement (allié, orange)
export function makeDrone() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), std(0xff9a3c, 0xff7a1a, 0.5)));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2, 0.18, 4, 18), glowMat(0xffe0a0)); g.add(ring);
  g.add(glowSprite(0xffb050, 4.5, 0.5));
  return g;
}

export function makeRing(r = 9) {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.45, 6, 28), new THREE.MeshBasicMaterial({ color: 0x38e8ff, fog: false })); g.add(t);
  const gl = glowSprite(0x38e8ff, r * 3.2, 0.18); g.add(gl);
  return g;
}

// ---------- Alliés ----------
export function makeCargo() {
  const g = new THREE.Group();
  const hull = std(0x8a8f99); const dark = std(0x3a404c);
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 11), hull); g.add(body);
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.6, 2.2, 6), hull);
  nose.rotation.x = -Math.PI / 2; nose.position.z = -6.6; g.add(nose);
  const cols = [0xc8553a, 0x3a8ac8, 0xd8b03a, 0x4aa86a];
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.6, 2.2), std(cols[(i + (s > 0)) % 4]));
      c.position.set(2.3 * s, 0, -3.3 + i * 2.4); g.add(c);
    }
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.8), dark); bridge.position.set(0, 1.6, 4); g.add(bridge);
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 0.1), glowMat(0x9fe8ff)); win.position.set(0, 1.8, 3.05); g.add(win);
  for (const s of [-1, 1]) {
    const f = glowSprite(0x6ab0ff, 3.2); f.position.set(1 * s, 0, 6.2); g.add(f);
  }
  const beacon = glowSprite(0x40ff80, 1.4); beacon.position.set(0, 2.4, 4); g.add(beacon);
  g.userData.beacon = beacon;
  return g;
}

// ---------- Boss ----------
// Chaque boss renvoie { group, parts:[{mesh, hp, core}], ... }
function crystalPylon(h = 5, c = 0xe040c0, e = 0xff5ae8) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), crystal(c, e, 0.8));
  m.scale.set(1.1, h / 2, 1.1); g.add(m);
  const gl = glowSprite(0xff6ae8, h * 1.3, 0.65); g.add(gl);
  g.userData.glow = gl;
  return g;
}

export function makeSentinelle() {
  const group = new THREE.Group();
  const core = new THREE.Group();
  const cm = new THREE.Mesh(new THREE.OctahedronGeometry(4.2, 0), crystal(0x5a0a4a, 0xff2fb0, 0.6));
  core.add(cm);
  const eye = glowSprite(0xffffff, 6); core.add(eye);
  const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(6.2, 1),
    new THREE.MeshBasicMaterial({ color: 0xff40d0, wireframe: true, transparent: true, opacity: 0.35 }));
  core.add(shield);
  group.add(core);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(11, 0.5, 4, 24), crystal(0x3a0a3a, 0xa020ff, 0.5));
  group.add(ring);
  const parts = [{ mesh: core, hp: 70, r: 5, core: true, shield }];
  for (let i = 0; i < 3; i++) {
    const p = crystalPylon(6);
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    p.position.set(Math.cos(a) * 11, Math.sin(a) * 11, 0);
    group.add(p);
    parts.push({ mesh: p, hp: 26, r: 3 });
  }
  return { group, parts, ring, name: 'Sentinelle de la Nuée' };
}

export function makeCroiseur() {
  const group = new THREE.Group();
  const hullM = crystal(0x3a0a4a, 0x8a20c0, 0.35);
  const hull = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), hullM);
  hull.scale.set(26, 3.2, 7); group.add(hull);
  const fin = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), hullM);
  fin.scale.set(4, 8, 3); fin.position.y = 3; group.add(fin);
  const core = new THREE.Group();
  const cm = new THREE.Mesh(new THREE.IcosahedronGeometry(2.8, 0), crystal(0xff60e0, 0xff80f0, 0.9));
  core.add(cm); core.add(glowSprite(0xff9af0, 10));
  const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2, 1),
    new THREE.MeshBasicMaterial({ color: 0xff40d0, wireframe: true, transparent: true, opacity: 0.35 }));
  core.add(shield);
  core.position.set(0, 0, 3); group.add(core);
  const parts = [{ mesh: core, hp: 95, r: 4, core: true, shield }];
  [-18, -9, 9, 18].forEach((x) => {
    const t = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.9, 1.6, 6), std(0x2a0a3a, 0xa020ff, 0.4));
    t.add(b);
    const barrel = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), crystal());
    barrel.scale.set(0.6, 0.6, 2.4); barrel.position.set(0, 0.6, 1.6); t.add(barrel);
    t.add(glowSprite(0xff4fd8, 4.5, 0.8));
    t.position.set(x, 2.6 - Math.abs(x) * 0.06, 1.5);
    group.add(t);
    parts.push({ mesh: t, hp: 24, r: 2.6 });
  });
  return { group, parts, name: 'Croiseur-Lame' };
}

export function makeReine() {
  const group = new THREE.Group();
  const core = new THREE.Group();
  const cm = new THREE.Mesh(new THREE.IcosahedronGeometry(5.5, 0), crystal(0xff50e0, 0xff7af0, 0.9));
  core.add(cm);
  core.add(glowSprite(0xffffff, 9)); core.add(glowSprite(0xff3fd8, 22, 0.7));
  const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(8, 1),
    new THREE.MeshBasicMaterial({ color: 0xff40d0, wireframe: true, transparent: true, opacity: 0.35 }));
  core.add(shield);
  group.add(core);
  // couronne de pétales
  const petalM = crystal(0x4a0a5a, 0xb02aff, 0.45);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), petalM);
    p.scale.set(2.2, 13, 2.2);
    p.position.set(Math.cos(a) * 15, Math.sin(a) * 15, -6);
    p.rotation.z = a - Math.PI / 2;
    group.add(p);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(20, 0.7, 4, 32), crystal(0x2a0638, 0x8a2aff, 0.6));
  ring.position.z = -4; group.add(ring);
  const parts = [{ mesh: core, hp: 160, r: 6.5, core: true, shield }];
  for (let i = 0; i < 6; i++) {
    const p = crystalPylon(7, 0xff70f0, 0xff9af8);
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    p.position.set(Math.cos(a) * 12, Math.sin(a) * 12, 2);
    group.add(p);
    parts.push({ mesh: p, hp: 30, r: 3.2 });
  }
  return { group, parts, ring, name: 'Reine-Prisme' };
}

// Le Spectre : chasseur d'élite de la Nuée, duel en vol libre
export function makeSpectre() {
  const group = new THREE.Group();
  const hull = crystal(0x1a0a2a, 0x6a20ff, 0.4);
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), hull); body.scale.set(1.8, 1.2, 6.5); group.add(body);
  const wm = new THREE.MeshStandardMaterial({ color: 0x3a0a5a, emissive: 0xff2fd0, emissiveIntensity: 0.4, flatShading: true, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { group.add(tri([[0, 0.2, 3], [9 * s, 2.4, -5], [1 * s, 0, -4]], wm)); group.add(tri([[0, -0.2, 2], [7 * s, -3, -4.5], [1 * s, 0, -4]], wm)); }
  const core = new THREE.Group();
  core.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 0), crystal(0xff60e0, 0xff80f0, 1)));
  core.add(glowSprite(0xff9af0, 7));
  const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2, 1), new THREE.MeshBasicMaterial({ color: 0xff40d0, wireframe: true, transparent: true, opacity: 0.35 })); core.add(shield);
  core.position.set(0, 0.6, 0); group.add(core);
  const parts = [{ mesh: core, hp: 85, r: 3.4, core: true, shield }];
  for (const s of [-1, 1]) { const p = crystalPylon(3.6); p.position.set(5.5 * s, 1, -2.5); group.add(p); parts.push({ mesh: p, hp: 24, r: 2.8 }); }
  return { group, parts, name: 'Le Spectre' };
}

// ---------- Décor ----------
export function makeArch() {
  const g = new THREE.Group();
  const m = crystal(0x2a0638, 0x9a1aff, 0.35);
  const segs = 9;
  for (let i = 0; i < segs; i++) {
    const a = (i / (segs - 1)) * Math.PI * 1.3 - Math.PI * 0.15;
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), m);
    c.scale.set(1.6, 4 + Math.random() * 3, 1.6);
    c.position.set(Math.cos(a) * 26, Math.sin(a) * 18 - 2, 0);
    c.rotation.z = a + Math.PI / 2 + (Math.random() - 0.5) * 0.4;
    g.add(c);
  }
  const gl = glowSprite(0xff3fd8, 14, 0.25); gl.position.y = 12; g.add(gl);
  return g;
}

export function makeVigilant() {
  const g = new THREE.Group();
  const hull = std(0xbfc4cc); const dark = std(0x3a404c);
  const body = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 70), hull); g.add(body);
  const prow = new THREE.Mesh(new THREE.ConeGeometry(7, 22, 4), hull);
  prow.rotation.x = -Math.PI / 2; prow.rotation.y = Math.PI / 4; prow.scale.set(1, 1, 0.4); prow.position.z = -46; g.add(prow);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(4, 9, 10), dark); tower.position.set(4, 6, 12); g.add(tower);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 60), glowMat(0x1c3048)); deck.position.y = 2.7; g.add(deck);
  for (let i = 0; i < 8; i++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 2), glowMat(0x38e8ff)); l.position.set(0, 2.95, -28 + i * 8); g.add(l);
  }
  // détails de coque : hublots, nervures, hangars et réacteurs
  const win = glowMat(0xffe2a0), cy = glowMat(0x38e8ff), plate = std(0x8d949f);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 22; i++) if (i % 5 !== 4) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 1.1), win); w.position.set(7.02 * s, 1.2 - (i % 2) * 1.6, -32 + i * 3); g.add(w); }
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(1, 5.8, 1.6), i % 2 ? dark : plate); r.position.set(7 * s, 0, -30 + i * 12); g.add(r); }
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.4, 12), cy); bay.position.set(7.1 * s, -0.9, -6); g.add(bay);
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 20, 8), plate); pod.rotation.x = Math.PI / 2; pod.position.set(8.5 * s, -1.5, 26); g.add(pod);
  }
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(9, 0.5, 3.5), i % 2 ? dark : plate); b.position.set(0, -2.7, -28 + i * 9); g.add(b); }
  const tw = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 7), win); tw.position.set(4, 8.6, 11); g.add(tw);
  for (const s of [-1, 1]) { const e = glowSprite(0x6ab0ff, 12); e.position.set(4 * s, 0, 36); g.add(e); }
  return g;
}
