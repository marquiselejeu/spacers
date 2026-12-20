// Enchaînement des écrans, radio, sauvegarde.
import { Game } from './game.js';
import { input, bindInput, enableTilt, recenterTilt } from './input.js';
import { MISSIONS, CAST, LINES, WINGMEN, MOOD } from './data.js';
import { initAudio, sfx, playMusic, speak, stopVoice, settings, applySettings } from './audio.js';
import { portrait, portraitImg } from './portraits.js';

const $ = id => document.getElementById(id);
const screens = ['title', 'select', 'briefing', 'pause', 'options', 'debrief'];
const show = (...ids) => screens.forEach(s => $(s).classList.toggle('show', ids.includes(s)));

// ---------- sauvegarde ----------
const KEY = 'spacers.v1';
let save = { unlocked: 1, best: {}, settings: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(d => { if (d?.save) { Object.assign(save, d.save); loadSettings(); } });
hot?.snapshot?.(() => ({ save }));
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }
function loadSettings() {
  Object.assign(settings, save.settings || {});
  if (typeof save.settings?.autoFire2 === 'boolean') input.autoFire = save.settings.autoFire2;
}
loadSettings();

// ---------- HUD ----------
const ui = {
  root: document.body,
  score: $('score'), combo: $('combo'), shield: $('shield'), shieldFill: $('shieldFill'),
  bombs: $('bombs'), weapon: $('weapon'), progFill: $('progFill'),
  bossBar: $('bossBar'), bossName: $('bossName'), bossFill: $('bossFill'),
  reticle: $('reticle'), offL: $('offL'), offR: $('offR'), markers: $('markers'), damage: $('damage'), flash: $('flash'),
  btnBomb: $('btnBomb'), btnRoll: $('btnRoll'), btnFire: $('btnFire'), btnPause: $('btnPause'), stick: $('stick'), knob: $('knob'),
};
$('wings').innerHTML = WINGMEN.map(id => `<div title="${CAST[id].call}">${portraitImg(id)}<span class="hp"><i></i></span></div>`).join('');
ui.wings = [...$('wings').children];
ui.cargos = [...document.querySelectorAll('.cargo .bar i')];
if (input.touch) document.body.classList.add('touch');

$('ctrlHint').innerHTML = input.touch
  ? 'Se joue en <b>paysage</b>. <b>Joystick</b> au pouce gauche (ou inclinaison du téléphone, dans les options), pousse à fond sur le côté pour virer. Garde <b>Feu</b> appuyé pour tirer. <b>Tonneau</b> pour esquiver et renvoyer les tirs, <b>Bombe</b> pour tout nettoyer.'
  : '<b>Souris</b> pour piloter (pousse au bord de l’écran pour virer), <b>V</b> change de vue (cockpit ou extérieur), <b>clic gauche</b> pour tirer, <b>clic droit</b> pour une bombe. Ou <b>flèches / ZQSD / WASD</b>, <b>Espace</b> pour tirer, <b>B</b> bombe, <b>Maj</b> tonneau, <b>Échap</b> pause.';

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

// ---------- jeu ----------
const game = new Game($('c'), ui, {
  radio: radioPush,
  warn,
  onPause: () => pause(),
  onEnd: r => debrief(r),
});
bindInput($('c'), ui);
game.setView(save.settings?.view || 'cockpit');

let current = 0;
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

// ---------- écrans ----------
function openTitle() {
  radioClear(); setPlaying(false);
  game.attract(); show('title'); playMusic('menu');
}
function openSelect() {
  $('cards').innerHTML = MISSIONS.map((m, i) => {
    const b = save.best[m.id];
    const locked = m.id > save.unlocked;
    return `<button class="card" data-i="${i}" ${locked ? 'disabled' : ''}>
      <span class="num">Mission ${m.id}</span><h3>${m.name}</h3><span class="pl">${m.place}</span>
      <span class="best">${locked ? 'Verrouillée' : b ? `Meilleur : ${b.total.toLocaleString('fr-FR')} · rang ${b.rank}` : 'Nouvelle mission'}</span></button>`;
  }).join('');
  $('cards').querySelectorAll('.card').forEach(c => c.onclick = () => { if (!c.disabled) { sfx.ui(); openBriefing(+c.dataset.i); } });
  show('select');
}

