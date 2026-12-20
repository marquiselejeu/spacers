import puppeteer from 'puppeteer-core';
import fs from 'fs';
const three = fs.readFileSync('/home/user/spacers/node_modules/three/build/three.module.min.js');
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function page(w, h, touch) {
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, hasTouch: touch, isMobile: touch });
  await p.setRequestInterception(true);
  p.on('request', r => r.url().includes('cdn.jsdelivr.net/npm/three') ? r.respond({ status: 200, contentType: 'application/javascript', body: three, headers: { 'Access-Control-Allow-Origin': '*' } }) : r.url().includes('fonts.g') ? r.abort() : r.continue());
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto('http://localhost:8123/', { waitUntil: 'domcontentloaded' }); await sleep(2000);
  return p;
}
const st = p => p.evaluate(() => { const g = spacers.game; return { camX: g.camX.toFixed(1), px: g.player.pos.x.toFixed(1), flank: g.enemies.filter(e => e.alive && e.flank).length, kills: g.stats.kills, offL: document.getElementById('offL').textContent, offR: document.getElementById('offR').textContent, state: g.state }; });
// bureau, clavier
let p = await page(1280, 720, false);
await p.evaluate(() => { spacers.launch(0); const g = spacers.game; setInterval(() => { g.player.inv = 1; g.player.shield = 100; }, 100); g.t = 34; });
await p.keyboard.down('Space');
await sleep(2500); console.log('before', JSON.stringify(await st(p)));
await p.screenshot({ path: '/tmp/turn-before.jpg', type: 'jpeg' });
await p.keyboard.down('ArrowLeft'); await sleep(1500);
await p.screenshot({ path: '/tmp/turn-during.jpg', type: 'jpeg' });
await sleep(1500); await p.keyboard.up('ArrowLeft');
console.log('turned', JSON.stringify(await st(p)));
await sleep(3000); console.log('after', JSON.stringify(await st(p)));
await p.screenshot({ path: '/tmp/turn-after.jpg', type: 'jpeg' });
// boss suit le virage
await p.evaluate(() => { spacers.launch(1, true); const g = spacers.game; g.camX = 0; });
await p.keyboard.down('ArrowRight'); await sleep(3000); await p.keyboard.up('ArrowRight'); await sleep(2500);
console.log('boss', JSON.stringify(await p.evaluate(() => { const g = spacers.game; return { camX: g.camX.toFixed(1), bossX: g.boss?.group.position.x.toFixed(1), cargoX: g.cargos.map(c => c.m.position.x.toFixed(1)) }; })));
await p.screenshot({ path: '/tmp/turn-boss.jpg', type: 'jpeg' });
console.log('errs', p.errs.join('\n')); await p.close();
// téléphone, doigt maintenu au bord
p = await page(844, 390, true);
await p.evaluate(() => { spacers.launch(2); const g = spacers.game; setInterval(() => { g.player.inv = 1; }, 100); g.t = 31; });
await sleep(1500);
const cdp = await p.target().createCDPSession();
const tp = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 200 }] });
await tp('touchStart', 300);
for (let x = 300; x >= 40; x -= 20) { await tp('touchMove', x); await sleep(30); }
await sleep(2500);
console.log('touch held', JSON.stringify(await st(p)));
await p.screenshot({ path: '/tmp/turn-phone.jpg', type: 'jpeg' });
await tp('touchEnd'); await sleep(1500);
console.log('touch released', JSON.stringify(await st(p)));
console.log('errs', p.errs.join('\n'));
await b.close();
