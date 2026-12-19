// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-10
// Unit figures in two looks, switched by CONFIG.unit_style (a per-player view setting):
//   0 Beasts: realistic, non-humanoid animals (rabbit, armadillo, rooster) in job gear.
//   1 Folk:   humans and humanoid races (bunny-, armadillo-, chicken-folk) with human anatomy.
// Every figure faces +Z with its feet at y=0. Built from primitives; drawn cel-shaded with ink.
'use strict';

const STYLE_NAMES = ['Beasts', 'Folk'];
const unitStyle = () => (window.CONFIG && CONFIG.unit_style ? CONFIG.unit_style.value : 0) | 0;
/** Height of a figure's head top and the point a camera should centre on, per look. */
function figTop() { if (typeof paintedMode === 'function' && paintedMode()) return 1.58; return unitStyle() === 0 ? 1.22 : 1.62; }
function figMid() { return unitStyle() === 0 ? 0.56 : 0.82; }

const matte = { gloss: 0.12 }, cloth = { gloss: 0.06 }, metal = { gloss: 0.6 }, leather = { gloss: 0.2 };
const ARMOR_TONES = { heavy: '#aab2bb', medium: '#6e5236', light: null, robe: null };

/** Apply a matrix to authored parts: [{...m}] → out. */
function placeParts(out, parts, mat) { for (const p of parts) out.push({ ...p, m: M4.mul(mat, p.m) }); }

/** The 3D models predate Owl and Badger: they stand in as the nearest body (bird, burly shell). */
const RACE_3D = { owl: 'chicken', badger: 'armadillo' };
function figureParts(race, job, weaponType, team) {
  race = RACE_3D[race] || race;
  if (unitStyle() === 1) return folkParts(race, job, weaponType, team);
  const out = []; placeParts(out, beastParts(race, job, weaponType, team), M4.S(1.2, 1.2, 1.2)); // beasts a little larger to read on the board
  return out;
}

// ---- Folk: humans and humanoid races ---------------------------------------------------
const FOLK = {
  bunny: { skin: '#f0d4bd', hair: '#e9e2d6', bulk: 0.93, eye: '#7a4a5a' },
  armadillo: { skin: '#c4946a', hair: '#3b2b22', bulk: 1.16, eye: '#3a2a1a', shell: '#7d6a52', band: '#9a8466' },
  chicken: { skin: '#e7c49c', hair: '#c3352b', bulk: 1.0, eye: '#c8901a', feather: '#f1e7d4', feather2: '#b8612a' },
};

