// Enchaînement des écrans, radio, aide, atelier, sauvegarde.
import { Game } from './game.js';
import { input, bindInput, enableTilt, recenterTilt, releaseAll } from './input.js';
import { MISSIONS, CAST, LINES, WINGMEN, MOOD, patrol } from './data.js';
import { initAudio, sfx, playMusic, speak, stopVoice, settings, applySettings } from './audio.js';
import { portrait, portraitImg } from './portraits.js';
import { UPGRADES, WEAPONS, SECONDARIES, PAINTS, level, owns, loadout } from './shop.js';
import { TUTORIAL, TIPS, txt } from './tuto.js';

const $ = id => document.getElementById(id);
const screens = ['title', 'menu', 'first', 'help', 'shop', 'select', 'briefing', 'pause', 'options', 'debrief'];
let shown = 'title';
const show = id => { shown = id; screens.forEach(s => $(s).classList.toggle('show', s === id)); };
const nf = n => n.toLocaleString('fr-FR');

// ---------- sauvegarde ----------
// camp : nombre de missions débloquées, dans l'ordre de la campagne (les anciennes parties avaient « unlocked »).
const KEY = 'spacers.v1';
const save = { best: {}, settings: {}, credits: 0, up: {}, owned: [], main: 'lance', sec: 'torpille', paint: 'origine', tips: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
function migrate() {
  if (!save.camp) save.camp = save.best?.[3] ? MISSIONS.length : Math.max(1, Math.min(3, save.unlocked || 1));
  delete save.unlocked;
}
migrate();
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(d => { if (d?.save) { Object.assign(save, d.save); migrate(); loadSettings(); refreshMenu(); } });
hot?.snapshot?.(() => ({ save }));
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }
function loadSettings() {
  Object.assign(settings, { voice: save.settings.voice ?? settings.voice, music: save.settings.music ?? settings.music, sfx: save.settings.sfx ?? settings.sfx });
  if (typeof save.settings.autoFire2 === 'boolean') input.autoFire = save.settings.autoFire2;
  input.invertY = !!save.settings.invertY;
}
loadSettings();

// ---------- HUD ----------
const ui = {
  root: document.body, hud2d: $('hud2d'), radar: $('radar'),
  score: $('score'), combo: $('combo'), gems: $('gems'), goal: $('goal'), shield: $('shield'), shieldFill: $('shieldFill'), boost: $('boost'), boostFill: $('boostFill'),
  bombs: $('bombs'), bombN: $('bombN'), weapon: $('weapon'), progFill: $('progFill'), allyName: $('allyName'),
  bossBar: $('bossBar'), bossName: $('bossName'), bossFill: $('bossFill'), damage: $('damage'), flash: $('flash'),
  btnBomb: $('btnBomb'), btnRoll: $('btnRoll'), btnFire: $('btnFire'), btnBoost: $('btnBoost'), btnTurn: $('btnTurn'), btnPause: $('btnPause'), stick: $('stick'), knob: $('knob'),
};
$('wings').innerHTML = WINGMEN.map(id => `<div title="${CAST[id].call}">${portraitImg(id)}<span class="hp"><i></i></span></div>`).join('');
ui.wings = [...$('wings').children];
ui.allyBars = [...document.querySelectorAll('.cargo .bar i')];
if (input.touch) document.body.classList.add('touch');

