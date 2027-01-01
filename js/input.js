// Contrôles : clavier, souris, tactile. Tout finit en deux axes (ax, ay) de -1 à 1.
export const input = {
  mode: 'keys',          // 'keys' | 'mouse' | 'stick' (joystick, glissé ou inclinaison)
  ax: 0, ay: 0,          // axes de pilotage
  mx: 0, my: 0,          // position souris normalisée (-1..1)
  fire: false, boost: false,
  autoFire: false, invertY: false,
  bomb: false, roll: false, uturn: false, pause: false,
  touch: false,
  tilt: false, tiltOk: false,
};

const keys = new Set();
input.touch = matchMedia('(pointer: coarse)').matches;
const held = (...c) => c.some(k => keys.has(k));

function updateKeys() {
  input.ax = (held('ArrowRight', 'KeyD') ? 1 : 0) - (held('ArrowLeft', 'KeyA', 'KeyQ') ? 1 : 0);
  input.ay = (held('ArrowUp', 'KeyW', 'KeyZ') ? 1 : 0) - (held('ArrowDown', 'KeyS') ? 1 : 0);
  if (input.ax || input.ay) input.mode = 'keys';
}
const syncHold = () => { input.fire = held('Space', 'KeyJ') || mouseDown || btnFire; input.boost = held('ShiftLeft', 'ShiftRight') || btnBoost; };
let mouseDown = false, btnFire = false, btnBoost = false;

export function releaseAll() { keys.clear(); mouseDown = btnFire = btnBoost = false; input.ax = input.ay = 0; input.bomb = input.roll = input.uturn = input.pause = false; syncHold(); }

export function bindInput(canvas, ui) {
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const playing = document.body.classList.contains('playing');
    if (playing && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (['KeyB', 'KeyX', 'KeyK'].includes(e.code)) input.bomb = true;
    if (['KeyE', 'KeyC', 'KeyL'].includes(e.code)) input.roll = true;
    if (['KeyR', 'KeyF'].includes(e.code)) input.uturn = true;
    if (e.code === 'Escape' || e.code === 'KeyP') input.pause = true;
    updateKeys(); syncHold();
  });
  addEventListener('keyup', e => { keys.delete(e.code); updateKeys(); syncHold(); });
  addEventListener('blur', () => releaseAll());

  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (!(e.buttons & 1) && mouseDown) { mouseDown = false; syncHold(); }
    input.mx = (e.clientX / innerWidth) * 2 - 1;
    input.my = -((e.clientY / innerHeight) * 2 - 1);
    input.mode = 'mouse';
  });
  canvas.addEventListener('mousedown', e => {
    if (e.button === 0) { mouseDown = true; syncHold(); }
    if (e.button === 2) input.bomb = true;
    if (e.button === 1) { e.preventDefault(); input.uturn = true; }
  });
  addEventListener('mouseup', e => { if (e.button === 0) { mouseDown = false; syncHold(); } });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  // Tactile hors joystick : poser le doigt crée un joystick invisible à cet endroit.
  let did = null, ox = 0, oy = 0;
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || did !== null) return; did = e.pointerId; ox = e.clientX; oy = e.clientY; stickOn = true; stickX = stickY = 0; });
  addEventListener('pointermove', e => {
    if (e.pointerId !== did) return;
    const dx = (e.clientX - ox) / 70, dy = (e.clientY - oy) / 70, d = Math.max(1, Math.hypot(dx, dy));
    stickX = dx / d; stickY = -dy / d;
  });
  const dEnd = e => { if (e.pointerId === did) { did = null; stickOn = false; stickX = stickY = 0; } };
  addEventListener('pointerup', dEnd); addEventListener('pointercancel', dEnd);

  const hold = (el, on, off) => {
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('on'); on(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => el.addEventListener(ev, () => { el.classList.remove('on'); off?.(); }));
    el.addEventListener('contextmenu', e => e.preventDefault());
  };
  hold(ui.btnBomb, () => (input.bomb = true));
  hold(ui.btnRoll, () => (input.roll = true));
  hold(ui.btnTurn, () => (input.uturn = true));
  hold(ui.btnFire, () => { btnFire = true; syncHold(); }, () => { btnFire = false; syncHold(); });
  hold(ui.btnBoost, () => { btnBoost = true; syncHold(); }, () => { btnBoost = false; syncHold(); });
  hold(ui.btnPause, () => (input.pause = true));

  // joystick du pouce gauche
  const st = ui.stick, knob = ui.knob; let sid = null, cx = 0, cy = 0;
  const moveStick = e => {
    const r = st.clientWidth * 0.42;
    let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy);
    if (d > r) { dx *= r / d; dy *= r / d; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    stickX = dx / r; stickY = -dy / r;
  };
  st.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    sid = e.pointerId; try { st.setPointerCapture(sid); } catch {}
    const b = st.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2;
    stickOn = true; moveStick(e);
  });
  st.addEventListener('pointermove', e => { if (e.pointerId === sid) moveStick(e); });
  const stickEnd = e => { if (e.pointerId !== sid) return; sid = null; stickOn = false; stickX = stickY = 0; knob.style.transform = ''; };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => st.addEventListener(ev, stickEnd));
}

