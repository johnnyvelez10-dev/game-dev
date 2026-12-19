// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-17
// Hand-painted unit sprites: full-body illustrations (front and back, 3/4 view) painted with
// Canvas 2D in the same ink-and-wash style as the portraits, then stood on the 3D board as
// camera-facing cards, the way classic tactics games put 2D characters on 3D maps.
// Front faces screen-right; the board mirrors it for units facing left.
'use strict';

const SPW = 256, SPH = 320, FOOT = 304; // canvas size and the feet line
const spriteCache = new Map();
const paintedMode = () => !window.CONFIG || !CONFIG.model_render || CONFIG.model_render.value >= 1; // a sprite mode (painted or pixel)
const pixelMode = () => !!(window.CONFIG && CONFIG.model_render && CONFIG.model_render.value === 2);

/** Cached painted sprite canvas. view: 'front' | 'back'. */
function unitSprite(entry, team, weaponType, view, style, painted) {
  const px = !painted && pixelMode() ? CONFIG.pixel_size.value : 0;
  const pkey = [style, entry.race, entry.job, weaponType, team, view, px].join('|');
  if (spriteCache.has(pkey)) return spriteCache.get(pkey);
  if (px) { const p = pixelize(unitSprite(entry, team, weaponType, view, style, true), px); p.pixel = true; spriteCache.set(pkey, p); return p; }
  const key = [style, entry.race, entry.job, weaponType, team, view].join('|');
  if (spriteCache.has(key + '|0')) return spriteCache.get(key + '|0');
  const c = document.createElement('canvas'); c.width = SPW; c.height = SPH;
  const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  let h = 7; for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761);
  const r = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  // team colour muted toward the palette so cloth reads as dyed fabric, not a sticker
  const tc = mixHex(TEAM_COLORS[team], '#7d6a55', 0.32), J = JOBS[entry.job], back = view === 'back';
  // paint the figure with fine inner lines and soft contact shadows
  const paint = (shadow) => { // the same seeded painting, with or without contact shadows
    const fig = document.createElement('canvas'); fig.width = SPW; fig.height = SPH;
    const f = fig.getContext('2d'); f.lineJoin = 'round'; f.lineCap = 'round';
    let hh = 7; for (const ch of key) hh = Math.imul(hh ^ ch.charCodeAt(0), 2654435761);
    const rr = () => ((hh = Math.imul(hh ^ (hh >>> 15), 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
    const saved = { ...PAINT }; PAINT.scale = 0.42; PAINT.shadow = shadow; PAINT.color = '#4a3226';
    try {
      if (style === 0) beastSpriteV2(f, entry.race, entry.job, J, weaponType, tc, rr, back);
      else { f.translate(128, FOOT); f.scale(0.9, 0.9); f.translate(-128, -FOOT); folkSprite(f, entry.race, J, weaponType, tc, rr, back); }
    } finally { Object.assign(PAINT, saved); }
    return fig;
  };
  const mask = paint(0), fig = paint(0.8), f = fig.getContext('2d');
  f.globalCompositeOperation = 'destination-in'; f.drawImage(mask, 0, 0); f.globalCompositeOperation = 'source-over'; // shadows stay inside the silhouette
  unifyLight(fig);
  grain(f, SPW, SPH, 0.45);
  // ground shadow, one heavy outer contour from the clean silhouette, then the figure
  g.fillStyle = 'rgba(30,20,15,.3)'; ell(g, 128, FOOT - 2, 70, 11); g.fill();
  contour(g, mask, 2.6, INK2);
  g.drawImage(fig, 0, 0);
  spriteCache.set(key + '|0', c);
  return c;
}

/** HD-2D pixel art from a painted sprite: downsample, snap shading to bands, 1px outline, blocky upscale. */
function pixelize(src, px) {
  const w = Math.round(src.width / px), h = Math.round(src.height / px), s = document.createElement('canvas'); s.width = w; s.height = h;
  const g = s.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), q = d.data, cp = new Uint8ClampedArray(q);
  for (let i = 0; i < q.length; i += 4) {
    if (cp[i + 3] < 110) { q[i + 3] = 0; continue; }
    if (cp[i + 3] < 250 && cp[i] + cp[i + 1] + cp[i + 2] < 160) { q[i + 3] = 0; continue; } // soft ground shadow: dropped, the board draws its own
    q[i + 3] = 255; for (let k = 0; k < 3; k++) q[i + k] = Math.min(255, Math.round(q[i + k] / 32) * 32 + 8);
  }
  const solid = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) solid[i] = q[i * 4 + 3] ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (solid[i]) continue;
    if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) { q[i * 4] = 34; q[i * 4 + 1] = 22; q[i * 4 + 2] = 30; q[i * 4 + 3] = 255; } }
  g.putImageData(d, 0, 0);
  const o = document.createElement('canvas'); o.width = src.width; o.height = src.height; const og = o.getContext('2d'); og.imageSmoothingEnabled = false; og.drawImage(s, 0, 0, src.width, src.height);
  return o;
}

