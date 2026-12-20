import { open, sleep, godMode } from './lib.mjs';
const { browser, page, errs } = await open();
await page.keyboard.press('Escape'); // échap au menu : ne doit pas mettre en pause au lancement
await page.evaluate(() => window.spacers.launch(1, true));
await sleep(600);
console.log('state after launch', await page.evaluate(() => window.spacers.game.state));
await godMode(page);
await page.waitForFunction(() => window.spacers.game.boss?.entered, { timeout: 60000 });
for (const [dir, py] of [['h', 3], ['v', 0]]) {
  await page.evaluate((dir, py) => { const g = window.spacers.game; g.player.pos.y = py; g.player.pos.x = 2; const l = g.lasers[0]; l.on = true; l.t = 0; l.dir = dir; l.v = dir === 'h' ? py : 2; l.m.visible = true; }, dir, py);
  await page.waitForFunction(() => window.spacers.game.lasers[0].t > 1.6, { timeout: 20000 });
  await page.screenshot({ path: `/tmp/shots/laser-${dir}.png` });
  await sleep(2500);
}
console.log('ERRS:\n' + errs.join('\n'));
await browser.close();
