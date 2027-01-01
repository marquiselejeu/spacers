// Parcours d'un nouveau joueur avec de vraies entrées : souris, clavier, tactile. node tests/ui.mjs desk|phone
import { open, sleep } from './lib.mjs';
const phone = process.argv[2] === 'phone'; let bad = 0;
const ok = (n, v, info = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'KO  ', n, info); };
const { page, errs, close } = await open(phone ? { w: 812, h: 375, touch: true } : {});
page.setDefaultTimeout(8000);
const G = f => page.evaluate(f), act = s => (phone ? page.tap(s) : page.click(s));
const vis = id => page.evaluate(id => document.getElementById(id).classList.contains('show'), id);
const wait = f => page.waitForFunction(f, null, { timeout: 15000 }).then(() => true, () => false);
await act('#bStart'); ok('menu', await vis('menu'));
await act('#bPlay'); ok('proposition d’entraînement', await vis('first'));
await act('#fTuto'); ok('entraînement lancé', await G(() => spacers.game.state === 'play' && spacers.game.ph.title === 'Piloter') && await vis('coach'));
const y0 = await G(() => spacers.game.player.yaw);
if (phone) {
  const cdp = await page.context().newCDPSession(page), pt = async s => { const b = await page.locator(s).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const s = await pt('#stick'), f = await pt('#btnFire'), b = await pt('#btnBoost');
  const ev = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await ev('touchStart', [{ ...s, id: 1 }]); await ev('touchMove', [{ x: s.x + 50, y: s.y, id: 1 }]);
  await ev('touchStart', [{ x: s.x + 50, y: s.y, id: 1 }, { ...f, id: 2 }]); await ev('touchStart', [{ x: s.x + 50, y: s.y, id: 1 }, { ...f, id: 2 }, { ...b, id: 3 }]);
  ok('tourne à droite', await wait(() => spacers.game.player.ix > 0.5)); ok('feu + boost en même temps', await wait(() => spacers.game.stats.shots > 2 && spacers.game.player.boosting));
  await ev('touchEnd', []); ok('tout relâché', await wait(() => !spacers.input.fire && !spacers.input.boost && Math.abs(spacers.game.player.ix) < 0.05));
  await page.tap('#btnTurn'); ok('demi-tour', await wait(() => spacers.game.stats.uturns === 1)); await page.tap('#btnRoll'); ok('tonneau', await wait(() => spacers.game.stats.rolls === 1));
  await page.tap('#btnBomb'); ok('torpille', await wait(() => spacers.game.stats.bombs === 1));
} else {
  await page.mouse.move(1150, 360); await page.mouse.down(); ok('tourne à droite (souris)', await wait(() => spacers.game.player.ix > 0.6)); ok('tir', await wait(() => spacers.game.stats.shots > 2));
  await page.mouse.up(); await page.mouse.move(640, 360); ok('droit au centre', await wait(() => Math.abs(spacers.game.player.ix) < 0.05));
  await page.keyboard.down('ArrowLeft'); ok('tourne à gauche (clavier)', await wait(() => spacers.game.player.ix < -0.6)); await page.keyboard.up('ArrowLeft');
  await page.keyboard.down('ShiftLeft'); ok('boost', await wait(() => spacers.game.player.speed > 70)); await page.keyboard.up('ShiftLeft');
  await page.keyboard.press('r'); ok('demi-tour', await wait(() => spacers.game.stats.uturns === 1)); await page.keyboard.press('e'); ok('tonneau', await wait(() => spacers.game.stats.rolls === 1));
  await page.keyboard.press('b'); ok('torpille', await wait(() => spacers.game.stats.bombs === 1)); await page.keyboard.press('v'); ok('vue', await G(() => spacers.game.view === 'ext'));
}
for (let i = 0; i < 6; i++) { await act('#cSkip'); await sleep(60); }
ok('dernière étape', await G(() => spacers.game.phI === 6)); await act('#cSkip');
ok('fin de l’entraînement', await wait(() => document.getElementById('debrief').classList.contains('show')) && await G(() => spacers.save.tuto && spacers.save.credits >= 150));
await G(() => { spacers.save.credits = 1000; }); await act('#dShop');
await act('[data-buy=shield]'); await act('[data-t=sec]'); await sleep(50); await page.locator('[data-buy=essaim]').click({ force: true });
ok('solde insuffisant refusé', await G(() => spacers.save.credits === 700 && spacers.save.sec === 'torpille' && spacers.save.up.shield === 1));
await G(() => { spacers.save.credits = 3000; }); await act('[data-t=sec]'); await act('[data-buy=essaim]'); await act('[data-t=main]'); await act('[data-buy=plasma]');
ok('achats équipés', await G(() => spacers.save.sec === 'essaim' && spacers.save.main === 'plasma' && spacers.save.credits === 300));
await act('#sBack'); await act('#bPlay'); await act('.card[data-i="0"]'); await act('#bGo');
ok('mission avec équipement', await G(() => spacers.game.state === 'play' && spacers.game.player.max === 125 && spacers.game.load.weapon.id === 'plasma'));
// toutes les armes et secondaires tirent sans erreur
const r = await G(async () => { const { game: g, input } = spacers, S = await import('./js/shop.js'); g.frame = () => {}; const out = {};
  for (const w of S.WEAPONS) for (const s of S.SECONDARIES) { g.start(spacers.MISSIONS[0], 1, { ...S.loadout({}), weapon: w, secondary: s }); input.fire = true; for (let i = 0; i < 400; i++) { g.player.shield = 100; g.player.tier = 1 + (i % 3); if (i % 60 === 30) { input.bomb = true; g.player.bombs = 2; } g.update(1 / 40); } out[w.id + '+' + s.id] = g.stats.shots; } input.fire = false; return out; });
ok('12 combinaisons d’armes', Object.values(r).every(n => n > 10), JSON.stringify(r));
await page.evaluate(() => spacers.game.hooks.onPause()); await act('#pHelp'); ok('aide depuis la pause', await vis('help')); await act('#hClose'); await act('#pResume'); ok('reprise', await G(() => spacers.game.state === 'play'));
// ancienne sauvegarde
await page.evaluate(() => localStorage.setItem('spacers.v1', JSON.stringify({ unlocked: 3, best: { 1: { total: 5, rank: 'C' } }, settings: {} }))); await page.reload(); await page.waitForFunction(() => window.spacers);
ok('ancienne sauvegarde reprise', await G(() => spacers.save.camp === 3 && spacers.save.best[1].total === 5));
ok('aucune erreur', !errs.length, errs.slice(0, 3).join('\n')); await close(); process.exit(bad ? 1 : 0);