function folkParts(race, job, weaponType, team) {
  const F = FOLK[race], J = JOBS[job], out = [], b = F.bulk, armor = J.armor;
  const skin = F.skin;
  const trouser = armor === 'heavy' ? '#4b4a52' : armor === 'medium' ? '#5b4a36' : armor === 'light' ? '#2f2a3a' : '#3a3346';
  const bootC = armor === 'heavy' ? '#8d959e' : '#4a3422';
  // feet / boots
  for (const sx of [-1, 1]) {
    const x = sx * 0.085 * b;
    if (race === 'chicken') { // talon boots: scaled shin and three toes
      out.push(P('taper', C(T(x, 0.14, 0), S(0.045, 0.22, 0.045)), '#d9a23a', leather));
      for (const a of [-0.45, 0, 0.45]) out.push(P('cone', C(T(x + Math.sin(a) * 0.05, 0.02, 0.06 + Math.cos(a) * 0.03), RY(a), RX(Math.PI / 2), S(0.018, 0.12, 0.015)), '#d9a23a', leather));
    } else {
      out.push(P('box', C(T(x, 0.035, 0.035), S(0.075, 0.07, 0.17)), bootC, armor === 'heavy' ? metal : leather));
      out.push(P('taper', C(T(x, 0.16, 0), S(0.058, 0.22, 0.058)), bootC, armor === 'heavy' ? metal : leather));
      out.push(P('ring', C(T(x, 0.27, 0), S(0.062, 0.25, 0.062)), armor === 'heavy' ? '#6c737b' : '#3a2818', leather));
    }
    // shin and thigh
    out.push(P('taper', C(T(x, 0.36, 0), S(0.05 * b, 0.22, 0.052)), trouser, cloth));
    out.push(P('sphere', C(T(x, 0.47, 0.01), S(0.05, 0.05, 0.05)), armor === 'heavy' ? '#aab2bb' : trouser, armor === 'heavy' ? metal : cloth));
    out.push(P('taper', C(T(x, 0.64, 0), S(0.068 * b, 0.32, 0.07)), trouser, cloth));
  }
  // pelvis, waist, chest
  out.push(P('sphere', C(T(0, 0.8, 0), S(0.15 * b, 0.09, 0.1)), trouser, cloth));
  out.push(P('taper', C(T(0, 0.93, 0), S(0.13 * b, 0.22, 0.095)), skin, matte));
  out.push(P('sphere', C(T(0, 1.08, 0), S(0.17 * b, 0.16, 0.11)), skin, matte));
  // arms
  for (const sx of [-1, 1]) {
    out.push(P('sphere', C(T(sx * 0.19 * b, 1.17, 0), S(0.065, 0.06, 0.065)), skin, matte));
    out.push(P('taper', C(T(sx * 0.215 * b, 1.02, 0), RZ(sx * 0.08), RX(Math.PI), S(0.046, 0.27, 0.048)), skin, matte));
    out.push(P('taper', C(T(sx * 0.23 * b, 0.77, 0.03), RX(Math.PI - 0.2), S(0.038, 0.25, 0.04)), skin, matte));
    out.push(P('box', C(T(sx * 0.235 * b, 0.62, 0.055), RX(-0.2), S(0.035, 0.075, 0.06)), skin, matte));
    out.push(P('box', C(T(sx * 0.235 * b, 0.57, 0.07), RX(-0.35), S(0.032, 0.05, 0.05)), skin, matte));
    out.push(P('sphere', C(T(sx * 0.215 * b, 0.62, 0.085), S(0.014, 0.03, 0.014)), skin, matte));
  }
  folkClothes(out, armor, team, b, skin);
  // neck and head
  out.push(P('taper', C(T(0, 1.26, 0), S(0.048, 0.1, 0.048)), skin, matte));
  const hy = 1.42;
  out.push(P('sphere', C(T(0, hy, -0.005), S(0.092, 0.112, 0.102)), skin, matte));      // skull
  out.push(P('sphere', C(T(0, hy - 0.06, 0.02), S(0.072, 0.06, 0.08)), skin, matte));    // jaw
  out.push(P('cone', C(T(0, hy - 0.01, 0.1), RX(Math.PI / 2 - 0.25), S(0.016, 0.05, 0.02)), skin, matte)); // nose
  for (const sx of [-1, 1]) {
    out.push(P('sphere', C(T(sx * 0.034, hy + 0.012, 0.086), S(0.019, 0.011, 0.008)), '#f6f2ea', { gloss: 0, noInk: true }));
    out.push(P('sphere', C(T(sx * 0.034, hy + 0.012, 0.092), S(0.009, 0.01, 0.005)), F.eye, { gloss: 0, noInk: true }));
    out.push(P('box', C(T(sx * 0.036, hy + 0.04, 0.09), RZ(sx * -0.15), S(0.035, 0.008, 0.01)), F.hair, { gloss: 0, noInk: true }));
    if (race !== 'bunny') out.push(P('sphere', C(T(sx * 0.093, hy, 0), S(0.015, 0.028, 0.02)), skin, matte));
  }
  out.push(P('box', C(T(0, hy - 0.058, 0.093), S(0.032, 0.006, 0.01)), '#8a4a40', { gloss: 0, noInk: true }));
  // hair and race traits
  if (race === 'bunny') {
    out.push(P('hemi', C(T(0, hy + 0.01, -0.012), RX(-0.35), S(0.1, 0.105, 0.11)), F.hair, matte));
    out.push(P('sphere', C(T(0, hy - 0.04, -0.06), S(0.095, 0.08, 0.06)), F.hair, matte));
    for (const sx of [-1, 1]) {
      out.push(P('sphere', C(T(sx * 0.05, hy + 0.23, -0.04), RZ(-sx * 0.15), RX(-0.3), S(0.032, 0.17, 0.018)), F.hair, matte));
      out.push(P('sphere', C(T(sx * 0.05, hy + 0.23, -0.025), RZ(-sx * 0.15), RX(-0.3), S(0.016, 0.13, 0.008)), '#e8a8b4', { gloss: 0, noInk: true }));
    }
  } else if (race === 'armadillo') {
    out.push(P('hemi', C(T(0, hy + 0.02, -0.01), RX(-0.2), S(0.098, 0.09, 0.105)), F.hair, matte));
    out.push(P('sphere', C(T(0, hy - 0.08, 0.05), S(0.06, 0.045, 0.045)), F.hair, matte)); // beard
    for (let i = 0; i < 5; i++) out.push(P('hemi', C(T(0, 1.2 - i * 0.1, -0.08), RX(-Math.PI / 2), S(0.19 * b - i * 0.008, 0.11, 0.055)), i % 2 ? F.band : F.shell, leather));
    for (const sx of [-1, 1]) {
      out.push(P('hemi', C(T(sx * 0.19 * b, 1.2, 0), RZ(-sx * 0.5), S(0.09, 0.05, 0.09)), F.shell, leather));
      for (let i = 0; i < 3; i++) out.push(P('ring', C(T(sx * 0.23 * b, 0.82 - i * 0.05, 0.03), S(0.042, 0.4, 0.044)), F.band, leather));
    }
  } else {
    out.push(P('hemi', C(T(0, hy + 0.015, -0.01), S(0.096, 0.08, 0.104)), F.hair, matte));
    for (let i = 0; i < 5; i++) out.push(P('cone', C(T(0, hy + 0.1 + (i === 2 ? 0.02 : 0), 0.05 - i * 0.035), RX(-0.3 - i * 0.15), S(0.022, 0.1, 0.03)), F.hair, matte));
    // feathered mantle over the shoulders
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.1 + i * 0.1);
      out.push(P('sphere', C(T(Math.cos(a) * 0.17 * b, 1.13, -Math.sin(a) * 0.04 + 0.02), RZ((a - Math.PI / 2) * 0.8), S(0.04, 0.09, 0.02)), i % 2 ? F.feather : F.feather2, matte));
    }
  }
  // headgear (authored for a head of radius 0.31 at the origin) and weapon (for a hand at 0.3, 0.38, 0.1)
  const hg = []; headgear(hg, job, 0, 0.31, team);
  placeParts(out, hg, C(T(0, hy, 0), S(0.36, 0.36, 0.36)));
  const wp = []; weapon(wp, weaponType);
  if (weaponType === 'fist') {
    for (const sx of [-1, 1]) out.push(P('box', C(T(sx * 0.235 * b, 0.6, 0.06), S(0.055, 0.1, 0.075)), '#8a3a26', metal));
  } else placeParts(out, wp, C(T(0.235 * b, 0.6, 0.06), S(1.05, 1.05, 1.05), T(-0.3, -0.38, -0.1)));
  return out;
}