let briefRun = 0;
async function openBriefing(i) {
  current = i;
  const m = MISSIONS[i];
  $('bPortrait').src = portrait('varga'); $('bPortrait').dataset.portrait = 'varga';
  $('bTitle').textContent = `Mission ${m.id} · ${m.name}`;
  $('bPlace').textContent = m.place;
  $('bObj').innerHTML = m.objectives.map(o => `<li>${o}</li>`).join('');
  $('bSquad').innerHTML = WINGMEN.map(id => `<div>${portraitImg(id)}<span><b style="color:${CAST[id].color}">${CAST[id].call.split(' · ')[0]}</b><br>${CAST[id].name}</span></div>`).join('');
  const bg = $('briefing');
  bg.classList.remove('has-art');
  const art = new Image();
  const artRun = briefRun + 1;
  art.onload = () => { if (artRun !== briefRun) return; bg.style.setProperty('--art', `url(${art.src})`); bg.classList.add('has-art'); };
  art.src = `assets/briefing/mission${m.id}.jpg`;
  show('briefing');
  playMusic('menu');
  const run = ++briefRun;
  const box = $('btext'); box.innerHTML = '';
  for (let k = 0; k < m.briefing.length; k++) {
    if (run !== briefRun) return;
    const p = document.createElement('p'); box.appendChild(p);
    const text = m.briefing[k];
    let j = 0;
    const typer = setInterval(() => { j += 2; p.textContent = text.slice(0, j); if (j >= text.length) clearInterval(typer); }, 18);
    await Promise.all([speak(m.briefIds[k]), new Promise(r => setTimeout(r, 600 + text.length * (settings.voice ? 20 : 34)))]);
    clearInterval(typer); p.textContent = text;
  }
}

function launch(fromBoss = false) {
  briefRun++; stopVoice(); radioClear();
  sfx.uiGo();
  show(); setPlaying(true);
  const h = $('dragHint'); if (h) { h.style.animation = 'none'; void h.offsetWidth; h.style.animation = ''; }
  recenterTilt();
  game.start(MISSIONS[current], fromBoss);
}

function pause() {
  if (game.state !== 'play') return;
  game.state = 'paused';
  radioClear();
  show('pause');
}
function resume() { show(); input.pause = false; input.tdx = input.tdy = 0; initAudio(); game.state = 'play'; last = performance.now(); }

let optReturn = 'title';
function openOptions(from) {
  optReturn = from;
  $('oVoice').checked = settings.voice;
  $('oMusic').value = settings.music; $('oSfx').value = settings.sfx;
  $('oAuto').checked = input.autoFire;
  $('oCockpit').checked = game.view === 'cockpit';
  $('oTilt').checked = input.tilt;
  show('options');
}
function saveOpts() {
  settings.voice = $('oVoice').checked;
  settings.music = +$('oMusic').value; settings.sfx = +$('oSfx').value;
  input.autoFire = $('oAuto').checked;
  ui.btnFire.classList.toggle('on', input.autoFire);
  game.setView($('oCockpit').checked ? 'cockpit' : 'ext');
  save.settings = { voice: settings.voice, music: settings.music, sfx: settings.sfx, autoFire2: input.autoFire, view: game.view, tilt: $('oTilt').checked };
  applySettings(); persist();
}
['oVoice', 'oMusic', 'oSfx', 'oAuto', 'oCockpit'].forEach(id => $(id).addEventListener('input', saveOpts));
// l'inclinaison demande une autorisation sur iPhone : elle doit partir d'un geste
$('oTilt').addEventListener('change', async () => {
  const on = $('oTilt').checked;
  const r = await enableTilt(on);
  document.body.classList.toggle('tilt', r === 'on');
  $('tiltMsg').textContent = r === 'on' ? 'Inclinaison active. Tiens le téléphone à plat devant toi : la position au décollage sert de neutre.'
    : r === 'denied' ? 'Autorisation refusée : le joystick reste actif.'
    : r === 'none' ? 'Les capteurs de mouvement ne sont pas disponibles dans cette fenêtre. Le joystick reste actif.' : '';
  if (r !== 'on') $('oTilt').checked = false;
  saveOpts();
});

