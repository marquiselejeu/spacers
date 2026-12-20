import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setViewport({width:1280,height:720});
const errs=[]; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8123/', { waitUntil: 'domcontentloaded' }); await new Promise(r=>setTimeout(r,1500));
await p.evaluate(() => { spacers.launch(1); const g = spacers.game; g.t = 22.5; setInterval(()=>{g.player.inv=1;},100); });
const seen = [];
for (let i=0;i<12;i++){ await new Promise(r=>setTimeout(r,500)); seen.push(await p.evaluate(()=>spacers.game.enemies.filter(e=>e.kind==='dart').map(e=>Math.round(e.pos.z)).join(','))); }
await p.screenshot({path:'/tmp/darts.png'});
console.log(seen.join(' | ')); console.log(errs.join('\n')); await b.close();
