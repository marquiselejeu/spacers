// Sons et musique synthétisés + voix radio (synthèse vocale ou fichiers enregistrés).

import { CAST, LINES } from './data.js';

let ctx = null, master, sfxBus, musicBus, voiceBus, noiseBuf;
export const settings = { sfx: 0.8, music: 0.55, voice: true };

export function initAudio() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp).connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.gain.value = settings.sfx; sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = settings.music * 0.5; musicBus.connect(master);
  voiceBus = buildRadioChain(); voiceBus.out.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  loadVoiceManifest();
}

export function applySettings() {
  if (!ctx) return;
  sfxBus.gain.value = settings.sfx;
  musicBus.gain.value = settings.music * 0.5;
}

function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

function osc(type, f0, f1, dur, vol, bus = sfxBus, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, 0.005, vol, dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
}

function noise(dur, vol, fType = 'lowpass', f0 = 2000, f1 = 200, bus = sfxBus, when = 0, q = 0.7) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = fType; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ctx.createGain(); env(g, t, 0.004, vol, dur);
  s.connect(f).connect(g).connect(bus);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}

let lastLaser = 0;
export const sfx = {
  laser(level = 1) {
    if (!ctx || ctx.currentTime - lastLaser < 0.05) return;
    lastLaser = ctx.currentTime;
    if (level === 4) { osc('sawtooth', 620, 90, 0.26, 0.1); osc('sine', 220, 60, 0.3, 0.14); return; }
    osc('square', 1500 + Math.random() * 200, 260, 0.09, 0.07);
    if (level > 1) osc('sawtooth', 900, 180, 0.1, 0.035);
  },
  wingLaser() { osc('triangle', 1100, 300, 0.08, 0.03); },
  enemyShot() { osc('sine', 520, 160, 0.16, 0.05); },
  hit() { osc('square', 300, 120, 0.05, 0.05); noise(0.05, 0.08, 'highpass', 3000, 2000); },
  explode(size = 1) {
    noise(0.35 + size * 0.35, 0.28 + size * 0.12, 'lowpass', 2400, 60);
    osc('sine', 140, 30, 0.3 + size * 0.3, 0.25 + size * 0.1);
  },
  big() {
    noise(1.6, 0.5, 'lowpass', 3000, 40);
    osc('sawtooth', 90, 20, 1.4, 0.3);
    osc('sine', 60, 18, 1.8, 0.45);
  },
  hurt() { noise(0.25, 0.35, 'bandpass', 900, 300, sfxBus, 0, 2); osc('sawtooth', 180, 60, 0.25, 0.12); },
  pickup() { [660, 880, 1320].forEach((f, i) => osc('triangle', f, f, 0.09, 0.08, sfxBus, i * 0.06)); },
  bomb() { osc('sawtooth', 200, 1200, 0.35, 0.08); },
  roll() { noise(0.4, 0.12, 'bandpass', 600, 2400, sfxBus, 0, 3); },
  alarm() { [0, 0.25].forEach(w => osc('square', 880, 660, 0.18, 0.05, sfxBus, w)); },
  charge() { osc('sawtooth', 80, 600, 1.1, 0.06); },
  beam() { noise(1.3, 0.25, 'bandpass', 400, 1200, sfxBus, 0, 4); osc('sawtooth', 70, 50, 1.3, 0.12); },
  boost() { noise(0.9, 0.22, 'bandpass', 300, 1800, sfxBus, 0, 1.2); osc('sawtooth', 70, 190, 0.7, 0.07); },
  gem() { osc('triangle', 1560 + Math.random() * 300, 2100, 0.07, 0.035); },
  objective() { [523, 659, 784].forEach((f, i) => osc('triangle', f, f, 0.16, 0.09, sfxBus, i * 0.09)); },
  buy() { [784, 1046, 1568].forEach((f, i) => osc('square', f, f, 0.1, 0.04, sfxBus, i * 0.07)); },
  nope() { osc('square', 180, 130, 0.18, 0.05); },
  ui() { osc('triangle', 990, 990, 0.05, 0.06); },
  uiGo() { osc('triangle', 660, 1320, 0.2, 0.08); },
  click() { noise(0.06, 0.12, 'highpass', 2500, 2000, sfxBus); osc('square', 1800, 1800, 0.03, 0.03); },
};

// ---------------- Musique procédurale ----------------
// Séquenceur simple : basse, arpège, accords et batterie en doubles croches.
const TRACKS = {
  menu: { bpm: 96, root: 45, scale: [0, 3, 7, 10], prog: [0, -4, -2, -5], arp: [0, 2, 1, 3, 2, 1, 3, 2], drums: 'soft' },
  m1: { bpm: 128, root: 45, scale: [0, 3, 7, 12], prog: [0, 0, -4, -2], arp: [0, 1, 2, 3, 2, 1, 2, 3], drums: 'run' },
  m2: { bpm: 132, root: 43, scale: [0, 3, 7, 10], prog: [0, -2, -4, -5], arp: [0, 2, 3, 1, 2, 3, 1, 2], drums: 'run' },
  m4: { bpm: 124, root: 42, scale: [0, 3, 5, 10], prog: [0, -3, -5, -2], arp: [0, 3, 1, 2, 0, 2, 3, 1], drums: 'run' },
  m5: { bpm: 138, root: 44, scale: [0, 4, 7, 10], prog: [0, -2, -5, -3], arp: [0, 1, 2, 3, 1, 2, 3, 2], drums: 'run' },
  m3: { bpm: 140, root: 41, scale: [0, 3, 6, 10], prog: [0, 1, -2, -4], arp: [0, 3, 1, 2, 3, 2, 1, 0], drums: 'run' },
  boss: { bpm: 150, root: 40, scale: [0, 1, 6, 7], prog: [0, 0, 1, -1], arp: [0, 3, 2, 3, 1, 3, 2, 3], drums: 'boss' },
  win: { bpm: 110, root: 48, scale: [0, 4, 7, 11], prog: [0, 5, -3, 7], arp: [0, 1, 2, 3, 2, 1, 2, 3], drums: 'soft' },
};
let track = null, step = 0, nextT = 0, timer = null;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

