// Contrôles : clavier, souris, tactile.
export const input = {
  mode: 'keys',          // 'keys' | 'mouse' | 'touch' | 'stick' (joystick ou inclinaison)
  ax: 0, ay: 0,          // direction clavier (-1..1)
  mx: 0, my: 0,          // position souris normalisée (-1..1)
  tdx: 0, tdy: 0,        // déplacement tactile accumulé (pixels)
  fire: false,
  autoFire: false,
  bomb: false, roll: false, pause: false,
  touch: false, touchCount: 0,
  tilt: false, tiltOk: false, // pilotage par inclinaison du téléphone
};

const keys = new Set();
const isTouch = matchMedia('(pointer: coarse)').matches;
input.touch = isTouch;
input.autoFire = false;

function updateAxes() {
  input.ax = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') || keys.has('KeyQ') ? 1 : 0);
  input.ay = (keys.has('ArrowUp') || keys.has('KeyW') || keys.has('KeyZ') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
  if (input.ax || input.ay) input.mode = 'keys';
}

export function bindInput(canvas, ui) {
  addEventListener('keydown', e => {
    if (e.repeat && !['Space'].includes(e.code)) return;
    keys.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'Space' || e.code === 'KeyJ') input.fire = true;
    if (e.code === 'KeyB' || e.code === 'KeyK' || e.code === 'KeyX') input.bomb = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyL' || e.code === 'KeyC') input.roll = true;
    if (e.code === 'Escape' || e.code === 'KeyP') input.pause = true;
    updateAxes();
  });
  addEventListener('keyup', e => {
    keys.delete(e.code);
    if (e.code === 'Space' || e.code === 'KeyJ') input.fire = keys.has('Space') || keys.has('KeyJ') || mouseDown;
    updateAxes();
  });
  addEventListener('blur', () => { keys.clear(); updateAxes(); input.fire = false; mouseDown = false; });

  let mouseDown = false;
  canvas.addEventListener('mousemove', e => {
    if (input.touchActive) return;
    if (!(e.buttons & 1) && mouseDown) { mouseDown = false; input.fire = keys.has('Space') || keys.has('KeyJ'); }
    const r = canvas.getBoundingClientRect();
    input.mx = ((e.clientX - r.left) / r.width) * 2 - 1;
    input.my = -(((e.clientY - r.top) / r.height) * 2 - 1);
    input.mode = 'mouse';
  });
  canvas.addEventListener('mousedown', e => {
    if (input.touchActive) return;
    if (e.button === 0) { mouseDown = true; input.fire = true; }
    if (e.button === 2) input.bomb = true;
  });
  addEventListener('mouseup', e => { if (e.button === 0) { mouseDown = false; input.fire = keys.has('Space'); } });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  // Tactile : glisser n'importe où (hors boutons) pour piloter, en relatif.
  const tp = new Map();
  canvas.addEventListener('touchstart', e => {
    input.touchActive = true; input.mode = 'touch';
    for (const t of e.changedTouches) tp.set(t.identifier, { x: t.clientX, y: t.clientY });
    input.touchCount = tp.size;
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      const p = tp.get(t.identifier); if (!p) continue;
      input.tdx += t.clientX - p.x; input.tdy += t.clientY - p.y;
      p.x = t.clientX; p.y = t.clientY;
    }
    e.preventDefault();
  }, { passive: false });
  const end = e => { for (const t of e.changedTouches) tp.delete(t.identifier); input.touchCount = tp.size; };
  canvas.addEventListener('touchend', end); canvas.addEventListener('touchcancel', end);

  const hold = (el, on, off) => {
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on(); });
    if (off) ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, off));
  };
  hold(ui.btnBomb, () => (input.bomb = true));
  hold(ui.btnRoll, () => (input.roll = true));
  // bouton Feu : tir tant qu'il est maintenu
  hold(ui.btnFire, () => { input.fire = true; ui.btnFire.classList.add('on'); }, () => { input.fire = false; ui.btnFire.classList.remove('on'); });

  // joystick du pouce gauche
  const st = ui.stick, knob = ui.knob; let sid = null, cx = 0, cy = 0;
  const R = () => st.clientWidth * 0.42;
  const moveStick = e => {
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const r = R(), d = Math.hypot(dx, dy);
    if (d > r) { dx *= r / d; dy *= r / d; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    stickX = dx / r; stickY = -dy / r;
  };
  st.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    sid = e.pointerId; st.setPointerCapture(sid);
    const b = st.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2;
    stickOn = true; moveStick(e);
  });
  st.addEventListener('pointermove', e => { if (e.pointerId === sid) moveStick(e); });
  const stickEnd = e => { if (e.pointerId !== sid) return; sid = null; stickOn = false; stickX = stickY = 0; knob.style.transform = ''; };
  st.addEventListener('pointerup', stickEnd); st.addEventListener('pointercancel', stickEnd);
  hold(ui.btnPause, () => (input.pause = true));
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

// Appelé à chaque image : le joystick prime, sinon l'inclinaison.
export function pollInput() {
  if (stickOn) { input.ax = stickX; input.ay = stickY; input.mode = 'stick'; }
  else if (input.tilt) { input.ax = tiltX; input.ay = tiltY; input.mode = 'stick'; }
  else if (input.mode === 'stick') { input.ax = input.ay = 0; }
}

export function consume(name) { const v = input[name]; input[name] = false; return v; }