// ---------- radio ----------
const radio = { q: [], busy: false, gen: 0 };
function radioPush(id, prio = 1) {
  if (!LINES[id]) return;
  if (prio >= 3) radio.q.unshift({ id, prio }); else radio.q.push({ id, prio });
  // on évite l'embouteillage : on jette les bavardages les moins importants
  while (radio.q.length > 3) {
    const i = radio.q.findIndex(x => x.prio <= 1);
    if (i < 0) { radio.q.splice(3); break; }
    radio.q.splice(i, 1);
  }
  if (!radio.busy) radioNext();
}
async function radioNext() {
  const item = radio.q.shift();
  const box = $('radio');
  if (!item) { radio.busy = false; box.classList.remove('show'); return; }
  radio.busy = true;
  const gen = radio.gen;
  const [who, text] = LINES[item.id];
  const c = CAST[who];
  box.style.setProperty('--rc', c.color);
  const pid = MOOD[item.id] || who;
  $('rPic').src = portrait(pid); $('rPic').dataset.portrait = pid;
  $('rName').textContent = `${c.call}`;
  box.classList.add('show');
  const tx = $('rText'); tx.textContent = '';
  let i = 0;
  const typer = setInterval(() => { if (gen !== radio.gen) return clearInterval(typer); i += 2; tx.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typer); }, 22);
  const minT = new Promise(r => setTimeout(r, 1100 + text.length * (settings.voice ? 30 : 55)));
  await Promise.all([speak(item.id), minT]);
  clearInterval(typer);
  if (gen !== radio.gen) return;
  tx.textContent = text;
  await new Promise(r => setTimeout(r, 350));
  if (gen === radio.gen) radioNext();
}
function radioClear() { radio.q = []; radio.gen++; radio.busy = false; stopVoice(); $('radio').classList.remove('show'); }

let warnT;
function warn(text) {
  const w = $('warn'); w.textContent = text; w.classList.add('show');
  clearTimeout(warnT); warnT = setTimeout(() => w.classList.remove('show'), 1800);
}

// ---------- pastilles d'aide ----------
const coach = { q: [], t: null };
function coachShow(html, title) {
  const c = $('coach'); c.classList.toggle('tuto', !!title);
  $('cTitle').textContent = title || ''; $('cText').innerHTML = html; c.classList.add('show');
}
function coachClear() { coach.q = []; clearTimeout(coach.t); coach.t = null; $('coach').classList.remove('show'); }
function tip(id) {
  if (save.settings.tips === false || save.tips[id] || !TIPS[id] || game.mission?.solo) return;
  save.tips[id] = 1; persist();
  coach.q.push(id); if (!coach.t) tipNext();
}
function tipNext() {
  const id = coach.q.shift(); if (!id) { coach.t = null; return; }
  const h = txt(TIPS[id]); coachShow(h);
  coach.t = setTimeout(() => { $('coach').classList.remove('show'); coach.t = setTimeout(tipNext, 1500); }, 3200 + h.length * 38);
}
function onPhase(ph, i) {
  if (ph.type === 'tuto') { clearTimeout(coach.t); coachShow(txt(ph.text), `${ph.title} · ${i + 1}/${TUTORIAL.phases.length}`); }
  else if (i === 0) setTimeout(() => { if (game.state === 'play') tip('objectif'); }, 2500);
  else if (i === 1) setTimeout(() => { if (game.state === 'play') { tip('torpille'); tip('eclats'); } }, 9000);
}

// ---------- jeu ----------
const game = new Game($('c'), ui, { radio: radioPush, warn, tip, phase: onPhase, onPause: () => pause(), onEnd: r => debrief(r) });
bindInput($('c'), ui);
game.setView(save.settings.view || 'cockpit');

