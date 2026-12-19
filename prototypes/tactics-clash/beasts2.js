// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-17
// Beasts, redrawn as designed figures: each animal is one silhouette (not stacked ovals), with
// gear made to fit it: cloth drapes over the back's curve, plates follow the shell, helmets
// sit on the skull. Painted with fine inner lines; sprites.js adds one outer contour and one light.
'use strict';

const FUR = { L: '#cdb393', M: '#a88a68', D: '#6e5440', C: '#efe4d2' };

/** Paint a beast in the redrawn style. jobId for headgear; J the job; wt weapon type. */
function beastSpriteV2(g, race, jobId, J, wt, tc, r, back) {
  if (race === 'bunny') return rabbitV2(g, jobId, J, wt, tc, r, back);
  if (race === 'armadillo') return armadilloV2(g, jobId, J, wt, tc, r, back);
  if (race === 'owl') return owlV2(g, jobId, J, wt, tc, r, back);
  if (race === 'badger') return badgerV2(g, jobId, J, wt, tc, r, back);
  return roosterV2(g, jobId, J, wt, tc, r, back);
}

/** Job headgear on a small head (frame in sprite pixels), then anything that pokes through. */
function headgear2(g, jobId, frame, tc, r, after) {
  g.save(); hat(g, jobId, frame, tc, r); g.restore();
  if (after) after();
}

/** Cloth/plate on a back line given as a path builder, by armour class. */
function drape(g, armor, tc, path, hem, plate, folds) {
  path(); fillInk(g, armor === 'heavy' || armor === 'robe' ? lin(g, 0, plate.y0, 0, plate.y1, [shadeHex(tc, 0.25), tc, shadeHex(tc, -0.35)])
    : armor === 'light' ? lin(g, 0, plate.y0, 0, plate.y1, [shadeHex(tc, 0.35), tc, shadeHex(tc, -0.25)]) : lin(g, 0, plate.y0, 0, plate.y1, ['#c08a50', '#8a5a32', '#5a3a20']), 3.5);
  g.save(); path(); g.clip();
  for (const [x0, y0, x1, y1] of folds) {
    g.strokeStyle = armor === 'medium' ? 'rgba(60,36,20,.45)' : shadeHex(tc, -0.5); g.globalAlpha = 0.45; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 - 6, (y0 + y1) / 2, x1, y1); g.stroke();
    g.strokeStyle = armor === 'medium' ? 'rgba(255,220,170,.35)' : shadeHex(tc, 0.45); g.globalAlpha = 0.3; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + 5, y0 + 2); g.quadraticCurveTo(x0, (y0 + y1) / 2, x1 + 5, y1 - 2); g.stroke();
  }
  g.globalAlpha = 1; g.restore();
  if (hem) { g.strokeStyle = armor === 'medium' ? '#efd4a0' : '#d9b24a'; g.lineWidth = armor === 'medium' ? 1.6 : 4; if (armor === 'medium') g.setLineDash([4, 4]); hem(); g.stroke(); g.setLineDash([]); }
  if (armor === 'heavy') { // steel plate shaped to the back
    plate.shape(); fillInk(g, lin(g, plate.x0, plate.y0, plate.x1, plate.y1, ['#ffffff', '#b8c0c8', '#6f7880']), 3);
    for (const [x, y] of plate.rivets) { ell(g, x, y, 2.2, 2.2); g.fillStyle = '#3a3036'; g.fill(); }
  }
  if (armor === 'light') { g.strokeStyle = '#2c2434'; g.lineWidth = 5; plate.band(); g.stroke(); }
}