function mixHex(a, b, t) {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), m = (s) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t);
  return '#' + [m(16), m(8), m(0)].map(v => v.toString(16).padStart(2, '0')).join('');
}
/** A single silhouette outline around everything painted on `src`, thickness px. */
function contour(g, src, px, color) {
  const t = document.createElement('canvas'); t.width = src.width; t.height = src.height; const tg = t.getContext('2d');
  tg.drawImage(src, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = color; tg.fillRect(0, 0, t.width, t.height);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.drawImage(t, Math.cos(a) * px, Math.sin(a) * px); }
}
/** One light over the whole figure: warm from the upper left, cool shade to the lower right. */
function unifyLight(fig) {
  const W2 = fig.width, H2 = fig.height, f = fig.getContext('2d'), d = f.getImageData(0, 0, W2, H2), p = d.data;
  // light falls from the upper left across the whole figure: warm and bright there, cool and dim lower right
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const i = (y * W2 + x) * 4; if (!p[i + 3]) continue;
    const t = Math.max(0, Math.min(1, (x / W2) * 0.45 + (y / H2) * 0.75 - 0.15));
    const k = 1.08 - t * 0.38, warm = (1 - t) * 10;
    p[i] = Math.min(255, p[i] * k + warm); p[i + 1] = Math.min(255, p[i + 1] * k + warm * 0.6); p[i + 2] = Math.min(255, p[i + 2] * (k + t * 0.12));
    // gentle palette harmony: pull saturation in a little
    const L = (p[i] + p[i + 1] + p[i + 2]) / 3; p[i] = p[i] * 0.9 + L * 0.1; p[i + 1] = p[i + 1] * 0.9 + L * 0.1; p[i + 2] = p[i + 2] * 0.9 + L * 0.1;
  }
  f.putImageData(d, 0, 0);
}

/** Paint a head (from the portrait painter) at (cx, cy) scaled by s, with its job headgear. */
function paintHead(g, kind, race, J, tc, r, back, cx, cy, s) {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.translate(-128, -128);
  const f = kind === 'beast' ? beastHead(g, race, J.armor, tc, r, { noCostume: true, back }) : folkHead(g, race, J.armor, tc, r, { noCostume: true, back });
  hat(g, Object.keys(JOBS).find(k => JOBS[k] === J), f, tc, r);
  if (f.ears) f.ears();
  g.restore();
}

