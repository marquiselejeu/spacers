import puppeteer from 'puppeteer-core';
import fs from 'fs';
const three = fs.readFileSync('/home/user/spacers/node_modules/three/build/three.module.min.js');
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
async function run(w, h, touch, tag) {
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, hasTouch: touch, isMobile: touch });
  await p.setRequestInterception(true);
  p.on('request', r => r.url().includes('cdn.jsdelivr.net/npm/three') ? r.respond({ status: 200, contentType: 'application/javascript', body: three, headers: { 'Access-Control-Allow-Origin': '*' } }) : r.url().includes('fonts.g') ? r.abort() : r.continue());
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('requestfailed', r => { if (!r.url().includes('fonts')) errs.push('fail ' + r.url()); });
  p.on('response', r => { if (r.status() >= 400 && !r.url().includes('voices')) errs.push(r.status() + ' ' + r.url()); });
  await p.goto('http://localhost:8123/', { waitUntil: 'domcontentloaded' }); await new Promise(r => setTimeout(r, 2500));
  await p.screenshot({ path: `/tmp/art-${tag}-title.jpg`, type: 'jpeg' });
  await p.evaluate(() => document.getElementById('bPlay').click()); await new Promise(r => setTimeout(r, 400));
  await p.evaluate(() => document.querySelector('.card').click()); await new Promise(r => setTimeout(r, 2500));
  await p.screenshot({ path: `/tmp/art-${tag}-brief.jpg`, type: 'jpeg' });
  await p.evaluate(() => { spacers.launch(0); const g = spacers.game; setInterval(() => g.player.inv = 1, 100); g.t = 21; });
  await new Promise(r => setTimeout(r, 2500));
  await p.screenshot({ path: `/tmp/art-${tag}-radio.jpg`, type: 'jpeg' });
  await p.evaluate(() => { const g = spacers.game; g.finish(true); g.endT = 0; });
  await new Promise(r => setTimeout(r, 1500));
  await p.screenshot({ path: `/tmp/art-${tag}-debrief.jpg`, type: 'jpeg' });
  console.log(tag, errs.join('\n'));
  await p.close();
}
await run(1280, 720, false, 'desk');
await run(390, 844, true, 'phone');
await b.close();