// ---- Rabbit ------------------------------------------------------------------------------------
function rabbitV2(g, jobId, J, wt, tc, r, back) {
  const { L, M, D, C } = FUR, a = J.armor;
  // far ear
  g.beginPath(); g.moveTo(170, 98); g.bezierCurveTo(152, 70, 146, 34, 156, 16); g.bezierCurveTo(166, 8, 176, 30, 182, 60); g.bezierCurveTo(186, 76, 186, 88, 184, 96); g.closePath();
  fillInk(g, lin(g, 150, 0, 186, 0, [D, M]), 3);
  if (!back) { g.beginPath(); g.moveTo(172, 90); g.bezierCurveTo(160, 66, 158, 40, 163, 26); g.bezierCurveTo(170, 32, 176, 58, 178, 86); g.closePath(); g.fillStyle = '#c98a92'; g.fill(); }
  const body = () => { g.beginPath(); g.moveTo(44, 252);
    g.bezierCurveTo(30, 204, 62, 160, 112, 158); g.bezierCurveTo(140, 157, 152, 140, 160, 118);
    g.bezierCurveTo(164, 96, 186, 84, 206, 92); g.bezierCurveTo(222, 99, 233, 116, 228, 130);
    g.bezierCurveTo(224, 142, 208, 148, 198, 147); g.bezierCurveTo(190, 162, 198, 190, 198, 214);
    g.bezierCurveTo(198, 250, 200, 284, 208, 296); g.bezierCurveTo(214, 302, 206, 305, 192, 304);
    g.bezierCurveTo(176, 302, 160, 298, 142, 300); g.lineTo(122, 304); g.lineTo(72, 304);
    g.bezierCurveTo(48, 302, 38, 286, 44, 252); g.closePath(); };
  body(); fillInk(g, rad(g, 140, 190, 150, L, M, -0.35, -0.4), 4);
  g.save(); body(); g.clip();
  g.fillStyle = 'rgba(80,58,40,.28)'; g.beginPath(); g.ellipse(92, 262, 62, 40, 0, 0, Math.PI * 2); g.fill();
  if (!back) { g.fillStyle = C; g.beginPath(); g.moveTo(198, 150); g.bezierCurveTo(176, 170, 176, 230, 190, 296); g.lineTo(208, 296); g.bezierCurveTo(200, 250, 200, 190, 198, 150); g.fill();
    g.beginPath(); g.ellipse(214, 132, 18, 13, 0.2, 0, Math.PI * 2); g.fill(); }
  fur(g, 130, 220, 110, 100, [D, L, M], 520, 11, r, 0.4); fur(g, 196, 116, 34, 30, [D, L], 120, 7, r, 0.4);
  g.restore();
  g.strokeStyle = 'rgba(74,50,38,.65)'; g.lineWidth = 2; g.beginPath(); g.moveTo(150, 262); g.bezierCurveTo(132, 290, 96, 296, 70, 288); g.stroke();
  g.beginPath(); g.moveTo(170, 300); g.quadraticCurveTo(168, 268, 176, 236); g.stroke();
  ell(g, 40, 246, 16, 14); fillInk(g, rad(g, 40, 246, 16, '#ffffff', '#d8d0c4'), 3);
  // weapon along the flank (under the drape's edge)
  if (wt === 'fist') { for (const x of [184, 206]) { g.beginPath(); g.ellipse(x, 297, 12, 8, 0, 0, Math.PI * 2); fillInk(g, lin(g, 0, 289, 0, 305, ['#d86a4a', '#7a2a18']), 2.5); } }
  else weapon2D(g, wt, 150, 246, -2.05, 0.62);
  // drape over the back by armour class
  const long = a === 'robe' ? 34 : a === 'light' ? -10 : 0;
  const cap = () => { g.beginPath(); g.moveTo(150, 150); g.bezierCurveTo(118, 150, 70, 158, 50, 200);
    g.bezierCurveTo(44, 222, 46, 240, 52, 256 + long);
    for (let k = 0; k < 6; k++) { const x0 = 52 + k * 17; g.quadraticCurveTo(x0 + 8, 270 + long - (k % 2) * 4, x0 + 17, 258 + long); }
    g.bezierCurveTo(156, 250 + long, 166, 200, 168, 170); g.closePath(); };
  const capMed = () => { g.beginPath(); g.moveTo(148, 156); g.bezierCurveTo(120, 150, 86, 156, 70, 180); g.bezierCurveTo(78, 214, 120, 222, 152, 206); g.bezierCurveTo(160, 190, 160, 170, 148, 156); g.closePath(); };
  const hem = () => { g.beginPath(); g.moveTo(52, 254 + long); for (let k = 0; k < 6; k++) { const x0 = 52 + k * 17; g.quadraticCurveTo(x0 + 8, 268 + long - (k % 2) * 4, x0 + 17, 256 + long); } };
  drape(g, a, tc, a === 'medium' ? capMed : cap, a === 'medium' ? () => { g.beginPath(); g.moveTo(80, 186); g.bezierCurveTo(96, 206, 128, 210, 148, 198); } : hem,
    { y0: 150, y1: 270, x0: 70, x1: 120,
      shape: () => { g.beginPath(); g.moveTo(152, 152); g.bezierCurveTo(126, 140, 86, 146, 64, 176); g.bezierCurveTo(80, 170, 120, 166, 150, 172); g.closePath(); },
      rivets: [[80, 168], [100, 165], [120, 162], [140, 159]],
      band: () => { g.beginPath(); g.moveTo(60, 228); g.bezierCurveTo(96, 236, 130, 232, 160, 214); } },
    a === 'medium' ? [] : [[70, 190], [87, 192], [104, 194], [121, 196], [138, 198]].map(([x, y], k) => [x, y, x - 4, 258 + long]));
  if (a === 'heavy' || a === 'robe') { g.beginPath(); g.moveTo(104, 206); g.lineTo(116, 220); g.lineTo(104, 236); g.lineTo(92, 220); g.closePath(); fillInk(g, lin(g, 0, 206, 0, 236, ['#fff0b0', '#d9a83a']), 2); }
  if (a === 'medium') { g.beginPath(); g.moveTo(166, 140); g.bezierCurveTo(184, 150, 196, 150, 204, 146); g.lineTo(206, 156); g.bezierCurveTo(196, 162, 180, 160, 164, 152); g.closePath(); fillInk(g, tc, 2.5); }
  // chest strap
  g.beginPath(); g.moveTo(166, 168); g.bezierCurveTo(180, 184, 190, 196, 198, 206); g.lineTo(196, 214); g.bezierCurveTo(186, 202, 176, 190, 162, 176); g.closePath(); fillInk(g, '#5a4128', 2.5);
  ell(g, 196, 208, 5, 5); fillInk(g, '#d9b24a', 2);
  // face
  if (!back) {
    g.beginPath(); g.ellipse(204, 114, 6.5, 8, -0.15, 0, Math.PI * 2); fillInk(g, rad(g, 204, 114, 8, '#6a4028', '#120a0c', 0.1, 0.1), 2);
    ell(g, 206, 110, 2.4, 2.4); g.fillStyle = '#fff'; g.fill();
    g.beginPath(); g.moveTo(226, 122); g.quadraticCurveTo(232, 124, 229, 129); g.quadraticCurveTo(224, 129, 226, 122); fillInk(g, '#d97e8c', 1.5);
    g.strokeStyle = '#4a3226'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(228, 130); g.lineTo(228, 135); g.quadraticCurveTo(224, 139, 219, 137); g.stroke();
    g.strokeStyle = 'rgba(255,250,240,.85)'; g.lineWidth = 1; for (const ang of [-0.2, 0, 0.18]) { g.beginPath(); g.moveTo(222, 132); g.lineTo(222 + Math.cos(ang) * 34, 132 + Math.sin(ang) * 34); g.stroke(); }
  }
  const nearEar = () => {
    g.beginPath(); g.moveTo(190, 92); g.bezierCurveTo(188, 60, 194, 22, 208, 8); g.bezierCurveTo(220, 4, 222, 30, 214, 62); g.bezierCurveTo(210, 78, 206, 88, 204, 94); g.closePath();
    fillInk(g, lin(g, 188, 0, 222, 0, [M, L, M]), 3);
    if (!back) { g.beginPath(); g.moveTo(196, 86); g.bezierCurveTo(196, 58, 202, 30, 210, 18); g.bezierCurveTo(214, 34, 208, 64, 202, 86); g.closePath(); g.fillStyle = lin(g, 0, 18, 0, 86, ['#efb8c0', '#c98a92']); g.fill(); }
  };
  if (jobId === 'knight') { // fitted helmet with an ear slot
    g.beginPath(); g.moveTo(160, 124); g.bezierCurveTo(162, 98, 182, 84, 204, 90); g.bezierCurveTo(214, 93, 220, 100, 222, 108);
    g.bezierCurveTo(212, 108, 200, 104, 192, 110); g.bezierCurveTo(182, 116, 176, 126, 174, 136); g.closePath();
    fillInk(g, lin(g, 160, 88, 222, 136, ['#ffffff', '#c2cad2', '#6f7880']), 3.5);
    if (!back) { g.beginPath(); g.moveTo(206, 100); g.lineTo(212, 100); g.lineTo(216, 122); g.lineTo(211, 123); g.closePath(); fillInk(g, '#9aa3ad', 2); }
    g.beginPath(); g.moveTo(176, 94); g.bezierCurveTo(150, 74, 128, 80, 112, 100); g.bezierCurveTo(132, 90, 150, 94, 168, 104); g.closePath(); fillInk(g, lin(g, 112, 80, 176, 104, [shadeHex(tc, -0.2), shadeHex(tc, 0.3)]), 2.5);
    nearEar();
    g.beginPath(); g.ellipse(197, 92, 12, 5, -0.1, 0, Math.PI * 2); fillInk(g, lin(g, 0, 87, 0, 97, ['#ffffff', '#8f98a2']), 2.5);
  } else headgear2(g, jobId, { cx: 194, cy: 112, r: 30, top: 92 }, tc, r, nearEar);
}