// ---- weapons (origin at the grip, pointing up) -----------------------------------------------
function weapon2D(g, type, x, y, ang, s) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  const steel = lin(g, -8, 0, 8, 0, ['#7c858f', '#f4f6f8', '#9aa3ad']), wood = lin(g, -4, 0, 4, 0, ['#4a2e18', '#8a5a2b', '#5b3b20']);
  const gold = lin(g, -10, 0, 10, 0, ['#a87a1a', '#ffe08a', '#a87a1a']);
  const rect = (x0, y0, w, h, f, lw) => { g.beginPath(); g.rect(x0, y0, w, h); fillInk(g, f, lw || 2.5); };
  switch (type) {
    case 'sword':
      g.beginPath(); g.moveTo(-6, -12); g.lineTo(-5, -108); g.lineTo(0, -122); g.lineTo(5, -108); g.lineTo(6, -12); g.closePath(); fillInk(g, steel, 2.5);
      g.strokeStyle = 'rgba(80,90,100,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -16); g.lineTo(0, -104); g.stroke();
      rect(-20, -16, 40, 7, gold); rect(-3.5, -9, 7, 24, wood); ell(g, 0, 18, 5, 5); fillInk(g, gold, 2); break;
    case 'axe':
      rect(-3.5, -118, 7, 150, wood);
      g.beginPath(); g.moveTo(3, -112); g.quadraticCurveTo(44, -128, 48, -90); g.quadraticCurveTo(44, -60, 3, -72); g.closePath(); fillInk(g, steel, 3);
      g.beginPath(); g.moveTo(-3, -106); g.quadraticCurveTo(-18, -96, -3, -84); g.closePath(); fillInk(g, steel, 2.5); break;
    case 'spear':
      rect(-3, -168, 6, 205, wood);
      g.beginPath(); g.moveTo(0, -206); g.quadraticCurveTo(11, -184, 6, -166); g.lineTo(-6, -166); g.quadraticCurveTo(-11, -184, 0, -206); fillInk(g, steel, 2.5);
      rect(-6, -168, 12, 6, gold); break;
    case 'bow':
      g.strokeStyle = INK2; g.lineWidth = 9; g.beginPath(); g.moveTo(0, -92); g.quadraticCurveTo(46, 0, 0, 92); g.stroke();
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -92); g.quadraticCurveTo(46, 0, 0, 92); g.stroke();
      g.strokeStyle = '#f2ead8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(1, -90); g.lineTo(1, 90); g.stroke();
      rect(16, -10, 8, 20, '#5b3b20'); break;
    case 'dagger':
      g.beginPath(); g.moveTo(-5, -8); g.lineTo(0, -58); g.lineTo(5, -8); g.closePath(); fillInk(g, steel, 2.5);
      rect(-12, -11, 24, 5, '#4a3b63'); rect(-3, -6, 6, 18, wood); break;
    case 'fist':
      g.beginPath(); g.roundRect ? g.roundRect(-14, -14, 28, 24, 6) : g.rect(-14, -14, 28, 24); fillInk(g, lin(g, 0, -14, 0, 10, ['#d86a4a', '#7a2a18']), 3);
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-10 + k * 9, -14); g.lineTo(-7 + k * 9, -24); g.lineTo(-4 + k * 9, -14); fillInk(g, steel, 1.5); } break;
    case 'staff':
      rect(-3.5, -150, 7, 195, wood);
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(0, -150); g.quadraticCurveTo(sx * 18, -160, sx * 8, -178); g.strokeStyle = INK2; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#8a5a2b'; g.lineWidth = 2; g.stroke(); }
      ell(g, 0, -166, 13, 13); fillInk(g, rad(g, 0, -166, 13, '#e8ffff', '#1b8fb0'), 2.5);
      g.globalAlpha = 0.35; ell(g, 0, -166, 22, 22); g.fillStyle = '#7fe8ff'; g.fill(); g.globalAlpha = 1; break;
    case 'rod':
      rect(-2.5, -70, 5, 84, gold);
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(0, -72); g.quadraticCurveTo(sx * 16, -80, sx * 12, -92); g.quadraticCurveTo(sx * 6, -84, 0, -80); fillInk(g, gold, 1.5); }
      ell(g, 0, -82, 8, 10); fillInk(g, rad(g, 0, -82, 10, '#ffd0d8', '#c0183a'), 2.5); break;
    case 'katana': // slim curved blade, round guard, wrapped grip
      g.beginPath(); g.moveTo(-4, -12); g.quadraticCurveTo(-2, -80, 10, -124); g.quadraticCurveTo(8, -86, 5, -12); g.closePath(); fillInk(g, steel, 2.5);
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(3, -16); g.quadraticCurveTo(4, -80, 9, -116); g.stroke();
      ell(g, 0, -12, 12, 4); fillInk(g, gold, 2); rect(-3.5, -9, 7, 30, '#2a2026');
      for (let k = 0; k < 4; k++) { g.strokeStyle = '#e8e0d0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-3.5, -6 + k * 7); g.lineTo(3.5, -2 + k * 7); g.stroke(); } break;
    case 'gun': // long brass-banded musket
      rect(-3, -150, 6, 120, lin(g, -3, 0, 3, 0, ['#3a3a40', '#9aa3ad', '#3a3a40']));
      for (const yy of [-140, -100, -60]) rect(-4.5, yy, 9, 5, gold);
      g.beginPath(); g.moveTo(-5, -32); g.lineTo(5, -32); g.lineTo(9, 30); g.quadraticCurveTo(0, 40, -9, 30); g.closePath(); fillInk(g, wood, 2.5);
      rect(4, -30, 8, 8, '#3a3a40'); break;
    case 'fan':
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 56, Math.PI * 1.15, Math.PI * 1.85); g.closePath(); fillInk(g, lin(g, 0, -56, 0, 0, ['#ffe0ee', '#ff8ab3', '#d0507e']), 3);
      g.strokeStyle = 'rgba(42,28,30,.7)'; g.lineWidth = 1.2;
      for (let k = 0; k <= 8; k++) { const a = Math.PI * (1.15 + k * 0.0875); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 54, Math.sin(a) * 54); g.stroke(); }
      rect(-3, -4, 6, 18, '#3a2a1a'); break;
  }
  g.restore();
}

