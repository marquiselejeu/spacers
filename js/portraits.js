// Portraits dessinés en code (style BD simplifié).
// Si une image assets/portraits/<id>.jpg existe (ex. roc.jpg, roc-danger.jpg), elle remplace automatiquement le dessin.

const cache = {};
const SIZE = 192;

function base(ctx, c1, c2) {
  const g = ctx.createLinearGradient(0, 0, 0, SIZE);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, SIZE, SIZE);
  // lignes de trame
  ctx.globalAlpha = 0.08; ctx.fillStyle = '#fff';
  for (let y = 0; y < SIZE; y += 4) ctx.fillRect(0, y, SIZE, 1);
  ctx.globalAlpha = 1;
}

function shoulders(ctx, suit, accent) {
  ctx.fillStyle = suit;
  ctx.beginPath();
  ctx.moveTo(10, SIZE); ctx.quadraticCurveTo(20, 138, 96, 134);
  ctx.quadraticCurveTo(172, 138, 182, SIZE); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#05070f'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = accent; ctx.fillRect(40, 168, 112, 8);
  ctx.strokeRect(40, 168, 112, 8);
}

function face(ctx, skin, shade) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(84, 118, 24, 22); // cou (contour)
  ctx.fillStyle = shade; ctx.fillRect(86, 116, 20, 22);
  ctx.beginPath();
  ctx.ellipse(96, 86, 36, 44, 0, 0, Math.PI * 2);
  ctx.fillStyle = skin; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#05070f'; ctx.stroke();
  // ombre latérale
  ctx.save(); ctx.clip();
  ctx.fillStyle = shade; ctx.globalAlpha = 0.6;
  ctx.beginPath(); ctx.ellipse(126, 92, 22, 50, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore(); ctx.globalAlpha = 1;
}

function eyes(ctx, y, color = '#0a0f1e', brow = '#20140c', angry = 0) {
  ctx.fillStyle = '#fff';
  ctx.fillRect(74, y - 4, 16, 8); ctx.fillRect(102, y - 4, 16, 8);
  ctx.fillStyle = color;
  ctx.fillRect(80, y - 4, 6, 8); ctx.fillRect(108, y - 4, 6, 8);
  ctx.strokeStyle = brow; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(72, y - 12 + angry); ctx.lineTo(90, y - 12 - angry); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(102, y - 12 - angry); ctx.lineTo(120, y - 12 + angry); ctx.stroke();
}

function mouth(ctx, y, w = 14, smile = 0) {
  ctx.strokeStyle = '#3a1410'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(96 - w, y); ctx.quadraticCurveTo(96, y + smile, 96 + w, y); ctx.stroke();
}