// ---- Armadillo ----------------------------------------------------------------------------------
function armadilloV2(g, jobId, J, wt, tc, r, back) {
  const skin = '#ccab86', skinL = '#e6cba6', skinD = '#8f7052', shell = '#8a7357', band = '#a8906c', a = J.armor;
  // one skin silhouette: tail, belly, legs, neck, head and snout
  const body = () => { g.beginPath(); g.moveTo(14, 296);
    g.bezierCurveTo(26, 284, 40, 272, 52, 262); g.bezierCurveTo(44, 280, 48, 296, 62, 302); g.lineTo(84, 302);
    g.bezierCurveTo(86, 290, 92, 282, 104, 280); g.bezierCurveTo(124, 282, 140, 282, 150, 280);
    g.bezierCurveTo(156, 290, 158, 298, 166, 302); g.lineTo(188, 302); g.bezierCurveTo(186, 290, 184, 280, 190, 268);
    g.bezierCurveTo(204, 262, 214, 252, 226, 250); g.bezierCurveTo(240, 250, 252, 258, 250, 264);
    g.bezierCurveTo(240, 268, 228, 268, 214, 272); g.bezierCurveTo(204, 276, 198, 282, 196, 292);
    g.lineTo(196, 302); g.lineTo(206, 304); g.lineTo(160, 304); g.lineTo(60, 304); g.bezierCurveTo(40, 304, 24, 302, 14, 296); g.closePath(); };
  body(); fillInk(g, lin(g, 0, 240, 0, 304, [skinL, skin, skinD]), 4);
  // ears and face on the head (front of the snout is at the right)
  g.beginPath(); g.ellipse(206, 236, 9, 13, -0.4, 0, Math.PI * 2); fillInk(g, skinD, 2.5);
  // the shell: banded dome that follows the back, with scutes
  const dome = () => { g.beginPath(); g.moveTo(34, 274); g.bezierCurveTo(30, 200, 90, 160, 132, 164); g.bezierCurveTo(176, 168, 206, 210, 204, 262); g.bezierCurveTo(160, 276, 80, 284, 34, 274); g.closePath(); };
  dome(); fillInk(g, rad(g, 110, 200, 120, shadeHex(shell, 0.35), shadeHex(shell, -0.25), -0.3, -0.6), 4.5);
  g.save(); dome(); g.clip();
  for (let k = 0; k < 9; k++) { const x0 = 46 + k * 18; g.fillStyle = k % 2 ? 'rgba(180,156,118,.55)' : 'rgba(110,90,66,.2)';
    g.beginPath(); g.moveTo(x0, 280); g.bezierCurveTo(x0 + 2, 230, x0 + 6 + (k - 4) * 2, 190, x0 + 9 + (k - 4) * 3, 160); g.lineTo(x0 + 27 + (k - 4) * 3, 160); g.bezierCurveTo(x0 + 24 + (k - 4) * 2, 190, x0 + 20, 230, x0 + 18, 280); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(58,42,28,.7)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x0, 280); g.bezierCurveTo(x0 + 2, 230, x0 + 6 + (k - 4) * 2, 190, x0 + 9 + (k - 4) * 3, 160); g.stroke();
    for (let j = 0; j < 5; j++) { ell(g, x0 + 9 + (k - 4) * (1 - j * 0.2), 268 - j * 22, 3.5, 4.5); g.fillStyle = 'rgba(70,52,34,.45)'; g.fill(); } }
  g.restore();
  // weapon strapped across the shell
  if (wt === 'fist') { for (const x of [176, 196]) { g.beginPath(); g.ellipse(x, 298, 11, 7, 0, 0, Math.PI * 2); fillInk(g, lin(g, 0, 291, 0, 305, ['#d86a4a', '#7a2a18']), 2.5); } }
  else weapon2D(g, wt, 70, 250, 1.05, 0.58);
  // gear: the shell is armour, so the cloth hangs from its rim and plates follow its curve
  if (a === 'heavy') {
    const pl = () => { g.beginPath(); g.moveTo(70, 186); g.bezierCurveTo(100, 166, 160, 168, 184, 196); g.bezierCurveTo(150, 186, 104, 186, 74, 200); g.closePath(); };
    pl(); fillInk(g, lin(g, 70, 168, 180, 200, ['#ffffff', '#b8c0c8', '#6f7880']), 3);
    for (let k = 0; k < 5; k++) { ell(g, 86 + k * 20, 186 - Math.sin(k / 4 * Math.PI) * 6, 2.2, 2.2); g.fillStyle = '#3a3036'; g.fill(); }
    g.beginPath(); g.moveTo(36, 268); g.bezierCurveTo(80, 280, 160, 274, 204, 258); g.lineTo(202, 276);
    for (let k = 0; k < 8; k++) { const x0 = 202 - k * 21; g.quadraticCurveTo(x0 - 10, 292 - (k % 2) * 4, x0 - 21, 280); } g.closePath();
    fillInk(g, lin(g, 0, 258, 0, 292, [shadeHex(tc, 0.2), shadeHex(tc, -0.3)]), 3);
  } else if (a === 'medium') {
    for (const x of [96, 150]) { g.beginPath(); g.moveTo(x - 6, 170); g.bezierCurveTo(x - 8, 210, x - 6, 250, x - 4, 278); g.lineTo(x + 6, 278); g.bezierCurveTo(x + 4, 250, x + 2, 210, x + 6, 168); g.closePath(); fillInk(g, '#6a4a2a', 2.5); }
    g.beginPath(); g.moveTo(186, 230); g.bezierCurveTo(196, 238, 208, 244, 218, 244); g.lineTo(216, 254); g.bezierCurveTo(204, 252, 192, 246, 182, 238); g.closePath(); fillInk(g, tc, 2.5);
    g.beginPath(); g.rect(118, 254, 16, 18); fillInk(g, '#5a4128', 2);
  } else if (a === 'light') {
    g.beginPath(); g.moveTo(66, 190); g.bezierCurveTo(100, 170, 156, 172, 180, 196); g.lineTo(174, 236); g.bezierCurveTo(140, 222, 104, 222, 72, 236); g.closePath();
    fillInk(g, lin(g, 0, 176, 0, 236, [shadeHex(tc, 0.35), tc, shadeHex(tc, -0.25)]), 3);
    for (let k = 0; k < 9; k++) { g.strokeStyle = '#f2e6c8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(76 + k * 12, 234 - Math.sin(k / 8 * Math.PI) * 10); g.lineTo(76 + k * 12, 244 - Math.sin(k / 8 * Math.PI) * 10); g.stroke(); }
  } else {
    g.beginPath(); g.moveTo(40, 262); g.bezierCurveTo(40, 196, 96, 162, 134, 166); g.bezierCurveTo(172, 170, 198, 206, 198, 250); g.bezierCurveTo(196, 270, 160, 280, 120, 282); g.bezierCurveTo(80, 282, 48, 278, 40, 262); g.closePath();
    fillInk(g, lin(g, 0, 166, 0, 282, [shadeHex(tc, 0.3), tc, shadeHex(tc, -0.4)]), 3.5);
    g.strokeStyle = '#d9b24a'; g.lineWidth = 4; g.beginPath(); g.moveTo(42, 264); g.bezierCurveTo(80, 282, 160, 280, 196, 254); g.stroke();
    g.beginPath(); g.moveTo(118, 216); g.lineTo(130, 230); g.lineTo(118, 246); g.lineTo(106, 230); g.closePath(); fillInk(g, lin(g, 0, 216, 0, 246, ['#fff0b0', '#d9a83a']), 2);
  }
  // head shield, eye, nose
  g.beginPath(); g.moveTo(198, 244); g.bezierCurveTo(206, 230, 226, 232, 238, 246); g.bezierCurveTo(224, 246, 210, 248, 200, 254); g.closePath(); fillInk(g, lin(g, 200, 232, 236, 250, [shadeHex(shell, 0.3), shell]), 2.5);
  if (!back) { beadEye(g, 220, 254, 3.5, 3.5, '#3a2a20'); ell(g, 250, 262, 4, 5); fillInk(g, '#3a2a20', 1.5); }
  headgear2(g, jobId, { cx: 218, cy: 254, r: 22, top: 238 }, tc, r);
  // tail rings
  for (let k = 0; k < 3; k++) { g.strokeStyle = 'rgba(58,42,28,.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(22 + k * 10, 292 - k * 8); g.lineTo(28 + k * 10, 300 - k * 8); g.stroke(); }
  // claws
  for (const x of [70, 176]) for (let k = 0; k < 3; k++) { g.strokeStyle = '#2a1c1e'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + k * 6, 300); g.lineTo(x + 3 + k * 6, 305); g.stroke(); }
}