// ---- barding (beasts) and clothing (folk) ------------------------------------------------------
function barding(g, armor, tc, x, y, w, h) {
  if (armor === 'heavy') {
    g.beginPath(); g.moveTo(x - w, y + h * 0.4);
    for (let k = 0; k <= 6; k++) g.quadraticCurveTo(x - w + (k + 0.5) * w / 3.5, y + h * 1.25, x - w + (k + 1) * w / 3.5, y + h * 0.9);
    g.lineTo(x + w, y); g.lineTo(x - w, y); g.closePath(); fillInk(g, lin(g, 0, y, 0, y + h, [shadeHex(tc, 0.25), shadeHex(tc, -0.3)]), 3);
    g.beginPath(); g.ellipse(x, y, w * 0.9, h * 0.55, 0, Math.PI, Math.PI * 2); g.closePath(); fillInk(g, lin(g, 0, y - h * 0.55, 0, y, ['#ffffff', '#aab2bb', '#5f6770']), 3.5);
    for (let k = 0; k < 5; k++) { ell(g, x - w * 0.7 + k * w * 0.35, y - 5, 2.3, 2.3); g.fillStyle = INK2; g.fill(); }
  } else if (armor === 'medium') {
    g.beginPath(); g.ellipse(x, y, w * 0.75, h * 0.5, 0, Math.PI, Math.PI * 2); g.closePath(); fillInk(g, lin(g, 0, y - h * 0.5, 0, y, ['#c08a50', '#6e4a2a']), 3.5);
    g.setLineDash([4, 4]); g.strokeStyle = '#efd4a0'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y, w * 0.6, h * 0.36, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(x - w * 0.2, y); g.lineTo(x + w * 0.05, y + h * 1.2); g.lineTo(x + w * 0.25, y + h * 1.15); g.lineTo(x + w * 0.1, y); g.closePath(); fillInk(g, tc, 2.5);
    g.beginPath(); g.rect(x + w * 0.45, y + 2, 14, 16); fillInk(g, '#5a4128', 2);
  } else if (armor === 'light') {
    g.beginPath(); g.moveTo(x - w, y - h * 0.2); g.quadraticCurveTo(x, y - h * 0.9, x + w, y - h * 0.2); g.lineTo(x + w * 0.9, y + h * 0.9); g.lineTo(x - w * 0.9, y + h * 0.9); g.closePath();
    fillInk(g, lin(g, 0, y - h, 0, y + h, [shadeHex(tc, 0.35), tc, shadeHex(tc, -0.35)]), 3);
    g.strokeStyle = '#2c2434'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - w * 0.9, y + h * 0.55); g.lineTo(x + w * 0.9, y + h * 0.55); g.stroke();
    for (let k = 0; k < 8; k++) { g.strokeStyle = '#f2e6c8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - w * 0.85 + k * w * 0.24, y + h * 0.9); g.lineTo(x - w * 0.85 + k * w * 0.24, y + h * 1.1); g.stroke(); }
  } else {
    g.beginPath(); g.moveTo(x - w * 1.05, y + h); g.quadraticCurveTo(x - w * 0.9, y - h * 0.9, x, y - h * 0.9); g.quadraticCurveTo(x + w * 0.9, y - h * 0.9, x + w * 1.05, y + h); g.closePath();
    fillInk(g, lin(g, 0, y - h, 0, y + h, [shadeHex(tc, 0.3), tc, shadeHex(tc, -0.4)]), 3.5);
    g.strokeStyle = '#e8cf8a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - w * 1.0, y + h * 0.9); g.quadraticCurveTo(x, y + h * 1.05, x + w * 1.0, y + h * 0.9); g.stroke();
    ell(g, x + w * 0.2, y - h * 0.55, 6, 6); fillInk(g, rad(g, x + w * 0.2, y - h * 0.55, 6, '#9ff0ff', '#1b8fb0'), 2);
  }
}