function debrief(r) {
  setPlaying(false);
  radioClear();
  const m = r.mission;
  const s = $('dStats');
  const vp = r.win ? 'varga-fiere' : 'varga-alerte';
  $('dPortrait').src = portrait(vp); $('dPortrait').dataset.portrait = vp;
  setDebriefArt(!r.win ? 'defaite' : current === MISSIONS.length - 1 ? 'fin' : 'victoire');
  if (r.win) {
    $('dTitle').textContent = `Mission accomplie · ${m.name}`;
    $('dRank').textContent = r.rank; $('dRank').className = 'rank ' + r.rank;
    const rows = [
      ['Score', r.score], ['Ennemis abattus', r.kills], ['Précision', Math.round(r.acc * 100) + ' %'],
      ['Meilleur combo', r.maxCombo], ['Ailiers sauvés', `${r.saved} / ${r.dangers}`],
      ['Escadrille en vol', `${3 - r.out} / 3`], ...(m.look.convoy ? [['Cargos sauvés', `${r.cargos} / 3`]] : []),
      ['Bonus', '+' + r.bonus.toLocaleString('fr-FR')],
    ];
    s.innerHTML = rows.map(([a, b]) => `<span>${a}</span><span>${typeof b === 'number' ? b.toLocaleString('fr-FR') : b}</span>`).join('')
      + `<span class="tot">Total</span><span class="tot">${r.total.toLocaleString('fr-FR')}</span>`;
    $('dText').textContent = m.debrief;
    const best = save.best[m.id];
    if (!best || r.total > best.total) save.best[m.id] = { total: r.total, rank: r.rank };
    save.unlocked = Math.max(save.unlocked, Math.min(MISSIONS.length, m.id + 1));
    persist();
    const last = current === MISSIONS.length - 1;
    $('dBtns').innerHTML = (last ? '' : '<button id="dNext">Mission suivante</button>') + `<button id="dRetry" ${last ? '' : 'class="ghost"'}>Rejouer</button>` + '<button id="dMenu" class="ghost">Menu</button>';
    if (last) $('dText').textContent = m.debrief + ' Fin du prototype : merci d’avoir volé avec l’escadrille Comète.';
    speak(m.debriefId);
  } else {
    $('dTitle').textContent = 'Mission échouée';
    $('dRank').textContent = '✕'; $('dRank').className = 'rank';
    s.innerHTML = `<span>Score</span><span>${r.score.toLocaleString('fr-FR')}</span><span>Ennemis abattus</span><span>${r.kills}</span>`;
    const id = r.reason === 'convoy' ? 'fail_convoy' : 'fail_1';
    $('dText').textContent = LINES[id][1];
    $('dBtns').innerHTML = (r.reachedBoss ? '<button id="dBoss">Reprendre au boss</button>' : '') + `<button id="dRetry" ${r.reachedBoss ? 'class="ghost"' : ''}>Réessayer</button><button id="dMenu" class="ghost">Menu</button>`;
    speak(id);
  }
  show('debrief');
  const on = (id, f) => { const b = $(id); if (b) b.onclick = () => { sfx.ui(); stopVoice(); f(); }; };
  on('dNext', () => { openBriefing(current + 1); });
  on('dRetry', () => launch(false));
  on('dBoss', () => launch(true));
  on('dMenu', openTitle);
  ($('dNext') || $('dBoss') || $('dRetry')).focus({ preventScroll: true });
}

// ---------- boutons ----------
const firstGesture = () => { initAudio(); applySettings(); playMusic('menu'); };
addEventListener('pointerdown', firstGesture, { once: true });
addEventListener('keydown', firstGesture, { once: true });

const click = (id, f) => $(id).addEventListener('click', () => { initAudio(); sfx.ui(); f(); });
click('bPlay', () => { if (input.touch) { const d = document.documentElement; (d.requestFullscreen?.() || Promise.reject()).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); } openSelect(); });
click('bOpt', () => openOptions('title'));
click('bFull', () => { const d = document.documentElement; (d.requestFullscreen?.() || Promise.reject()).catch(() => warn('Plein écran indisponible ici')); });
click('bBack1', () => show('title'));
click('bBack2', () => { briefRun++; stopVoice(); openSelect(); });
click('bGo', () => launch(false));
click('bSkip', () => launch(false));
click('pResume', resume);
click('pRestart', () => launch(false));
click('pOpt', () => openOptions('pause'));
click('pQuit', openTitle);
click('oClose', () => { saveOpts(); show(optReturn); });
addEventListener('keydown', e => {
  if (e.code === 'KeyV' && !e.repeat) { game.setView(game.view === 'cockpit' ? 'ext' : 'cockpit'); save.settings = { ...save.settings, view: game.view }; persist(); }
  if ((e.code === 'Escape' || e.code === 'KeyP') && game.state === 'paused' && $('pause').classList.contains('show')) resume();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// illustration d'écran titre si disponible
const tArt = new Image();
tArt.onload = () => { $('title').style.setProperty('--art', `url(${tArt.src})`); $('title').classList.add('has-art'); };
tArt.src = innerWidth < innerHeight ? 'assets/screens/titre-portrait.jpg' : 'assets/screens/titre-paysage.jpg';
const logo = new Image();
logo.onload = () => { const l = document.querySelector('.logo'); l.textContent = ''; l.classList.add('img'); l.appendChild(logo); };
logo.alt = 'SPACERS'; logo.src = 'assets/screens/logo.png';
// fonds d'écran du débriefing
const debriefArt = {};
for (const k of ['victoire', 'defaite', 'fin']) { const i = new Image(); i.onload = () => (debriefArt[k] = i.src); i.src = `assets/screens/${k}.jpg`; }
function setDebriefArt(k) {
  const d = $('debrief');
  if (debriefArt[k]) { d.style.setProperty('--art', `url(${debriefArt[k]})`); d.classList.add('has-art'); } else d.classList.remove('has-art');
}

// accès de débogage (console) : spacers.game, spacers.launch(i, fromBoss)
window.spacers = { game, input, MISSIONS, launch: (i = 0, b = false) => { current = i; launch(b); } };
// téléphone tourné en portrait pendant une mission : pause automatique
matchMedia('(orientation: portrait)').addEventListener('change', e => { if (e.matches && input.touch) pause(); });
