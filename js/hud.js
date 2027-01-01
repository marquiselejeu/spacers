// Affichage tête haute : barres (HTML) et repères dessinés (canvas) — cibles, flèches, objectif, radar.
import * as THREE from 'three';
import { clamp, WING_COLORS } from './game.js';

const v = new THREE.Vector3(), w2 = new THREE.Vector3();
const NAMES = { roc: 'Roc', etincelle: 'Étincelle', boulon: 'Boulon' };
const hex = n => '#' + n.toString(16).padStart(6, '0');
const MG = '#ff4fd8', RD = '#ff3060', YE = '#ffd23f', CY = '#38e8ff', GR = '#7dffa8';

export const hudMixin = {
  initHud() { this.hc = this.ui.hud2d; this.g2 = this.hc.getContext('2d'); },
  resizeHud() {
    this.rbox = null;
    const d = this.hd = Math.min(devicePixelRatio || 1, this.mobile ? 1.5 : 2);
    this.hc.width = Math.round(this.w * d); this.hc.height = Math.round(this.h * d);
  },
  clearHud() { this.rbox = null; this.g2.setTransform(1, 0, 0, 1, 0, 0); this.g2.clearRect(0, 0, this.hc.width, this.hc.height); },
  setText(key, el, t) { if (this.lastHud[key] !== t) { this.lastHud[key] = t; el.textContent = t; } },

  // position écran d'un point ; off = hors champ, avec la direction où tourner
  toScreen(p, out = {}) {
    v.copy(p).applyMatrix4(this.camera.matrixWorldInverse);
    const tf = Math.tan(this.camera.fov * Math.PI / 360), behind = v.z > -0.5, z = Math.max(0.5, Math.abs(v.z));
    const nx = v.x / (z * tf * this.camera.aspect), ny = v.y / (z * tf);
    out.off = behind || Math.abs(nx) > 0.97 || Math.abs(ny) > 0.94; out.behind = behind;
    out.x = (nx * 0.5 + 0.5) * this.w; out.y = (-ny * 0.5 + 0.5) * this.h;
    if (out.off) {
      let dx = v.x, dy = -v.y; if (behind && Math.abs(dx) < 1) dx = dx < 0 ? -1 : 1; if (behind) dy *= 0.35;
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      out.ang = Math.atan2(dy, dx);
      out.ex = this.w / 2 + dx * this.w * (this.mobile ? 0.235 : 0.37); out.ey = this.h * 0.47 + dy * this.h * (this.mobile ? 0.24 : 0.31);
    }
    return out;
  },

  arrow(s, color, size, label) {
    const g = this.g2; g.save(); g.translate(s.ex, s.ey); g.rotate(s.ang);
    g.fillStyle = color; g.beginPath(); g.moveTo(size, 0); g.lineTo(-size * 0.6, size * 0.7); g.lineTo(-size * 0.25, 0); g.lineTo(-size * 0.6, -size * 0.7); g.closePath(); g.fill(); g.restore();
    if (label) this.tag(label, s.ex, s.ey + size + 12, color);
  },
  tag(t, x, y, color) {
    const g = this.g2; g.font = '700 13px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(t).width + 12; x = clamp(x, w / 2 + 6, this.w - w / 2 - 6);
    g.fillStyle = 'rgba(5,10,24,.72)'; g.fillRect(x - w / 2, y - 9, w, 18); g.fillStyle = color; g.fillText(t, x, y + 1);
  },

  updateHud(dt) {
    const u = this.ui, P = this.player, s = this.stats, H = this.lastHud;
    this.setText('score', u.score, s.score.toLocaleString('fr-FR'));
    this.setText('combo', u.combo, this.combo >= 5 ? `×${Math.min(8, 1 + Math.floor(this.combo / 5))} · ${this.combo} combo` : '');
    this.setText('gems', u.gems, '◆ ' + s.gems);
    const sh = Math.max(0, Math.round(100 * P.shield / P.max));
    if (H.sh !== sh) { H.sh = sh; u.shieldFill.style.width = sh + '%'; u.shield.classList.toggle('low', sh < 30); }
    const bo = Math.round(P.boostE * 50) * 2; if (H.bo !== bo) { H.bo = bo; u.boostFill.style.width = bo + '%'; u.boost.classList.toggle('tired', P.tired); }
    this.setText('bombs', u.bombs, P.bombs > 4 ? '●×' + P.bombs : '●'.repeat(P.bombs) + '○'.repeat(Math.max(0, 2 - P.bombs)));
    this.setText('bombBtn', u.bombN, String(P.bombs));
    this.setText('weapon', u.weapon, this.load.weapon.name + ' ' + 'I'.repeat(P.tier));
    this.wing.forEach((w, i) => {
      const k = w.out ? -1 : Math.round(w.hp) + (w.danger ? 1000 : 0);
      if (H['w' + i] !== k) { H['w' + i] = k; const el = u.wings[i]; el.classList.toggle('out', w.out); el.classList.toggle('danger', !!w.danger); el.querySelector('i').style.width = (w.out ? 0 : w.hp) + '%'; }
    });
    if (this.allies.length) {
      u.allyBars.forEach((el, i) => {
        const a = this.allies[i], k = a ? Math.max(0, Math.round(100 * a.hp / a.max)) : -1;
        if (H['a' + i] !== k) { H['a' + i] = k; el.parentNode.style.display = a ? '' : 'none'; el.style.width = Math.max(0, k) + '%'; el.parentNode.classList.toggle('dead', k === 0); }
      });
      this.setText('allyName', u.allyName, this.allies[0].kind === 'vigilant' ? 'Le Vigilant' : 'Convoi');
    }
    this.setText('goal', u.goal, this.goalTxt || '');
    const n = this.phases.length, prog = this.mission.endless ? 0 : this.ph ? this.phI / n : 1;
    if (H.prog !== prog) { H.prog = prog; u.progFill.style.width = (prog * 100).toFixed(1) + '%'; }
    if (this.dmgFlash > 0) this.dmgFlash = Math.max(0, this.dmgFlash - dt * 2.5);
    u.damage.style.opacity = Math.max(this.dmgFlash * 0.8, sh < 25 && P.alive ? 0.25 + Math.sin(this.t * 6) * 0.15 : 0);
    this.drawHud(dt);
  },

  drawHud(dt) {
    const g = this.g2, P = this.player, S = {};
    g.setTransform(this.hd, 0, 0, this.hd, 0, 0); g.clearRect(0, 0, this.w, this.h);
    if (!P.alive) return;
    g.lineWidth = 2;
    // ennemis : crochets à l'écran, flèches hors champ (les 4 plus proches)
    const off = []; let seen = 0;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = e.pos.distanceTo(P.pos); if (d > 300 && !e.isTarget) continue;
      this.toScreen(e.pos, S);
      if (S.off) { if (!e.dangerOf && e.kind !== 'mine' && e.kind !== 'turret' && !e.isTarget) off.push([d, e]); continue; }
      seen++;
      if (e.dangerOf || e.isTarget) continue;
      const r = clamp(e.r * 1.25 * this.h / d, 9, 60), c = r * 0.45;
      g.strokeStyle = e.kind === 'drone' ? YE : MG; g.globalAlpha = d > 200 ? 0.35 : 0.75;
      g.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(S.x + sx * r, S.y + sy * (r - c)); g.lineTo(S.x + sx * r, S.y + sy * r); g.lineTo(S.x + sx * (r - c), S.y + sy * r); }
      g.stroke();
    }
    g.globalAlpha = 1;
    off.sort((a, b) => a[0] - b[0]);
    for (const [d, e] of off.slice(0, 4)) { this.toScreen(e.pos, S); g.globalAlpha = d < 120 ? 0.95 : 0.55; this.arrow(S, e.kind === 'drone' ? YE : MG, d < 80 ? 15 : 11); }
    g.globalAlpha = 1;
    // aide : plus rien devant mais des ennemis ailleurs
    if (off.length && !seen && !this.boss) { this.idleT += dt; if (this.idleT > 4) { this.hooks.tip('fleches'); this.idleT = -20; } } else this.idleT = Math.max(0, this.idleT);

    // objectifs
    const goals = [];
    if (this.goalPos) goals.push([this.goalPos, '']);
    for (const r of this.rings) goals.push([r.pos, '']);
    for (const e of this.phTargets || []) if (e.alive) goals.push([e.pos, '', e]);
    if (this.boss && !this.boss.dead) {
      for (const p of this.boss.parts) if (p.alive && (!p.core || this.boss.exposed)) {
        this.toScreen(p.wp, S); if (S.off) continue;
        const r = clamp(p.r * 1.1 * this.h / p.wp.distanceTo(P.pos), 10, 70);
        g.strokeStyle = YE; g.beginPath(); g.arc(S.x, S.y, r, 0, 6.28); g.stroke();
        g.strokeStyle = RD; g.lineWidth = 4; g.beginPath(); g.arc(S.x, S.y, r, -1.57, -1.57 + 6.28 * Math.max(0, p.hp / p.max)); g.stroke(); g.lineWidth = 2;
      }
      this.toScreen(this.boss.root.position, S); if (S.off) this.arrow(S, YE, 18, this.boss.name);
    }
    goals.sort((a, b) => a[0].distanceTo(P.pos) - b[0].distanceTo(P.pos)).forEach(([p, , e], i) => {
      const d = p.distanceTo(P.pos); this.toScreen(p, S);
      if (S.off) { if (i < 2) this.arrow(S, YE, 16, Math.round(d) + ' m'); return; }
      const r = e ? clamp(e.r * 1.2 * this.h / d, 14, 90) : 14;
      g.strokeStyle = YE; g.beginPath(); g.moveTo(S.x, S.y - r); g.lineTo(S.x + r, S.y); g.lineTo(S.x, S.y + r); g.lineTo(S.x - r, S.y); g.closePath(); g.stroke();
      if (e && e.hp < (e.max0 ||= e.hp)) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(S.x - 24, S.y + r + 20, 48, 5); g.fillStyle = YE; g.fillRect(S.x - 24, S.y + r + 20, 48 * e.hp / e.max0, 5); }
      this.tag(Math.round(d) + ' m', S.x, S.y + r + 10, YE);
    });
    // alliés à protéger
    if (this.allies.length) {
      let near = null, nd = 1e9; for (const a of this.allies) if (a.alive) { const d = a.pos.distanceTo(P.pos); if (d < nd) { nd = d; near = a; } }
      if (near) { this.toScreen(near.pos, S); if (S.off) { if (nd > 90) this.arrow(S, GR, 14, near.name); } else if (nd > 110) this.tag(near.name + ' · ' + Math.round(nd) + ' m', S.x, S.y - clamp(3000 / nd, 16, 60), GR); }
    }
    // bonus proches
    for (const k of this.pickups) { const d = k.m.position.distanceTo(P.pos); if (d > 170) continue; this.toScreen(k.m.position, S); if (S.off) continue; g.strokeStyle = CY; g.beginPath(); g.arc(S.x, S.y, clamp(900 / d, 12, 40), 0, 6.28); g.stroke(); }
    // ailiers : nom discret, poursuivant en rouge
    for (const w of this.wing) {
      if (w.out) continue;
      if (w.danger) {
        const e = w.danger.e, t = `${NAMES[w.id]} · ${Math.ceil(w.danger.t)} s`; this.toScreen(e.pos, S);
        if (S.off) this.arrow(S, RD, 19, t);
        else { const r = 20 + Math.sin(this.t * 10) * 4; g.strokeStyle = RD; g.lineWidth = 3; g.strokeRect(S.x - r, S.y - r, r * 2, r * 2); g.lineWidth = 2; this.tag(t, S.x, S.y - r - 14, '#ff8098'); }
        continue;
      }
      const d = w.pos.distanceTo(P.pos); if (d > 190 || d < 12) continue;
      this.toScreen(w.pos, S); if (S.off) continue;
      g.globalAlpha = 0.75; g.fillStyle = hex(WING_COLORS[w.id]); g.font = '700 12px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.fillText(NAMES[w.id], S.x, S.y - clamp(900 / d, 14, 40)); g.globalAlpha = 1;
    }
    // viseur
    v.copy(P.pos).addScaledVector(this.aimBase, 130); this.toScreen(w2.copy(v), S);
    const L = this.lock, hit = (this.hitMark = Math.max(0, (this.hitMark || 0) - dt)) > 0;
    g.strokeStyle = L ? RD : CY; g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(S.x, S.y, 19, 0, 6.28); g.stroke(); g.beginPath(); g.arc(S.x, S.y, 2.5, 0, 6.28); g.fill();
    if (L) { const T = {}; this.toScreen(L.pos, T); if (!T.off) { const r = clamp(L.r * 1.4 * this.h / L.d, 14, 80); g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 4; i++) { const a = this.t * 1.5 + i * 1.571; g.moveTo(T.x + Math.cos(a) * r, T.y + Math.sin(a) * r); g.arc(T.x, T.y, r, a, a + 0.8); } g.stroke(); } }
    if (hit) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(S.x + a * 8, S.y + b * 8); g.lineTo(S.x + a * 15, S.y + b * 15); } g.stroke(); }
    this.drawRadar(g);
  },

  // radar : le haut est la direction du vaisseau
  drawRadar(g) {
    const P = this.player, R = this.h < 480 ? 44 : 62, RANGE = 230;
    if (!this.rbox || (this.rn = (this.rn || 0) + 1) % 40 === 0) this.rbox = this.ui.radar.getBoundingClientRect();
    const box = this.rbox, cx = box.left + box.width / 2, cy = box.top + R + 2;
    g.fillStyle = 'rgba(6,18,38,.62)'; g.strokeStyle = 'rgba(56,232,255,.55)'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, R, 0, 6.28); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(56,232,255,.2)'; g.beginPath(); g.arc(cx, cy, R / 2, 0, 6.28); g.stroke();
    g.fillStyle = 'rgba(56,232,255,.1)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, -1.57 - 0.75, -1.57 + 0.75); g.fill();
    const cs = Math.cos(P.yaw), sn = Math.sin(P.yaw);
    const dot = (p, color, r, rim) => {
      const dx = p.x - P.pos.x, dz = p.z - P.pos.z;
      let x = (dx * cs - dz * sn) / RANGE * R, y = (dx * sn + dz * cs) / RANGE * R; const d = Math.hypot(x, y);
      if (d > R - 3) { if (!rim) return; x *= (R - 3) / d; y *= (R - 3) / d; }
      g.fillStyle = color; g.beginPath(); g.arc(cx + x, cy + y, r, 0, 6.28); g.fill();
    };
    for (const a of this.allies) if (a.alive) dot(a.pos, GR, a.kind === 'vigilant' ? 6 : 4, true);
    for (const e of this.enemies) if (e.alive) dot(e.pos, e.dangerOf ? RD : e.kind === 'mine' ? '#b06080' : MG, e.kind === 'mine' ? 1.6 : ['pod', 'colosse', 'node'].includes(e.kind) ? 4 : 2.7, false);
    for (const w of this.wing) if (!w.out) dot(w.pos, hex(WING_COLORS[w.id]), 2.4, false);
    for (const e of this.phTargets || []) if (e.alive) dot(e.pos, YE, 4, true);
    for (const r of this.rings) dot(r.pos, YE, 4, true);
    if (this.goalPos) dot(this.goalPos, YE, 4.5, true);
    if (this.boss && !this.boss.dead) dot(this.boss.root.position, '#ff8af0', 6.5, true);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx, cy - 5); g.lineTo(cx + 4, cy + 4); g.lineTo(cx - 4, cy + 4); g.fill();
  },
};