// ---- Rooster ------------------------------------------------------------------------------------
function roosterV2(g, jobId, J, wt, tc, r, back) {
  const a = J.armor, body = '#b05a2a', dark = '#5a2410', gold = '#e0a048', breast = '#3a2a22';
  // sickle tail, part of the outline
  for (let i = 0; i < 5; i++) {
    const s = 1 - i * 0.12;
    g.beginPath(); g.moveTo(84, 196); g.bezierCurveTo(70 - i * 6, 140, 40 - i * 6, 90 + i * 10, 20 + i * 8, 92 + i * 16 * s);
    g.bezierCurveTo(46 - i * 4, 104 + i * 12, 74 - i * 2, 150, 96, 204); g.closePath();
    fillInk(g, lin(g, 96, 204, 20, 92, [i % 2 ? '#2b4c3e' : '#1f3a33', '#0f1f1a']), 2.5);
    g.strokeStyle = 'rgba(140,220,180,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(90, 200); g.bezierCurveTo(70 - i * 5, 146, 46 - i * 5, 100 + i * 10, 26 + i * 8, 96 + i * 16 * s); g.stroke();
  }
  // legs and feet
  for (const [x0, x1] of [[124, 120], [150, 156]]) {
    g.strokeStyle = '#2a1c1e'; g.lineWidth = 10; g.beginPath(); g.moveTo(x0, 244); g.lineTo(x1, 294); g.stroke();
    g.strokeStyle = '#e0a83a'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, 244); g.lineTo(x1, 294); g.stroke();
    for (const ang of [-0.5, 0, 0.5]) { g.strokeStyle = '#2a1c1e'; g.lineWidth = 6; g.beginPath(); g.moveTo(x1, 296); g.lineTo(x1 + 18 * Math.cos(ang), 300 + 4 * Math.sin(ang)); g.stroke(); g.strokeStyle = '#e0a83a'; g.lineWidth = 3; g.stroke(); }
  }
  // one body silhouette: back, neck, head, throat, breast, belly
  const sil = () => { g.beginPath(); g.moveTo(64, 214);
    g.bezierCurveTo(60, 178, 96, 160, 132, 162); g.bezierCurveTo(148, 160, 156, 140, 156, 120);
    g.bezierCurveTo(154, 98, 168, 84, 184, 86); g.bezierCurveTo(198, 88, 204, 100, 202, 112);
    g.bezierCurveTo(200, 124, 192, 132, 188, 142); g.bezierCurveTo(196, 160, 204, 190, 196, 220);
    g.bezierCurveTo(186, 250, 156, 262, 122, 258); g.bezierCurveTo(90, 254, 66, 240, 64, 214); g.closePath(); };
  sil(); fillInk(g, rad(g, 130, 200, 110, '#d07a3c', dark, -0.3, -0.5), 4);
  g.save(); sil(); g.clip();
  if (!back) { g.fillStyle = breast; g.beginPath(); g.ellipse(184, 214, 26, 44, 0.15, 0, Math.PI * 2); g.fill(); }
  // hackle feathers down the neck
  for (let i = 0; i < 26; i++) { const t = i / 25, x = 150 + t * 34, y = 110 + t * 40;
    g.beginPath(); g.moveTo(x - 6, y - 8); g.quadraticCurveTo(x - 12, y + 16, x - 6 + (i % 3), y + 34); g.quadraticCurveTo(x, y + 14, x + 6, y - 8); g.closePath(); g.fillStyle = i % 3 ? gold : '#c87a2a'; g.fill(); }
  fur(g, 120, 210, 66, 50, ['#e09a50', dark, body], 220, 12, r, 0.4);
  g.restore();
  // wing folded on the side, layered feathers
  const wing = () => { g.beginPath(); g.moveTo(84, 196); g.bezierCurveTo(100, 176, 150, 176, 166, 196); g.bezierCurveTo(160, 220, 130, 236, 96, 236); g.bezierCurveTo(80, 230, 76, 212, 84, 196); g.closePath(); };
  wing(); fillInk(g, lin(g, 80, 180, 166, 236, ['#b05a28', '#7c3a1e', '#3a1a0c']), 3);
  for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(42,28,30,.7)'; g.lineWidth = 1.6; g.beginPath(); g.arc(92 + k * 12, 230 - Math.abs(k - 2.5) * 2, 9, 0.2, Math.PI - 0.2); g.stroke(); }
  // weapon tucked under the wing
  if (wt === 'fist') { for (const x of [114, 150]) { g.beginPath(); g.ellipse(x + 8, 296, 10, 6, 0, 0, Math.PI * 2); fillInk(g, lin(g, 0, 290, 0, 302, ['#d86a4a', '#7a2a18']), 2.5); } }
  else weapon2D(g, wt, 150, 228, -1.9, 0.55);
  // gear fitted to the bird
  if (a === 'heavy') {
    g.beginPath(); g.moveTo(168, 170); g.bezierCurveTo(196, 176, 206, 206, 196, 232); g.bezierCurveTo(184, 238, 172, 232, 168, 220); g.bezierCurveTo(176, 206, 176, 186, 168, 170); g.closePath();
    fillInk(g, lin(g, 168, 170, 200, 236, ['#ffffff', '#b8c0c8', '#6f7880']), 3); // breast plate (peytral)
    for (let k = 0; k < 4; k++) { ell(g, 186 + (k % 2) * 4, 184 + k * 12, 2, 2); g.fillStyle = '#3a3036'; g.fill(); }
    g.beginPath(); g.moveTo(96, 166); g.bezierCurveTo(116, 158, 146, 160, 160, 170); g.lineTo(150, 196); g.bezierCurveTo(130, 188, 110, 190, 92, 198); g.closePath(); fillInk(g, lin(g, 0, 160, 0, 198, [shadeHex(tc, 0.25), shadeHex(tc, -0.3)]), 3);
  } else if (a === 'medium') {
    g.beginPath(); g.moveTo(100, 168); g.bezierCurveTo(118, 160, 142, 162, 154, 172); g.bezierCurveTo(140, 184, 116, 186, 100, 180); g.closePath(); fillInk(g, lin(g, 0, 160, 0, 186, ['#c08a50', '#6e4a2a']), 3);
    g.beginPath(); g.moveTo(170, 150); g.bezierCurveTo(182, 158, 192, 158, 198, 152); g.lineTo(200, 162); g.bezierCurveTo(190, 168, 178, 166, 168, 160); g.closePath(); fillInk(g, tc, 2.5);
  } else if (a === 'light') {
    g.beginPath(); g.moveTo(150, 150); g.bezierCurveTo(120, 160, 88, 176, 76, 214); g.lineTo(108, 206); g.bezierCurveTo(124, 188, 146, 176, 166, 168); g.closePath(); fillInk(g, lin(g, 76, 150, 166, 214, [shadeHex(tc, 0.35), tc, shadeHex(tc, -0.3)]), 3);
  } else {
    g.beginPath(); g.moveTo(156, 146); g.bezierCurveTo(120, 152, 74, 176, 66, 226); g.bezierCurveTo(90, 240, 130, 242, 160, 232); g.bezierCurveTo(170, 200, 172, 170, 156, 146); g.closePath();
    fillInk(g, lin(g, 0, 146, 0, 242, [shadeHex(tc, 0.3), tc, shadeHex(tc, -0.4)]), 3.5);
    g.strokeStyle = '#d9b24a'; g.lineWidth = 4; g.beginPath(); g.moveTo(68, 226); g.bezierCurveTo(90, 240, 130, 242, 160, 232); g.stroke();
  }
  // head details: comb, face, eye, beak, wattle
  g.beginPath(); g.moveTo(166, 92);
  const peaks = [[166, 70], [176, 62], [188, 62], [198, 72]]; let px = 166;
  for (const [x, y] of peaks) { g.quadraticCurveTo((px + x) / 2 - 2, y - 4, x, y); g.quadraticCurveTo(x + 4, y + 8, x + 5, y + 14); px = x; }
  g.quadraticCurveTo(200, 88, 196, 92); g.quadraticCurveTo(182, 86, 166, 92); g.closePath(); fillInk(g, lin(g, 166, 60, 190, 92, ['#ff6a4a', '#d8262c', '#8a1414']), 2.5);
  if (!back) {
    g.beginPath(); g.ellipse(188, 106, 12, 10, 0.2, 0, Math.PI * 2); g.fillStyle = rad(g, 188, 106, 12, '#ff6a50', '#c8302a'); g.fill();
    beadEye(g, 190, 102, 4.5, 4.8, '#f0a020');
    g.beginPath(); g.moveTo(200, 100); g.quadraticCurveTo(214, 102, 220, 112); g.quadraticCurveTo(210, 112, 200, 112); g.closePath(); fillInk(g, lin(g, 200, 100, 220, 112, ['#ffe08a', '#d89a22']), 2);
    g.beginPath(); g.ellipse(198, 124, 6, 11, 0.1, 0, Math.PI * 2); fillInk(g, rad(g, 198, 124, 11, '#ff5a44', '#a81c1c'), 2);
  }
  headgear2(g, jobId, { cx: 184, cy: 104, r: 22, top: 86 }, tc, r);
}

