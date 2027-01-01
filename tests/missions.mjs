// Joue les cinq missions, l'entraînement et la patrouille avec le pilote automatique.
// node tests/missions.mjs [index|tuto|patrol|all] [essais] [skill]
import { open, installBot } from './lib.mjs';
const [which = 'all', tries = '1', skill = '0.7'] = process.argv.slice(2);
const { page, errs, close } = await open({ w: 640, h: 360 });
await installBot(page);
await page.evaluate(() => { spacers.game.frame = () => {}; spacers.game.hooks.onEnd = () => {}; });
for (const k of which === 'all' ? ['tuto', 0, 1, 2, 3, 4, 'patrol'] : [which]) for (let i = 0; i < +tries; i++) {
  const r = await page.evaluate(([k, skill]) => {
    if (k === 'tuto') spacers.tutorial(); else if (k === 'patrol') spacers.patrol(); else { const n = +k; Object.assign(spacers.save, { up: { shield: Math.min(4, Math.ceil(n * 0.7)), power: Math.min(4, Math.floor(n * 0.7)), engine: n > 2 ? 1 : 0 } }); spacers.launch(n); }
    const marks = []; let r, total = 0;
    while (total < 900) { r = bot(10, { skill }); total += r.t; if (marks.at(-1)?.[0] !== r.phase) marks.push([r.phase, total]); if (r.state !== 'play') break; }
    r.total_t = total; r.marks = marks.map(m => m.join('@')).join(' '); return r;
  }, [k, +skill]);
  console.log(k, JSON.stringify(r));
}
console.log(errs.length ? 'ERREURS\n' + errs.slice(0, 5).join('\n') : 'aucune erreur');
await close();
