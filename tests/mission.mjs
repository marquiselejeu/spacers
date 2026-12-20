// Parcourt une mission en accéléré (god mode), journalise vagues/dangers/cargos/pickups/fuites.
import { open, sleep, godMode } from './lib.mjs';
const mi = +(process.argv[2] || 0);
const { browser, page, errs } = await open();
await page.evaluate(i => window.spacers.launch(i, false), mi);
await godMode(page);
// instrumentation
await page.evaluate(() => {
  const g = window.spacers.game; window.__log = [];
  const L = (...a) => window.__log.push(g.t.toFixed(1) + ' ' + a.join(' '));
  const wrap = (name, f) => { const o = g[name].bind(g); g[name] = (...a) => { f(...a); return o(...a); }; };
  wrap('runEvent', ev => L('ev', ev.type, ev.pattern || ev.id || ev.who || ev.boss || ''));
  wrap('dangerEnd', (e, s) => L('dangerEnd saved=' + s));
  wrap('dropPickup', (p, k) => L('pickup', k));
  wrap('wingHit', (w, n) => L('wingHit', w.id, n));
  const hr = g.hooks.radio; g.hooks.radio = (id, p) => { L('radio', id); hr(id, p); };
  window.__frames = []; let last = performance.now();
  (function f(now) { window.__frames.push(now - last); last = now; requestAnimationFrame(f); })(last);
});
await page.keyboard.down('Space');
const samples = [];
const t0 = Date.now();
while (Date.now() - t0 < 240000) {
  await sleep(1000);
  const s = await page.evaluate(() => {
    const g = window.spacers.game;
    // tuer automatiquement les dards de danger après 2 s pour tester 'saved'
    for (const w of g.wing) if (w.danger && w.danger.t < 9 && !w.__k) { w.__k = 1; g.killEnemy(w.danger.e, true, 'player'); }
    const fr = window.__frames.splice(0); const avg = fr.reduce((a, b) => a + b, 0) / Math.max(1, fr.length);
    return { t: +g.t.toFixed(1), st: g.state, en: g.enemies.length, kids: g.scene.children.length, pb: g.pb.filter(b => b.on).length, eb: g.eb.filter(b => b.on).length,
      pk: g.pickups.length, boss: !!g.boss, ms: +avg.toFixed(1), cargos: g.cargos.map(c => Math.round(c.hp)).join('/'), sc: g.stats.score, k: g.stats.kills };
  });
  samples.push(s);
  console.log(JSON.stringify(s));
  if (s.boss) break;
  // accélère : saute 2 s de timeline de plus si peu d'ennemis
  if (s.en < 4) await page.evaluate(() => { window.spacers.game.t += 2; });
}
await page.screenshot({ path: `/tmp/shots/m${mi}-boss-arrive.png` });
console.log((await page.evaluate(() => window.__log)).join('\n'));
console.log('ERRS:\n' + errs.join('\n'));
await browser.close();
