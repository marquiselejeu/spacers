// Danger : un dard colle un ailier. Mode A : le joueur garde sa position (centre) et tire -> le dard meurt-il ? 
// Mode B : on ne fait rien -> l'ailier est touché à l'échéance.
import { open, sleep, godMode } from './lib.mjs';
const { browser, page, errs } = await open();
const res = [];
for (const who of ['roc', 'etincelle', 'boulon']) for (const mode of ['chase', 'center', 'idle']) {
  await page.evaluate(() => window.spacers.launch(0, false));
  await godMode(page);
  await page.evaluate(() => { const g = window.spacers.game; g.t = 200; g.evI = g.mission.timeline.length; g.boss = null; });
  // t énorme : aucune vague ; on bloque les événements
  await page.evaluate(w => { const g = window.spacers.game; g.t = 0; g.evI = 9999; g.startDanger(w); }, who);
  if (mode !== 'idle') await page.keyboard.down('Space');
  if (mode === 'chase') await page.evaluate(w => { const g = window.spacers.game; window.__ch = setInterval(() => { const wg = g.wing.find(x => x.id === w); if (!wg.danger) return; const e = wg.danger.e, P = g.player.pos; const st = (a, b) => a + Math.max(-0.6, Math.min(0.6, b - a)); P.x = Math.max(-g.B.x, Math.min(g.B.x, st(P.x, e.pos.x))); P.y = Math.max(-g.B.y, Math.min(g.B.y, st(P.y, e.pos.y))); }, 50); }, who);
  let r, i;
  for (i = 0; i < 30; i++) {
    await sleep(500);
    r = await page.evaluate(w => { const g = window.spacers.game, wg = g.wing.find(x => x.id === w);
      return { danger: !!wg.danger, hp: wg.hp, saved: g.stats.saved, locked: g.locked, ez: wg.danger ? +wg.danger.e.pos.z.toFixed(1) : null, mk: document.querySelectorAll('#markers .mk').length }; }, who);
    if (i === 3 && who === 'roc') await page.screenshot({ path: `/tmp/shots/danger-${who}-${mode}.png` });
    if (!r.danger) break;
  }
  await page.keyboard.up('Space'); await page.evaluate(() => clearInterval(window.__ch));
  res.push({ who, mode, ...r, at: i });
}
console.log(res.map(r => JSON.stringify(r)).join('\n'));
console.log('ERRS:\n' + errs.join('\n'));
await browser.close();