let stickOn = false, stickX = 0, stickY = 0;
let tiltX = 0, tiltY = 0, tilt0 = null, lastTilt = null;

// Inclinaison : téléphone tenu en paysage comme un volant.
function onOrient(e) {
  if (e.beta == null || e.gamma == null) return;
  input.tiltOk = true;
  const ang = (screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0;
  const s = ang === 90 ? 1 : ang === 270 || ang === -90 ? -1 : 0;
  // en paysage : beta = volant (gauche/droite), gamma = avant/arrière
  const wheel = s ? e.beta * s : e.gamma, pitch = s ? -e.gamma * s : e.beta;
  lastTilt = { wheel, pitch };
  if (!tilt0) tilt0 = { ...lastTilt };
  const dz = v => (Math.abs(v) < 0.08 ? 0 : v);
  tiltX = dz(Math.max(-1, Math.min(1, (wheel - tilt0.wheel) / 22)));
  tiltY = dz(Math.max(-1, Math.min(1, (pitch - tilt0.pitch) / 18)));
}
export async function enableTilt(on) {
  input.tilt = false;
  removeEventListener('deviceorientation', onOrient);
  if (!on) return 'off';
  try {
    const D = window.DeviceOrientationEvent;
    if (!D) return 'none';
    if (typeof D.requestPermission === 'function' && (await D.requestPermission()) !== 'granted') return 'denied';
  } catch { return 'denied'; }
  input.tiltOk = false; tilt0 = null;
  addEventListener('deviceorientation', onOrient);
  await new Promise(r => setTimeout(r, 1200));
  if (!input.tiltOk) { removeEventListener('deviceorientation', onOrient); return 'none'; }
  input.tilt = true;
  return 'on';
}
export function recenterTilt() { tilt0 = lastTilt ? { ...lastTilt } : null; }

// Appelé à chaque image : renvoie les axes de pilotage, courbe douce près du centre.
const curve = v => Math.sign(v) * Math.pow(Math.abs(v), 1.5);
export function readAxes(out) {
  let x = 0, y = 0;
  if (stickOn) { x = curve(stickX); y = curve(stickY); input.mode = 'stick'; }
  else if (input.tilt) { x = tiltX; y = tiltY; input.mode = 'stick'; }
  else if (input.mode === 'mouse') {
    const dz = v => { const a = Math.max(0, Math.abs(v) - 0.06) / 0.74; return Math.sign(v) * Math.min(1, a) ** 1.25; };
    x = dz(input.mx); y = dz(input.my);
  } else if (input.mode === 'keys') { x = input.ax; y = input.ay; }
  out.x = x; out.y = input.invertY && input.mode !== 'mouse' ? -y : y;
  return out;
}

export function consume(name) { const v = input[name]; input[name] = false; return v; }