// ---- Beasts --------------------------------------------------------------------------------
function beastSprite(g, race, J, wt, tc, r, back) {
  if (race === 'bunny') {
    const fur1 = '#a48767', fur2 = '#c2a786', dark = '#6a523e', belly = '#efe4d2';
    ell(g, 52, 238, 18, 16); fillInk(g, rad(g, 52, 238, 18, '#ffffff', '#d8d0c4'), 3);
    ell(g, 150, 272, 10, 26); fillInk(g, shadeHex(fur1, -0.15), 3);
    ell(g, 104, 238, 66, 58); fillInk(g, rad(g, 104, 238, 66, fur2, fur1), 4);
    fur(g, 104, 238, 62, 54, [dark, fur1, belly], 180, 11, r, 0.5); hatchSide(g, 104, 238, 66, 58, r);
    ell(g, 96, 296, 48, 11); fillInk(g, lin(g, 50, 0, 144, 0, [dark, fur1]), 3.5);
    ell(g, 154, 212, 42, 52); fillInk(g, rad(g, 154, 212, 42, fur2, fur1), 4);
    if (!back) { ell(g, 164, 222, 26, 36); g.fillStyle = belly; g.fill(); fur(g, 164, 222, 24, 34, ['#d8ccb6', '#fff'], 60, 8, r, 0.5); }
    fur(g, 154, 212, 40, 50, [dark, fur2], 70, 9, r, 0.4);
    ell(g, 172, 274, 11, 26); fillInk(g, fur2, 3); ell(g, 178, 298, 14, 7); fillInk(g, belly, 2.5);
    barding(g, J.armor, tc, 104, 196, 52, 26);
    weapon2D(g, wt, 92, 236, -1.1, 0.5);
    paintHead(g, 'beast', race, J, tc, r, back, 172, 132, 0.58);
  } else if (race === 'armadillo') {
    g.translate(124, FOOT); g.scale(1.06, 1.12); g.translate(-128, -FOOT); // bulkier so it reads on the board
    const skin = '#c9a682', skin2 = '#e2c7a2', shell = '#8a7357', band = '#a48c6a';
    g.beginPath(); g.moveTo(42, 262); g.quadraticCurveTo(20, 276, 6, 296); g.quadraticCurveTo(28, 290, 52, 280); g.closePath(); fillInk(g, lin(g, 6, 0, 52, 0, [band, shell]), 3);
    for (let k = 0; k < 3; k++) { g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(16 + k * 11, 288 - k * 7); g.lineTo(22 + k * 11, 296 - k * 7); g.stroke(); }
    for (const [x, y] of [[82, 282], [154, 286]]) { ell(g, x, y, 12, 22); fillInk(g, shadeHex(skin, -0.15), 3); }
    ell(g, 108, 266, 90, 22); fillInk(g, skin, 3);
    // shell: banded dome with scutes
    g.beginPath(); g.ellipse(108, 262, 96, 82, 0, Math.PI, Math.PI * 2); g.closePath();
    fillInk(g, rad(g, 108, 262, 96, shadeHex(shell, 0.35), shadeHex(shell, -0.25), -0.2, -0.6), 4.5);
    g.save(); g.clip();
    for (let k = 0; k < 9; k++) { const x0 = 18 + k * 20; g.fillStyle = k % 2 ? 'rgba(170,145,110,.55)' : 'rgba(110,90,66,.25)'; g.fillRect(x0, 170, 20, 100);
      g.strokeStyle = INK2; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 262); g.quadraticCurveTo(x0 + 6, 190, x0 + 2 + (k - 4) * 3, 176); g.stroke();
      for (let j = 0; j < 4; j++) { ell(g, x0 + 10, 196 + j * 17, 3.5, 4.5); g.fillStyle = 'rgba(60,44,30,.5)'; g.fill(); } }
    g.restore(); hatchSide(g, 108, 230, 96, 60, r);
    for (const [x, y] of [[64, 290], [176, 288]]) { ell(g, x, y, 14, 22); fillInk(g, skin, 3); for (let k = 0; k < 3; k++) { g.strokeStyle = INK2; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 7 + k * 7, y + 18); g.lineTo(x - 5 + k * 7 + 3, y + 26); g.stroke(); } }
    g.fillStyle = tc; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(96, 182); g.quadraticCurveTo(102, 222, 96, 262); g.lineTo(116, 262); g.quadraticCurveTo(122, 222, 116, 181); g.closePath(); g.fill(); g.globalAlpha = 1; g.lineWidth = 2.5; g.strokeStyle = INK2; g.stroke();
    if (J.armor !== 'medium') barding(g, J.armor, tc, 108, 194, 42, 20);
    weapon2D(g, wt, 86, 232, -1.25, 0.5);
    paintHead(g, 'beast', race, J, tc, r, back, 184, 236, 0.54);
  } else {
    const body = '#a8552a', wing = '#7c3a1e', breast = '#3a2a22';
    for (let i = 0; i < 6; i++) { // sickle tail
      const a = 0.25 + i * 0.16, l = 120 - i * 10;
      g.beginPath(); g.moveTo(84, 206); g.bezierCurveTo(84 - Math.cos(a) * l * 0.3, 206 - l * 0.7, 84 - Math.cos(a) * l * 0.9, 206 - l * 0.85, 84 - Math.cos(a) * l, 206 - l * 0.4 + i * 6);
      g.bezierCurveTo(84 - Math.cos(a) * l * 0.7, 206 - l * 0.6, 84 - 6, 206 - l * 0.5, 92, 212); g.closePath();
      fillInk(g, lin(g, 84, 206, 20, 100, [i % 2 ? '#2b4c3e' : '#1f3a33', '#0f1f1a']), 2.5);
      g.strokeStyle = 'rgba(140,220,180,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(88, 206); g.quadraticCurveTo(84 - Math.cos(a) * l * 0.6, 206 - l * 0.8, 84 - Math.cos(a) * l * 0.95, 206 - l * 0.45 + i * 6); g.stroke();
    }
    for (const [x0, x1] of [[124, 120], [148, 154]]) {
      g.strokeStyle = INK2; g.lineWidth = 9; g.beginPath(); g.moveTo(x0, 246); g.lineTo(x1, 294); g.stroke();
      g.strokeStyle = '#e0a83a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, 246); g.lineTo(x1, 294); g.stroke();
      for (const a of [-0.5, 0, 0.5]) { g.strokeStyle = INK2; g.lineWidth = 6; g.beginPath(); g.moveTo(x1, 296); g.lineTo(x1 + 18 * Math.cos(a), 300 + 4 * Math.sin(a)); g.stroke(); g.strokeStyle = '#e0a83a'; g.lineWidth = 3; g.stroke(); }
    }
    g.beginPath(); g.ellipse(124, 214, 66, 50, -0.15, 0, Math.PI * 2); fillInk(g, rad(g, 124, 214, 66, '#c86a34', '#6a2a12'), 4.5);
    if (!back) { ell(g, 160, 228, 30, 38, 0.2); fillInk(g, rad(g, 160, 228, 34, '#5a3a2a', breast), 3); }
    fur(g, 124, 214, 62, 46, ['#e09a50', '#5a2410', body], 140, 12, r, 0.45);
    g.beginPath(); g.ellipse(112, 212, 46, 30, -0.2, 0, Math.PI * 2); fillInk(g, lin(g, 70, 190, 150, 240, ['#b05a28', wing, '#3a1a0c']), 3.5);
    for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(42,28,30,.7)'; g.lineWidth = 1.6; g.beginPath(); g.arc(82 + k * 12, 228 + (k % 2) * 3, 9, 0.2, Math.PI - 0.2); g.stroke(); }
    hatchSide(g, 124, 214, 66, 50, r);
    barding(g, J.armor, tc, 118, 172, 34, 16);
    weapon2D(g, wt, 112, 222, -1.0, 0.45);
    paintHead(g, 'beast', race, J, tc, r, back, 164, 118, 0.5);
  }
}

