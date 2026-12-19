// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-18
// Painted heads for the two newer races (Owl, Badger) in both looks, and headgear for the 15
// race-only jobs. Same hand as portraits.js: gradients, feather and fur strokes, ink lines.
'use strict';

/** Owl head, three-quarter view facing right. Returns the frame headgear sits on. */
function owlHead(g, armor, tc, r, o) {
  const f1 = '#8a7258', f2 = '#b59a74', dark = '#4e3c2c', disc = '#ece0c6';
  if (!o.noCostume) costume(g, armor, tc, r, lin(g, 0, 170, 0, 256, [f2, f1]));
  const tufts = () => { for (const [x, s] of [[86, -1], [164, 1]]) {
    g.beginPath(); g.moveTo(x - 14 * s, 96); g.quadraticCurveTo(x + 2 * s, 66, x + 16 * s, 40); g.quadraticCurveTo(x + 12 * s, 70, x + 18 * s, 92); g.closePath();
    fillInk(g, lin(g, x, 40, x, 96, [dark, f2, f1]), 3.5); } };
  ell(g, 126, 128, 70, 66); fillInk(g, rad(g, 126, 128, 70, f2, f1), 4.5);
  fur(g, 126, 128, 68, 62, [dark, f2, '#d8c4a0', f1], 420, 9, r, 0.5);
  for (let k = 0; k < 7; k++) { g.strokeStyle = 'rgba(60,40,28,.45)'; g.lineWidth = 2.5; g.beginPath(); g.arc(126, 128, 30 + k * 6, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); } // barring
  rim(g, 126, 128, 70, 66); hatchSide(g, 126, 128, 70, 66, r);
  if (!o.back) {
    // facial disc: two pale rounds rimmed in dark feathers, owls look straight at you
    for (const [x, rx] of [[104, 30], [152, 34]]) { ell(g, x, 126, rx + 4, rx + 2); g.fillStyle = dark; g.fill(); ell(g, x, 126, rx, rx - 2); g.fillStyle = rad(g, x, 126, rx, '#fffaf0', disc); g.fill();
      for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; g.strokeStyle = 'rgba(150,120,90,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + Math.cos(a) * 8, 126 + Math.sin(a) * 8); g.lineTo(x + Math.cos(a) * (rx - 3), 126 + Math.sin(a) * (rx - 5)); g.stroke(); } }
    beadEye(g, 106, 124, 13, 13, '#f0a020'); beadEye(g, 154, 124, 15, 15, '#f0a020');
    g.beginPath(); g.moveTo(124, 136); g.quadraticCurveTo(140, 136, 136, 160); g.quadraticCurveTo(128, 154, 122, 142); g.closePath(); fillInk(g, lin(g, 122, 136, 138, 160, ['#d8c8a0', '#6a5a48']), 2.5);
  }
  return { cx: 126, cy: 112, r: 62, top: 72, ears: tufts };
}

/** Badger head, three-quarter view facing right: white face, two black stripes, grey cheeks. */
function badgerHead(g, armor, tc, r, o) {
  const grey = '#8f8b86', greyD = '#5e5a56', white = '#f2eee6', black = '#1e1c1e';
  if (!o.noCostume) costume(g, armor, tc, r, lin(g, 0, 170, 0, 256, [grey, greyD]));
  for (const [x, y] of [[84, 92], [138, 76]]) { ell(g, x, y, 16, 13); fillInk(g, rad(g, x, y, 16, '#3a3638', black), 3.5); ell(g, x, y + 2, 8, 6); g.fillStyle = white; g.fill(); }
  const head = () => { g.beginPath(); g.moveTo(66, 130); g.bezierCurveTo(64, 80, 130, 66, 164, 96); g.bezierCurveTo(186, 112, 208, 140, 216, 156); g.quadraticCurveTo(220, 168, 206, 172);
    g.bezierCurveTo(176, 186, 120, 194, 92, 180); g.bezierCurveTo(74, 170, 66, 152, 66, 130); g.closePath(); };
  head(); fillInk(g, rad(g, 120, 130, 80, '#b0aca6', greyD), 4.5);
  g.save(); head(); g.clip();
  fur(g, 130, 130, 80, 60, [greyD, '#c8c4be', grey], 300, 10, r, 0.35);
  if (!o.back) { // the white blaze, then two black masks running from the nose back over the eyes
    g.fillStyle = white; g.beginPath(); g.moveTo(66, 100); g.bezierCurveTo(120, 70, 176, 96, 222, 150); g.lineTo(222, 182); g.bezierCurveTo(170, 168, 116, 160, 62, 168); g.closePath(); g.fill();
    fur(g, 150, 140, 60, 30, ['#ffffff', '#d8d2c8'], 120, 8, r, 0.45);
    for (const [y0, y1, w] of [[96, 120, 13], [140, 150, 12]]) { g.fillStyle = black; g.beginPath(); g.moveTo(62, y0); g.bezierCurveTo(110, y0 - 8, 160, y1 - 6, 208, y1 + 8); g.lineTo(206, y1 + 8 + w * 0.5); g.bezierCurveTo(160, y1 + w, 110, y0 + w + 4, 62, y0 + w + 6); g.closePath(); g.fill(); }
  } else { g.fillStyle = black; g.fillRect(60, 90, 160, 20); g.fillRect(60, 132, 160, 16); g.fillStyle = white; g.fillRect(60, 110, 160, 22); }
  g.restore();
  rim(g, 120, 130, 80, 60); hatchSide(g, 120, 130, 80, 60, r);
  if (!o.back) {
    ell(g, 212, 160, 10, 8, -0.2); fillInk(g, rad(g, 212, 160, 10, '#5a5054', '#0e0c0e'), 2.5);
    beadEye(g, 150, 124, 7, 7, '#2a1c14'); beadEye(g, 108, 120, 5, 6, '#2a1c14');
    g.strokeStyle = INK2; g.lineWidth = 2.2; g.beginPath(); g.moveTo(160, 176); g.quadraticCurveTo(186, 180, 204, 170); g.stroke();
  }
  return { cx: 118, cy: 110, r: 56, top: 78 };
}

/** Front hair for Folk owls (feather crest with tufts) and badgers (white streak through black). */
function folkHair2(g, race, F, r) {
  if (race === 'owl') {
    for (let i = 0; i < 10; i++) { const x = 84 + i * 10, l = 26 + Math.sin(i * 0.9) * 8;
      g.beginPath(); g.moveTo(x - 9, 104); g.quadraticCurveTo(x - 6, 80 - l * 0.4, x - 4, 92 - l); g.quadraticCurveTo(x + 6, 80 - l * 0.3, x + 9, 104); g.closePath();
      fillInk(g, lin(g, x, 104, x, 90 - l, [F.hair, '#c9b08a', F.hairD]), 2.5);
      g.strokeStyle = 'rgba(60,40,28,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 5, 96 - l * 0.4); g.lineTo(x + 5, 94 - l * 0.4); g.stroke(); }
    return () => { for (const [x, s] of [[84, -1], [168, 1]]) { g.beginPath(); g.moveTo(x - 10 * s, 84); g.quadraticCurveTo(x + 4 * s, 56, x + 16 * s, 34); g.quadraticCurveTo(x + 12 * s, 60, x + 16 * s, 84); g.closePath(); fillInk(g, lin(g, x, 34, x, 84, [F.hairD, F.hair]), 3); } };
  }
  g.beginPath(); g.moveTo(80, 114); g.bezierCurveTo(74, 54, 180, 46, 180, 108); g.quadraticCurveTo(156, 84, 128, 92); g.quadraticCurveTo(100, 96, 80, 114); g.closePath(); fillInk(g, F.hairD, 4);
  g.save(); g.clip(); g.fillStyle = F.hair; g.beginPath(); g.moveTo(112, 40); g.quadraticCurveTo(136, 70, 140, 100); g.lineTo(122, 100); g.quadraticCurveTo(120, 70, 96, 44); g.closePath(); g.fill(); g.restore();
  fur(g, 128, 80, 50, 26, [F.hair, '#000'], 70, 14, r, 0.4);
  for (const [x, y] of [[78, 96], [170, 84]]) { ell(g, x, y, 11, 10); fillInk(g, rad(g, x, y, 11, '#4a4446', '#141214'), 3); }
  return null;
}

/** Headgear for the race-only jobs. Same frame as hat(): { cx, cy, r, top }. */
function hat2(g, job, f, tc, r) {
  const x = f.cx, y = f.top, R = f.r;
  const steel = (c0, c1) => lin(g, x - R, y - R * 0.2, x + R, y + R * 0.8, [c0 || '#f4f6f8', '#b8c0c8', c1 || '#5f6770']);
  const dome = (fill, low) => { g.beginPath(); g.moveTo(x - R * 1.08, y + R * (low || 0.72)); g.bezierCurveTo(x - R * 1.1, y - R * 0.45, x + R * 1.1, y - R * 0.45, x + R * 1.1, y + R * (low || 0.72)); g.quadraticCurveTo(x, y + R * 0.5, x - R * 1.08, y + R * (low || 0.72)); g.closePath(); fillInk(g, fill, 4.5); };
  const band = (c, yy, h) => { g.beginPath(); g.moveTo(x - R * 1.08, yy); g.quadraticCurveTo(x, yy - 10, x + R * 1.1, yy); g.lineTo(x + R * 1.1, yy + h); g.quadraticCurveTo(x, yy + h - 10, x - R * 1.08, yy + h); g.closePath(); fillInk(g, c, 3); };
  const brim = (fill, w, h, tilt) => { g.beginPath(); g.ellipse(x, y + R * 0.32, R * w, R * h, tilt || -0.06, 0, Math.PI * 2); fillInk(g, fill, 4); };
  const crown = (fill, top) => { g.beginPath(); g.moveTo(x - R * 0.75, y + R * 0.3); g.bezierCurveTo(x - R * 0.75, y - R * (top || 0.7), x + R * 0.75, y - R * (top || 0.7), x + R * 0.75, y + R * 0.3); g.closePath(); fillInk(g, fill, 4); };
  const goggles = yy => { g.strokeStyle = '#3a2a1e'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - R * 1.05, yy); g.quadraticCurveTo(x, yy - 8, x + R * 1.08, yy); g.stroke();
    for (const dx of [-0.32, 0.32]) { ell(g, x + R * dx, yy - 2, 13, 11); fillInk(g, lin(g, 0, yy - 12, 0, yy + 10, ['#ffe9a8', '#b07a2a']), 3); ell(g, x + R * dx, yy - 2, 8, 6.5); g.fillStyle = rad(g, x + R * dx, yy - 2, 8, '#d8fbff', '#3a8aa8'); g.fill(); } };
  const hood = (c0, c1, c2) => { g.beginPath(); g.moveTo(x - R * 1.25, y + R * 1.9); g.bezierCurveTo(x - R * 1.6, y - R * 0.6, x + R * 1.2, y - R * 0.8, x + R * 1.15, y + R * 0.8); g.quadraticCurveTo(x + R * 0.2, y + R * 0.2, x - R * 0.85, y + R * 1.2); g.closePath(); fillInk(g, lin(g, x - R, y, x + R, y + R, [c0, c1, c2]), 4.5); };
  switch (job) {
    case 'fencer': // cavalier hat with a sweeping plume
      brim(lin(g, 0, y, 0, y + R * 0.6, [shadeHex(tc, 0.1), shadeHex(tc, -0.45)]), 1.55, 0.32, -0.2);
      crown(lin(g, 0, y - R * 0.6, 0, y + R * 0.3, [shadeHex(tc, 0.2), shadeHex(tc, -0.3)]), 0.6); band('#e8d6a0', y + R * 0.12, 7);
      g.beginPath(); g.moveTo(x + R * 0.4, y + R * 0.05); g.bezierCurveTo(x - R * 0.4, y - R * 0.9, x - R * 1.4, y - R * 0.6, x - R * 1.7, y + R * 0.2); g.bezierCurveTo(x - R * 1.1, y - R * 0.3, x - R * 0.4, y - R * 0.4, x + R * 0.4, y + R * 0.25); g.closePath();
      fillInk(g, lin(g, x + R * 0.4, y, x - R * 1.7, y, ['#ffffff', '#e8e0f0', '#b8a8d0']), 3); break;
    case 'sniper': // ranger cap with a long visor and a leaf sprig
      crown(lin(g, 0, y - R * 0.6, 0, y + R * 0.3, ['#7a9a5a', '#3f5a2e']), 0.55);
      g.beginPath(); g.moveTo(x + R * 0.2, y + R * 0.3); g.quadraticCurveTo(x + R * 1.3, y + R * 0.2, x + R * 1.6, y + R * 0.45); g.quadraticCurveTo(x + R * 1.0, y + R * 0.55, x + R * 0.2, y + R * 0.5); g.closePath(); fillInk(g, '#2e4222', 3);
      band(tc, y + R * 0.18, 8);
      for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x - R * 0.6 - k * 6, y - R * 0.1 - k * 8, 5, 12, -0.6, 0, Math.PI * 2); fillInk(g, '#5fb35a', 2); } break;
    case 'elementalist': // circlet set with four element gems
      band(lin(g, x - R, 0, x + R, 0, ['#a87a1a', '#ffe08a', '#a87a1a']), y + R * 0.36, 10);
      ['#e8452c', '#2c8ae8', '#4fc25a', '#f0c02a'].forEach((c, k) => { const px = x - R * 0.75 + k * R * 0.5; g.beginPath(); g.moveTo(px, y + R * 0.18); g.lineTo(px + 7, y + R * 0.36); g.lineTo(px, y + R * 0.54); g.lineTo(px - 7, y + R * 0.36); g.closePath(); fillInk(g, rad(g, px, y + R * 0.36, 10, '#ffffff', c), 2); }); break;
    case 'gunner': // wide tricorne with brass goggles
      g.beginPath(); g.moveTo(x - R * 1.4, y + R * 0.35); g.quadraticCurveTo(x - R * 0.6, y + R * 0.1, x, y + R * 0.55); g.quadraticCurveTo(x + R * 0.6, y + R * 0.1, x + R * 1.45, y + R * 0.35); g.quadraticCurveTo(x + R * 0.6, y - R * 0.9, x, y - R * 0.6); g.quadraticCurveTo(x - R * 0.6, y - R * 0.9, x - R * 1.4, y + R * 0.35); g.closePath();
      fillInk(g, lin(g, 0, y - R * 0.8, 0, y + R * 0.5, ['#6a4a30', '#3a2616']), 4.5);
      g.strokeStyle = '#d9b24a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - R * 1.3, y + R * 0.32); g.quadraticCurveTo(x - R * 0.6, y + R * 0.08, x, y + R * 0.5); g.quadraticCurveTo(x + R * 0.6, y + R * 0.08, x + R * 1.35, y + R * 0.32); g.stroke();
      goggles(y + R * 0.12); break;
    case 'tinker': // leather cap, goggles and a brass cog
      crown(lin(g, 0, y - R * 0.6, 0, y + R * 0.3, ['#a8784a', '#6a4426']), 0.5); goggles(y + R * 0.3);
      g.save(); g.translate(x - R * 0.7, y - R * 0.05); for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.fillStyle = '#c9a24a'; g.fillRect(-3, -14, 6, 6); }
      g.restore(); ell(g, x - R * 0.7, y - R * 0.05, 10, 10); fillInk(g, rad(g, x - R * 0.7, y - R * 0.05, 10, '#ffe08a', '#a87a1a'), 2.5); ell(g, x - R * 0.7, y - R * 0.05, 3.5, 3.5); g.fillStyle = INK2; g.fill(); break;
    case 'shellguard': // heavy bucket helm with a slit and rivets
      dome(steel('#e8ecf0', '#4a525a'), 0.95); band(tc, y + R * 0.2, 10);
      g.fillStyle = '#141216'; g.beginPath(); g.moveTo(x - R * 0.1, y + R * 0.55); g.lineTo(x + R * 1.0, y + R * 0.5); g.lineTo(x + R * 1.0, y + R * 0.62); g.lineTo(x - R * 0.1, y + R * 0.66); g.closePath(); g.fill();
      for (let k = 0; k < 6; k++) { ell(g, x - R * 0.9 + k * R * 0.36, y + R * 0.82, 2.5, 2.5); g.fillStyle = INK2; g.fill(); } break;
    case 'samurai': // lacquered kabuto with a golden crescent and neck guard
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x - R * (1.15 + k * 0.08), y + R * (0.55 + k * 0.22)); g.quadraticCurveTo(x - R * 1.4, y + R * (0.85 + k * 0.22), x - R * (1.25 + k * 0.1), y + R * (0.95 + k * 0.25)); g.lineTo(x - R * 0.7, y + R * (0.75 + k * 0.2)); g.closePath(); fillInk(g, lin(g, 0, y, 0, y + R * 1.4, [shadeHex(tc, 0.1), shadeHex(tc, -0.5)]), 3); }
      dome(lin(g, x - R, y - R * 0.3, x + R, y + R * 0.7, ['#5a4a50', '#2a2026', '#120c10'])); band('#c9a24a', y + R * 0.45, 8);
      g.beginPath(); g.moveTo(x - R * 0.9, y - R * 0.95); g.quadraticCurveTo(x, y + R * 0.1, x + R * 0.9, y - R * 0.95); g.quadraticCurveTo(x, y - R * 0.1, x - R * 0.9, y - R * 0.95); g.closePath(); fillInk(g, lin(g, 0, y - R, 0, y, ['#fff0b0', '#d9a83a', '#8a5a14']), 3); break;
    case 'ninja': // dark hood and mask, headband tails
      hood('#3a3640', '#1e1a24', '#0a080e');
      g.beginPath(); g.moveTo(x - R * 0.9, y + R * 1.6); g.quadraticCurveTo(x + R * 0.3, y + R * 1.45, x + R * 1.35, y + R * 1.55); g.lineTo(x + R * 1.3, y + R * 2.1); g.quadraticCurveTo(x, y + R * 2.25, x - R * 0.9, y + R * 2.0); g.closePath(); fillInk(g, '#16121a', 3);
      band(tc, y + R * 0.62, 9);
      for (const k of [0, 1]) { g.beginPath(); g.moveTo(x - R * 1.0, y + R * 0.68); g.quadraticCurveTo(x - R * 1.5 - k * 8, y + R * (0.7 + k * 0.3), x - R * 1.75, y + R * (1.0 + k * 0.4)); g.lineTo(x - R * 1.62, y + R * (1.08 + k * 0.4)); g.quadraticCurveTo(x - R * 1.3, y + R * 0.85, x - R * 0.95, y + R * 0.8); g.closePath(); fillInk(g, tc, 2); } break;
    case 'sage': // deep blue hood trimmed with gold stars
      hood('#4a5aa8', '#2a3470', '#121838');
      g.strokeStyle = '#e8c04a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - R * 0.85, y + R * 1.2); g.quadraticCurveTo(x + R * 0.2, y + R * 0.2, x + R * 1.15, y + R * 0.8); g.stroke();
      for (let k = 0; k < 4; k++) { const px = x - R * 0.3 + k * R * 0.35, py = y - R * 0.1 + Math.abs(k - 1.5) * 8; g.fillStyle = '#ffe08a'; g.beginPath();
        for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 3 : 7; g.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } g.closePath(); g.fill(); } break;
    case 'alchemist': // floppy brimmed hat with a stoppered flask tucked in the band
      brim(lin(g, 0, y, 0, y + R * 0.6, ['#7a8a4a', '#3e4a22']), 1.45, 0.3);
      g.beginPath(); g.moveTo(x - R * 0.7, y + R * 0.3); g.bezierCurveTo(x - R * 0.6, y - R * 0.6, x + R * 0.5, y - R * 0.9, x + R * 0.8, y - R * 0.3); g.quadraticCurveTo(x + R * 0.6, y, x + R * 0.75, y + R * 0.3); g.closePath(); fillInk(g, lin(g, 0, y - R * 0.8, 0, y + R * 0.3, ['#8a9a5a', '#4a5a2a']), 4);
      band('#6a4426', y + R * 0.12, 9);
      g.beginPath(); g.moveTo(x + R * 0.45, y + R * 0.1); g.lineTo(x + R * 0.45, y - R * 0.2); g.lineTo(x + R * 0.6, y - R * 0.2); g.lineTo(x + R * 0.6, y + R * 0.1); g.closePath(); fillInk(g, '#d8f0e8', 2);
      ell(g, x + R * 0.53, y + R * 0.2, 11, 11); fillInk(g, rad(g, x + R * 0.53, y + R * 0.2, 11, '#c8ffb0', '#2a9a4a'), 2.5); break;
    case 'gladiator': // open steel helm with a transverse crest
      g.beginPath(); g.moveTo(x - R * 1.2, y + R * 0.1); g.quadraticCurveTo(x, y - R * 1.3, x + R * 1.2, y + R * 0.1); g.quadraticCurveTo(x, y - R * 0.6, x - R * 1.2, y + R * 0.1); g.closePath();
      fillInk(g, lin(g, 0, y - R, 0, y, [shadeHex(tc, 0.3), tc, shadeHex(tc, -0.4)]), 3.5);
      for (let k = 0; k < 9; k++) { g.strokeStyle = shadeHex(tc, -0.5); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - R + k * R * 0.25, y - R * 0.05 - Math.sin(k / 8 * Math.PI) * R * 0.75); g.lineTo(x - R + k * R * 0.25, y + Math.sin(k / 8 * Math.PI) * -R * 0.3); g.stroke(); }
      dome(steel('#ffffff', '#7a6a4a'), 0.6); band('#d9a83a', y + R * 0.42, 9);
      g.beginPath(); g.moveTo(x + R * 0.95, y + R * 0.55); g.lineTo(x + R * 1.15, y + R * 1.2); g.lineTo(x + R * 0.8, y + R * 1.15); g.closePath(); fillInk(g, steel(), 3); break;
    case 'warden': // flat-topped great helm with a cross-shaped visor and team mantle
      g.beginPath(); g.moveTo(x - R * 1.05, y + R * 1.05); g.lineTo(x - R * 1.0, y - R * 0.2); g.quadraticCurveTo(x, y - R * 0.45, x + R * 1.05, y - R * 0.2); g.lineTo(x + R * 1.1, y + R * 1.05); g.quadraticCurveTo(x, y + R * 1.2, x - R * 1.05, y + R * 1.05); g.closePath();
      fillInk(g, steel('#eef2f6', '#545c66'), 4.5);
      g.fillStyle = '#141216'; g.fillRect(x + R * 0.05, y + R * 0.35, R * 1.0, R * 0.12); g.fillRect(x + R * 0.5, y + R * 0.2, R * 0.12, R * 0.6);
      band(tc, y - R * 0.12, 9);
      for (let k = 0; k < 5; k++) { ell(g, x - R * 0.85 + k * R * 0.42, y + R * 0.95, 2.4, 2.4); g.fillStyle = INK2; g.fill(); } break;
  }
}
