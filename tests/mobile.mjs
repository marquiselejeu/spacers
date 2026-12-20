import { open, sleep, godMode } from './lib.mjs';
const [w, h, tag] = [+process.argv[2], +process.argv[3], process.argv[4]];
const { browser, page, errs } = await open({ w, h, touch: true });
await page.screenshot({ path: `/tmp/shots/mob-${tag}-title.png` });
console.log('touch class', await page.evaluate(() => document.body.className), 'autoFire', await page.evaluate(() => document.getElementById('btnFire').className));
await page.tap('#bPlay'); await sleep(500);
await page.screenshot({ path: `/tmp/shots/mob-${tag}-select.png` });
await page.tap('.card[data-i="0"]'); await sleep(2500);
await page.screenshot({ path: `/tmp/shots/mob-${tag}-brief.png` });
await page.tap('#bGo'); await sleep(500);
await godMode(page);
await page.evaluate(() => { window.spacers.game.t = 8; });
await sleep(2500);
await page.screenshot({ path: `/tmp/shots/mob-${tag}-play.png` });
// glisser : touch events CDP
const cdp = await page.target().createCDPSession();
const p0 = await page.evaluate(() => ({ x: window.spacers.game.player.pos.x, y: window.spacers.game.player.pos.y, shots: window.spacers.game.stats.shots }));
const sx = w * 0.4, sy = h * 0.6;
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy, id: 1 }] });
for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx + i * 12, y: sy - i * 8, id: 1 }] }); await sleep(30); }
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await sleep(800);
const p1 = await page.evaluate(() => ({ x: window.spacers.game.player.pos.x, y: window.spacers.game.player.pos.y, shots: window.spacers.game.stats.shots, mode: 'x' }));
console.log('drag', JSON.stringify(p0), '->', JSON.stringify(p1));
// danger + boss
await page.evaluate(() => window.spacers.game.startDanger('etincelle'));
await sleep(1800);
await page.screenshot({ path: `/tmp/shots/mob-${tag}-danger.png` });
await page.evaluate(() => window.spacers.launch(1, true));
await godMode(page);
await sleep(6000);
await page.screenshot({ path: `/tmp/shots/mob-${tag}-boss.png` });
// overlaps
const rects = await page.evaluate(() => Object.fromEntries(['btnPause', 'btnFire', 'btnRoll', 'btnBomb', 'radio', 'score', 'bossBar', 'wings', 'reticle'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [id, [r.left, r.top, r.right, r.bottom].map(Math.round)]; })));
console.log(JSON.stringify(rects));
await page.tap('#btnPause'); await sleep(400);
console.log('pause', await page.evaluate(() => window.spacers.game.state));
await page.screenshot({ path: `/tmp/shots/mob-${tag}-pause.png` });
console.log('ERRS:\n' + errs.join('\n'));
await browser.close();
