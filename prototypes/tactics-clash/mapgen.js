// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-17
// Random maps with biome rules. The layout changes every match, the character of the biome
// never does: mountains are steep and cold, deserts mostly flat, swamps cut by channels.
// Deterministic: the same biome, mode and seed give the same map on every machine (the host
// sends the seed). Maps are mirrored so no side starts ahead, and checked so every spawn can
// reach every other with Jump 1 (the slowest climbers); paths are carved if they cannot.
'use strict';

const BIOME_OF = { frostpeak: 'frost', ashveil: 'ash', mosswall: 'moss', sunscar: 'sand', saltmarsh: 'marsh' };
const BIOME_NAME = { frost: 'Frostpeak Heights', ash: 'Ashveil Caldera', moss: 'Mosswall Ruins', sand: 'Sunscar Dunes', marsh: 'Saltmarsh Delta' };
const GEN_SIZE = { duel: 11, ffa: 13, war: 13 };
const GROUND = { frost: 's', ash: 'a', moss: 'n', sand: 'd', marsh: 'e' };

/** Seeded generator (mulberry32). */
function genRng(seed) {
  let s = seed | 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Smooth value noise on an N x N grid with lattice spacing `cell` (0..1). */
function valueNoise(N, cell, rnd) {
  const G = Math.ceil(N / cell) + 2, lat = [];
  for (let i = 0; i < G * G; i++) lat.push(rnd());
  const out = [];
  for (let y = 0; y < N; y++) {
    const row = [];
    for (let x = 0; x < N; x++) {
      const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy);
      let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const v = (a, b) => lat[(iy + b) * G + ix + a];
      row.push((v(0, 0) * (1 - tx) + v(1, 0) * tx) * (1 - ty) + (v(0, 1) * (1 - tx) + v(1, 1) * tx) * ty);
    }
    out.push(row);
  }
  return out;
}

/** Spawn zones (12 tiles each) for a size and seat count, with facing toward the middle. */
function genZones(N, seats) {
  const TL = [], TR = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { TL.push([x, y]); TR.push([N - 1 - x, y]); }
  if (seats === 2) return [{ tiles: TL.map(([x, y]) => [N - 1 - x, N - 1 - y]), facing: 0 }, { tiles: TL, facing: 2 }];
  const c = (N - 1) / 2, B = [];
  for (let x = c - 3; x <= c + 3; x++) B.push([x, N - 1]);
  for (let x = c - 2; x <= c + 2; x++) B.push([x, N - 2]);
  return [{ tiles: TL, facing: 2 }, { tiles: TR, facing: 2 }, { tiles: B, facing: 0 }];
}

/**
 * Generate a map. choice: a MAP_CHOICES id; mode: duel | ffa | war; seed: integer.
 * Returns a MAPS-style entry: { name, size, biome, rows, spawns, seed }.
 */
function generateMap(choice, mode, seed) {
  const biome = BIOME_OF[choice] || 'frost', seats = MODES[mode].seats, N = GEN_SIZE[mode] || 13;
  for (let attempt = 0; attempt < 30; attempt++) {
    const rnd = genRng(seed * 31 + attempt * 7919 + N), map = buildBiome(biome, N, rnd);
    const zones = genZones(N, seats);
    const partner = seats === 2 ? (x, y) => [N - 1 - x, N - 1 - y] : (x, y) => [N - 1 - x, y];
    symmetrize(map, N, partner);
    const zoneH = biome === 'frost' ? 1 : 0;
    for (const z of zones) for (const [x, y] of z.tiles) map[y][x] = { t: GROUND[biome], h: zoneH };
    if (!connect(map, N, zones, partner, biome)) continue;
    const pass = map.flat().filter(t => !IMPASSABLE.includes(t.t)).length / (N * N);
    if (pass < 0.6) continue;
    return { name: `${BIOME_NAME[biome]} #${String(seed % 10000).padStart(4, '0')}`, size: `${N}x${N}`, biome, seed,
      rows: map.map(r => r.map(t => t.t + t.h).join(' ')), spawns: zones, generated: true };
  }
  return null; // caller falls back to the classic layout
}

/** Register a generated map in MAPS and return its id (same id on every machine). */
function registerGenerated(choice, mode, seed) {
  const id = `gen_${choice}_${mode}_${seed}`;
  if (!MAPS[id]) { const m = generateMap(choice, mode, seed); if (!m) return mapFor(choice, mode); MAPS[id] = m; }
  return id;
}

function symmetrize(map, N, partner) {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [px, py] = partner(x, y);
    if (py * N + px > y * N + x) map[py][px] = { ...map[y][x] };
  }
}