function folkClothes(out, armor, team, b, skin) {
  if (armor === 'heavy') {
    out.push(P('sphere', C(T(0, 1.08, 0.005), S(0.18 * b, 0.165, 0.12)), '#aab2bb', metal));        // cuirass
    out.push(P('taper', C(T(0, 0.94, 0), S(0.14 * b, 0.2, 0.105)), '#9aa2ab', metal));
    out.push(P('taper', C(T(0, 0.78, 0), RX(Math.PI), S(0.16 * b, 0.14, 0.12)), '#8f979f', metal));  // fauld
    out.push(P('box', C(T(0, 0.83, 0.115), S(0.12 * b, 0.36, 0.015)), team, cloth));                 // tabard
    out.push(P('box', C(T(0, 0.98, -0.112), S(0.16 * b, 0.42, 0.015)), team, cloth));
    out.push(P('ring', C(T(0, 0.86, 0), S(0.14 * b, 0.3, 0.105)), '#5a4128', leather));
    for (const sx of [-1, 1]) {
      out.push(P('hemi', C(T(sx * 0.2 * b, 1.18, 0), RZ(-sx * 0.45), S(0.085, 0.06, 0.085)), '#b9c1ca', metal));
      out.push(P('taper', C(T(sx * 0.23 * b, 0.75, 0.03), RX(Math.PI - 0.2), S(0.046, 0.18, 0.048)), '#9aa2ab', metal)); // vambrace
      out.push(P('taper', C(T(sx * 0.085 * b, 0.36, 0.008), S(0.058 * b, 0.2, 0.06)), '#aab2bb', metal));               // greave
    }
  } else if (armor === 'medium') {
    out.push(P('sphere', C(T(0, 1.06, 0.005), S(0.178 * b, 0.165, 0.117)), '#7a5a3a', leather));
    out.push(P('taper', C(T(0, 0.92, 0), S(0.138 * b, 0.22, 0.102)), '#6e5236', leather));
    out.push(P('ring', C(T(0, 0.85, 0), S(0.14 * b, 0.3, 0.104)), '#2e2016', leather));
    out.push(P('box', C(T(0.09 * b, 0.82, 0.09), S(0.05, 0.05, 0.03)), '#5a4128', leather));         // pouch
    out.push(P('box', C(T(-0.11 * b, 0.82, 0.06), S(0.04, 0.06, 0.03)), '#5a4128', leather));
    out.push(P('box', C(T(0, 1.04, 0.105), RZ(0.7), S(0.05, 0.42, 0.012)), team, cloth));             // sash
    out.push(P('taper', C(T(0, 0.9, -0.12), RX(0.06), S(0.17 * b, 0.55, 0.02)), team, cloth));        // short cloak
    for (const sx of [-1, 1]) out.push(P('taper', C(T(sx * 0.23 * b, 0.72, 0.035), RX(Math.PI - 0.2), S(0.043, 0.12, 0.045)), '#5a4128', leather));
  } else if (armor === 'light') {
    out.push(P('sphere', C(T(0, 1.06, 0.005), S(0.176 * b, 0.165, 0.115)), team, cloth));
    out.push(P('taper', C(T(0, 0.9, 0), S(0.138 * b, 0.25, 0.1)), team, cloth));
    out.push(P('taper', C(T(0, 0.72, 0), RX(Math.PI), S(0.16 * b, 0.16, 0.12)), team, cloth));
    out.push(P('ring', C(T(0, 0.84, 0), S(0.138 * b, 0.35, 0.102)), '#1e1a24', leather));
    out.push(P('box', C(T(0, 1.18, 0.07), S(0.2 * b, 0.05, 0.05)), '#2a2430', cloth));                // scarf
    for (const sx of [-1, 1]) out.push(P('taper', C(T(sx * 0.215 * b, 1.04, 0), RZ(sx * 0.08), RX(Math.PI), S(0.05, 0.22, 0.052)), team, cloth));
  } else { // robe
    out.push(P('taper', C(T(0, 0.48, 0), RX(Math.PI), S(0.26 * b, 0.92, 0.2)), team, cloth));
    out.push(P('sphere', C(T(0, 1.07, 0.005), S(0.176 * b, 0.165, 0.115)), team, cloth));
    out.push(P('taper', C(T(0, 0.93, 0), S(0.138 * b, 0.24, 0.1)), team, cloth));
    out.push(P('ring', C(T(0, 0.88, 0), S(0.14 * b, 0.35, 0.104)), '#e2cf94', leather));
    out.push(P('ring', C(T(0, 0.04, 0), S(0.36 * b, 0.25, 0.27)), '#e2cf94', leather));
    out.push(P('ring', C(T(0, 1.2, 0.01), S(0.075, 0.4, 0.07)), '#e2cf94', leather));
    for (const sx of [-1, 1]) {
      out.push(P('taper', C(T(sx * 0.215 * b, 1.02, 0), RZ(sx * 0.08), RX(Math.PI), S(0.052, 0.27, 0.054)), team, cloth));
      out.push(P('taper', C(T(sx * 0.235 * b, 0.74, 0.03), RX(-0.2), S(0.06, 0.2, 0.062)), team, cloth)); // bell sleeve
    }
  }
}

