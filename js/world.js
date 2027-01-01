// Décor du vol libre : ciel, poussière de vitesse, astéroïdes solides, repères de la zone.
import * as THREE from 'three';
import * as M from './models.js';

const rand = (a, b) => a + Math.random() * (b - a);
const BOX = { x: 620, y: 280, z: 620 };   // volume d'astéroïdes qui se répète autour du joueur
const DUST = 170;
const wrap = (d, L) => d - L * Math.round(d / L);

export class World {
  constructor(scene, mobile) {
    this.scene = scene;
    const s = scene;
    s.add(new THREE.HemisphereLight(0x8fb8ff, 0x301040, 1.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-0.6, 1, 0.5); s.add(sun);
    const rim = new THREE.DirectionalLight(0xff60d0, 0.9); rim.position.set(0.8, -0.4, -1); s.add(rim);
    s.fog = new THREE.Fog(0x0b1430, 110, 380);

    this.far = new THREE.Group(); s.add(this.far); // suit le joueur : ciel et planète à l'infini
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
        void main(){ vec3 p=normalize(vP); float g=p.y*.5+.5; vec3 col=mix(c2,c1,g);
          float a=fbm(p*2.2+vec3(0.,0.,t*.01)); float b=fbm(p*3.7-vec3(t*.008,0.,0.)+4.);
          col+=n1*pow(a,2.6)*1.25+n2*pow(b,3.)*1.15;
          float st=step(.9985,h(floor(p*260.)))*.55; col+=vec3(st);
          gl_FragColor=vec4(col,1.);}`,
    }));
    sky.renderOrder = -2; sky.frustumCulled = false; this.far.add(sky);
    this.planet = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), new THREE.MeshStandardMaterial({ color: 0xc86b3c, roughness: 1, fog: false }));
    this.planet.position.set(-330, -120, -730); this.far.add(this.planet);
    const atm = M.glowSprite(0x6ab0ff, 380, 0.25); atm.material.fog = false; this.planet.add(atm);

    // poussière : des points immobiles dans l'espace, étirés par la vitesse
    const N = this.nDust = mobile ? 150 : 220;
    this.dust = new Float32Array(N * 3);
    for (let i = 0; i < N * 3; i++) this.dust[i] = rand(-DUST / 2, DUST / 2);
    this.dustPos = new Float32Array(N * 6);
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(this.dustPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.dustM = new THREE.LineSegments(dg, new THREE.LineBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, fog: false }));
    this.dustM.frustumCulled = false; s.add(this.dustM);

    // astéroïdes : 3 formes instanciées, solides et destructibles
    this.rocks = []; this.inst = [];
    const per = mobile ? 26 : 34;
    for (let g = 0; g < 3; g++) {
      const src = M.makeAsteroid(1, g / 3 + 0.05);
      const im = new THREE.InstancedMesh(src.geometry, src.material, per);
      im.frustumCulled = false; s.add(im); this.inst.push(im);
      for (let i = 0; i < per; i++) {
        this.rocks.push({ g, i, on: false, pos: new THREE.Vector3(), r: 1, hp: 1, q: new THREE.Quaternion(), ax: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), sp: rand(-0.35, 0.35), vis: 0 });
      }
    }
    this.rocks.sort(() => Math.random() - 0.5);
    this.arches = [];
    for (let i = 0; i < 12; i++) { const a = M.makeArch(); a.visible = false; s.add(a); this.arches.push(a); }
    this.vigilant = M.makeVigilant(); this.vigilant.visible = false; s.add(this.vigilant);
    this.m4 = new THREE.Matrix4(); this.v1 = new THREE.Vector3(); this.q1 = new THREE.Quaternion();
  }

  // safe : liste de points { p, r } où aucun rocher ne doit se trouver au départ
  setLook(L, around) {
    this.skyU.c1.value.set(L.sky1); this.skyU.c2.value.set(L.sky2);
    this.skyU.n1.value.set(L.neb1); this.skyU.n2.value.set(L.neb2);
    this.scene.fog.color.set(L.fog);
    this.planet.visible = !!L.planet; if (L.planet) this.planet.material.color.set(L.planet);
    const nr = Math.round(this.rocks.length * (L.rocks ?? 0.6));
    this.big = L.big || 1;
    this.rocks.forEach((k, i) => {
      k.on = i < nr;
      this.sizeRock(k);
      do { k.pos.set(rand(-0.5, 0.5) * BOX.x, rand(-0.5, 0.5) * BOX.y, rand(-0.5, 0.5) * BOX.z).add(around); } while (k.pos.distanceTo(around) < k.r + 50);
    });
    this.arches.forEach((a, i) => {
      a.visible = !!L.arches;
      if (i < 6) { a.position.set(Math.sin(i * 0.9) * 22, Math.cos(i * 1.3) * 10, -70 - i * 62); a.rotation.y = Math.sin(i) * 0.3; a.scale.setScalar(1.5); }
      else { const an = i * 1.05; a.position.set(Math.cos(an) * rand(190, 330), rand(-60, 60), -220 + Math.sin(an) * rand(190, 330)); a.rotation.y = rand(0, 3); a.scale.setScalar(rand(1.6, 2.8)); }
    });
    this.vigilant.visible = !!L.vigilant;
    if (L.vigilant) this.vigilant.position.set(...L.vigilant);
  }

  sizeRock(k) { k.r = (Math.random() < 0.22 ? rand(10, 17) : rand(3, 8)) * this.big; k.hp = k.r * 1.3; k.vis = 0; }

  // renvoie un rocher détruit au loin
  recycle(k, c) {
    this.sizeRock(k);
    const a = rand(0, 6.28);
    k.pos.set(c.x + Math.cos(a) * BOX.x * 0.49, c.y + rand(-0.45, 0.45) * BOX.y, c.z + Math.sin(a) * BOX.z * 0.49);
  }

  clearSphere(p, r) { for (const k of this.rocks) if (k.on && k.pos.distanceTo(p) < r + k.r) k.pos.y += (k.pos.y >= p.y ? 1 : -1) * (r + k.r); }

  update(dt, c, vel) {
    this.skyU.t.value += dt;
    this.far.position.copy(c);
    const d = this.dust, p = this.dustPos, tx = vel.x * 0.045, ty = vel.y * 0.045, tz = vel.z * 0.045;
    for (let i = 0; i < this.nDust; i++) {
      const a = i * 3, b = i * 6;
      const x = c.x + wrap(d[a] - c.x, DUST), y = c.y + wrap(d[a + 1] - c.y, DUST), z = c.z + wrap(d[a + 2] - c.z, DUST);
      p[b] = x; p[b + 1] = y; p[b + 2] = z; p[b + 3] = x + tx; p[b + 4] = y + ty; p[b + 5] = z + tz + 0.15;
    }
    this.dustM.geometry.attributes.position.needsUpdate = true;
    for (const k of this.rocks) {
      if (k.on) {
        k.pos.x = c.x + wrap(k.pos.x - c.x, BOX.x); k.pos.y = c.y + wrap(k.pos.y - c.y, BOX.y); k.pos.z = c.z + wrap(k.pos.z - c.z, BOX.z);
        k.q.multiply(this.q1.setFromAxisAngle(k.ax, k.sp * dt));
        // les rochers grossissent en entrant dans le champ : pas d'apparition brutale
        const dd = k.pos.distanceTo(c);
        k.vis = Math.min(1, Math.max(0, (300 - dd) / 50));
      }
      this.inst[k.g].setMatrixAt(k.i, this.m4.compose(k.pos, k.q, this.v1.setScalar(k.on ? k.r * k.vis : 0)));
    }
    for (const im of this.inst) im.instanceMatrix.needsUpdate = true;
  }
}