// ---- Owl ---------------------------------------------------------------------------------------
function owlV2(g, jobId, J, wt, tc, r, back) {
  const a = J.armor, f1 = '#8a7258', f2 = '#b59a74', dark = '#4e3c2c', pale = '#efe3c8';
  // tail and talons first, then one round silhouette (owls have no neck to speak of)
  g.beginPath(); g.moveTo(84, 250); g.lineTo(54, 298); g.lineTo(78, 300); g.lineTo(104, 262); g.closePath(); fillInk(g, lin(g, 0, 250, 0, 300, [f1, dark]), 3);
  for (const x of [112, 150]) { g.strokeStyle = '#2a1c1e'; g.lineWidth = 9; g.beginPath(); g.moveTo(x, 270); g.lineTo(x + 2, 294); g.stroke(); g.strokeStyle = '#d8b878'; g.lineWidth = 5; g.stroke();
    for (const ang of [-0.6, 0, 0.6]) { g.strokeStyle = '#2a1c1e'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 2, 296); g.lineTo(x + 2 + 14 * Math.cos(ang), 300 + 4 * Math.sin(ang)); g.stroke(); g.strokeStyle = '#d8b878'; g.lineWidth = 3; g.stroke(); } }
  const sil = () => { g.beginPath(); g.moveTo(96, 280); g.bezierCurveTo(62, 250, 58, 180, 76, 140); g.bezierCurveTo(70, 104, 92, 66, 136, 64);
    g.bezierCurveTo(180, 64, 202, 98, 196, 136); g.bezierCurveTo(208, 180, 202, 250, 168, 280); g.bezierCurveTo(146, 292, 116, 292, 96, 280); g.closePath(); };
  sil(); fillInk(g, rad(g, 140, 170, 130, f2, f1, -0.35, -0.5), 4);
  g.save(); sil(); g.clip();
  if (!back) { // pale barred breast
    g.fillStyle = pale; g.beginPath(); g.ellipse(150, 214, 46, 66, 0.05, 0, Math.PI * 2); g.fill();
    for (let k = 0; k < 9; k++) for (let j = 0; j < 4; j++) { g.strokeStyle = 'rgba(78,60,44,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(124 + j * 16, 170 + k * 12 + (j % 2) * 5); g.lineTo(132 + j * 16, 172 + k * 12 + (j % 2) * 5); g.stroke(); }
  }
  fur(g, 130, 180, 70, 110, [dark, f2, f1], 520, 10, r, 0.4);
  g.restore();
  // folded wing on the near side, layered primaries
  const wing = () => { g.beginPath(); g.moveTo(80, 150); g.bezierCurveTo(110, 140, 128, 170, 126, 214); g.bezierCurveTo(122, 250, 104, 276, 84, 286); g.bezierCurveTo(70, 250, 66, 190, 80, 150); g.closePath(); };
  wing(); fillInk(g, lin(g, 70, 150, 126, 286, [f2, f1, dark]), 3);
  for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(42,28,30,.7)'; g.lineWidth = 1.6; g.beginPath(); g.arc(100, 180 + k * 17, 16, 0.3, Math.PI - 0.6); g.stroke();
    g.fillStyle = 'rgba(239,227,200,.6)'; ell(g, 96 + (k % 2) * 8, 176 + k * 17, 3, 2); g.fill(); }
  if (wt === 'fist') { for (const x of [116, 154]) { g.beginPath(); g.ellipse(x + 2, 296, 10, 6, 0, 0, Math.PI * 2); fillInk(g, lin(g, 0, 290, 0, 302, ['#d86a4a', '#7a2a18']), 2.5); } }
  else weapon2D(g, wt, 124, 232, -2.0, 0.55);
  // gear fitted to the round body
  if (a === 'heavy') {
    g.beginPath(); g.moveTo(118, 150); g.bezierCurveTo(150, 140, 190, 150, 196, 176); g.bezierCurveTo(196, 220, 180, 246, 150, 252); g.bezierCurveTo(128, 240, 118, 200, 118, 150); g.closePath();
    fillInk(g, lin(g, 118, 140, 196, 250, ['#ffffff', '#b8c0c8', '#6f7880']), 3);
    for (let k = 0; k < 4; k++) { g.strokeStyle = 'rgba(40,40,50,.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(124, 172 + k * 20); g.quadraticCurveTo(160, 166 + k * 20, 194, 176 + k * 18); g.stroke(); }
    g.beginPath(); g.moveTo(76, 146); g.bezierCurveTo(96, 130, 124, 136, 132, 150); g.lineTo(118, 168); g.bezierCurveTo(104, 156, 88, 158, 78, 168); g.closePath(); fillInk(g, lin(g, 0, 136, 0, 168, [shadeHex(tc, 0.25), shadeHex(tc, -0.3)]), 3);
  } else if (a === 'robe') {
    g.beginPath(); g.moveTo(84, 140); g.bezierCurveTo(110, 128, 170, 130, 192, 146); g.bezierCurveTo(200, 200, 196, 250, 172, 282); g.bezierCurveTo(140, 292, 108, 290, 92, 280); g.bezierCurveTo(70, 240, 66, 180, 84, 140); g.closePath();
    fillInk(g, lin(g, 70, 0, 200, 0, [shadeHex(tc, -0.4), tc, shadeHex(tc, 0.25), shadeHex(tc, -0.2)]), 3.5);
    for (let k = 0; k < 5; k++) { g.strokeStyle = shadeHex(tc, -0.5); g.globalAlpha = 0.5; g.lineWidth = 2; g.beginPath(); g.moveTo(96 + k * 20, 160); g.quadraticCurveTo(92 + k * 22, 220, 96 + k * 22, 284); g.stroke(); } g.globalAlpha = 1;
    g.strokeStyle = '#e8cf8a'; g.lineWidth = 4; g.beginPath(); g.moveTo(92, 280); g.bezierCurveTo(120, 292, 150, 292, 172, 282); g.stroke();
    if (!back) { g.beginPath(); g.moveTo(150, 140); g.lineTo(160, 154); g.lineTo(150, 168); g.lineTo(140, 154); g.closePath(); fillInk(g, lin(g, 0, 140, 0, 168, ['#fff0b0', '#d9a83a']), 2); }
  } else if (a === 'medium') {
    g.beginPath(); g.moveTo(84, 150); g.lineTo(186, 236); g.lineTo(180, 246); g.lineTo(80, 162); g.closePath(); fillInk(g, '#6a4a2a', 2.5);
    g.beginPath(); g.rect(160, 238, 26, 22); fillInk(g, lin(g, 0, 238, 0, 260, ['#a8784a', '#5a3a20']), 2.5);
    g.beginPath(); g.moveTo(110, 140); g.bezierCurveTo(140, 150, 176, 150, 194, 140); g.lineTo(194, 152); g.bezierCurveTo(176, 162, 140, 162, 110, 152); g.closePath(); fillInk(g, tc, 2.5);
  } else {
    g.beginPath(); g.moveTo(98, 140); g.bezierCurveTo(130, 152, 170, 152, 196, 138); g.lineTo(196, 154); g.bezierCurveTo(170, 166, 130, 166, 98, 156); g.closePath(); fillInk(g, lin(g, 0, 138, 0, 166, [shadeHex(tc, 0.3), tc]), 2.5);
    g.beginPath(); g.moveTo(104, 152); g.quadraticCurveTo(92, 190, 78, 214); g.lineTo(92, 218); g.quadraticCurveTo(104, 190, 116, 156); g.closePath(); fillInk(g, shadeHex(tc, -0.2), 2.5);
  }
  // face: the disc, two big forward eyes and a hooked beak
  const tufts = () => { for (const [x, s] of [[98, -1], [180, 1]]) { g.beginPath(); g.moveTo(x - 8 * s, 82); g.quadraticCurveTo(x + 2 * s, 60, x + 12 * s, 40); g.quadraticCurveTo(x + 10 * s, 62, x + 14 * s, 80); g.closePath(); fillInk(g, lin(g, x, 40, x, 82, [dark, f2]), 3); } };
  if (!back) {
    for (const [x, rr] of [[124, 22], [164, 25]]) { ell(g, x, 112, rr + 3, rr + 1); g.fillStyle = dark; g.fill(); ell(g, x, 112, rr, rr - 1); g.fillStyle = rad(g, x, 112, rr, '#fffaf0', '#e0d2b2'); g.fill(); }
    beadEye(g, 126, 110, 9.5, 9.5, '#f0a020'); beadEye(g, 166, 110, 11, 11, '#f0a020');
    g.beginPath(); g.moveTo(140, 118); g.quadraticCurveTo(152, 118, 150, 138); g.quadraticCurveTo(142, 134, 138, 124); g.closePath(); fillInk(g, lin(g, 138, 118, 152, 138, ['#d8c8a0', '#6a5a48']), 2);
  }
  headgear2(g, jobId, { cx: 140, cy: 104, r: 34, top: 76 }, tc, r, tufts);
}

