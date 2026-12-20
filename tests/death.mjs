import { open, sleep } from './lib.mjs';
const { browser, page, errs } = await open();
const st = () => page.evaluate(() => ({ st: window.spacers.game.state, shown: [...document.querySelectorAll('.screen.show')].map(e => e.id).join(','), title: document.getElementById('dTitle').textContent, btns: [...document.querySelectorAll('#dBtns button')].map(b => b.id).join(','), rp: document.getElementById('radio').className }));
// 1. mort au boss
await page.evaluate(() => window.spacers.launch(0, true));
await sleep(3000);
await page.evaluate(() => { const g = window.spacers.game; g.player.inv = 0; g.player.shield = 5; g.hurtPlayer(10, 'ram'); });
await page.waitForSelector('#debrief.show', { timeout: 20000 }); await sleep(300);
console.log('death@boss', JSON.stringify(await st()));
await page.screenshot({ path: '/tmp/shots/death-boss.png' });
await page.click('#dBoss'); await sleep(1500);
console.log('after dBoss', JSON.stringify(await page.evaluate(() => ({ st: window.spacers.game.state, t: window.spacers.game.t, boss: !!window.spacers.game.boss }))));
// 2. mort en début de mission
await page.evaluate(() => window.spacers.launch(0, false));
await sleep(1500);
await page.evaluate(() => { const g = window.spacers.game; g.player.inv = 0; g.player.shield = 5; g.hurtPlayer(10, 'ram'); });
await page.waitForSelector('#debrief.show', { timeout: 20000 }); await sleep(300);
console.log('death early', JSON.stringify(await st()));
// 3. convoi détruit
await page.evaluate(() => window.spacers.launch(1, false));
await sleep(1500);
await page.evaluate(() => { const g = window.spacers.game; for (const c of g.cargos) g.hitCargo(c, 200); });
await page.waitForSelector('#debrief.show', { timeout: 20000 }); await sleep(300);
console.log('convoy', JSON.stringify(await st()), await page.$eval('#dText', e => e.textContent));
await page.screenshot({ path: '/tmp/shots/convoy-fail.png' });
// 4. pause / reprise / options
await page.evaluate(() => window.spacers.launch(0, false));
await sleep(1500);
await page.keyboard.press('Escape'); await sleep(300);
console.log('esc', JSON.stringify(await st()));
const t1 = await page.evaluate(() => window.spacers.game.t); await sleep(800);
console.log('t frozen', t1 === await page.evaluate(() => window.spacers.game.t));
await page.keyboard.press('Escape'); await sleep(300);
console.log('esc2', JSON.stringify(await st()));
await page.keyboard.press('KeyP'); await sleep(300);
console.log('P', JSON.stringify(await st()));
await page.keyboard.press('KeyP'); await sleep(300);
console.log('P again', JSON.stringify(await st()));
await page.keyboard.press('KeyP'); await sleep(300);
await page.click('#pOpt'); await sleep(300);
console.log('opt', JSON.stringify(await st()));
await page.screenshot({ path: '/tmp/shots/options.png' });
await page.click('#oAuto'); await page.click('#oClose'); await sleep(300);
console.log('closeopt', JSON.stringify(await st()), await page.evaluate(() => JSON.parse(localStorage.getItem('spacers.v1')).settings));
await page.keyboard.press('Escape'); await sleep(300);
console.log('esc from pause after opt', JSON.stringify(await st()));
await sleep(1000);
console.log('ERRS:\n' + errs.join('\n'));
await browser.close();
