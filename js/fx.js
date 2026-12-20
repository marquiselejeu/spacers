// Effets : particules, explosions, ondes de choc, flashs.
import * as THREE from 'three';
import { getGlowTex } from './models.js';

const MAX = 2600;

export class Particles {
  constructor(scene) {
    this.pos = new Float32Array(MAX * 3);
    this.col = new Float32Array(MAX * 3);
    this.size = new Float32Array(MAX);
    this.alpha = new Float32Array(MAX);
    this.vel = new Float32Array(MAX * 3);
    this.life = new Float32Array(MAX);
    this.max = new Float32Array(MAX);
    this.s0 = new Float32Array(MAX);
    this.drag = new Float32Array(MAX);
    this.n = 0; this.cursor = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo = g;
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: getGlowTex() }, scale: { value: 400 } },
      vertexShader: `
        attribute float size; attribute float alpha; attribute vec3 color;
        varying vec3 vC; varying float vA; uniform float scale;
        void main(){ vC=color; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.);
          gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `
        uniform sampler2D map; varying vec3 vC; varying float vA;
        void main(){ vec4 t=texture2D(map, gl_PointCoord); gl_FragColor=vec4(vC*t.rgb, t.a*vA); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(g, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    for (let i = 0; i < MAX; i++) this.life[i] = 0;
  }
  setScale(h) { this.points.material.uniforms.scale.value = h * 0.6; }

  emit(x, y, z, vx, vy, vz, color, size, life, drag = 1.5) {
    const i = this.cursor; this.cursor = (this.cursor + 1) % MAX;
    const i3 = i * 3;
    this.pos[i3] = x; this.pos[i3 + 1] = y; this.pos[i3 + 2] = z;
    this.vel[i3] = vx; this.vel[i3 + 1] = vy; this.vel[i3 + 2] = vz;
    this.col[i3] = color.r; this.col[i3 + 1] = color.g; this.col[i3 + 2] = color.b;
    this.s0[i] = size; this.size[i] = size; this.life[i] = life; this.max[i] = life; this.drag[i] = drag;
    this.alpha[i] = 1;
  }

  burst(p, color, count, speed, size, life, scroll = 0) {
    const c = new THREE.Color(color);
    for (let k = 0; k < count; k++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u), sp = speed * (0.3 + Math.random() * 0.7);
      this.emit(p.x, p.y, p.z, Math.cos(th) * s * sp, Math.sin(th) * s * sp, u * sp + scroll,
        c, size * (0.6 + Math.random() * 0.8), life * (0.5 + Math.random() * 0.6));
    }
  }

  update(dt, scroll) {
    const { pos, vel, life, max, size, s0, alpha, drag } = this;
    for (let i = 0; i < MAX; i++) {
      if (life[i] <= 0) { if (alpha[i] !== 0) { alpha[i] = 0; size[i] = 0; } continue; }
      life[i] -= dt;
      const i3 = i * 3, k = Math.max(0, 1 - drag[i] * dt);
      vel[i3] *= k; vel[i3 + 1] *= k; vel[i3 + 2] *= k;
      pos[i3] += vel[i3] * dt; pos[i3 + 1] += vel[i3 + 1] * dt; pos[i3 + 2] += (vel[i3 + 2] + scroll) * dt;
      const f = Math.max(0, life[i] / max[i]);
      alpha[i] = f; size[i] = s0[i] * (0.4 + 0.6 * f);
    }
    const a = this.geo.attributes;
    a.position.needsUpdate = a.color.needsUpdate = a.size.needsUpdate = a.alpha.needsUpdate = true;
  }

  clear() { this.life.fill(0); }
}

// Anneaux d'onde de choc + flashs (pools de meshes)
export class Blasts {
  constructor(scene) {
    this.items = [];
    const ringGeo = new THREE.RingGeometry(0.85, 1, 40);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.visible = false; scene.add(m);
      const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      f.visible = false; scene.add(f);
      this.items.push({ ring: m, flash: f, t: 0, d: 0, size: 1 });
    }
    this.i = 0;
  }
  spawn(p, color, size = 1, camera) {
    const it = this.items[this.i]; this.i = (this.i + 1) % this.items.length;
    it.ring.position.copy(p); it.flash.position.copy(p);
    it.ring.material.color.set(color); it.flash.material.color.set(color);
    it.ring.visible = it.flash.visible = true;
    if (camera) it.ring.quaternion.copy(camera.quaternion);
    it.ring.rotateX((Math.random() - 0.5) * 0.8);
    it.t = 0; it.d = 0.45 + size * 0.15; it.size = size;
  }
  update(dt, scroll) {
    for (const it of this.items) {
      if (!it.ring.visible) continue;
      it.t += dt;
      const f = it.t / it.d;
      if (f >= 1) { it.ring.visible = it.flash.visible = false; continue; }
      it.ring.position.z += scroll * dt; it.flash.position.z += scroll * dt;
      const e = 1 - Math.pow(1 - f, 3);
      it.ring.scale.setScalar(0.5 + e * 6 * it.size);
      it.ring.material.opacity = (1 - f) * 0.9;
      it.flash.scale.setScalar((1 - f) * 9 * it.size + 1);
      it.flash.material.opacity = Math.max(0, 1 - f * 2.2);
    }
  }
  clear() { for (const it of this.items) it.ring.visible = it.flash.visible = false; }
}