// ---- Badger ------------------------------------------------------------------------------------
function badgerV2(g, jobId, J, wt, tc, r, back) {
  const a = J.armor, grey = '#8f8b86', greyL = '#b8b4ae', greyD = '#5a5652', black = '#1e1c1e', white = '#f2eee6';
  const body = () => { g.beginPath(); g.moveTo(30, 262);
    g.bezierCurveTo(26, 214, 70, 188, 120, 186); g.bezierCurveTo(156, 184, 180, 178, 196, 182);
    g.bezierCurveTo(214, 178, 236, 196, 244, 214); g.quadraticCurveTo(250, 226, 238, 230); g.bezierCurveTo(224, 236, 210, 238, 202, 240);
    g.bezierCurveTo(198, 256, 200, 280, 204, 300); g.lineTo(178, 302); g.bezierCurveTo(176, 286, 172, 274, 164, 270);
    g.bezierCurveTo(130, 274, 100, 274, 80, 270); g.bezierCurveTo(76, 282, 78, 294, 82, 302); g.lineTo(56, 302);
    g.bezierCurveTo(52, 290, 48, 280, 42, 276); g.bezierCurveTo(34, 274, 30, 268, 30, 262); g.closePath(); };
  body(); fillInk(g, lin(g, 0, 180, 0, 304, [greyL, grey, greyD]), 4);
  g.save(); body(); g.clip();
  g.fillStyle = black; g.beginPath(); g.ellipse(120, 300, 110, 34, 0, 0, Math.PI * 2); g.fill(); // dark legs and belly
  if (!back) { // the face: white blaze between two black masks
    g.fillStyle = white; g.beginPath(); g.moveTo(190, 188); g.bezierCurveTo(214, 186, 236, 204, 246, 222); g.lineTo(246, 240); g.bezierCurveTo(226, 230, 206, 226, 190, 230); g.closePath(); g.fill();
    g.fillStyle = black; g.beginPath(); g.moveTo(186, 198); g.bezierCurveTo(206, 194, 226, 204, 240, 220); g.lineTo(236, 226); g.bezierCurveTo(222, 214, 204, 208, 186, 210); g.closePath(); g.fill();
  }
  fur(g, 120, 230, 100, 50, [black, greyL, grey, white], 520, 12, r, 0.4);
  g.restore();
  for (const x of [58, 180]) for (let k = 0; k < 3; k++) { g.strokeStyle = '#d8d0c0'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x + k * 6, 298); g.lineTo(x + 4 + k * 6, 305); g.stroke(); }
  ell(g, 194, 186, 9, 8); fillInk(g, rad(g, 194, 186, 9, '#4a4446', black), 2.5);
  if (wt === 'fist') { for (const x of [190, 66]) { g.beginPath(); g.ellipse(x, 296, 12, 8, 0, 0, Math.PI * 2); fillInk(g, lin(g, 0, 288, 0, 304, ['#d86a4a', '#7a2a18']), 2.5); } }
  else weapon2D(g, wt, 64, 236, 1.2, 0.6);
  // gear over the broad back
  const long = a === 'robe' ? 22 : a === 'light' ? -14 : 0;
  const cap = () => { g.beginPath(); g.moveTo(170, 186); g.bezierCurveTo(130, 180, 70, 186, 44, 216); g.bezierCurveTo(38, 230, 40, 244, 46, 254 + long);
    for (let k = 0; k < 7; k++) { const x0 = 46 + k * 18; g.quadraticCurveTo(x0 + 9, 266 + long - (k % 2) * 4, x0 + 18, 254 + long); }
    g.bezierCurveTo(176, 240 + long, 182, 210, 170, 186); g.closePath(); };
  const capMed = () => { g.beginPath(); g.moveTo(150, 186); g.bezierCurveTo(120, 180, 90, 186, 76, 200); g.bezierCurveTo(86, 230, 130, 234, 160, 222); g.bezierCurveTo(168, 206, 164, 192, 150, 186); g.closePath(); };
  const hem = () => { g.beginPath(); g.moveTo(46, 252 + long); for (let k = 0; k < 7; k++) { const x0 = 46 + k * 18; g.quadraticCurveTo(x0 + 9, 264 + long - (k % 2) * 4, x0 + 18, 252 + long); } };
  drape(g, a, tc, a === 'medium' ? capMed : cap, a === 'medium' ? () => { g.beginPath(); g.moveTo(84, 204); g.bezierCurveTo(100, 226, 134, 228, 156, 216); } : hem,
    { y0: 180, y1: 270, x0: 70, x1: 130,
      shape: () => { g.beginPath(); g.moveTo(172, 186); g.bezierCurveTo(130, 170, 80, 176, 54, 204); g.bezierCurveTo(80, 196, 130, 194, 170, 200); g.closePath(); },
      rivets: [[74, 196], [96, 191], [118, 188], [140, 187], [160, 189]],
      band: () => { g.beginPath(); g.moveTo(52, 240); g.bezierCurveTo(96, 250, 140, 246, 176, 228); } },
    a === 'medium' ? [] : [[64, 206], [84, 204], [104, 202], [124, 202], [144, 202]].map(([x, y]) => [x, y, x - 4, 254 + long]));
  if (a === 'heavy' || a === 'robe') { g.beginPath(); g.moveTo(108, 220); g.lineTo(120, 234); g.lineTo(108, 250); g.lineTo(96, 234); g.closePath(); fillInk(g, lin(g, 0, 220, 0, 250, ['#fff0b0', '#d9a83a']), 2); }
  if (!back) { beadEye(g, 218, 208, 4, 4, '#2a1c14'); ell(g, 244, 226, 6, 5); fillInk(g, rad(g, 244, 226, 6, '#5a5054', '#0e0c0e'), 2); }
  headgear2(g, jobId, { cx: 214, cy: 212, r: 24, top: 192 }, tc, r);
}