let run = { mission: MISSIONS[0], index: 0 };   // mission en cours
let last = performance.now();
function loop(now) {
  const dt = (now - last) / 1000; last = now;
  game.frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
game.attract();

function setPlaying(on) {
  document.body.classList.toggle('playing', on);
  $('hud').classList.toggle('show', on);
}
const paint = () => loadout(save).paint;

// ---------- menu principal ----------
function refreshMenu() {
  const next = MISSIONS[Math.min(save.camp, MISSIONS.length) - 1], done = !!save.best[3];
  $('mCamp').textContent = done ? 'Campagne terminée · rejoue les missions' : save.camp > 1 || save.best[1] ? `Continuer · mission ${next.ord}, ${next.name}` : 'Commencer l’histoire';
  $('mTuto').textContent = save.tuto ? 'Terminé · à refaire quand tu veux' : 'Recommandé pour débuter';
  $('mPatrol').textContent = save.patrol ? `Record : vague ${save.patrol.wave} · ${nf(save.patrol.total)}` : 'Tiens le plus longtemps possible';
  const can = UPGRADES.some(u => level(save, u.id) < u.cost.length && u.cost[level(save, u.id)] <= save.credits);
  $('mShop').textContent = `◆ ${nf(save.credits)}${can ? ' · amélioration disponible' : ''}`;
}
function openMenu() {
  radioClear(); coachClear(); setPlaying(false); briefRun++;
  game.attract('attract', paint()); refreshMenu(); show('menu'); playMusic('menu');
}
function openSelect() {
  game.attract('attract', paint());
  $('cards').innerHTML = MISSIONS.map((m, i) => {
    const b = save.best[m.id], locked = m.ord > save.camp;
    return `<button class="card" data-i="${i}" ${locked ? 'disabled' : ''}>
      <span class="num">Mission ${m.ord}</span><h3>${m.name}</h3><span class="pl">${m.place}</span>
      <span class="best">${locked ? 'Verrouillée' : b ? `Meilleur : ${nf(b.total)} · rang ${b.rank}` : 'Nouvelle mission'}</span></button>`;
  }).join('');
  $('cards').querySelectorAll('.card').forEach(c => c.onclick = () => { if (!c.disabled) { sfx.ui(); openBriefing(+c.dataset.i); } });
  $('bShop2').textContent = `Atelier · ◆ ${nf(save.credits)}`;
  show('select'); playMusic('menu');
}
const LANDSCAPE_ART = new Set([1, 2, 3, 4, 5]); // missions qui ont une illustration assets/briefing/mission<id>.jpg

let briefRun = 0;
async function openBriefing(i) {
  const m = MISSIONS[i]; run = { mission: m, index: i };
  $('bPortrait').src = portrait('varga'); $('bPortrait').dataset.portrait = 'varga';
  $('bTitle').textContent = `Mission ${m.ord} · ${m.name}`;
  $('bPlace').textContent = m.place;
  $('bObj').innerHTML = m.objectives.map(o => `<li>${o}</li>`).join('');
  $('bSquad').innerHTML = WINGMEN.map(id => `<div>${portraitImg(id)}<span><b style="color:${CAST[id].color}">${CAST[id].call.split(' · ')[0]}</b><br>${CAST[id].name}</span></div>`).join('');
  const bg = $('briefing'), cur = ++briefRun;
  bg.classList.remove('has-art');
  game.attract('attract', paint());
  if (LANDSCAPE_ART.has(m.id)) {
    const art = new Image();
    art.onload = () => { if (cur !== briefRun) return; bg.style.setProperty('--art', `url(${art.src})`); bg.classList.add('has-art'); };
    art.src = `assets/briefing/mission${m.id}.jpg`;
  } else game.world.setLook({ ...m.look, vigilant: m.id === 5 ? [game.player.pos.x + 45, game.player.pos.y - 14, game.player.pos.z - 130] : null }, game.player.pos);
  show('briefing'); bg.scrollTop = 0;
  playMusic('menu');
  const box = $('btext'); box.innerHTML = '';
  for (let k = 0; k < m.briefing.length; k++) {
    if (cur !== briefRun) return;
    const p = document.createElement('p'); box.appendChild(p);
    const text = m.briefing[k];
    let j = 0;
    const typer = setInterval(() => { j += 2; p.textContent = text.slice(0, j); if (j >= text.length) clearInterval(typer); }, 18);
    await Promise.all([speak(m.briefIds[k]), new Promise(r => setTimeout(r, 600 + text.length * (settings.voice ? 20 : 34)))]);
    clearInterval(typer); p.textContent = text;
  }
}

function launch(phase = 0) {
  briefRun++; stopVoice(); radioClear(); coachClear(); releaseAll();
  sfx.uiGo();
  show(null); setPlaying(true);
  recenterTilt();
  const L = loadout(save);
  $('bombLbl').textContent = { torpille: 'Torpille', essaim: 'Missiles', onde: 'Onde' }[L.secondary.id];
  game.start(run.mission, phase, L);
  last = performance.now();
}
function startTutorial() { run = { mission: TUTORIAL, index: -1 }; launch(0); }
function startPatrol() { run = { mission: patrol(), index: -2 }; launch(0); }

function pause() {
  if (game.state !== 'play') return;
  game.state = 'paused'; radioClear(); releaseAll();
  $('coach').classList.remove('show');
  $('pGoal').textContent = game.goalTxt ? 'Objectif : ' + game.goalTxt : '';
  show('pause');
}
function resume() {
  show(null); releaseAll(); initAudio(); game.state = 'play'; last = performance.now();
  if (game.ph?.type === 'tuto') onPhase(game.ph, game.phI);
}

// ---------- comment jouer ----------
function openHelp(from) {
  helpReturn = from;
  const T = input.touch;
  const keys = T
    ? [['Joystick', 'Tourner dans toutes les directions. Le vaisseau avance seul.'], ['Feu', 'Garder appuyé pour tirer, munitions infinies.'], ['Boost', 'Garder appuyé pour foncer, tant que la jauge orange tient.'], ['Demi-tour', 'Se retourner d’un coup.'], ['Tonneau', 'Se décaler et renvoyer les tirs.'], ['Bouton jaune', 'Arme secondaire, charges limitées.'], ['Options', 'Piloter en inclinant le téléphone, vue extérieure, tir automatique.']]
    : [['Souris ou flèches / ZQSD', 'Tourner dans toutes les directions. Le vaisseau avance seul.'], ['Clic gauche ou Espace', 'Tirer, munitions infinies.'], ['Maj', 'Boost, tant que la jauge orange tient.'], ['R ou clic molette', 'Demi-tour.'], ['E ou C', 'Tonneau : se décaler et renvoyer les tirs.'], ['Clic droit ou B', 'Arme secondaire, charges limitées.'], ['V', 'Vue cockpit ou extérieure.'], ['Échap', 'Pause.']];
  const dl = l => `<dl class="keys">${l.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  $('helpBody').innerHTML = `
    <h3>Le but</h3><p>Tu es Comète 1, à la tête de l’escadrille du Vigilant. À chaque mission, remplis les objectifs écrits en haut de l’écran, puis abats le boss. Ne laisse pas ton bouclier tomber à zéro. Les éclats ◆ gagnés servent à améliorer ton vaisseau à l’atelier.</p>
    <h3>Commandes</h3>${dl(keys)}
    <h3>À l’écran</h3>${dl([['Viseur', 'Il devient rouge quand une cible est verrouillée : tire, les tirs se corrigent seuls.'], ['Losange jaune', 'Ton objectif, avec sa distance.'], ['Flèches roses', 'Ennemis hors de ta vue.'], ['Carré rouge', 'Ennemi qui poursuit un ailier : abats-le à temps.'], ['Radar', 'Ta direction est en haut. Rose : ennemis. Jaune : objectif. Vert : alliés à protéger.']])}
    <h3>La Nuée</h3>${dl([['Éclat-chasseur', 'Petit, nombreux, fragile.'], ['Dard', 'Rapide, aime se placer dans ton dos.'], ['Ruche', 'Lente, pond des chasseurs tant qu’elle vit.'], ['Mine', 'Te suit quand tu passes près d’elle.'], ['Colosse', 'Bombardier blindé, vise les alliés.'], ['Tourelle', 'Fixe, tire par rafales de trois.'], ['Boss', 'Détruis les cristaux cerclés de jaune, puis le cœur.']])}
    <h3>Bonus</h3>${dl([['S', 'Répare le bouclier.'], ['L', 'Ajoute des canons jusqu’à la fin de la mission.'], ['T', 'Une charge d’arme secondaire.']])}
    <h3>Marquer plus</h3><p>Enchaîne les ennemis sans pause pour faire monter le multiplicateur, sauve tes ailiers et finis avec un bouclier haut.</p>`;
  show('help'); $('help').scrollTop = 0;
}
let helpReturn = 'menu';

// ---------- atelier ----------
let shopReturn = openMenu, tab = 'up';
function shopSay(id) {
  const [who, t] = LINES[id]; $('shopPic').src = portrait(MOOD[id] || who); $('shopPic').dataset.portrait = MOOD[id] || who; $('shopTxt').textContent = t;
  stopVoice(); speak(id);
}
function openShop(back) {
  shopReturn = back; briefRun++; stopVoice();
  game.attract('hangar', paint()); show('shop'); renderShop(); shopSay('shop_hello'); playMusic('menu');
}
const pips = (n, max) => `<div class="pips">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</div>`;
function renderShop() {
  $('purse').textContent = `◆ ${nf(save.credits)}`;
  $('tabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  const btn = (id, cost) => `<button class="buy" data-buy="${id}" ${cost > save.credits ? 'aria-disabled="true" style="opacity:.5"' : ''}>◆ ${nf(cost)}</button>`;
  let html = '';
  if (tab === 'up') html = UPGRADES.map(u => {
    const l = level(save, u.id);
    return `<div class="item"><div><h3>${u.name}</h3><p>${u.desc}</p>${pips(l, u.cost.length)}</div>${l >= u.cost.length ? '<button disabled>Au max</button>' : btn(u.id, u.cost[l])}</div>`;
  }).join('');
  else {
    const list = { main: WEAPONS, sec: SECONDARIES, paint: PAINTS }[tab], cur = loadout(save)[{ main: 'weapon', sec: 'secondary', paint: 'paint' }[tab]].id;
    html = list.map(w => {
      const on = w.id === cur, sw = w.hull !== undefined ? `<span class="sw" style="background:#${w.hull.toString(16).padStart(6, '0')}"></span><span class="sw" style="background:#${w.trim.toString(16).padStart(6, '0')}"></span>` : '';
      const st = w.stats ? `<div class="st"><span>Dégâts</span>${pips(w.stats[0], 5)}<span>Cadence</span>${pips(w.stats[1], 5)}<span>Portée</span>${pips(w.stats[2], 5)}</div>` : '';
      return `<div class="item ${on ? 'on' : ''}"><div><h3>${sw}${w.name}</h3>${w.desc ? `<p>${w.desc}</p>` : ''}${st}</div>${on ? '<button disabled>Équipé</button>' : owns(save, w.id) ? `<button data-eq="${w.id}">Équiper</button>` : btn(w.id, w.cost)}</div>`;
    }).join('');
  }
  const top = $('items').scrollTop; $('items').innerHTML = html; $('items').scrollTop = top;
}
$('items').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const slot = { main: 'main', sec: 'sec', paint: 'paint' }[tab];
  if (b.dataset.eq) { save[slot] = b.dataset.eq; sfx.ui(); }
  else if (b.dataset.buy) {
    const id = b.dataset.buy, u = UPGRADES.find(x => x.id === id), item = [...WEAPONS, ...SECONDARIES, ...PAINTS].find(x => x.id === id);
    const cost = u ? u.cost[level(save, id)] : item.cost;
    if (cost > save.credits) { sfx.nope(); shopSay('shop_poor'); return; }
    save.credits -= cost;
    if (u) save.up = { ...save.up, [id]: level(save, id) + 1 }; else { save.owned = [...save.owned, id]; save[slot] = id; }
    sfx.buy(); shopSay('shop_buy');
  }
  persist(); game.attract('hangar', paint()); renderShop();
});
$('tabs').addEventListener('click', e => { const t = e.target.dataset.t; if (t) { tab = t; sfx.ui(); $('items').scrollTop = 0; renderShop(); } });

// ---------- options ----------
let optReturn = 'menu';
function openOptions(from) {
  optReturn = from;
  $('oVoice').checked = settings.voice;
  $('oMusic').value = settings.music; $('oSfx').value = settings.sfx;
  $('oAuto').checked = input.autoFire; $('oInv').checked = input.invertY; $('oTips').checked = save.settings.tips !== false;
  $('oCockpit').checked = game.view === 'cockpit';
  $('oTilt').checked = input.tilt;
  show('options');
}
function saveOpts(e) {
  if (e?.target?.id === 'oTips' && $('oTips').checked) save.tips = {}; // on les remontre
  settings.voice = $('oVoice').checked;
  settings.music = +$('oMusic').value; settings.sfx = +$('oSfx').value;
  input.autoFire = $('oAuto').checked; input.invertY = $('oInv').checked;
  game.setView($('oCockpit').checked ? 'cockpit' : 'ext');
  save.settings = { voice: settings.voice, music: settings.music, sfx: settings.sfx, autoFire2: input.autoFire, invertY: input.invertY, tips: $('oTips').checked, view: game.view, tilt: $('oTilt').checked };
  applySettings(); persist();
}
['oVoice', 'oMusic', 'oSfx', 'oAuto', 'oCockpit', 'oInv', 'oTips'].forEach(id => $(id).addEventListener('input', saveOpts));
// l'inclinaison demande une autorisation sur iPhone : elle doit partir d'un geste
$('oTilt').addEventListener('change', async () => {
  const on = $('oTilt').checked;
  const r = await enableTilt(on);
  document.body.classList.toggle('tilt', r === 'on');
  $('tiltMsg').textContent = r === 'on' ? 'Inclinaison active. La position du téléphone au décollage sert de neutre.'
    : r === 'denied' ? 'Autorisation refusée : le joystick reste actif.'
    : r === 'none' ? 'Les capteurs de mouvement ne sont pas disponibles dans cette fenêtre. Le joystick reste actif.' : '';
  if (r !== 'on') $('oTilt').checked = false;
  saveOpts();
});

// ---------- débriefing ----------
function debrief(r) {
  setPlaying(false); radioClear(); coachClear();
  const m = r.mission, tuto = m === TUTORIAL, pat = !!m.endless;
  if (tuto) { save.tuto = true; if (!save.tutoPaid && r.win) { save.tutoPaid = true; r.credits = 150; } else r.credits = 0; }
  save.credits += r.credits;
  const good = r.win || pat, vp = good ? 'varga-fiere' : 'varga-alerte';
  $('dPortrait').src = portrait(vp); $('dPortrait').dataset.portrait = vp;
  const lastM = run.index === MISSIONS.length - 1;
  setDebriefArt(!good ? 'defaite' : lastM ? 'fin' : 'victoire');
  const rows = [['Score', nf(r.score)], ['Ennemis abattus', r.kills]];
  let btns = '', text, say;
  if (tuto) {
    $('dTitle').textContent = 'Entraînement terminé'; $('dRank').textContent = '✓'; $('dRank').className = 'rank';
    text = 'Vous savez piloter, tirer, esquiver et vous retourner. La ceinture de Méros vous attend, Comète 1.'; say = 't_end';
    btns = '<button id="dCamp">Première mission</button><button id="dRetry" class="ghost">Refaire</button>';
  } else if (pat) {
    const wave = r.phase + 1, rec = !save.patrol || r.total > save.patrol.total;
    if (rec) save.patrol = { wave, total: r.total };
    $('dTitle').textContent = rec ? 'Patrouille terminée · nouveau record' : 'Patrouille terminée'; $('dRank').textContent = wave; $('dRank').className = 'rank ' + (rec ? 'S' : '');
    rows.unshift(['Vague atteinte', wave]); rows.push(['Meilleur combo', r.maxCombo], ['Ailiers sauvés', `${r.saved} / ${r.dangers}`]);
    text = LINES.pat_end[1]; say = 'pat_end'; btns = '<button id="dRetry">Repartir</button>';
  } else if (r.win) {
    $('dTitle').textContent = `Mission accomplie · ${m.name}`; $('dRank').textContent = r.rank; $('dRank').className = 'rank ' + r.rank;
    rows.push(['Précision', Math.round(r.acc * 100) + ' %'], ['Meilleur combo', r.maxCombo], ['Ailiers sauvés', `${r.saved} / ${r.dangers}`], ['Escadrille en vol', `${3 - r.out} / 3`]);
    if (m.id === 2) rows.push(['Cargos sauvés', `${r.allies} / 3`]);
    rows.push(['Bonus', '+' + nf(r.bonus)]);
    text = m.debrief; say = m.debriefId;
    const best = save.best[m.id];
    if (!best || r.total > best.total) save.best[m.id] = { total: r.total, rank: r.rank };
    save.camp = Math.max(save.camp, Math.min(MISSIONS.length, m.ord + 1));
    btns = (lastM ? '' : '<button id="dNext">Mission suivante</button>') + `<button id="dRetry" ${lastM ? '' : 'class="ghost"'}>Rejouer</button>`;
  } else {
    $('dTitle').textContent = 'Mission échouée'; $('dRank').textContent = '✕'; $('dRank').className = 'rank';
    say = r.reason === 'convoy' ? 'fail_convoy' : r.reason === 'vigilant' ? 'fail_vigilant' : 'fail_1'; text = LINES[say][1];
    rows.push(['Étape atteinte', `${r.phase + 1} / ${m.phases.length}`]);
    btns = (r.phase > 0 ? '<button id="dCheck">Reprendre à cette étape</button>' : '') + `<button id="dRetry" ${r.phase > 0 ? 'class="ghost"' : ''}>Recommencer</button>`;
  }
  $('dStats').innerHTML = rows.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('') + (r.win && !tuto ? `<span class="tot">Total</span><span class="tot">${nf(r.total)}</span>` : '');
  $('dText').textContent = text;
  $('dGain').style.display = r.credits ? '' : 'none';
  $('dGain').innerHTML = `<span>Éclats gagnés${save.credits !== r.credits ? ` · tu en as ${nf(save.credits)}` : ''}</span><b>+ ◆ ${nf(r.credits)}</b>`;
  $('dBtns').innerHTML = btns + '<button id="dShop" class="ghost">Atelier</button><button id="dMenu" class="ghost">Menu</button>';
  persist(); speak(say);
  show('debrief'); $('debrief').scrollTop = 0;
  const on = (id, f) => { const b = $(id); if (b) b.onclick = () => { sfx.ui(); stopVoice(); f(); }; };
  on('dNext', () => openBriefing(run.index + 1));
  on('dCamp', () => openBriefing(0));
  on('dRetry', () => (pat ? startPatrol() : launch(0)));
  on('dCheck', () => launch(r.phase));
  on('dShop', () => openShop(r.win || pat || tuto ? (tuto || pat ? openMenu : openSelect) : () => openBriefing(run.index)));
  on('dMenu', openMenu);
  document.querySelector('#dBtns button').focus({ preventScroll: true });
}

// ---------- boutons ----------
const firstGesture = () => { initAudio(); applySettings(); playMusic('menu'); };
addEventListener('pointerdown', firstGesture, { once: true });
addEventListener('keydown', firstGesture, { once: true });
function fullscreen() { const d = document.documentElement; return (d.requestFullscreen?.() || Promise.reject()).then(() => screen.orientation?.lock?.('landscape')); }

const click = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); initAudio(); sfx.ui(); f(); });
const begin = () => { if (shown !== 'title') return; initAudio(); sfx.uiGo(); if (input.touch) fullscreen().catch(() => {}); openMenu(); };
$('title').addEventListener('click', begin);
click('bPlay', () => { if (!save.tuto && !save.best[1]) { $('fPortrait').src = portrait('varga'); $('fPortrait').dataset.portrait = 'varga'; show('first'); } else openSelect(); });
click('fTuto', startTutorial);
click('fGo', () => { save.tuto = true; persist(); openBriefing(0); });
click('bTuto', startTutorial);
click('bPatrol', startPatrol);
click('bShop', () => openShop(openMenu));
click('bShop2', () => openShop(openSelect));
click('bShop3', () => { const i = run.index; openShop(() => openBriefing(i)); });
click('sBack', () => { stopVoice(); shopReturn(); });
click('bHelp', () => openHelp('menu'));
click('hClose', () => show(helpReturn));
click('hTuto', startTutorial);
click('bOpt', () => openOptions('menu'));
click('bFull', () => { if (document.fullscreenElement) document.exitFullscreen(); else fullscreen().catch(() => { if (!document.fullscreenElement) $('mFull').textContent = 'Indisponible sur cet appareil'; }); });
click('bBack1', openMenu);
click('bBack2', () => { briefRun++; stopVoice(); openSelect(); });
click('bGo', () => launch(0));
click('cSkip', () => { if (game.ph?.type === 'tuto' && game.state === 'play') { const ph = game.ph; game.rings.forEach(r => game.scene.remove(r.m)); game.rings.length = 0; ph.end?.(game); game.enemies.forEach(e => { if (e.alive) game.killEnemy(e, false); }); game.nextPhase(); if (!game.ph) coachClear(); } });
click('pResume', resume);
click('pRestart', () => (run.index === -2 ? startPatrol() : launch(0)));
click('pHelp', () => openHelp('pause'));
click('pOpt', () => openOptions('pause'));
click('pQuit', openMenu);
click('oClose', () => { saveOpts(); show(optReturn); });
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (shown === 'title' && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== 'Tab') { e.preventDefault(); return begin(); }
  if (e.code === 'KeyV' && game.state === 'play') { game.setView(game.view === 'cockpit' ? 'ext' : 'cockpit'); save.settings = { ...save.settings, view: game.view }; persist(); }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (shown === 'pause') resume();
    else if (e.code === 'Escape') ({ help: () => show(helpReturn), options: () => { saveOpts(); show(optReturn); }, shop: () => { stopVoice(); shopReturn(); }, select: openMenu, first: openMenu })[shown]?.();
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// illustrations : écran titre, logo, fonds du débriefing
const tArt = new Image();
tArt.onload = () => { $('title').style.setProperty('--art', `url(${tArt.src})`); $('title').classList.add('has-art'); };
tArt.src = innerWidth < innerHeight ? 'assets/screens/titre-portrait.jpg' : 'assets/screens/titre-paysage.jpg';
document.querySelectorAll('.logo').forEach(l => { const i = new Image(); i.alt = 'Spacers'; i.onload = () => { l.textContent = ''; l.classList.add('img'); l.appendChild(i); }; i.src = 'assets/screens/logo.png'; });
const debriefArt = {};
for (const k of ['victoire', 'defaite', 'fin']) { const i = new Image(); i.onload = () => (debriefArt[k] = i.src); i.src = `assets/screens/${k}.jpg`; }
function setDebriefArt(k) {
  const d = $('debrief');
  if (debriefArt[k]) { d.style.setProperty('--art', `url(${debriefArt[k]})`); d.classList.add('has-art'); } else d.classList.remove('has-art');
}

// accès de débogage (console) : spacers.launch(index, étape), spacers.tutorial(), spacers.patrol()
window.spacers = { game, input, save, MISSIONS, loadout, launch: (i = 0, ph = 0) => { run = { mission: MISSIONS[i], index: i }; launch(ph); }, tutorial: startTutorial, patrol: startPatrol, menu: openMenu, shop: () => openShop(openMenu) };
// téléphone tourné en portrait pendant une mission : pause automatique
matchMedia('(orientation: portrait)').addEventListener('change', e => { if (e.matches && input.touch) pause(); });
