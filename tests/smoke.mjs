import puppeteer from 'puppeteer-core';
const [,, mission = '0', secs = '20', fromBoss = '0', w = '1280', h = '720', out = '/tmp/shot'] = process.argv;
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
await page.setViewport({ width: +w, height: +h });
const errs = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
await page.goto('http://localhost:8123/', { waitUntil: 'domcontentloaded' });
await new Promise(r => setTimeout(r, 1500));
await page.screenshot({ path: out + '-title.png' });
await page.click('#bPlay');
await page.evaluate((m, b) => window.spacers.launch(+m, b === '1'), mission, fromBoss);
// pilote auto : se déplace et tire en continu
await page.keyboard.down('Space');
const t0 = Date.now(); let k = 0;
const dirs = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'];
while (Date.now() - t0 < +secs * 1000) {
  const d = dirs[k++ % 4];
  await page.keyboard.down(d); await new Promise(r => setTimeout(r, 700)); await page.keyboard.up(d);
  if (k % 6 === 0) await page.keyboard.press('KeyB');
  if (k % 5 === 0) await page.keyboard.press('ShiftLeft');
  if (k % 8 === 0) await page.screenshot({ path: `${out}-play${k}.png` });
}
const st = await page.evaluate(() => { const g = window.spacers.game; g.player.inv = 0; return { state: g.state, t: g.t.toFixed(1), score: g.stats.score, kills: g.stats.kills, shield: g.player.shield, enemies: g.enemies.length, boss: !!g.boss, fps: 0 }; });
await page.screenshot({ path: out + '-end.png' });
console.log(JSON.stringify(st));
console.log(errs.slice(0, 20).join('\n'));
await browser.close();
