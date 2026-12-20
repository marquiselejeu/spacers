import { open, sleep, godMode } from './lib.mjs';
const { browser, page, errs } = await open();
const meas = () => page.evaluate(() => new Promise(res => { const fr = []; let last = performance.now(); let n = 0;
  (function f(now) { fr.push(now - last); last = now; if (++n < 40) requestAnimationFrame(f); else res(+(fr.slice(1).reduce((a, b) => a + b) / (fr.length - 1)).toFixed(1)); })(last); }));
console.log('title frame ms', await meas());
await page.evaluate(() => window.spacers.launch(2, false));
await godMode(page);
await page.evaluate(() => { const g = window.spacers.game; window.__up = []; const u = g.update.bind(g); g.update = dt => { const t = performance.now(); u(dt); window.__up.push(performance.now() - t); }; });
await page.keyboard.down('Space');
for (let k = 0; k < 3; k++) {
  await page.evaluate(() => { const g = window.spacers.game; g.t = 49; g.evI = g.mission.timeline.findIndex(e => e.t >= 49); });
  for (let i = 0; i < 8; i++) {
    await sleep(2500);
    const ms = await meas();
    const s = await page.evaluate(() => { const g = window.spacers.game; const up = window.__up.splice(0); return { t: +g.t.toFixed(0), en: g.enemies.length, kids: g.scene.children.length, pb: g.pb.filter(b => b.on).length, eb: g.eb.filter(b => b.on).length, pk: g.pickups.length, pool: Object.values(g.pool).map(p => p.length).join('/'), upd: +(up.reduce((a, b) => a + b, 0) / up.length).toFixed(2), updMax: +Math.max(...up).toFixed(1), geos: g.renderer.info.memory.geometries, tex: g.renderer.info.memory.textures, calls: g.renderer.info.render.calls }; });
    console.log(k, ms, JSON.stringify(s));
  }
}
console.log('ERRS:\n' + errs.join('\n'));
await browser.close();