/** Biome rules: heights and tile types from noise, then features placed by rule. */
function buildBiome(biome, N, rnd) {
  const T = (t, h) => ({ t, h });
  const n1 = valueNoise(N, Math.max(3, N / 3), rnd), n2 = valueNoise(N, Math.max(2, N / 6), rnd), n3 = valueNoise(N, 2.5, rnd);
  const H = (x, y) => n1[y][x] * 0.68 + n2[y][x] * 0.32;
  const m = [];
  const inZone = (x, y) => (y < 4 && (x < 5 || x > N - 6)) || (y > N - 5 && (x < 5 || x > N - 6)) || (y > N - 4 && Math.abs(x - (N - 1) / 2) < 5);
  const walk = (x, y, steps, dir, fn) => { // meandering line used for rivers and channels
    for (let i = 0; i < steps; i++) {
      if (x < 0 || y < 0 || x >= N || y >= N) return; fn(x, y);
      const k = rnd(); if (k < 0.6) { x += dir[0]; y += dir[1]; } else if (k < 0.8) { x += dir[1]; y += dir[0]; } else { x -= dir[1]; y -= dir[0]; }
    }
  };
  const blob = (x, y, size, fn) => { const pts = [[x, y]]; for (let i = 0; i < size; i++) { const [px, py] = pts[Math.floor(rnd() * pts.length)], d = DIRS[Math.floor(rnd() * 4)]; const q = [px + d[0], py + d[1]]; if (q[0] >= 0 && q[1] >= 0 && q[0] < N && q[1] < N) pts.push(q); } pts.forEach(([a, b]) => fn(a, b)); };
  const any = () => [1 + Math.floor(rnd() * (N - 2)), 1 + Math.floor(rnd() * (N - 2))];

  if (biome === 'frost') { // mountains: steep, high, cold
    for (let y = 0; y < N; y++) { m.push([]); for (let x = 0; x < N; x++) {
      const v = H(x, y), h = Math.min(4, Math.floor(v * 5.2));
      m[y].push(v < 0.17 ? T('l', 0) : h >= 3 ? T('t', h) : h === 2 ? T('r', 2) : T('s', h));
    } }
    for (let k = 0; k < 2; k++) { const [px, py] = any(); blob(px, py, 4, (x, y) => { if (!inZone(x, y)) m[y][x] = T('t', Math.min(4, m[y][x].h + 2)); }); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (m[y][x].t === 's' && m[y][x].h === 0 && DIRS.some(([dx, dy]) => m[y + dy] && m[y + dy][x + dx] && m[y + dy][x + dx].t === 'l') && rnd() < 0.6) m[y][x] = T('i', 0);
  } else if (biome === 'sand') { // desert: mostly flat, low dunes, a few mesas
    for (let y = 0; y < N; y++) { m.push([]); for (let x = 0; x < N; x++) m[y].push(T('d', H(x, y) > 0.7 ? 1 : 0)); }
    for (let k = 0; k < 2; k++) { const [px, py] = any(), top = 2 + Math.floor(rnd() * 2); blob(px, py, 2 + Math.floor(rnd() * 3), (x, y) => { m[y][x] = T('u', top); }); }
    for (let k = 0; k < 3; k++) { const [px, py] = any(); blob(px, py, 2, (x, y) => { if (m[y][x].t === 'd' && m[y][x].h === 0) m[y][x] = T('q', 0); }); }
    for (let k = 0; k < 3; k++) { const [px, py] = any(); if (m[py][px].t === 'd') m[py][px] = T('x', 1); }
  } else if (biome === 'ash') { // volcano: ash slopes, basalt ledges, lava rivers
    for (let y = 0; y < N; y++) { m.push([]); for (let x = 0; x < N; x++) { const v = H(x, y); m[y].push(v > 0.8 ? T('k', 2) : v > 0.62 ? T('k', 1) : T('a', v > 0.5 ? 1 : 0)); } }
    const c = Math.floor(N / 2);
    if (rnd() < 0.6) { for (let y = c - 1; y <= c + 1; y++) for (let x = c - 1; x <= c + 1; x++) m[y][x] = T('v', 0); m[c][c] = T('k', 2); }
    const rivers = 1 + Math.floor(rnd() * 2);
    for (let k = 0; k < rivers; k++) { const sx = Math.floor(rnd() * N); walk(sx, 0, N + 4, [0, 1], (x, y) => { m[y][x] = T('v', 0); }); }
    for (let k = 0; k < 2; k++) { const [px, py] = any(); if (m[py][px].t === 'a') m[py][px] = T('x', 1); }
  } else if (biome === 'moss') { // forest ruins: tree clusters, wall lines, cobble platforms, moss
    for (let y = 0; y < N; y++) { m.push([]); for (let x = 0; x < N; x++) m[y].push(n3[y][x] > 0.68 ? T('f', 0) : T('n', H(x, y) > 0.72 ? 1 : 0)); }
    for (let k = 0; k < 3; k++) { let [px, py] = any(); const d = DIRS[Math.floor(rnd() * 4)], len = 2 + Math.floor(rnd() * 3); for (let i = 0; i < len; i++) { if (m[py] && m[py][px]) m[py][px] = T('w', 2); px += d[0]; py += d[1]; } }
    { const [px, py] = any(); for (let y = py; y < py + 2 && y < N; y++) for (let x = px; x < px + 2 && x < N; x++) m[y][x] = T('c', 1); if (m[py][px]) m[py][px] = T('c', 2); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (m[y][x].t === 'n' && rnd() < 0.08) m[y][x] = T('m', m[y][x].h);
  } else { // marsh: channels of deep water, bog along the banks, raised mud
    for (let y = 0; y < N; y++) { m.push([]); for (let x = 0; x < N; x++) { const v = H(x, y); m[y].push(v > 0.82 ? T('j', 2) : v > 0.68 ? T('j', 1) : T('e', 0)); } }
    const horizontal = rnd() < 0.5;
    for (let k = 0; k < 2; k++) {
      const s = 2 + Math.floor(rnd() * (N - 4));
      walk(horizontal ? 0 : s, horizontal ? s : 0, N + 6, horizontal ? [1, 0] : [0, 1], (x, y) => { m[y][x] = T('o', 0); });
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (m[y][x].t === 'e' && DIRS.some(([dx, dy]) => m[y + dy] && m[y + dy][x + dx] && m[y + dy][x + dx].t === 'o') && rnd() < 0.5) m[y][x] = T('b', 0);
  }
  return m;
}

/** Make sure every spawn zone reaches every other with Jump 1; carve ramps and fords if not. */
function connect(map, N, zones, partner, biome) {
  const open = { frost: 's', ash: 'a', moss: 'n', sand: 'd', marsh: 'b' };
  for (let pass = 0; pass < 6; pass++) {
    const reach = flood(map, N, zones[0].tiles[0]);
    const missing = zones.find(z => !reach.has(z.tiles[0][0] + ',' + z.tiles[0][1]));
    if (!missing) return true;
    // cheapest path allowing blocked tiles and big steps, then smooth it into a walkable ramp
    const path = carvePath(map, N, zones[0].tiles[0], missing.tiles[0]);
    if (!path) return false;
    for (let i = 0; i < path.length; i++) {
      const [x, y] = path[i], t = map[y][x];
      let h = t.h;
      if (i > 0) { const ph = map[path[i - 1][1]][path[i - 1][0]].h; if (h > ph + 1) h = ph + 1; if (h < ph - 1) h = ph - 1; }
      const tt = IMPASSABLE.includes(t.t) ? open[biome] : t.t;
      const nt = { t: tt === 'l' && h > 0 ? 's' : tt, h };
      map[y][x] = nt; const [px, py] = partner(x, y); map[py][px] = { ...nt };
    }
  }
  return false;
}
function flood(map, N, [sx, sy]) {
  const seen = new Set([sx + ',' + sy]), q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const t = map[ny][nx], k = nx + ',' + ny;
      if (seen.has(k) || IMPASSABLE.includes(t.t) || Math.abs(t.h - map[y][x].h) > 1) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return seen;
}
function carvePath(map, N, [sx, sy], [tx, ty]) {
  const cost = new Map([[sx + ',' + sy, 0]]), prev = new Map(), q = [[0, sx, sy]];
  while (q.length) {
    q.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
    const [c, x, y] = q.shift();
    if (x === tx && y === ty) break;
    if (c > cost.get(x + ',' + y)) continue;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const t = map[ny][nx], step = Math.abs(t.h - map[y][x].h);
      const nc = c + 1 + (IMPASSABLE.includes(t.t) ? 4 : 0) + (step > 1 ? step * 2 : 0);
      const k = nx + ',' + ny;
      if (!cost.has(k) || nc < cost.get(k)) { cost.set(k, nc); prev.set(k, [x, y]); q.push([nc, nx, ny]); }
    }
  }
  if (!prev.has(tx + ',' + ty)) return null;
  const path = []; let cur = [tx, ty];
  while (cur) { path.unshift(cur); cur = prev.get(cur[0] + ',' + cur[1]); }
  return path;
}