// ---- Beasts: realistic, non-humanoid animals ---------------------------------------------
const BEAST = {
  bunny: { fur: '#9c8064', fur2: '#b49a7c', belly: '#e9ddc9', dark: '#6a5442', inner: '#d9a2a6' },
  armadillo: { shell: '#8a7357', band: '#a48c6a', ridge: '#6e5a43', skin: '#c9a682' },
  chicken: { body: '#a8552a', hackle: '#e2a14a', tail: '#1f3a33', tail2: '#2b4c3e', comb: '#c8262c', beak: '#e6b23a', leg: '#e0a83a', wing: '#7c3a1e' },
};

function beastParts(race, job, weaponType, team) {
  const out = [], J = JOBS[job];
  let head; // { y, z, s }: where headgear sits and how big
  if (race === 'bunny') {
    const B = BEAST.bunny;
    out.push(P('sphere', C(T(0, 0.27, -0.08), S(0.2, 0.21, 0.25)), B.fur, matte));          // haunch
    out.push(P('sphere', C(T(0, 0.2, -0.05), S(0.17, 0.14, 0.22)), B.belly, matte));
    out.push(P('sphere', C(T(0, 0.34, 0.1), S(0.14, 0.17, 0.15)), B.fur2, matte));          // chest
    out.push(P('sphere', C(T(0, 0.3, 0.16), S(0.09, 0.12, 0.08)), B.belly, matte));
    for (const sx of [-1, 1]) {
      out.push(P('sphere', C(T(sx * 0.15, 0.2, -0.12), S(0.08, 0.13, 0.15)), B.fur, matte)); // thigh
      out.push(P('sphere', C(T(sx * 0.13, 0.03, 0.0), S(0.05, 0.03, 0.16)), B.dark, matte)); // hind foot
      out.push(P('taper', C(T(sx * 0.06, 0.11, 0.2), S(0.03, 0.2, 0.03)), B.fur2, matte));   // foreleg
      out.push(P('sphere', C(T(sx * 0.06, 0.02, 0.23), S(0.035, 0.025, 0.05)), B.fur2, matte));
    }
    out.push(P('sphere', C(T(0, 0.33, -0.32), S(0.07, 0.07, 0.06)), '#f4efe6', matte));    // tail
    const hy = 0.56, hz = 0.22;
    out.push(P('sphere', C(T(0, hy, hz), S(0.1, 0.1, 0.12)), B.fur2, matte));
    out.push(P('sphere', C(T(0, hy - 0.04, hz + 0.09), S(0.06, 0.055, 0.06)), B.fur2, matte));
    out.push(P('sphere', C(T(0, hy - 0.06, hz + 0.1), S(0.045, 0.035, 0.05)), B.belly, matte));
    out.push(P('sphere', C(T(0, hy - 0.025, hz + 0.145), S(0.018, 0.013, 0.012)), '#c47a80', matte));
    for (const sx of [-1, 1]) {
      out.push(P('sphere', C(T(sx * 0.072, hy + 0.02, hz + 0.06), S(0.022, 0.026, 0.02)), '#1a1418', { gloss: 0.9, noInk: true }));
      out.push(P('sphere', C(T(sx * 0.05, hy + 0.24, hz - 0.06), RZ(-sx * 0.18), RX(-0.35), S(0.04, 0.19, 0.022)), B.fur2, matte));
      out.push(P('sphere', C(T(sx * 0.05, hy + 0.24, hz - 0.045), RZ(-sx * 0.18), RX(-0.35), S(0.022, 0.15, 0.008)), B.inner, { gloss: 0, noInk: true }));
      out.push(P('box', C(T(sx * 0.07, hy - 0.05, hz + 0.13), RY(sx * 0.4), S(0.09, 0.003, 0.003)), '#f4efe6', { gloss: 0, noInk: true })); // whiskers
    }
    head = { y: hy + 0.06, z: hz, s: 0.3 };
    beastGear(out, J, team, { y: 0.47, z: -0.06, w: 0.21, l: 0.24 });
  } else if (race === 'armadillo') {
    const A = BEAST.armadillo, k = 1.35;
    for (const sx of [-1, 1]) for (const z of [0.18, -0.18]) {
      out.push(P('taper', C(T(sx * 0.13 * k, 0.07 * k, z * k), S(0.04 * k, 0.14 * k, 0.04 * k)), A.skin, matte));
      for (const a of [-0.3, 0, 0.3]) out.push(P('cone', C(T(sx * 0.13 * k + Math.sin(a) * 0.03, 0.01, z * k + 0.05), RY(a), RX(Math.PI / 2), S(0.01, 0.05, 0.01)), '#3a2e24', matte));
    }
    out.push(P('sphere', C(T(0, 0.15 * k, 0), S(0.17 * k, 0.1 * k, 0.28 * k)), A.skin, matte));
    for (let i = 0; i < 9; i++) {
      const z = (-0.26 + i * 0.065) * k, w = (0.2 - Math.abs(i - 4) * 0.012) * k;
      out.push(P('hemi', C(T(0, 0.15 * k, z), S(w, 0.17 * k, 0.05 * k)), i % 2 ? A.band : A.shell, leather));
      for (const sx of [-1, 0, 1]) out.push(P('sphere', C(T(sx * 0.08 * k, 0.15 * k + 0.16 * k - Math.abs(sx) * 0.05, z), S(0.012, 0.01, 0.012)), A.ridge, { gloss: 0, noInk: true }));
    }
    out.push(P('hemi', C(T(0, 0.15 * k, 0.3 * k), S(0.15 * k, 0.15 * k, 0.07 * k)), A.shell, leather));   // shield over shoulders
    const hz = 0.36 * k, hy = 0.17 * k;
    out.push(P('sphere', C(T(0, hy, hz), S(0.07 * k, 0.06 * k, 0.08 * k)), A.skin, matte));
    out.push(P('cone', C(T(0, hy - 0.02, hz + 0.11 * k), RX(Math.PI / 2 + 0.25), S(0.035 * k, 0.15 * k, 0.03 * k)), A.skin, matte));
    out.push(P('hemi', C(T(0, hy + 0.015, hz + 0.01), RX(0.2), S(0.065 * k, 0.05 * k, 0.09 * k)), A.shell, leather));
    for (const sx of [-1, 1]) {
      out.push(P('sphere', C(T(sx * 0.05 * k, hy + 0.06 * k, hz - 0.03), S(0.02 * k, 0.04 * k, 0.012)), A.skin, matte));
      out.push(P('sphere', C(T(sx * 0.055 * k, hy + 0.01, hz + 0.05 * k), S(0.012, 0.012, 0.01)), '#141012', { gloss: 0.9, noInk: true }));
    }
    for (let i = 0; i < 4; i++) out.push(P('taper', C(T(0, 0.12 * k - i * 0.015, (-0.33 - i * 0.07) * k), RX(-1.35), S((0.045 - i * 0.008) * k, 0.08 * k, (0.045 - i * 0.008) * k)), i % 2 ? A.band : A.shell, leather));
    head = { y: hy + 0.09, z: hz, s: 0.24 };
    beastGear(out, J, team, { y: 0.15 * k + 0.17 * k, z: 0, w: 0.24 * k, l: 0.3 * k, flat: true });
  } else {
    const B = BEAST.chicken;
    for (const sx of [-1, 1]) {
      out.push(P('taper', C(T(sx * 0.07, 0.13, 0.0), S(0.02, 0.22, 0.02)), B.leg, leather));
      out.push(P('sphere', C(T(sx * 0.07, 0.27, -0.01), S(0.05, 0.07, 0.05)), B.body, matte));
      for (const a of [-0.5, 0, 0.5]) out.push(P('cone', C(T(sx * 0.07 + Math.sin(a) * 0.04, 0.015, 0.04 + Math.cos(a) * 0.02), RY(a), RX(Math.PI / 2), S(0.012, 0.09, 0.01)), B.leg, leather));
      out.push(P('cone', C(T(sx * 0.07, 0.015, -0.04), RX(-Math.PI / 2), S(0.01, 0.06, 0.01)), B.leg, leather));
    }
    out.push(P('sphere', C(T(0, 0.42, -0.02), S(0.16, 0.16, 0.22)), B.body, matte));       // body
    out.push(P('sphere', C(T(0, 0.45, 0.12), S(0.12, 0.14, 0.1)), B.body, matte));         // breast
    for (const sx of [-1, 1]) for (let l = 0; l < 3; l++) {
      out.push(P('sphere', C(T(sx * (0.15 + l * 0.005), 0.45 - l * 0.03, -0.02 - l * 0.05), RX(0.35), S(0.035, 0.1 - l * 0.015, 0.16 - l * 0.02)), l % 2 ? B.body : B.wing, matte));
    }
    for (let i = -2; i <= 2; i++) {                                                           // sickle tail
      out.push(P('sphere', C(T(i * 0.035, 0.6, -0.24), RZ(i * 0.18), RX(-0.7), S(0.025, 0.2, 0.06)), Math.abs(i) % 2 ? B.tail2 : B.tail, { gloss: 0.5 }));
    }
    out.push(P('taper', C(T(0, 0.6, 0.12), RX(0.25), S(0.06, 0.2, 0.06)), B.hackle, matte));  // neck hackles
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; out.push(P('sphere', C(T(Math.cos(a) * 0.06, 0.55, 0.12 + Math.sin(a) * 0.05), RX(0.3), S(0.025, 0.08, 0.02)), B.hackle, matte)); }
    const hy = 0.73, hz = 0.16;
    out.push(P('sphere', C(T(0, hy, hz), S(0.06, 0.065, 0.07)), B.hackle, matte));
    out.push(P('cone', C(T(0, hy - 0.01, hz + 0.08), RX(Math.PI / 2 + 0.2), S(0.02, 0.06, 0.016)), B.beak, leather));
    for (let i = 0; i < 5; i++) out.push(P('sphere', C(T(0, hy + 0.065 + (i % 2) * 0.012, hz + 0.05 - i * 0.025), S(0.012, 0.03, 0.016)), B.comb, matte));
    out.push(P('sphere', C(T(0, hy - 0.06, hz + 0.055), S(0.012, 0.03, 0.014)), B.comb, matte));
    for (const sx of [-1, 1]) out.push(P('sphere', C(T(sx * 0.05, hy + 0.012, hz + 0.03), S(0.01, 0.012, 0.01)), '#e0a020', { gloss: 0.9, noInk: true }));
    head = { y: hy + 0.03, z: hz, s: 0.2 };
    beastGear(out, J, team, { y: 0.56, z: -0.04, w: 0.16, l: 0.2 });
  }
  // headgear sized to the animal's head; weapon strapped along the left flank
  const hg = []; headgear(hg, job, 0, 0.31, team);
  placeParts(out, hg, C(T(0, head.y, head.z), S(head.s, head.s, head.s)));
  const wp = []; weapon(wp, weaponType);
  if (weaponType === 'fist') {
    for (const sx of [-1, 1]) out.push(P('sphere', C(T(sx * 0.12, 0.08, 0.2), S(0.05, 0.04, 0.05)), '#8a3a26', metal));
  } else placeParts(out, wp, C(T(-0.2, race === 'armadillo' ? 0.32 : 0.36, -0.02), RX(-1.35), RZ(0.15), S(0.6, 0.6, 0.6), T(-0.3, -0.5, -0.1)));
  return out;
}

