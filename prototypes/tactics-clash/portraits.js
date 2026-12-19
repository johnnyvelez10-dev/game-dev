// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-10
// Painted headshot portraits: a second, more detailed art style for close-ups (status cards,
// turn order, roster lists). Drawn once per unit look with Canvas 2D (gradients, fur and
// feather strokes, ink lines) and cached. Beasts: rabbit, armadillo, rooster. Folk: humanoid.
'use strict';

const HS = 256, INK2 = '#2a1c1e';
const headshotCache = new Map();
const GRAIN = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  let h = 99; const r = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${90 + r() * 60 | 0},${60 + r() * 40 | 0},${30 + r() * 30 | 0},${0.08 + r() * 0.18})`; g.fillRect(r() * 128, r() * 128, 1 + r() * 1.5, 1 + r() * 1.5); }
  g.strokeStyle = 'rgba(120,90,50,.18)'; for (let i = 0; i < 40; i++) { const x = r() * 128, y = r() * 128, a = r() * 6.28; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); g.stroke(); }
  return c;
})();
/** Press paper grain into everything already painted on a canvas. */
function grain(g, w, h, alpha) {
  if (!GRAIN) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = alpha;
  g.fillStyle = g.createPattern(GRAIN, 'repeat'); g.fillRect(0, 0, w, h); g.restore();
}

/** A cached 256x256 painted headshot for a roster entry in a team colour and unit look. */
function headshot(entry, team, style) {
  const key = style + entry.race + entry.job + team;
  if (headshotCache.has(key)) return headshotCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = HS;
  const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  let h = 0; for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761);
  const r = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const tc = TEAM_COLORS[team], J = JOBS[entry.job];
  backdrop(g, tc, r);
  const frame = style === 0 ? beastHead(g, entry.race, J.armor, tc, r) : folkHead(g, entry.race, J.armor, tc, r);
  hat(g, entry.job, frame, tc, r);
  if (frame.ears) frame.ears();
  finish(g, tc);
  headshotCache.set(key, c);
  return c;
}

// ---- painting helpers ---------------------------------------------------------------------
function shadeHex(hex, f) { // f>0 lighten toward white, f<0 darken toward black
  const n = parseInt(hex.slice(1), 16); let R = n >> 16 & 255, G = n >> 8 & 255, B = n & 255;
  const t = f > 0 ? 255 : 0, a = Math.abs(f);
  R = Math.round(R + (t - R) * a); G = Math.round(G + (t - G) * a); B = Math.round(B + (t - B) * a);
  return `rgb(${R},${G},${B})`;
}
function ell(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); }
function rad(g, x, y, r0, c0, c1, ox, oy) { const gr = g.createRadialGradient(x + (ox || -0.3) * r0, y + (oy || -0.35) * r0, r0 * 0.1, x, y, r0 * 1.15); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; }
function lin(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s)); return gr; }
/**
 * Paint style switches. PAINT.scale thins inner lines (a sprite gets one heavy outer contour
 * instead, so its parts stop reading as separate stickers); PAINT.shadow makes every filled
 * shape cast a soft shadow on what is under it, so gear and limbs sit on the body.
 */
const PAINT = { scale: 1, shadow: 0, color: INK2 };
function fillInk(g, fill, lw) {
  g.fillStyle = fill;
  if (PAINT.shadow) { g.save(); g.shadowColor = `rgba(40,22,14,${0.32 * PAINT.shadow})`; g.shadowBlur = 7 * PAINT.shadow; g.shadowOffsetX = 2.5 * PAINT.shadow; g.shadowOffsetY = 4 * PAINT.shadow; g.fill(); g.restore(); }
  else g.fill();
  if (lw !== 0) { g.lineWidth = (lw || 4) * PAINT.scale; g.strokeStyle = PAINT.color; g.stroke(); }
}
/** Short hair/fur strokes inside an ellipse, flowing outward from a centre. */
function fur(g, x, y, rx, ry, cols, n, len, r, alpha) {
  g.save(); ell(g, x, y, rx, ry); g.clip();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d, dir = Math.atan2(py - y + ry * 0.3, px - x) + (r() - 0.5) * 0.6;
    const l = len * (0.5 + r() * 0.7);
    g.strokeStyle = cols[i % cols.length]; g.globalAlpha = alpha || 0.55; g.lineWidth = 1 + r() * 1.4;
    g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(dir) * l * 0.5 + (r() - 0.5) * 3, py + Math.sin(dir) * l * 0.5, px + Math.cos(dir) * l, py + Math.sin(dir) * l); g.stroke();
  }
  g.restore(); g.globalAlpha = 1;
}
/** Shadow hatching on the far side of a shape (pen-and-ink feel). */
function hatchSide(g, x, y, rx, ry, r) {
  g.save(); ell(g, x - rx * 0.55, y + ry * 0.1, rx * 0.6, ry * 0.95); g.clip();
  g.strokeStyle = INK2; g.globalAlpha = 0.16; g.lineWidth = 1.2;
  for (let i = -ry * 2; i < ry * 2; i += 6) { g.beginPath(); g.moveTo(x - rx * 1.4, y + i); g.lineTo(x - rx * 0.1, y + i - rx * 0.6); g.stroke(); }
  g.restore();
  // second, crossing layer deeper in the shadow
  g.save(); ell(g, x - rx * 0.75, y + ry * 0.25, rx * 0.38, ry * 0.65); g.clip();
  g.strokeStyle = INK2; g.globalAlpha = 0.13; g.lineWidth = 1;
  for (let i = -ry * 2; i < ry * 2; i += 5) { g.beginPath(); g.moveTo(x - rx * 1.4, y + i); g.lineTo(x - rx * 0.1, y + i + rx * 0.7); g.stroke(); }
  g.restore(); g.globalAlpha = 1;
}
/** Light catching the lit edge of a rounded form. */
function rim(g, x, y, rx, ry) {
  g.save(); g.globalAlpha = 0.55; g.strokeStyle = '#fff8e8'; g.lineWidth = 3;
  g.beginPath(); g.ellipse(x, y, rx - 4, ry - 4, 0, -Math.PI * 0.42, Math.PI * 0.12); g.stroke();
  g.globalAlpha = 0.3; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y, rx - 9, ry - 9, 0, -Math.PI * 0.3, -Math.PI * 0.05); g.stroke();
  g.restore();
}
function eye(g, x, y, rx, ry, iris, near) {
  ell(g, x, y, rx, ry); g.fillStyle = '#f6f1e6'; g.fill();
  ell(g, x + rx * 0.12, y, rx * 0.62, ry * 0.8); g.fillStyle = rad(g, x + rx * 0.12, y, rx * 0.62, shadeHex(iris, 0.35), shadeHex(iris, -0.35)); g.fill();
  ell(g, x + rx * 0.15, y, rx * 0.28, ry * 0.4); g.fillStyle = '#120c0e'; g.fill();
  ell(g, x + rx * 0.3, y - ry * 0.3, rx * 0.16, ry * 0.18); g.fillStyle = '#fff'; g.fill();
  g.beginPath(); g.ellipse(x, y, rx * 1.05, ry * 1.05, 0, Math.PI * 1.05, Math.PI * 1.95); g.lineWidth = near ? 3.5 : 2.5; g.strokeStyle = INK2; g.stroke();
}
/** Glossy animal eye: dark with an iris ring and two highlights. */
function beadEye(g, x, y, rx, ry, ring) {
  ell(g, x, y, rx, ry); fillInk(g, rad(g, x, y, rx, ring, '#0e0a0b', 0.2, 0.2), 2.5);
  ell(g, x - rx * 0.05, y + ry * 0.05, rx * 0.62, ry * 0.62); g.fillStyle = '#0c0809'; g.fill();
  ell(g, x + rx * 0.3, y - ry * 0.35, rx * 0.28, ry * 0.25); g.fillStyle = '#fff'; g.fill();
  ell(g, x - rx * 0.35, y + ry * 0.4, rx * 0.1, ry * 0.1); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill();
}

function backdrop(g, tc, r) {
  g.fillStyle = rad(g, 150, 90, 190, shadeHex(tc, 0.72), shadeHex(tc, -0.25), 0, 0); g.fillRect(0, 0, HS, HS);
  g.globalAlpha = 0.18; g.strokeStyle = '#fff'; g.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const a = -0.9 + i * 0.13; g.beginPath(); g.moveTo(200, 40); g.lineTo(200 + Math.cos(a + Math.PI) * 300, 40 + Math.sin(a + Math.PI) * 300); g.stroke(); }
  for (let i = 0; i < 9; i++) { // loose brush washes
    g.globalAlpha = 0.1 + r() * 0.08; g.strokeStyle = i % 2 ? shadeHex(tc, 0.5) : shadeHex(tc, -0.35); g.lineWidth = 18 + r() * 26;
    const y0 = r() * HS; g.beginPath(); g.moveTo(-20, y0); g.bezierCurveTo(80, y0 - 40 + r() * 80, 170, y0 - 40 + r() * 80, HS + 20, y0 + (r() - 0.5) * 60); g.stroke();
  }
  g.globalAlpha = 1;
}
function finish(g, tc) {
  grain(g, HS, HS, 0.85);
  g.strokeStyle = 'rgba(42,28,30,.55)'; g.lineWidth = 3; g.strokeRect(5, 5, HS - 10, HS - 10);
  const v = g.createRadialGradient(128, 120, 90, 128, 128, 190); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,18,12,.45)');
  g.fillStyle = v; g.fillRect(0, 0, HS, HS);
}

/** Shoulders and collar by armour class; beasts wear it as barding at the neck. */
function costume(g, armor, tc, r, neckFill) {
  if (neckFill) { g.beginPath(); g.moveTo(104, 170); g.lineTo(152, 170); g.lineTo(160, 256); g.lineTo(96, 256); g.closePath(); fillInk(g, neckFill, 3); }
  const shoulders = () => { g.beginPath(); g.moveTo(-10, 256); g.bezierCurveTo(0, 214, 40, 200, 96, 204); g.quadraticCurveTo(128, 214, 160, 204); g.bezierCurveTo(216, 200, 256, 214, 266, 256); g.closePath(); };
  if (armor === 'heavy') {
    shoulders(); fillInk(g, lin(g, 0, 196, 0, 256, ['#eef1f4', '#aab2bb', '#5f6770']), 4.5);
    for (const sx of [44, 212]) { g.beginPath(); g.ellipse(sx, 226, 46, 26, sx < 128 ? -0.25 : 0.25, Math.PI, Math.PI * 2); fillInk(g, lin(g, 0, 200, 0, 232, ['#ffffff', '#9aa3ad']), 3.5);
      for (let k = 0; k < 4; k++) { ell(g, sx - 30 + k * 20, 222 + Math.abs(k - 1.5) * 3, 2.6, 2.6); g.fillStyle = INK2; g.fill(); } }
    g.beginPath(); g.ellipse(128, 208, 52, 15, 0, 0, Math.PI * 2); fillInk(g, lin(g, 0, 194, 0, 222, ['#f4f6f8', '#8f98a2']), 4);
    g.beginPath(); g.moveTo(104, 256); g.lineTo(112, 222); g.lineTo(144, 222); g.lineTo(152, 256); g.closePath(); fillInk(g, lin(g, 0, 222, 0, 256, [shadeHex(tc, 0.2), shadeHex(tc, -0.3)]), 3.5);
    g.beginPath(); g.moveTo(128, 228); g.lineTo(138, 240); g.lineTo(128, 252); g.lineTo(118, 240); g.closePath(); fillInk(g, '#f2c45a', 2);
  } else if (armor === 'medium') {
    shoulders(); fillInk(g, lin(g, 0, 196, 0, 256, ['#b4834f', '#7a5232', '#4c3220']), 4.5);
    g.setLineDash([5, 5]); g.strokeStyle = '#e8c890'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(8, 244); g.bezierCurveTo(30, 218, 70, 212, 100, 216); g.stroke();
    g.beginPath(); g.moveTo(248, 244); g.bezierCurveTo(226, 218, 186, 212, 156, 216); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.ellipse(128, 206, 54, 17, 0, 0, Math.PI * 2); fillInk(g, lin(g, 0, 190, 0, 224, [shadeHex(tc, 0.3), shadeHex(tc, -0.25)]), 4);
    g.beginPath(); g.moveTo(150, 212); g.quadraticCurveTo(170, 236, 160, 256); g.lineTo(140, 256); g.quadraticCurveTo(146, 234, 136, 214); g.closePath(); fillInk(g, shadeHex(tc, -0.1), 3);
    for (let k = 0; k < 6; k++) { g.strokeStyle = shadeHex(tc, -0.4); g.lineWidth = 1.5; g.beginPath(); g.moveTo(84 + k * 18, 196); g.quadraticCurveTo(88 + k * 18, 206, 84 + k * 18, 218); g.stroke(); }
  } else if (armor === 'light') {
    shoulders(); fillInk(g, lin(g, 0, 196, 0, 256, [shadeHex(tc, 0.35), tc, shadeHex(tc, -0.4)]), 4.5);
    for (let k = 0; k < 7; k++) { g.strokeStyle = shadeHex(tc, -0.45); g.globalAlpha = 0.6; g.lineWidth = 2; g.beginPath(); const x0 = 20 + k * 34; g.moveTo(x0, 256); g.quadraticCurveTo(x0 + 8, 236, x0 + 2 + (k - 3) * 4, 212); g.stroke(); }
    g.globalAlpha = 1;
    g.beginPath(); g.moveTo(40, 256); g.lineTo(196, 200); g.lineTo(208, 212); g.lineTo(58, 256); g.closePath(); fillInk(g, '#2c2434', 3);
    g.beginPath(); g.ellipse(128, 204, 46, 13, 0, 0, Math.PI * 2); fillInk(g, '#2c2434', 3.5);
  } else {
    shoulders(); fillInk(g, lin(g, 0, 196, 0, 256, [shadeHex(tc, 0.3), tc, shadeHex(tc, -0.45)]), 4.5);
    g.strokeStyle = '#e8cf8a'; g.lineWidth = 6; g.beginPath(); g.moveTo(96, 256); g.lineTo(112, 214); g.moveTo(160, 256); g.lineTo(144, 214); g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = INK2; g.beginPath(); g.moveTo(93, 256); g.lineTo(109, 214); g.moveTo(99, 256); g.lineTo(115, 214); g.moveTo(163, 256); g.lineTo(147, 214); g.moveTo(157, 256); g.lineTo(141, 214); g.stroke();
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(128 + sx * 6, 218); g.lineTo(128 + sx * 62, 186); g.lineTo(128 + sx * 54, 212); g.closePath(); fillInk(g, lin(g, 0, 186, 0, 218, [shadeHex(tc, 0.45), shadeHex(tc, -0.2)]), 3.5); }
    ell(g, 128, 222, 9, 9); fillInk(g, rad(g, 128, 222, 9, '#9ff0ff', '#1b8fb0'), 2.5);
  }
}

// ---- Beasts --------------------------------------------------------------------------------
function beastHead(g, race, armor, tc, r, o = {}) {
  if (race === 'owl') return owlHead(g, armor, tc, r, o);
  if (race === 'badger') return badgerHead(g, armor, tc, r, o);
  if (race === 'bunny') {
    const fur1 = '#a48767', fur2 = '#c2a786', dark = '#6a523e', belly = '#efe4d2';
    if (!o.noCostume) costume(g, armor, tc, r, lin(g, 0, 170, 0, 256, [fur2, fur1]));
    const ears = () => {
      for (const [x, y, rot, s] of [[92, 52, -0.32, 0.9], [146, 40, 0.14, 1]]) {
        ell(g, x, y, 20 * s, 60 * s, rot); fillInk(g, lin(g, x - 20, y, x + 20, y, [fur1, fur2, fur1]), 4);
        ell(g, x + 2, y + 6, 10 * s, 46 * s, rot); g.fillStyle = lin(g, x, y - 40, x, y + 40, ['#f2c0c6', '#d98e98']); g.fill();
        g.strokeStyle = '#c0707c'; g.lineWidth = 1; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x + 2, y + 40 * s); g.quadraticCurveTo(x - 2, y, x + 4 * s + rot * 20, y - 40 * s); g.stroke(); g.globalAlpha = 1;
        fur(g, x, y, 20 * s, 60 * s, [dark, belly], 50, 7, r, 0.35);
      }
    };
    ears();
    ell(g, 128, 140, 68, 60); fillInk(g, rad(g, 128, 140, 68, fur2, fur1), 4.5);
    fur(g, 128, 140, 66, 58, [dark, fur1, belly, fur2], 380, 10, r, 0.5); rim(g, 128, 140, 68, 60);
    hatchSide(g, 128, 140, 68, 60, r);
    ell(g, 104, 174, 34, 24); g.fillStyle = belly; g.fill(); ell(g, 160, 170, 42, 28); g.fillStyle = belly; g.fill();
    fur(g, 160, 170, 40, 26, ['#d8ccb6', '#fff'], 60, 7, r, 0.5);
    if (!o.back) {
    ell(g, 172, 156, 24, 18); g.fillStyle = shadeHex('#efe4d2', -0.02); g.fill();
    g.beginPath(); g.moveTo(180, 146); g.quadraticCurveTo(190, 144, 192, 150); g.quadraticCurveTo(186, 158, 182, 158); g.quadraticCurveTo(178, 152, 180, 146); fillInk(g, '#d97e8c', 2);
    g.strokeStyle = INK2; g.lineWidth = 2.2; g.beginPath(); g.moveTo(184, 158); g.lineTo(184, 166); g.quadraticCurveTo(180, 172, 172, 170); g.moveTo(184, 166); g.quadraticCurveTo(190, 172, 196, 168); g.stroke();
    beadEye(g, 150, 124, 13, 15, '#6a4028'); beadEye(g, 98, 122, 8, 12, '#6a4028');
    g.strokeStyle = 'rgba(255,250,240,.9)'; g.lineWidth = 1.2;
    for (const [a, l] of [[-0.25, 60], [-0.05, 64], [0.15, 58], [3.3, 40], [3.5, 36]]) { g.beginPath(); g.moveTo(176, 160); g.quadraticCurveTo(176 + Math.cos(a) * l * 0.5, 160 + Math.sin(a) * l * 0.5 - 4, 176 + Math.cos(a) * l, 160 + Math.sin(a) * l); g.stroke(); }
    }
    return { cx: 124, cy: 122, r: 62, top: 84, ears: () => ears() };
  }
  if (race === 'armadillo') {
    const skin = '#c9a682', skin2 = '#e2c7a2', shell = '#8a7357', band = '#a48c6a';
    // banded shell rising behind the shoulders
    if (!o.noCostume) for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(128, 236 - i * 8, 140 - i * 8, 46, 0, Math.PI, Math.PI * 2); fillInk(g, lin(g, 0, 190, 0, 240, [shadeHex(i % 2 ? band : shell, 0.25), i % 2 ? band : shell]), 3.5); }
    if (!o.noCostume) costume(g, armor, tc, r, lin(g, 0, 170, 0, 256, [skin2, skin]));
    ell(g, 82, 100, 15, 22, -0.4); fillInk(g, skin, 3.5); ell(g, 84, 102, 8, 14, -0.4); g.fillStyle = '#9a7656'; g.fill();
    ell(g, 108, 142, 58, 52); fillInk(g, rad(g, 108, 142, 58, skin2, skin), 4.5); rim(g, 108, 142, 58, 52);
    if (!o.back) {
    g.beginPath(); g.moveTo(138, 116); g.bezierCurveTo(176, 126, 206, 146, 216, 160); g.quadraticCurveTo(220, 172, 208, 178); g.bezierCurveTo(190, 184, 162, 186, 140, 184); g.closePath();
    fillInk(g, lin(g, 140, 120, 216, 180, [skin2, skin, shadeHex(skin, -0.15)]), 4.5);
    ell(g, 212, 166, 8, 10, -0.3); fillInk(g, '#4a362a', 2.5); ell(g, 214, 163, 2.5, 3); g.fillStyle = '#1e1410'; g.fill();
    g.strokeStyle = INK2; g.lineWidth = 2.2; g.beginPath(); g.moveTo(150, 178); g.quadraticCurveTo(178, 182, 202, 176); g.stroke();
    for (let i = 0; i < 5; i++) { g.globalAlpha = 0.4; g.lineWidth = 1.2; g.beginPath(); g.moveTo(150 + i * 12, 132 + i * 4); g.quadraticCurveTo(154 + i * 12, 138 + i * 4, 150 + i * 12, 146 + i * 5); g.stroke(); }
    g.globalAlpha = 1;
    }
    // armoured head shield with scutes
    g.beginPath(); g.moveTo(58, 128); g.bezierCurveTo(60, 80, 150, 66, 176, 120); g.quadraticCurveTo(140, 116, 112, 124); g.quadraticCurveTo(84, 130, 58, 128); g.closePath();
    fillInk(g, lin(g, 60, 70, 140, 130, [shadeHex(shell, 0.35), shell, shadeHex(shell, -0.25)]), 4.5);
    g.save(); g.clip(); g.strokeStyle = INK2; g.lineWidth = 1.6; g.globalAlpha = 0.7;
    for (let row = 0; row < 4; row++) for (let col = 0; col < 7; col++) { const x = 60 + col * 18 + (row % 2) * 9, y = 82 + row * 12; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 6); } g.closePath(); g.stroke(); }
    g.restore(); g.globalAlpha = 1;
    for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(90,60,40,.25)'; ell(g, 60 + r() * 140, 120 + r() * 70, 1.2, 1.2); g.fill(); }
    hatchSide(g, 108, 142, 58, 52, r);
    if (!o.back) {
    beadEye(g, 142, 136, 7, 7, '#3a2a20');
    g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.arc(142, 136, 11, Math.PI * 1.1, Math.PI * 1.8); g.stroke();
    }
    return { cx: 112, cy: 110, r: 56, top: 78 };
  }
  // rooster
  const hack = '#e0a048', hack2 = '#b8581e', body = '#a8552a', comb = '#d8262c';
  for (let i = 0; i < 46; i++) { // flowing neck hackles
    const a = Math.PI * (0.05 + 0.9 * (i / 45)), bx = 128 + Math.cos(a) * 50, by = 130 + Math.sin(a) * 30;
    const sm = o.noCostume ? 0.55 : 1; // as a sprite the hackles are a collar, not a mane
    const tx = 128 + Math.cos(a) * (50 + (45 + r() * 30) * sm), ty = 130 + (60 + Math.sin(a) * 50 + r() * 30) * sm, w = 9 + r() * 5;
    g.beginPath(); g.moveTo(bx - w, by); g.quadraticCurveTo((bx + tx) / 2 - w, (by + ty) / 2, tx, ty); g.quadraticCurveTo((bx + tx) / 2 + w, (by + ty) / 2, bx + w, by); g.closePath();
    fillInk(g, lin(g, bx, by, tx, ty, [hack, i % 3 ? hack2 : '#8e3a14']), 1.6);
    g.strokeStyle = 'rgba(255,230,160,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo((bx + tx) / 2, (by + ty) / 2, tx, ty); g.stroke();
  }
  if (!o.noCostume) costume(g, armor, tc, r, null);
  ell(g, 126, 118, 48, 50); fillInk(g, rad(g, 126, 118, 48, '#f0b85a', '#c06a22'), 4.5);
  fur(g, 126, 118, 46, 48, ['#8e3a14', '#ffd27a', body], 260, 9, r, 0.5); rim(g, 126, 118, 48, 50);
  hatchSide(g, 126, 118, 48, 50, r);
  // comb
  g.beginPath(); g.moveTo(96, 88);
  const peaks = [[98, 52], [112, 40], [128, 34], [144, 40], [158, 54]];
  let px = 96; for (const [x, y] of peaks) { g.quadraticCurveTo((px + x) / 2 - 4, y - 6, x, y); g.quadraticCurveTo(x + 6, y + 14, x + 8, y + 22); px = x; }
  g.quadraticCurveTo(168, 80, 162, 92); g.quadraticCurveTo(130, 82, 96, 88); g.closePath();
  fillInk(g, lin(g, 100, 34, 130, 92, ['#ff6a4a', comb, '#8a1414']), 4);
  g.strokeStyle = 'rgba(255,200,180,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(104, 66); g.quadraticCurveTo(124, 50, 146, 58); g.stroke();
  // bare red face, eye, ear lobe
    if (!o.back) {
  g.beginPath(); g.ellipse(150, 114, 24, 20, 0.2, 0, Math.PI * 2); g.fillStyle = rad(g, 150, 114, 24, '#ff6a50', '#c8302a'); g.fill();
  beadEye(g, 152, 108, 8.5, 9, '#f0a020');
  ell(g, 124, 132, 10, 8); fillInk(g, '#f4efe6', 2);
  // beak
  g.beginPath(); g.moveTo(166, 104); g.quadraticCurveTo(192, 106, 206, 124); g.quadraticCurveTo(188, 124, 168, 124); g.closePath(); fillInk(g, lin(g, 166, 104, 206, 124, ['#ffe08a', '#e2a42a', '#b07a14']), 3.5);
  g.beginPath(); g.moveTo(168, 124); g.quadraticCurveTo(186, 126, 196, 130); g.quadraticCurveTo(182, 136, 168, 134); g.closePath(); fillInk(g, '#d89a22', 3);
  ell(g, 178, 110, 2, 1.5); g.fillStyle = INK2; g.fill();
  // wattles
  for (const [x, y, rx, ry] of [[150, 152, 11, 20], [166, 148, 13, 24]]) { ell(g, x, y, rx, ry); fillInk(g, rad(g, x, y, ry, '#ff5a44', '#a81c1c'), 3.5); }
    }
  return { cx: 126, cy: 104, r: 48, top: 76 };
}

// ---- Folk --------------------------------------------------------------------------------
const FOLK2 = {
  bunny: { skin: '#f2d6c0', hair: '#e6dfd4', hairD: '#a89f94', iris: '#9a4a6a' },
  armadillo: { skin: '#c4946a', hair: '#3b2b22', hairD: '#1e1612', iris: '#5a3a1a' },
  chicken: { skin: '#e9c7a0', hair: '#d0342a', hairD: '#7a1414', iris: '#d89a18' },
  owl: { skin: '#e8cdb0', hair: '#9a7e5e', hairD: '#4e3c2c', iris: '#e09a1a' },
  badger: { skin: '#dcbc9a', hair: '#f2eee6', hairD: '#1e1c1e', iris: '#3a2a20' },
};
function folkHead(g, race, armor, tc, r, o = {}) {
  const F = FOLK2[race], skinD = shadeHex(F.skin, -0.22);
  if (!o.noCostume) costume(g, armor, tc, r, lin(g, 104, 0, 152, 0, [skinD, F.skin, shadeHex(F.skin, -0.1)]));
  if (race === 'armadillo' && !o.noCostume) for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    g.beginPath(); g.ellipse(128 + sx * (70 + i * 12), 214 + i * 10, 36 - i * 4, 20, sx * 0.4, Math.PI, Math.PI * 2); fillInk(g, lin(g, 0, 194, 0, 230, ['#b29a78', '#7d6a52']), 3);
  }
  // back hair
  g.beginPath(); g.ellipse(118, 108, 62, 64, 0, 0, Math.PI * 2); fillInk(g, rad(g, 118, 108, 62, F.hair, F.hairD), 4);
  // ear
  if (race !== 'bunny') { ell(g, 80, 132, 10, 16, -0.2); fillInk(g, rad(g, 80, 132, 14, F.skin, skinD), 3); }
  // face
  g.beginPath(); g.moveTo(82, 104); g.bezierCurveTo(84, 62, 168, 58, 176, 108); g.bezierCurveTo(182, 140, 172, 172, 142, 188); g.bezierCurveTo(124, 196, 100, 184, 88, 162); g.bezierCurveTo(80, 146, 80, 124, 82, 104); g.closePath();
  fillInk(g, rad(g, 140, 120, 80, shadeHex(F.skin, 0.18), skinD, -0.1, -0.3), 4.5);
  if (!o.back) { // soft shadow under the brow and along the far cheek, then the lit edge
    g.save(); g.globalAlpha = 0.16; g.fillStyle = '#7a3a2a'; ell(g, 100, 140, 18, 40); g.fill(); ell(g, 140, 118, 34, 6); g.fill(); g.restore();
    rim(g, 132, 128, 50, 62);
  }
  if (o.back) { // back of the head: hair covers the face
    g.beginPath(); g.ellipse(126, 120, 56, 70, 0, 0, Math.PI * 2); fillInk(g, rad(g, 120, 100, 70, F.hair, F.hairD), 4.5);
    fur(g, 126, 120, 54, 66, [F.hairD, shadeHex(F.hair, 0.3)], 120, 16, r, 0.45);
  }
    if (!o.back) {
  ell(g, 160, 150, 14, 9); g.fillStyle = 'rgba(220,90,90,.18)'; g.fill();
  eye(g, 150, 126, 12, 7.5, F.iris, true); eye(g, 106, 124, 9, 6.5, F.iris, false);
  g.strokeStyle = F.hairD; g.lineWidth = 4; g.beginPath(); g.moveTo(138, 110); g.quadraticCurveTo(152, 104, 166, 110); g.moveTo(96, 110); g.quadraticCurveTo(106, 106, 116, 110); g.stroke();
  g.strokeStyle = INK2; g.lineWidth = 2.5; g.beginPath(); g.moveTo(160, 126); g.quadraticCurveTo(174, 146, 166, 154); g.quadraticCurveTo(160, 156, 156, 152); g.stroke();
  g.beginPath(); g.moveTo(138, 168); g.quadraticCurveTo(150, 172, 162, 166); g.stroke();
  g.strokeStyle = 'rgba(160,70,60,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(142, 173); g.quadraticCurveTo(150, 176, 158, 172); g.stroke();
    }
  // front hair / race traits
  let ears = null;
  if (race === 'bunny') {
    g.beginPath(); g.moveTo(80, 116); g.bezierCurveTo(70, 50, 180, 40, 180, 104); g.quadraticCurveTo(160, 80, 140, 92); g.quadraticCurveTo(128, 76, 108, 92); g.quadraticCurveTo(96, 84, 92, 130); g.closePath();
    fillInk(g, rad(g, 128, 80, 60, '#fffaf2', F.hairD), 4);
    fur(g, 128, 84, 52, 30, [F.hairD, '#fff'], 80, 14, r, 0.45);
    ears = () => { for (const [x, y, rot] of [[96, 34, -0.3], [150, 24, 0.12]]) { ell(g, x, y, 17, 54, rot); fillInk(g, lin(g, x - 17, y, x + 17, y, [F.hairD, F.hair, F.hairD]), 4); ell(g, x + 2, y + 6, 8, 40, rot); g.fillStyle = lin(g, x, y - 34, x, y + 34, ['#f2c0c6', '#d98e98']); g.fill(); } };
  } else if (race === 'armadillo') {
    g.beginPath(); g.moveTo(80, 112); g.bezierCurveTo(76, 56, 176, 50, 178, 106); g.quadraticCurveTo(150, 86, 120, 94); g.quadraticCurveTo(96, 98, 80, 112); g.closePath(); fillInk(g, F.hair, 4);
    g.beginPath(); g.moveTo(88, 158); g.quadraticCurveTo(96, 200, 132, 204); g.quadraticCurveTo(170, 200, 178, 150); g.quadraticCurveTo(164, 178, 150, 176); g.quadraticCurveTo(130, 168, 112, 178); g.quadraticCurveTo(96, 176, 88, 158); g.closePath(); fillInk(g, rad(g, 132, 180, 40, '#4a3a2e', F.hairD), 3.5);
    fur(g, 132, 186, 40, 18, ['#6a5444', '#140e0a'], 70, 10, r, 0.5);
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(112 + i * 20, 98 - i * 2, 11, 7, 0, 0, Math.PI * 2); fillInk(g, lin(g, 0, 90, 0, 106, ['#c2aa86', '#7d6a52']), 2.5); }
  } else if (race === 'owl' || race === 'badger') {
    ears = folkHair2(g, race, F, r);
  } else {
    for (let i = 0; i < 9; i++) { const x = 86 + i * 11, l = 36 + Math.sin(i * 0.8) * 14 + (i > 3 && i < 7 ? 16 : 0);
      g.beginPath(); g.moveTo(x - 9, 100); g.quadraticCurveTo(x - 14 - i * 2, 70 - l * 0.4, x - 18 - i * 3, 96 - l); g.quadraticCurveTo(x - 2, 72 - l * 0.3, x + 9, 100); g.closePath();
      fillInk(g, lin(g, x, 100, x - 18, 96 - l, [F.hair, '#ff7a5a', F.hairD]), 2.5); }
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(84, 110 + i * 10); g.quadraticCurveTo(70, 118 + i * 10, 66, 132 + i * 12); g.quadraticCurveTo(78, 124 + i * 10, 88, 118 + i * 10); fillInk(g, '#f1e7d4', 1.5); }
  }
  return { cx: 128, cy: 104, r: 54, top: 62, ears };
}

// ---- Job headgear ----------------------------------------------------------------------------
function hat(g, job, f, tc, r) {
  const x = f.cx, y = f.top, R = f.r;
  const steel = (c0, c1) => lin(g, x - R, y - R * 0.2, x + R, y + R * 0.8, [c0 || '#f4f6f8', '#b8c0c8', c1 || '#5f6770']);
  const dome = (fill, low) => { g.beginPath(); g.moveTo(x - R * 1.08, y + R * (low || 0.72)); g.bezierCurveTo(x - R * 1.1, y - R * 0.45, x + R * 1.1, y - R * 0.45, x + R * 1.1, y + R * (low || 0.72)); g.quadraticCurveTo(x, y + R * 0.5, x - R * 1.08, y + R * (low || 0.72)); g.closePath(); fillInk(g, fill, 4.5); };
  const band = (c, yy, h) => { g.beginPath(); g.moveTo(x - R * 1.08, yy); g.quadraticCurveTo(x, yy - 10, x + R * 1.1, yy); g.lineTo(x + R * 1.1, yy + h); g.quadraticCurveTo(x, yy + h - 10, x - R * 1.08, yy + h); g.closePath(); fillInk(g, c, 3); };
  const cone = (bx, by, w, tx, ty, fill) => { g.beginPath(); g.moveTo(bx - w, by); g.quadraticCurveTo((bx + tx) / 2 - w * 0.3, (by + ty) / 2, tx, ty); g.quadraticCurveTo((bx + tx) / 2 + w * 0.6, (by + ty) / 2, bx + w, by); g.closePath(); fillInk(g, fill, 3.5); };
  if (JOBS[job] && JOBS[job].race && job !== 'paladin' && job !== 'dragoon' && job !== 'summoner') { hat2(g, job, f, tc, r); return; }
  switch (job) {
    case 'knight':
      cone(x - R * 0.2, y - R * 0.15, 12, x - R * 1.3, y - R * 0.9, lin(g, x, y, x - R, y - R, [shadeHex(tc, 0.3), tc]));
      dome(steel()); band('#7f8891', y + R * 0.52, 10);
      g.beginPath(); g.moveTo(x + R * 0.22, y + R * 0.5); g.lineTo(x + R * 0.32, y + R * 1.25); g.lineTo(x + R * 0.12, y + R * 1.25); g.closePath(); fillInk(g, steel(), 3);
      g.beginPath(); g.moveTo(x - R * 1.05, y + R * 0.7); g.quadraticCurveTo(x - R * 1.1, y + R * 1.4, x - R * 0.7, y + R * 1.55); g.lineTo(x - R * 0.75, y + R * 0.75); g.closePath(); fillInk(g, steel(), 3);
      for (let k = 0; k < 5; k++) { ell(g, x - R * 0.8 + k * R * 0.42, y + R * 0.6, 2.5, 2.5); g.fillStyle = INK2; g.fill(); } break;
    case 'paladin':
      for (const s of [-1, 1]) cone(x + s * R * 0.7, y + R * 0.1, 10, x + s * R * 1.25, y - R * 0.7, lin(g, x, y, x, y - R, ['#fff6d0', '#e2b23a']));
      dome(steel('#ffffff', '#8a929b')); band('#e8b83a', y + R * 0.45, 12);
      cone(x, y - R * 0.1, 8, x, y - R * 0.75, lin(g, x, y, x, y - R, ['#fff6d0', '#e2b23a'])); break;
    case 'berserker':
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * R * 0.8, y + R * 0.35); g.bezierCurveTo(x + s * R * 1.7, y + R * 0.3, x + s * R * 1.7, y - R * 0.6, x + s * R * 1.3, y - R * 1.0); g.bezierCurveTo(x + s * R * 1.4, y - R * 0.3, x + s * R * 1.2, y + R * 0.05, x + s * R * 0.75, y + R * 0.05); g.closePath(); fillInk(g, lin(g, x, y, x + s * R * 1.5, y - R, ['#fff8e6', '#d9caa6', '#8a7a5a']), 4);
        for (let k = 1; k < 5; k++) { g.strokeStyle = 'rgba(90,70,40,.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x + s * R * 1.25, y - R * 0.1, R * 0.15 + k * 4, 0, Math.PI * 2 * 0.15); g.stroke(); } }
      dome(steel('#9aa2ab', '#30363c')); band('#5a4128', y + R * 0.5, 9); break;
    case 'monk':
      band(lin(g, x - R, y, x + R, y, [shadeHex(tc, -0.2), tc, shadeHex(tc, 0.3)]), y + R * 0.28, 16);
      for (const k of [0, 1]) { g.beginPath(); g.moveTo(x - R * 1.0, y + R * 0.4); g.quadraticCurveTo(x - R * 1.4 - k * 10, y + R * 0.9, x - R * 1.6 - k * 6, y + R * (1.4 + k * 0.3)); g.lineTo(x - R * 1.45 - k * 6, y + R * (1.45 + k * 0.3)); g.quadraticCurveTo(x - R * 1.2, y + R * 0.9, x - R * 0.95, y + R * 0.55); g.closePath(); fillInk(g, tc, 2.5); } break;
    case 'dragoon':
      for (let k = 0; k < 4; k++) cone(x - R * 0.35 + k * R * 0.3, y - R * 0.12 + Math.abs(k - 1.5) * 6, 9, x - R * 0.6 + k * R * 0.2, y - R * 0.95 + Math.abs(k - 1.5) * 8, lin(g, 0, y - R, 0, y, [shadeHex(tc, 0.4), tc]));
      dome(lin(g, x - R, y, x + R, y + R, ['#7a8cb8', '#3b4a6b', '#1c2438'])); band('#c9a24a', y + R * 0.5, 9);
      g.beginPath(); g.moveTo(x + R * 1.05, y + R * 0.3); g.lineTo(x + R * 1.6, y + R * 0.1); g.lineTo(x + R * 1.1, y + R * 0.7); g.closePath(); fillInk(g, '#3b4a6b', 3);
      g.beginPath(); g.moveTo(x + R * 0.1, y + R * 0.55); g.lineTo(x + R * 0.35, y + R * 0.95); g.lineTo(x + R * 0.55, y + R * 0.55); g.closePath(); fillInk(g, '#3b4a6b', 3); break;
    case 'archer':
      g.beginPath(); g.moveTo(x - R * 1.25, y + R * 1.9); g.bezierCurveTo(x - R * 1.6, y - R * 0.5, x + R * 1.2, y - R * 0.7, x + R * 1.15, y + R * 0.8); g.quadraticCurveTo(x + R * 0.2, y + R * 0.2, x - R * 0.85, y + R * 1.2); g.closePath();
      fillInk(g, lin(g, x - R, y, x + R, y + R, ['#6aa868', '#3f7a3a', '#22482a']), 4.5);
      cone(x - R * 0.9, y + R * 0.1, 6, x - R * 1.6, y - R * 0.6, lin(g, 0, y - R, 0, y, ['#fff', tc])); break;
    case 'phantom':
      g.beginPath(); g.moveTo(x - R * 1.3, y + R * 2.1); g.bezierCurveTo(x - R * 1.7, y - R * 0.6, x + R * 1.3, y - R * 0.8, x + R * 1.25, y + R * 0.9); g.quadraticCurveTo(x + R * 0.3, y + R * 0.25, x - R * 0.9, y + R * 1.2); g.closePath();
      fillInk(g, lin(g, x - R, y, x + R, y + R, ['#6a5a86', '#3a2f4d', '#16101e']), 4.5);
      g.beginPath(); g.moveTo(x - R * 0.9, y + R * 1.7); g.quadraticCurveTo(x, y + R * 1.5, x + R * 1.3, y + R * 1.55); g.lineTo(x + R * 1.2, y + R * 2.25); g.quadraticCurveTo(x, y + R * 2.4, x - R * 0.8, y + R * 2.2); g.closePath(); fillInk(g, '#2e2640', 3.5); break;
    case 'geomancer':
      g.beginPath(); g.ellipse(x, y + R * 0.3, R * 1.7, R * 0.38, -0.08, 0, Math.PI * 2); fillInk(g, lin(g, 0, y, 0, y + R * 0.6, ['#f6dc94', '#c99a4a']), 4);
      g.beginPath(); g.moveTo(x - R * 0.7, y + R * 0.25); g.bezierCurveTo(x - R * 0.7, y - R * 0.6, x + R * 0.7, y - R * 0.6, x + R * 0.7, y + R * 0.2); g.closePath(); fillInk(g, lin(g, 0, y - R * 0.5, 0, y, ['#f6dc94', '#d7ad5e']), 4);
      g.strokeStyle = 'rgba(120,80,30,.5)'; g.lineWidth = 1.4; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(x - R * 1.5 + k * R * 0.37, y + R * 0.15); g.lineTo(x - R * 1.4 + k * R * 0.37, y + R * 0.5); g.stroke(); }
      band('#6b4a2a', y + R * 0.05, 8);
      g.beginPath(); g.moveTo(x + R * 0.4, y); g.quadraticCurveTo(x + R * 0.9, y - R * 0.5, x + R * 0.6, y - R * 0.6); g.quadraticCurveTo(x + R * 0.4, y - R * 0.2, x + R * 0.4, y); fillInk(g, '#4fb35a', 2.5); break;
    case 'dancer':
      for (let k = 0; k < 7; k++) { const a = Math.PI * (1.05 + k * 0.15); const px = x + Math.cos(a) * R * 0.85, py = y + R * 0.45 + Math.sin(a) * R * 0.6;
        g.beginPath(); g.ellipse(px, py, 9, 20, a + Math.PI / 2, 0, Math.PI * 2); fillInk(g, lin(g, px, py - 20, px, py + 20, ['#ffe0ee', k % 2 ? '#ff8ab3' : '#f05a8e']), 2.5); }
      ell(g, x, y + R * 0.05, 9, 9); fillInk(g, rad(g, x, y + R * 0.05, 9, '#fff6a0', '#e2a42a'), 2.5); break;
    case 'whitemage':
      g.beginPath(); g.moveTo(x - R * 1.25, y + R * 1.9); g.bezierCurveTo(x - R * 1.6, y - R * 0.6, x + R * 1.2, y - R * 0.8, x + R * 1.15, y + R * 0.8); g.quadraticCurveTo(x + R * 0.2, y + R * 0.2, x - R * 0.85, y + R * 1.2); g.closePath();
      fillInk(g, lin(g, x - R, y, x + R, y + R, ['#ffffff', '#e8e4dc', '#a8a49c']), 4.5);
      g.fillStyle = '#d8344a'; for (let k = 0; k < 6; k++) { const t = k / 5, px = x + R * 1.15 - t * R * 2, py = y + R * 0.8 - Math.sin(t * Math.PI) * R * 0.5 + t * R * 0.4; g.beginPath(); g.moveTo(px - 7, py); g.lineTo(px, py - 12); g.lineTo(px + 7, py); g.closePath(); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK2; g.stroke(); } break;
    case 'blackmage':
      g.fillStyle = 'rgba(10,8,20,.35)'; g.fillRect(x - R * 1.2, y + R * 0.4, R * 2.6, R * 0.55);
      g.beginPath(); g.ellipse(x, y + R * 0.35, R * 1.75, R * 0.36, -0.06, 0, Math.PI * 2); fillInk(g, lin(g, 0, y, 0, y + R * 0.7, ['#4a5aa0', '#1e2650']), 4);
      g.beginPath(); g.moveTo(x - R * 0.75, y + R * 0.3); g.bezierCurveTo(x - R * 0.5, y - R * 0.8, x - R * 0.1, y - R * 1.3, x - R * 0.9, y - R * 1.55); g.bezierCurveTo(x + R * 0.3, y - R * 1.4, x + R * 0.6, y - R * 0.6, x + R * 0.75, y + R * 0.3); g.closePath();
      fillInk(g, lin(g, x - R, y - R, x + R, y, ['#5a6ab8', '#2b3566', '#141a38']), 4);
      band('#e8b83a', y + R * 0.08, 9); break;
    case 'summoner':
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * R * 0.3, y + R * 0.35); g.bezierCurveTo(x + s * R * 0.5, y - R * 0.6, x + s * R * 1.1, y - R * 0.7, x + s * R * 0.95, y - R * 1.2); g.bezierCurveTo(x + s * R * 0.7, y - R * 0.6, x + s * R * 0.55, y - R * 0.1, x + s * R * 0.55, y + R * 0.4); g.closePath(); fillInk(g, lin(g, 0, y - R, 0, y, ['#ffffff', '#c8c0dc']), 3.5); }
      band(lin(g, x - R, 0, x + R, 0, ['#a87a1a', '#ffe08a', '#a87a1a']), y + R * 0.32, 12);
      ell(g, x + R * 0.15, y + R * 0.38, 9, 9); fillInk(g, rad(g, x + R * 0.15, y + R * 0.38, 9, '#c8fbff', '#1b8fb0'), 2.5); break;
    case 'timemage':
      g.beginPath(); g.ellipse(x, y + R * 0.32, R * 1.5, R * 0.34, -0.05, 0, Math.PI * 2); fillInk(g, lin(g, 0, y, 0, y + R * 0.6, ['#9a6ad0', '#4a2a78']), 4);
      g.beginPath(); g.moveTo(x - R * 0.8, y + R * 0.3); g.quadraticCurveTo(x - R * 0.4, y - R * 0.9, x + R * 0.2, y - R * 0.95); g.quadraticCurveTo(x + R * 0.6, y - R * 0.6, x + R * 0.8, y + R * 0.3); g.closePath(); fillInk(g, lin(g, x - R, y - R, x + R, y, ['#a87ad8', '#6b3c9c', '#341a52']), 4);
      g.beginPath(); g.moveTo(x - 9, y - R * 0.45); g.lineTo(x + 9, y - R * 0.45); g.lineTo(x - 9, y - R * 0.05); g.lineTo(x + 9, y - R * 0.05); g.closePath(); fillInk(g, lin(g, 0, y - R * 0.5, 0, y, ['#ffe08a', '#c99a2a']), 2.5); break;
    case 'oracle':
      g.beginPath(); g.moveTo(x - R * 0.75, y + R * 0.4); g.lineTo(x - R * 0.55, y - R * 0.9); g.quadraticCurveTo(x, y - R * 1.4, x + R * 0.55, y - R * 0.9); g.lineTo(x + R * 0.75, y + R * 0.4); g.quadraticCurveTo(x, y + R * 0.25, x - R * 0.75, y + R * 0.4); g.closePath();
      fillInk(g, lin(g, x - R, 0, x + R, 0, ['#c8c0b0', '#fbf6ea', '#c8c0b0']), 4);
      g.strokeStyle = '#d9a83a'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y + R * 0.3); g.lineTo(x, y - R * 1.1); g.stroke();
      ell(g, x, y - R * 0.25, 10, 8); fillInk(g, rad(g, x, y - R * 0.25, 10, '#ff9a9a', '#a81c2c'), 2.5);
      band('#d9a83a', y + R * 0.3, 8); break;
    case 'illusionist':
      for (const [s, col] of [[-1, '#2fb3a7'], [1, '#e0458f']]) {
        g.beginPath(); g.moveTo(x + s * R * 0.05, y + R * 0.3); g.bezierCurveTo(x + s * R * 0.6, y - R * 0.4, x + s * R * 1.3, y - R * 0.3, x + s * R * 1.55, y + R * 0.15); g.bezierCurveTo(x + s * R * 1.2, y - R * 0.05, x + s * R * 0.9, y + R * 0.2, x + s * R * 0.95, y + R * 0.55); g.closePath();
        fillInk(g, lin(g, x, y - R * 0.5, x, y + R * 0.5, [shadeHex(col, 0.35), col, shadeHex(col, -0.35)]), 4);
        ell(g, x + s * R * 1.55, y + R * 0.2, 8, 8); fillInk(g, rad(g, x + s * R * 1.55, y + R * 0.2, 8, '#fff2a0', '#d4952a'), 2.5);
      }
      band(lin(g, x - R, 0, x + R, 0, ['#7b4fc2', '#b48af0', '#7b4fc2']), y + R * 0.42, 12); break;
  }
}

/** Paint a cached headshot into a rect of the 2D canvas, clipped to rounded corners. */
function drawHeadshot(ctx, entry, team, rect, dim) {
  const img = headshot(entry, team, unitStyle());
  const i = Math.max(1.5, rect.w * 0.035);
  ctx.save(); ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(rect.x + i, rect.y + i, rect.w - 2 * i, rect.h - 2 * i, Math.min(8, rect.w * 0.12)); else ctx.rect(rect.x + i, rect.y + i, rect.w - 2 * i, rect.h - 2 * i);
  ctx.clip();
  if (dim) ctx.filter = 'grayscale(1) brightness(.75)';
  ctx.drawImage(img, rect.x + i, rect.y + i, rect.w - 2 * i, rect.h - 2 * i);
  ctx.restore();
}