export function playMusic(name) {
  if (!ctx) return;
  if (track === TRACKS[name]) return;
  track = TRACKS[name] || null; step = 0; nextT = ctx.currentTime + 0.08;
  if (!timer) timer = setInterval(schedule, 25);
}
export function stopMusic() { track = null; }

function schedule() {
  if (!ctx || !track) return;
  const dt = 60 / track.bpm / 4;
  if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.02;
  while (nextT < ctx.currentTime + 0.12) {
    playStep(step, nextT, dt);
    nextT += dt; step++;
  }
}

function note(type, midi, t, dur, vol, cutoff = 2000) {
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = type; o.frequency.value = mtof(midi);
  f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff, t); f.frequency.exponentialRampToValueAtTime(cutoff * 0.3, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f).connect(g).connect(musicBus); o.start(t); o.stop(t + dur + 0.02);
}

function drum(kind, t) {
  if (kind === 'k') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g).connect(musicBus); o.start(t); o.stop(t + 0.25);
  } else {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); const g = ctx.createGain();
    f.type = kind === 'h' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'h' ? 7000 : 1800;
    const d = kind === 'h' ? 0.04 : 0.15, v = kind === 'h' ? 0.12 : 0.35;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f).connect(g).connect(musicBus); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
}

function playStep(i, t, dt) {
  const tr = track, s16 = i % 16, bar = Math.floor(i / 16) % tr.prog.length;
  const root = tr.root + tr.prog[bar];
  // basse
  if (tr.drums === 'soft') { if (s16 % 8 === 0) note('triangle', root - 12, t, dt * 7, 0.22, 600); }
  else if (s16 % 2 === 0) note('sawtooth', root - 12 + (s16 % 8 === 6 ? 12 : 0), t, dt * 1.6, 0.16, 900);
  // arpège
  const deg = tr.arp[s16 % tr.arp.length];
  const oct = Math.floor(deg / tr.scale.length);
  const m = root + 12 + tr.scale[deg % tr.scale.length] + oct * 12;
  if (tr.drums !== 'soft' || s16 % 2 === 0) note('square', m + (s16 >= 8 && tr.drums === 'boss' ? 12 : 0), t, dt * 0.9, 0.045, 2600);
  // nappe
  if (s16 === 0) {
    [0, tr.scale[1], tr.scale[2]].forEach(iv => note('sawtooth', root + iv, t, dt * 15, 0.03, 1200));
  }
  // batterie
  if (tr.drums === 'soft') {
    if (s16 === 0 || s16 === 10) drum('k', t);
    if (s16 % 4 === 2) drum('h', t);
  } else {
    if (s16 % 4 === 0) drum('k', t);
    if (s16 === 4 || s16 === 12) drum('s', t);
    if (tr.drums === 'boss' && (s16 === 14 || s16 === 15)) drum('s', t);
    drum('h', t);
  }
}

// ---------------- Radio ----------------
function buildRadioChain() {
  const inp = ctx.createGain();
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 380;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
  const ws = ctx.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 2.6); }
  ws.curve = curve;
  const out = ctx.createGain(); out.gain.value = 1.1;
  inp.connect(hp).connect(ws).connect(lp).connect(out);
  return { inp, out };
}

let manifest = new Set();
async function loadVoiceManifest() {
  try {
    const r = await fetch('assets/voices/manifest.json');
    if (r.ok) manifest = new Set(await r.json());
  } catch { /* pas de voix enregistrées */ }
}

let frVoice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices();
  frVoice = vs.find(v => /fr[-_]FR/i.test(v.lang)) || vs.find(v => /^fr/i.test(v.lang)) || null;
  return frVoice;
}
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = pickVoice;

function radioNoise(dur) {
  if (!ctx) return;
  noise(dur, 0.025, 'bandpass', 1500, 1400, voiceBus.inp, 0, 0.8);
}

// Joue la voix d'une réplique. Renvoie une promesse résolue à la fin.
export function speak(id) {
  return new Promise(resolve => {
    const line = LINES[id];
    if (!line || !settings.voice) return resolve();
    const [who, text] = line;
    sfx.click();
    if (manifest.has(id) && ctx) {
      const a = new Audio(`assets/voices/${id}.mp3`);
      const src = ctx.createMediaElementSource(a);
      src.connect(voiceBus.inp);
      a.onended = () => { sfx.click(); resolve(); };
      curAudio = a;
      a.onerror = () => resolve();
      radioNoise(3);
      a.play().catch(() => resolve());
      return;
    }
    if (!('speechSynthesis' in window)) return resolve();
    const c = CAST[who];
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    const v = frVoice || pickVoice(); if (v) u.voice = v;
    u.pitch = c.pitch; u.rate = c.rate; u.volume = 0.95;
    let done = false;
    const end = () => { if (!done) { done = true; sfx.click(); resolve(); } };
    u.onend = end; u.onerror = end;
    setTimeout(end, 1500 + text.length * 110); // filet de sécurité
    radioNoise(Math.min(6, 0.8 + text.length * 0.06));
    try { speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { end(); }
  });
}

let curAudio = null;
export function stopVoice() {
  if (curAudio) { const a = curAudio; curAudio = null; a.pause(); a.onended?.(); }
  try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch {}
}