/** Barding by armour class on an animal's back: saddle plate, leather, blanket or mantle. */
function beastGear(out, J, team, g) {
  const a = J.armor;
  if (g.flat) { // the armadillo's shell is its armour: a team girth strap, plus plates or a mantle by class
    out.push(P('ring', C(T(0, g.y - 0.2, g.z), S(g.w * 1.02, 0.5, g.l * 0.35)), team, cloth));
    if (a === 'heavy') out.push(P('hemi', C(T(0, g.y - 0.02, g.z), S(g.w * 0.45, 0.05, g.l * 0.35)), '#aab2bb', metal));
    if (a === 'robe') out.push(P('hemi', C(T(0, g.y - 0.04, g.z + g.l * 0.6), S(g.w * 0.9, 0.08, g.l * 0.4)), team, cloth));
    if (a === 'medium') out.push(P('box', C(T(g.w * 0.9, g.y - 0.18, g.z), S(0.04, 0.07, 0.08)), '#5a4128', leather));
    return;
  }
  if (a === 'heavy') {
    out.push(P('hemi', C(T(0, g.y - 0.04, g.z), S(g.w * 1.05, 0.08, g.l)), '#aab2bb', metal));
    out.push(P('box', C(T(0, g.y - 0.12, g.z), S(g.w * 2.15, 0.12, g.l * 0.9)), team, cloth));
    out.push(P('ring', C(T(0, g.y - 0.18, g.z), S(g.w * 1.02, 0.35, g.l * 0.9)), '#5a4128', leather));
  } else if (a === 'medium') {
    out.push(P('hemi', C(T(0, g.y - 0.03, g.z), S(g.w * 0.8, 0.05, g.l * 0.75)), '#7a5a3a', leather));
    out.push(P('box', C(T(0, g.y - 0.1, g.z + g.l * 0.6), S(g.w * 1.8, 0.05, 0.035)), team, cloth));
    out.push(P('box', C(T(g.w * 0.75, g.y - 0.12, g.z - 0.05), S(0.04, 0.07, 0.07)), '#5a4128', leather));
  } else if (a === 'light') {
    out.push(P('box', C(T(0, g.y - 0.07, g.z), S(g.w * 2.05, 0.1, g.l * 0.8)), team, cloth));
    out.push(P('box', C(T(0, g.y - 0.02, g.z), S(g.w * 0.6, 0.02, g.l * 0.9)), '#2a2430', cloth));
  } else {
    out.push(P('hemi', C(T(0, g.y - 0.08, g.z), S(g.w * 1.08, 0.1, g.l * 1.05)), team, cloth));
    out.push(P('ring', C(T(0, g.y - 0.08, g.z), S(g.w * 1.08, 0.3, g.l * 1.05)), '#e2cf94', leather));
  }
}
