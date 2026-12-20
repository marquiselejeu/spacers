// Boss : tirs réels, le joueur se place face aux parties ; vérifie cœur, outro, débrief, mission suivante.
import { open, sleep, godMode } from './lib.mjs';
const mi = +(process.argv[2] || 0), steer = process.argv[3] !== 'nosteer';
const { browser, page, errs } = await open();
await page.evaluate(i => window.spacers.launch(i, true), mi);
await godMode(page);
await page.evaluate(() => {
  const g = window.spacers.game; window.__log = [];
  const L = (...a) => window.__log.push(g.t.toFixed(1) + ' ' + a.join(' '));
  const hr = g.hooks.radio; g.hooks.radio = (id, p) => { L('radio', id); hr(id, p); };
  const hp = g.hitPart.bind(g); window.__hits = 0; g.hitPart = (p, n) => { window.__hits++; return hp(p, n); };
  const kb = g.killBoss.bind(g); g.killBoss = () => { L('killBoss'); kb(); };
});
await page.keyboard.down('Space');
const t0 = Date.now(); let shot = 0, wonAt = 0;
while (Date.now() - t0 < 200000) {
  await sleep(500);
  const s = await page.evaluate(steer => {
    const g = window.spacers.game, b = g.boss;
    if (steer && b && b.entered) {
      const tgt = b.parts.find(p => p.alive && !p.core) || b.parts[0];
      g.player.pos.x = Math.max(-g.B.x, Math.min(g.B.x, tgt.wp.x)); g.player.pos.y = Math.max(-g.B.y, Math.min(g.B.y, tgt.wp.y));
    }
    return { st: g.state, t: +g.t.toFixed(1), boss: !!b, entered: b?.entered, exposed: b?.exposed, hp: b ? b.parts.map(p => Math.max(0, p.hp).toFixed(0)).join(',') : '', hits: window.__hits,
      shots: g.stats.shots, h: g.stats.hits, locked: g.locked, dbf: document.querySelector('#debrief.show') ? document.getElementById('dTitle').textContent : '' };
  }, steer);
  console.log(JSON.stringify(s));
  if (shot++ === 16) await page.screenshot({ path: `/tmp/shots/b${mi}-fight.png` });
  if (s.exposed && !wonAt) { wonAt = 1; await page.screenshot({ path: `/tmp/shots/b${mi}-core.png` }); }
  if (s.dbf) break;
}
await page.keyboard.up('Space');
await sleep(1500);
await page.screenshot({ path: `/tmp/shots/b${mi}-debrief.png` });
console.log('buttons', await page.$$eval('#dBtns button', bs => bs.map(b => b.id + ':' + b.textContent)));
if (await page.$('#dNext')) {
  await page.click('#dNext'); await sleep(1500);
  console.log('after next:', await page.evaluate(() => ({ brief: document.querySelector('#briefing.show') && document.getElementById('bTitle').textContent })));
  await page.screenshot({ path: `/tmp/shots/b${mi}-nextbrief.png` });
}
console.log((await page.evaluate(() => window.__log)).join('\n'));
console.log('ERRS:\n' + errs.join('\n'));
await browser.close();
