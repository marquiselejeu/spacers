// Joueur passif (tir continu, petits déplacements aléatoires, tonneau/bombe parfois) sans invulnérabilité.
import { open, sleep } from './lib.mjs';
const mi = +process.argv[2], fromBoss = process.argv[3] === '1';
const { browser, page, errs } = await open();
await page.evaluate((i, b) => window.spacers.launch(i, b), mi, fromBoss);
await page.evaluate(() => { const g = window.spacers.game; window.__dmg = {}; const h = g.hurtPlayer.bind(g); g.hurtPlayer = (n, src) => { const r = h(n, src); if (r) window.__dmg[src] = (window.__dmg[src] || 0) + n; return r; }; });
await page.keyboard.down('Space');
const dirs = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'];
const t0 = Date.now(); let k = 0, s;
while (Date.now() - t0 < 230000) {
  const d = dirs[Math.floor(Math.random() * 4)];
  if (process.argv[4] !== 'still') { await page.keyboard.down(d); await sleep(400); await page.keyboard.up(d); } else await sleep(400); await sleep(400);
  if (++k % 9 === 0) await page.keyboard.press('ShiftLeft');
  s = await page.evaluate(() => { const g = window.spacers.game; return { st: g.state, t: +g.t.toFixed(0), sh: Math.round(g.player.shield), w: g.player.weapon, bombs: g.player.bombs, boss: g.boss ? g.boss.parts.map(p => Math.max(0, Math.round(p.hp))).join(',') : '', cargo: g.cargos.map(c => Math.round(c.hp)).join('/'), wing: g.wing.map(w => w.out ? 'X' : w.hp).join('/'), dmg: JSON.stringify(window.__dmg), acc: (g.stats.hits / Math.max(1, g.stats.shots)).toFixed(2) }; });
  if (s.sh < 40 && s.bombs > 0 && k % 3 === 0) await page.keyboard.press('KeyB');
  if (k % 10 === 0) console.log(JSON.stringify(s));
  if (s.st !== 'play') break;
}
console.log('END', JSON.stringify(s));
console.log('ERRS:\n' + errs.join('\n'));
await browser.close();
