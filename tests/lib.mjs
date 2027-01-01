// Aides de test (Playwright). THREE_JS peut pointer vers une copie locale de three.module.min.js.
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium, devices } = createRequire('/opt/node22/lib/node_modules/')('playwright');
export { devices };
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json' };
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function open({ w = 1280, h = 720, touch = false, save = null, dsf = 1 } = {}) {
  const srv = http.createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(f)] || 'text/plain' }); r.end(b || ''); });
  }).listen(0);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: dsf });
  const page = await ctx.newPage(), errs = [];
  if (process.env.THREE_JS) await page.route('**/npm/three**', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(process.env.THREE_JS) }));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_|404/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.stack));
  if (save) await page.addInitScript(s => localStorage.setItem('spacers.v1', JSON.stringify(s)), save);
  await page.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.spacers, null, { timeout: 20000 }).catch(e => { console.log(errs.join('\n')); throw e; });
  return { page, errs, close: async () => { await browser.close(); srv.close(); } };
}
// Pilote automatique : joue sans affichage, à vitesse accélérée. skill 0..1 règle la réactivité.
export const installBot = page => page.evaluate(() => {
  window.bot = (secs, { skill = 0.7, dt = 1 / 40 } = {}) => {
    const { game: g, input } = spacers, P = g.player; input.mode = 'keys'; let t = 0, hold = 0;
    while (t < secs && g.state === 'play') {
      t += dt; hold -= dt;
      if (hold <= 0) {
        hold = 0.05 + (1 - skill) * 0.25;
        let tgt = null, bs = 1e9, soft = false;
        const c = (p, w) => { const d = p.clone().sub(P.pos), l = d.length(), f = d.dot(P.fwd) / l, s = l * (1.6 - f) * w; if (s < bs) { bs = s; tgt = p; } };
        for (const r of g.rings) c(r.pos, 0.05); if (g.goalPos) c(g.goalPos, 0.9); soft = !!g.rings.length;
        for (const w of g.wing) if (w.danger) c(w.danger.e.pos, 0.3);
        for (const e of g.enemies) if (e.alive && e.kind !== 'mine' && !e.dangerOf) c(e.pos, e.isTarget ? 0.6 : 1);
        if (g.boss?.entered) for (const p of g.boss.parts) if (p.alive && (!p.core || g.boss.exposed)) c(p.wp, 0.6);
        input.ax = input.ay = 0;
        if (tgt) {
          const d = tgt.clone().sub(P.pos), l = d.length(), x = d.dot(P.right) / l, y = d.dot(P.up) / l, z = d.dot(P.fwd) / l;
          const cl = v => Math.max(-1, Math.min(1, v));
          input.ax = z < 0 ? Math.sign(x) || 1 : cl(x * 4); input.ay = cl(y * 4);
          if (!soft && z > 0 && l < 24) { input.ax = x > 0 ? -1 : 1; }
          if (z < -0.6 && l < 200 && Math.random() < skill * 0.15) input.uturn = true;
          input.boost = l > 170 && z > 0.9;
        }
        // évitement : rochers, grosses structures, boss
        const big = [...g.world.rocks.filter(k => k.on && k.vis === 1).map(k => [k.pos, k.r]), ...g.enemies.filter(e => e.alive && e.r > 4).map(e => [e.pos, e.r]), ...(g.boss ? [[g.boss.root.position, 16]] : [])];
        let near = 1e9;
        for (const [p, r] of big) {
          const d = p.clone().sub(P.pos), z = d.dot(P.fwd); if (z < -5 || z > r + 40 || z > near) continue;
          const x = d.dot(P.right), y = d.dot(P.up); if (Math.hypot(x, y) > r + 7) continue;
          near = z; input.ax = x > 0 ? -1 : 1; input.ay = y > 0 ? -1 : 1; input.boost = false;
        }
        if (/demi-tour/.test(g.goalTxt)) input.uturn = true;
        if (/secondaire/.test(g.goalTxt)) input.bomb = true;
        input.fire = !!g.lock;
        if (g.eb.some(b => b.on && !b.cosmetic && b.m.position.distanceTo(P.pos) < 22) && Math.random() < skill * 0.25) input.roll = true;
        if (P.bombs && (g.boss?.entered ? g.boss.exposed : g.enemies.filter(e => e.alive && e.pos.distanceTo(P.pos) < 90).length > 5) && g.lock && Math.random() < 0.08) input.bomb = true;
      }
      g.update(dt);
    }
    input.fire = input.boost = false; input.ax = input.ay = 0;
    return { t: +t.toFixed(0), state: g.state, phase: g.phI, goal: g.goalTxt, score: g.stats.score, kills: g.stats.kills, shield: Math.round(P.shield), dmg: Math.round(g.stats.damage), saved: g.stats.saved + '/' + g.stats.dangers, allies: g.allies.map(a => Math.round(a.hp)), out: g.wing.filter(w => w.out).length, by: g.stats.by, rank: g.result?.rank, total: g.result?.total, cr: g.result?.credits, en: g.enemies.length };
  };
});