// ---- Folk ------------------------------------------------------------------------------------
function folkSprite(g, race, J, wt, tc, r, back) {
  const F = FOLK2[race], skin = F.skin, skinD = shadeHex(skin, -0.22), a = J.armor;
  const bulk = race === 'armadillo' ? 1.14 : race === 'badger' ? 1.1 : race === 'bunny' ? 0.94 : 1;
  const trouser = a === 'heavy' ? '#4b4a52' : a === 'medium' ? '#5b4a36' : a === 'light' ? '#2f2a3a' : '#3a3346';
  const X = v => 128 + (v - 128) * bulk;
  // cloak behind (medium), weapon behind when seen from the back
  if (a === 'medium' && !back) { g.beginPath(); g.moveTo(X(92), 104); g.quadraticCurveTo(X(60), 190, X(70), 262); g.lineTo(X(118), 250); g.lineTo(X(128), 110); g.closePath(); fillInk(g, lin(g, 60, 0, 128, 0, [shadeHex(tc, -0.45), shadeHex(tc, -0.1)]), 3.5); }
  if (back) weapon2D(g, wt, X(176), 182, -0.25, 0.95);
  // legs
  const leg = (x0, x1, near) => {
    g.beginPath(); g.moveTo(X(x0) - 13, 168); g.lineTo(X(x0) + 13, 168); g.lineTo(X(x1) + 9, 282); g.lineTo(X(x1) - 9, 282); g.closePath();
    fillInk(g, lin(g, X(x0) - 13, 0, X(x0) + 13, 0, [shadeHex(trouser, near ? 0.15 : -0.1), shadeHex(trouser, -0.3)]), 3.5);
    if (race === 'chicken') { for (const k of [-0.5, 0, 0.5]) { g.strokeStyle = INK2; g.lineWidth = 7; g.beginPath(); g.moveTo(X(x1), 284); g.lineTo(X(x1) + 18 * Math.cos(k), 300 + 3 * Math.sin(k)); g.stroke(); g.strokeStyle = '#d9a23a'; g.lineWidth = 3.5; g.stroke(); }
      g.beginPath(); g.rect(X(x1) - 9, 270, 18, 18); fillInk(g, '#d9a23a', 3); }
    else { g.beginPath(); g.moveTo(X(x1) - 11, 266); g.lineTo(X(x1) + 11, 266); g.lineTo(X(x1) + 22, 300); g.lineTo(X(x1) - 11, 300); g.closePath(); fillInk(g, a === 'heavy' ? lin(g, 0, 266, 0, 300, ['#eef1f4', '#7f8891']) : lin(g, 0, 266, 0, 300, ['#6a4a30', '#2e1e12']), 3); }
    if (a === 'heavy') { g.beginPath(); g.moveTo(X(x1) - 11, 220); g.lineTo(X(x1) + 11, 220); g.lineTo(X(x1) + 10, 268); g.lineTo(X(x1) - 10, 268); g.closePath(); fillInk(g, lin(g, X(x1) - 10, 0, X(x1) + 10, 0, ['#8f98a2', '#f4f6f8', '#7f8891']), 2.5); ell(g, X(x1), 222, 10, 8); fillInk(g, '#d6dce2', 2); }
  };
  if (a !== 'robe') { leg(116, 108, false); leg(140, 150, true); }
  // far arm
  g.beginPath(); g.moveTo(X(96), 108); g.quadraticCurveTo(X(80), 150, X(86), 186); g.lineTo(X(98), 186); g.quadraticCurveTo(X(96), 148, X(108), 116); g.closePath();
  fillInk(g, a === 'heavy' ? '#8f98a2' : a === 'medium' ? '#6e5236' : shadeHex(tc, -0.25), 3);
  ell(g, X(92), 192, 8, 9); fillInk(g, skinD, 2.5);
  // torso by armour class
  const torso = () => { g.beginPath(); g.moveTo(X(94), 104); g.quadraticCurveTo(X(128), 92, X(164), 104); g.lineTo(X(158), 176); g.quadraticCurveTo(X(128), 184, X(100), 176); g.closePath(); };
  if (a === 'robe') {
    g.beginPath(); g.moveTo(X(96), 104); g.quadraticCurveTo(X(128), 92, X(162), 104); g.lineTo(X(186), 298); g.quadraticCurveTo(X(128), 308, X(72), 298); g.closePath();
    fillInk(g, lin(g, X(72), 0, X(186), 0, [shadeHex(tc, -0.4), tc, shadeHex(tc, 0.25), shadeHex(tc, -0.2)]), 4);
    for (let k = 0; k < 5; k++) { g.strokeStyle = shadeHex(tc, -0.45); g.globalAlpha = 0.6; g.lineWidth = 2; g.beginPath(); g.moveTo(X(100 + k * 14), 150); g.quadraticCurveTo(X(94 + k * 17), 230, X(84 + k * 22), 296); g.stroke(); } g.globalAlpha = 1;
    g.strokeStyle = '#e8cf8a'; g.lineWidth = 5; g.beginPath(); g.moveTo(X(74), 294); g.quadraticCurveTo(X(128), 304, X(184), 294); g.stroke();
    if (!back) { g.beginPath(); g.moveTo(X(128), 98); g.lineTo(X(128), 300); g.stroke(); g.strokeStyle = INK2; g.lineWidth = 1.2; g.stroke(); }
    g.beginPath(); g.rect(X(100), 150, (X(158) - X(100)), 9); fillInk(g, '#e8cf8a', 2.5);
  } else if (a === 'heavy') {
    torso(); fillInk(g, lin(g, X(94), 0, X(164), 0, ['#7f8891', '#eef1f4', '#aab2bb', '#5f6770']), 4);
    if (!back) { g.beginPath(); g.moveTo(X(116), 120); g.lineTo(X(140), 120); g.lineTo(X(142), 214); g.lineTo(X(114), 214); g.closePath(); fillInk(g, lin(g, 0, 120, 0, 214, [shadeHex(tc, 0.25), shadeHex(tc, -0.3)]), 3);
      g.beginPath(); g.moveTo(X(128), 140); g.lineTo(X(136), 152); g.lineTo(X(128), 164); g.lineTo(X(120), 152); g.closePath(); fillInk(g, '#f2c45a', 2); }
    g.beginPath(); g.rect(X(100), 166, X(158) - X(100), 9); fillInk(g, '#5a4128', 2.5);
  } else if (a === 'medium') {
    torso(); fillInk(g, lin(g, X(94), 0, X(164), 0, ['#5a3a20', '#b4834f', '#7a5232']), 4);
    g.setLineDash([4, 4]); g.strokeStyle = '#efd4a0'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(X(128), 104); g.lineTo(X(128), 172); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.rect(X(100), 164, X(158) - X(100), 9); fillInk(g, '#2e2016', 2.5);
    g.beginPath(); g.rect(X(142), 168, 14, 16); fillInk(g, '#5a4128', 2);
    if (back) { g.beginPath(); g.moveTo(X(92), 102); g.quadraticCurveTo(X(70), 190, X(76), 262); g.lineTo(X(180), 262); g.quadraticCurveTo(X(186), 190, X(164), 102); g.closePath(); fillInk(g, lin(g, 70, 0, 186, 0, [shadeHex(tc, -0.4), tc, shadeHex(tc, -0.3)]), 3.5); }
    else { g.beginPath(); g.moveTo(X(98), 108); g.lineTo(X(156), 168); g.lineTo(X(150), 176); g.lineTo(X(94), 118); g.closePath(); fillInk(g, tc, 2.5); }
  } else {
    torso(); fillInk(g, lin(g, X(94), 0, X(164), 0, [shadeHex(tc, -0.35), shadeHex(tc, 0.3), tc]), 4);
    g.beginPath(); g.moveTo(X(100), 176); g.lineTo(X(158), 176); g.lineTo(X(164), 206); g.lineTo(X(94), 206); g.closePath(); fillInk(g, shadeHex(tc, -0.15), 3);
    g.strokeStyle = '#2c2434'; g.lineWidth = 6; g.beginPath(); g.moveTo(X(100), 112); g.lineTo(X(156), 170); g.stroke();
    g.beginPath(); g.rect(X(100), 170, X(158) - X(100), 8); fillInk(g, '#2c2434', 2);
  }
  // shoulders: pauldrons / shell plates / feather mantle
  if (a === 'heavy') for (const x of [X(98), X(160)]) { g.beginPath(); g.ellipse(x, 108, 22, 16, 0, Math.PI, Math.PI * 2.05); g.closePath(); fillInk(g, lin(g, 0, 92, 0, 112, ['#ffffff', '#8f98a2']), 3); }
  if (race === 'armadillo') for (const x of [X(96), X(162)]) for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x, 104 + k * 8, 24 - k * 3, 12, 0, Math.PI, Math.PI * 2); g.closePath(); fillInk(g, lin(g, 0, 92, 0, 116, ['#c2aa86', '#7d6a52']), 2.5); }
  if (race === 'chicken') for (let k = 0; k < 9; k++) { const x = X(96 + k * 8); g.beginPath(); g.moveTo(x - 6, 98); g.quadraticCurveTo(x - 4, 122, x, 132 + (k % 2) * 6); g.quadraticCurveTo(x + 4, 122, x + 6, 98); g.closePath(); fillInk(g, k % 2 ? '#f1e7d4' : '#b8612a', 1.5); }
  // neck
  g.beginPath(); g.rect(X(119), 82, 18, 20); fillInk(g, lin(g, X(119), 0, X(137), 0, [skinD, skin]), 2.5);
  // near arm holding the weapon
  const sleeve = a === 'heavy' ? '#aab2bb' : a === 'medium' ? '#7a5a3a' : tc;
  g.beginPath(); g.moveTo(X(152), 106); g.quadraticCurveTo(X(176), 130, X(172), 158); g.lineTo(X(186), 182); g.lineTo(X(174), 190); g.lineTo(X(158), 164); g.quadraticCurveTo(X(152), 136, X(142), 116); g.closePath();
  fillInk(g, lin(g, X(140), 0, X(186), 0, [shadeHex(sleeve, -0.25), sleeve, shadeHex(sleeve, 0.2)]), 3.5);
  if (!back) weapon2D(g, wt, X(182), 188, -0.25, 0.95);
  ell(g, X(181), 188, 9, 10); fillInk(g, a === 'heavy' ? '#8f98a2' : skin, 2.5);
  paintHead(g, 'folk', race, J, tc, r, back, X(130), 62, 0.44);
}