function headset(ctx, accent) {
  ctx.strokeStyle = '#1a2236'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(96, 80, 44, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.fillStyle = '#1a2236'; ctx.fillRect(52, 76, 12, 26); ctx.fillRect(128, 76, 12, 26);
  ctx.strokeStyle = accent; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(58, 100); ctx.quadraticCurveTo(62, 124, 84, 118); ctx.stroke();
  ctx.fillStyle = accent; ctx.fillRect(82, 114, 8, 6);
}

const painters = {
  varga(ctx) {
    base(ctx, '#123a5c', '#061426');
    shoulders(ctx, '#1d2d4a', '#8fd3ff');
    // insignes
    ctx.fillStyle = '#ffd36a'; ctx.fillRect(52, 156, 18, 6); ctx.fillRect(52, 146, 18, 6);
    face(ctx, '#e8b99a', '#b98770');
    // cheveux gris courts
    ctx.fillStyle = '#b9c0c8';
    ctx.beginPath(); ctx.ellipse(96, 58, 40, 24, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(58, 54, 14, 30); ctx.fillRect(122, 54, 12, 22);
    ctx.strokeStyle = '#05070f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(96, 58, 40, 24, 0, Math.PI, Math.PI * 2); ctx.stroke();
    eyes(ctx, 84, '#2a4a6a', '#7d848c', 2);
    // cicatrice au sourcil
    ctx.strokeStyle = '#8a4a40'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(110, 64); ctx.lineTo(116, 80); ctx.stroke();
    mouth(ctx, 108, 12, 0);
    ctx.strokeStyle = '#a0705c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(74, 100); ctx.lineTo(78, 106); ctx.moveTo(118, 100); ctx.lineTo(114, 106); ctx.stroke();
  },
  roc(ctx) {
    base(ctx, '#0f3a26', '#04140c');
    shoulders(ctx, '#e8e4da', '#5fe08a');
    face(ctx, '#c98e6a', '#94603f');
    // cheveux courts bruns
    ctx.fillStyle = '#3a2618';
    ctx.beginPath(); ctx.ellipse(96, 56, 38, 20, 0, Math.PI, Math.PI * 2); ctx.fill();
    // barbe courte
    ctx.fillStyle = '#3a2618';
    ctx.beginPath(); ctx.moveTo(62, 92); ctx.quadraticCurveTo(66, 136, 96, 132); ctx.quadraticCurveTo(126, 136, 130, 92);
    ctx.quadraticCurveTo(120, 112, 96, 112); ctx.quadraticCurveTo(72, 112, 62, 92); ctx.fill();
    eyes(ctx, 84, '#1e3a24', '#2a1a10', 1);
    ctx.fillStyle = '#c98e6a'; ctx.fillRect(84, 112, 24, 6);
    mouth(ctx, 115, 10, 2);
    headset(ctx, '#5fe08a');
  },
  etincelle(ctx) {
    base(ctx, '#4a1e08', '#160602');
    shoulders(ctx, '#e8e4da', '#ff9a3c');
    face(ctx, '#f0c8a6', '#c49272');
    // carré noir avec mèche orange
    ctx.fillStyle = '#0c0c12';
    ctx.beginPath(); ctx.moveTo(56, 112); ctx.lineTo(54, 60); ctx.quadraticCurveTo(96, 22, 138, 60); ctx.lineTo(136, 112);
    ctx.lineTo(124, 112); ctx.lineTo(124, 70); ctx.quadraticCurveTo(96, 58, 68, 70); ctx.lineTo(68, 112); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff8a1c';
    ctx.beginPath(); ctx.moveTo(70, 52); ctx.quadraticCurveTo(100, 44, 112, 76); ctx.quadraticCurveTo(94, 62, 72, 72); ctx.closePath(); ctx.fill();
    eyes(ctx, 88, '#2a1a10', '#0c0c12', -2);
    mouth(ctx, 108, 13, 9);
    ctx.fillStyle = '#ff9a7a'; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(74, 100, 6, 0, 7); ctx.arc(118, 100, 6, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    headset(ctx, '#ff9a3c');
  },
  boulon(ctx) {
    base(ctx, '#4a3a08', '#161002');
    shoulders(ctx, '#e8e4da', '#ffd23f');
    face(ctx, '#f2d0b4', '#c8a284');
    // cheveux roux en bataille
    ctx.fillStyle = '#b8521e';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath(); ctx.arc(62 + i * 8.5, 52 + Math.sin(i * 2.1) * 5, 11, 0, 7); ctx.fill();
    }
    // lunettes rondes
    ctx.strokeStyle = '#05070f'; ctx.lineWidth = 4;
    ctx.fillStyle = 'rgba(180,230,255,0.35)';
    ctx.beginPath(); ctx.arc(80, 86, 13, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(112, 86, 13, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(93, 86); ctx.lineTo(99, 86); ctx.stroke();
    ctx.fillStyle = '#1a1a2a'; ctx.fillRect(78, 82, 5, 8); ctx.fillRect(110, 82, 5, 8);
    ctx.strokeStyle = '#b8521e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(70, 68); ctx.lineTo(88, 66); ctx.moveTo(104, 66); ctx.lineTo(122, 68); ctx.stroke();
    // bouche inquiète
    ctx.strokeStyle = '#3a1410'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(84, 112); ctx.lineTo(90, 108); ctx.lineTo(96, 112); ctx.lineTo(102, 108); ctx.lineTo(108, 112); ctx.stroke();
    headset(ctx, '#ffd23f');
  },
  reine(ctx) {
    base(ctx, '#3a0638', '#0a0010');
    // couronne de cristaux
    const cx = 96;
    for (let i = -3; i <= 3; i++) {
      const x = cx + i * 22, h = 70 - Math.abs(i) * 12;
      const g = ctx.createLinearGradient(x, 100 - h, x, 120);
      g.addColorStop(0, '#ffd0ff'); g.addColorStop(1, '#9a1a8a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x, 40 - h * 0.3); ctx.lineTo(x + 12, 110); ctx.lineTo(x - 12, 110); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#05000a'; ctx.lineWidth = 3; ctx.stroke();
    }
    // visage cristallin
    ctx.fillStyle = '#e040c0';
    ctx.beginPath(); ctx.moveTo(96, 60); ctx.lineTo(138, 110); ctx.lineTo(96, 178); ctx.lineTo(54, 110); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#05000a'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#ff9af0';
    ctx.beginPath(); ctx.moveTo(96, 60); ctx.lineTo(138, 110); ctx.lineTo(96, 118); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.shadowColor = '#fff'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.moveTo(70, 108); ctx.lineTo(90, 104); ctx.lineTo(86, 114); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(122, 108); ctx.lineTo(102, 104); ctx.lineTo(106, 114); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
  },
};

export function portrait(id) {
  if (cache[id]) return cache[id];
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const ctx = c.getContext('2d');
  (painters[id] || painters[id.split('-')[0]] || painters.varga)(ctx);
  cache[id] = c.toDataURL();
  // remplacement par une illustration si elle existe
  const img = new Image();
  img.onload = () => {
    cache[id] = img.src;
    document.querySelectorAll(`img[data-portrait="${id}"]`).forEach(el => (el.src = img.src));
  };
  img.src = `assets/portraits/${id}.jpg`;
  return cache[id];
}

export function portraitImg(id, cls = '') {
  return `<img class="${cls}" data-portrait="${id}" src="${portrait(id)}" alt="">`;
}
