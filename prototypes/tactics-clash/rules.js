// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-10
// The battle rules. Pure, no clock. The only chance in combat is the critical hit, rolled from a
// seeded generator stored in the battle state, so every machine that applies the same intents to
// the same start state (and seed) still gets the same result, which is what online play sends.
'use strict';

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 0 N, 1 E, 2 S, 3 W

/** Snapshot of CONFIG values as plain numbers (sent by the host so all machines agree). */
function cfgValues() {
  const out = {};
  for (const k in CONFIG) out[k] = typeof CONFIG[k] === 'object' ? CONFIG[k].value : CONFIG[k];
  return out;
}

/** Grade letter → base value for a stat. */
function gradeBase(cfg, stat, letter) {
  if (stat === 'hp') return cfg['hp_' + letter];
  if (stat === 'spd') return cfg['spd_' + letter];
  return cfg['st_' + letter];
}

/** Is this race allowed this job? */
function jobAllowed(race, job) { return !!JOBS[job] && (!JOBS[job].race || JOBS[job].race === race); }

/** Resolve a roster entry into final stats, move, jump, bonuses and its three items. */
function computeUnit(cfg, entry) {
  const job = JOBS[entry.job], race = RACES[entry.race], eq = entry.eq || starterGear(entry.job);
  const gear = SLOTS.map(s => eq[s] && canEquip(entry.job, s, eq[s]) ? ITEMS[eq[s]] : null).filter(Boolean);
  if (!gear.length || gear[0].slot !== 'weapon') gear.unshift(ITEMS[starterItem(entry.job, 'weapon')]);
  const stats = {};
  STAT_KEYS.forEach((k, i) => {
    let v = gradeBase(cfg, k, job.g[i]) + (race.mods[k] || 0);
    for (const it of gear) v += it.mods[k] || 0;
    stats[k] = Math.max(1, v);
  });
  const bonuses = gear.map(g => g.bonus).filter(Boolean);
  const wt = WEAPON_TYPES[gear[0].type];
  const crit = (wt.crit * (cfg.crit_scale ?? 1)) + bonuses.filter(b => b === 'keen').length * (cfg.keen_bonus ?? 0.1);
  return {
    stats, bonuses, gear, crit,
    move: job.move + bonuses.filter(b => b === 'move1').length,
    jump: job.jump + bonuses.filter(b => b === 'jump1').length,
    range: [wt.range[0], wt.range[1] + bonuses.filter(b => b === 'range1').length],
  };
}

/** Build the battle state from the map, each seat's roster and its picks with placements. */
function createBattle(cfg, mapId, seats, seed) {
  const m = MAPS[mapId];
  const tiles = m.rows.map(r => r.trim().split(/\s+/).map(c => ({ t: c[0], h: Number(c.slice(1)) })));
  const st = { cfg, mapId, w: tiles[0].length, h: tiles.length, tiles, units: [], seats: seats.length,
    active: -1, moved: false, acted: false, from: null, over: false, winner: null, log: [], turnNo: 0, events: [],
    rs: (seed >>> 0) || 1 };
  let id = 0;
  seats.forEach((s, team) => {
    for (const p of s.deploy) {
      const entry = s.roster[p.idx];
      const c = computeUnit(cfg, entry);
      const u = { id: id++, team, idx: p.idx, name: entry.name, race: entry.race, job: entry.job, entry,
        stats: c.stats, maxhp: c.stats.hp, hp: c.stats.hp, move: c.move, jump: c.jump, range: c.range,
        bonuses: c.bonuses, gear: c.gear.map(g => g.name), weaponType: c.gear[0].type, crit: c.crit,
        x: p.x, y: p.y, facing: p.facing, ct: 0, haste: 0, slow: 0, guarded: 0, cd: 0, alive: true,
        dealt: 0, kos: 0 };
      if (has(u, 'quickstart')) u.ct += cfg.quickstart_ct;
      if (has(u, 'swift')) u.haste = cfg.status_turns;
      st.units.push(u);
    }
  });
  nextTurn(st);
  return st;
}

function has(u, b) { return u.bonuses.includes(b); }
/** The battle's seeded generator (mulberry32 on st.rs): 0..1. Only critical hits use it. */
function roll(st) {
  let t = (st.rs = (st.rs + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/** Critical chance of an action against a target: physical hits only. */
function critChance(u, a, magic) { return magic ? 0 : Math.min(0.95, (u.crit || 0) + (a.critBonus || 0)); }
function tileAt(st, x, y) { return x >= 0 && y >= 0 && x < st.w && y < st.h ? st.tiles[y][x] : null; }
function unitAt(st, x, y) { return st.units.find(u => u.alive && u.x === x && u.y === y) || null; }
function dist(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }
function blocked(t) { return !t || IMPASSABLE.includes(t.t); }
function heavy(u) { return JOBS[u.job].armor === 'heavy'; }
function activeUnit(st) { return st.units[st.active] || null; }
function aliveTeams(st) { return [...new Set(st.units.filter(u => u.alive).map(u => u.team))]; }

/** CT gained per tick by a unit with its statuses. */
function ctGain(st, u) {
  let g = u.stats.spd;
  if (u.haste > 0) g *= st.cfg.haste_mult;
  if (u.slow > 0) g *= st.cfg.slow_mult;
  return g;
}

/** Pick who acts next: highest CT at or over the threshold, ties by SPD then id. */
function pickReady(units, full) {
  let best = null;
  for (const u of units) {
    if (!u.alive || u.ct < full) continue;
    if (!best || u.ct > best.ct || (u.ct === best.ct && (u.stats.spd > best.stats.spd || (u.stats.spd === best.stats.spd && u.id < best.id)))) best = u;
  }
  return best;
}

/** Advance CT until a unit is ready, then start its turn. */
function nextTurn(st) {
  checkWin(st);
  if (st.over) { st.active = -1; return; }
  let ready = pickReady(st.units, st.cfg.ct_full), guard = 0;
  while (!ready && guard++ < 10000) {
    for (const u of st.units) if (u.alive) u.ct += ctGain(st, u);
    ready = pickReady(st.units, st.cfg.ct_full);
  }
  st.active = ready.id; st.moved = false; st.acted = false; st.from = null; st.turnNo++;
  if (ready.cd > 0) ready.cd--;
  if (has(ready, 'regen') && ready.hp < ready.maxhp) {
    const h = Math.min(ready.maxhp - ready.hp, Math.max(1, Math.round(ready.maxhp * st.cfg.regen_frac)));
    ready.hp += h; st.events.push({ k: 'heal', id: ready.id, v: h, why: 'Regen' });
  }
  const under = tileAt(st, ready.x, ready.y).t;
  if (under === 'm' && ready.hp < ready.maxhp && st.cfg.moss_heal > 0) {
    const h = Math.min(ready.maxhp - ready.hp, Math.max(1, Math.round(ready.maxhp * st.cfg.moss_heal)));
    ready.hp += h; st.events.push({ k: 'heal', id: ready.id, v: h, why: 'Moss' });
  }
  if (under === 'v' && st.cfg.lava_dmg > 0) {
    log(st, `${ready.name} is burned by the lava.`);
    damage(st, ready, Math.max(1, Math.round(ready.maxhp * st.cfg.lava_dmg)), null);
    if (!ready.alive) { st.active = -1; nextTurn(st); return; }
  }
  st.events.push({ k: 'turn', id: ready.id });
}

/** Forecast the next n actors with current statuses (a guide; statuses may change). */
function forecast(st, n) {
  const sim = st.units.map(u => ({ id: u.id, alive: u.alive, ct: u.ct, stats: u.stats, haste: u.haste, slow: u.slow }));
  const out = [];
  const a = sim.find(s => s.id === st.active);
  if (a) { out.push(a.id); a.ct -= st.cfg.ct_cost_both; }
  let guard = 0;
  while (out.length < n && guard++ < 20000) {
    const r = pickReady(sim, st.cfg.ct_full);
    if (r) { out.push(r.id); r.ct -= st.cfg.ct_cost_both; continue; }
    for (const s of sim) if (s.alive) s.ct += ctGain(st, s);
  }
  return out;
}

/** Tiles a unit can move to: BFS over move points, height ≤ jump, enemies block, allies pass. */
function reachable(st, u) {
  const out = new Map(), key = (x, y) => x + ',' + y;
  const q = [[u.x, u.y, 0]]; out.set(key(u.x, u.y), { x: u.x, y: u.y, d: 0, prev: null });
  while (q.length) { // cheapest-first: bog tiles cost more than one move point
    q.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
    const [x, y, d] = q.shift();
    if (d > out.get(key(x, y)).d) continue;
    const here = tileAt(st, x, y);
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy, t = tileAt(st, nx, ny);
      if (blocked(t)) continue;
      if (Math.abs(t.h - here.h) > u.jump) continue;
      const o = unitAt(st, nx, ny);
      if (o && o.team !== u.team) continue;
      const nd = d + (t.t === 'b' ? st.cfg.bog_cost : 1);
      if (nd > u.move) continue;
      const prev = out.get(key(nx, ny));
      if (prev && prev.d <= nd) continue;
      out.set(key(nx, ny), { x: nx, y: ny, d: nd, prev: key(x, y) });
      q.push([nx, ny, nd]);
    }
  }
  const res = [];
  for (const v of out.values()) if (!(v.x === u.x && v.y === u.y) && !unitAt(st, v.x, v.y)) res.push(v);
  return { tiles: res, graph: out };
}

/** Path (list of [x,y]) from the unit to a reachable tile. */
function pathTo(st, u, x, y) {
  const { graph } = reachable(st, u);
  let k = x + ',' + y; const path = [];
  while (k) { const n = graph.get(k); if (!n) return null; path.unshift([n.x, n.y]); k = n.prev; }
  return path;
}

/** Which side of the target the attacker stands on: 'front' | 'side' | 'back'. */
function facingSide(target, ax, ay) {
  const dx = ax - target.x, dy = ay - target.y;
  let dir;
  if (Math.abs(dx) >= Math.abs(dy)) dir = dx > 0 ? 1 : 3; else dir = dy > 0 ? 2 : 0;
  if (dx === 0 && dy === 0) return 'front';
  const diff = (dir - target.facing + 4) % 4;
  return diff === 0 ? 'front' : diff === 2 ? 'back' : 'side';
}

/** Ability (or basic attack) definition for a unit. */
function actionDef(u, actId) {
  if (actId === 'attack') {
    const magic = u.weaponType === 'rod' || u.weaponType === 'staff';
    return { name: 'Attack', kind: 'phys', power: magic ? 0.8 : 1, range: u.range, shape: 'single', target: 'enemy', basic: true, cd: 0 };
  }
  return ABILITIES[JOBS[u.job].ability];
}

/** Tiles an action can be aimed at from where the unit stands. */
function targetTiles(st, u, actId) {
  const a = actionDef(u, actId), out = [];
  for (let y = 0; y < st.h; y++) for (let x = 0; x < st.w; x++) {
    const d = dist(u.x, u.y, x, y);
    if (d < a.range[0] || d > a.range[1]) continue;
    if (a.shape === 'single') {
      const t = unitAt(st, x, y);
      if (!t) continue;
      if (a.target === 'enemy' && t.team === u.team) continue;
      if (a.target === 'ally' && t.team !== u.team) continue;
      if (a.behind && !behindTile(st, t, u)) continue;
    }
    out.push([x, y]);
  }
  return out;
}

/** The free tile behind a target, for Shadowstep. */
function behindTile(st, t, u) {
  const [dx, dy] = DIRS[t.facing];
  const bx = t.x - dx, by = t.y - dy, tile = tileAt(st, bx, by);
  if (blocked(tile)) return null;
  const o = unitAt(st, bx, by);
  if (o && o !== u) return null;
  return [bx, by];
}

/** Tiles an aimed action covers. */
function areaTiles(st, u, actId, tx, ty) {
  const a = actionDef(u, actId);
  if (a.shape === 'single') return [[tx, ty]];
  if (a.shape === 'diamond') {
    const cx = a.range[1] === 0 ? u.x : tx, cy = a.range[1] === 0 ? u.y : ty, out = [];
    for (let y = cy - a.r; y <= cy + a.r; y++) for (let x = cx - a.r; x <= cx + a.r; x++)
      if (tileAt(st, x, y) && dist(cx, cy, x, y) <= a.r) out.push([x, y]);
    return out;
  }
  if (a.shape === 'line') {
    const dx = Math.sign(tx - u.x), dy = Math.sign(ty - u.y), out = [];
    for (let i = 1; i <= a.len; i++) { const x = u.x + dx * i, y = u.y + dy * i; if (tileAt(st, x, y)) out.push([x, y]); }
    return out;
  }
  return [];
}

/** Height multiplier for a hit from attacker height ah onto target height th. */
function heightMul(cfg, att, ah, th, ignoreLow) {
  const step = cfg.height_step * (has(att, 'highground') ? 2 : 1);
  const cap = cfg.height_cap * (has(att, 'highground') ? 2 : 1);
  let m = (ah - th) * step;
  if (ignoreLow && m < 0) m = 0;
  return 1 + Math.max(-cap, Math.min(cap, m));
}

/** Damage of one hit: stats, power, facing, height, guard. Returns detail for the preview. */
function hitDamage(st, att, tgt, a, fromX, fromY, forceSide) {
  const cfg = st.cfg, magic = a.kind === 'mag' || (a.basic && a.power < 1);
  const atkS = magic ? att.stats.matk : att.stats.atk;
  let defS = magic ? tgt.stats.mdef : tgt.stats.def;
  let pierce = (has(att, 'pierce') ? cfg.pierce_frac : 0) + (a.pierce || 0);
  defS *= 1 - Math.min(1, pierce);
  let raw = atkS * cfg.atk_mult - defS * cfg.def_mult;
  raw = Math.max(raw, atkS * cfg.min_dmg_frac);
  let mult = a.power;
  if (!a.basic && has(att, 'focus')) mult *= cfg.focus_mult;
  const side = forceSide || facingSide(tgt, fromX, fromY);
  let fm = 1;
  if (!magic) {
    if (side === 'side') fm = cfg.side_mult + (has(att, 'backstab') ? 0.1 : 0);
    if (side === 'back') fm = cfg.back_mult + (has(att, 'backstab') ? cfg.backstab_bonus : 0);
    if (side === 'front' && has(tgt, 'guard')) fm *= cfg.guard_front_mult;
  }
  const hm = heightMul(cfg, att, tileAt(st, fromX, fromY).h, tileAt(st, tgt.x, tgt.y).h, a.ignoreLow);
  let gm = tgt.guarded > 0 ? cfg.guard_mult : 1;
  let im = 1;
  if (a.iceBonus) { const tt = tileAt(st, tgt.x, tgt.y).t; if (tt === 'l' || tt === 'i') im = cfg.ice_damage_bonus; }
  const dmg = Math.max(1, Math.round(raw * mult * fm * hm * gm * im));
  return { dmg, side: magic ? 'magic' : side, hm, fm, im, crit: critChance(att, a, magic) };
}

/** Heal amount for an ability from a caster. */
function healAmount(st, c, a) {
  let h = c.stats.matk * a.power + st.cfg.heal_flat;
  if (has(c, 'mend')) h *= st.cfg.mend_mult;
  if (has(c, 'focus')) h *= st.cfg.focus_mult;
  return Math.round(h);
}

/**
 * Work out what an action would do, without changing anything. Returns a list of effects per
 * unit: { id, dmg, heal, side, ko, status, push } and the attacker's new tile (Shadowstep).
 */
function previewAction(st, u, actId, tx, ty) {
  const a = actionDef(u, actId);
  const valid = targetTiles(st, u, actId).some(([x, y]) => x === tx && y === ty);
  if (!valid) return null;
  let fromX = u.x, fromY = u.y, forceSide = null;
  if (a.behind) { const t = unitAt(st, tx, ty); const b = behindTile(st, t, u); fromX = b[0]; fromY = b[1]; forceSide = 'back'; }
  const area = areaTiles(st, u, actId, tx, ty), eff = [];
  for (const [x, y] of area) {
    const t = unitAt(st, x, y);
    if (!t) continue;
    const ally = t.team === u.team;
    if (a.kind === 'phys' || a.kind === 'mag') {
      if (ally) continue;
      const d = hitDamage(st, u, t, a, fromX, fromY, forceSide);
      const e = { id: t.id, dmg: d.dmg, side: d.side, hm: d.hm, ko: d.dmg >= t.hp, crit: d.crit,
        critDmg: Math.max(1, Math.round(d.dmg * st.cfg.crit_mult)) };
      if (a.knock && !has(t, 'iron')) e.push = a.knock;
      if (a.slow && !has(t, 'steady')) e.status = 'Slow';
      if (a.hamstring && !has(t, 'steady')) e.status = 'Hamstring';
      eff.push(e);
    } else if (a.kind === 'heal') {
      if (!ally) continue;
      eff.push({ id: t.id, heal: Math.min(t.maxhp - t.hp, healAmount(st, u, a)), status: a.guard ? 'Guard' : a.haste ? 'Haste' : null });
    } else if (a.kind === 'buff') {
      if (a.chrono) eff.push({ id: t.id, status: ally ? 'Haste' : (has(t, 'steady') ? 'immune' : 'Slow') });
      else if (ally) eff.push({ id: t.id, status: a.guard ? 'Guard' : 'Haste' });
    } else if (a.kind === 'debuff') {
      if (!ally) eff.push({ id: t.id, status: has(t, 'steady') ? 'immune' : a.status });
    }
  }
  return { effects: eff, area, fromX, fromY, name: a.name };
}

function log(st, s) { st.log.push(s); if (st.log.length > 60) st.log.shift(); }

/** Apply damage to a unit; handles KO. */
function damage(st, t, v, src) {
  t.hp = Math.max(0, t.hp - v);
  st.events.push({ k: 'dmg', id: t.id, v });
  if (src) src.dealt += v;
  if (t.hp <= 0 && t.alive) {
    t.alive = false; if (src && src.team !== t.team) src.kos++;
    st.events.push({ k: 'ko', id: t.id }); log(st, `${t.name} is knocked out!`);
  }
}

/** Thin ice cracks under a heavy unit that stops on it. */
function settleOn(st, u) {
  const t = tileAt(st, u.x, u.y);
  if (t.t === 'q' && !has(u, 'steady') && st.cfg.quicksand_slow > 0) {
    u.slow = Math.max(u.slow, st.cfg.quicksand_slow);
    st.events.push({ k: 'status', id: u.id, s: 'Slow' }); log(st, `${u.name} sinks into quicksand.`);
  }
  if (t.t === 'i' && heavy(u) && !has(u, 'icewalk')) {
    t.t = 'l';
    st.events.push({ k: 'crack', x: u.x, y: u.y });
    log(st, `Thin ice cracks under ${u.name}!`);
    damage(st, u, Math.max(1, Math.round(u.maxhp * st.cfg.thin_ice_dmg)), null);
    if (!has(u, 'steady') && st.cfg.thin_ice_slow > 0) u.slow = Math.max(u.slow, st.cfg.thin_ice_slow);
  }
}

/** Push a unit n tiles away from (fx,fy); doubled on frozen lake. Bumps and falls hurt. */
function push(st, t, fx, fy, n) {
  const dx = t.x - fx, dy = t.y - fy;
  const dir = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
  if (tileAt(st, t.x, t.y).t === 'l' && !has(t, 'icewalk')) n *= 2;
  for (let i = 0; i < n && t.alive; i++) {
    const nx = t.x + dir[0], ny = t.y + dir[1], nt = tileAt(st, nx, ny), ct = tileAt(st, t.x, t.y);
    const blocker = nt && unitAt(st, nx, ny);
    if (blocked(nt) || nt.h - ct.h > 1 || blocker) {
      const v = Math.max(1, Math.round(t.maxhp * st.cfg.bump_dmg));
      log(st, `${t.name} slams into ${!nt ? 'the edge' : blocker ? blocker.name : 'an obstacle'}.`);
      damage(st, t, v, null);
      if (blocker) damage(st, blocker, v, null);
      break;
    }
    const fall = ct.h - nt.h;
    t.x = nx; t.y = ny; st.events.push({ k: 'push', id: t.id, x: nx, y: ny });
    if (fall > 1) damage(st, t, Math.max(1, Math.round(t.maxhp * st.cfg.fall_dmg * fall)), null);
  }
  if (t.alive) settleOn(st, t);
}

/** Face from one tile toward another. */
function faceToward(x, y, tx, ty, cur) {
  const dx = tx - x, dy = ty - y;
  if (dx === 0 && dy === 0) return cur;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 1 : 3;
  return dy > 0 ? 2 : 0;
}

/** Carry out an action. Assumes previewAction found it valid. */
function doAction(st, u, actId, tx, ty) {
  const a = actionDef(u, actId), pv = previewAction(st, u, actId, tx, ty);
  if (a.behind) { u.x = pv.fromX; u.y = pv.fromY; st.events.push({ k: 'blink', id: u.id, x: u.x, y: u.y }); }
  u.facing = faceToward(u.x, u.y, tx, ty, u.facing);
  st.events.push({ k: 'act', id: u.id, act: actId, x: tx, y: ty, area: pv.area });
  log(st, `${u.name}: ${pv.name}`);
  for (const e of pv.effects) {
    const t = st.units[e.id];
    if (!t.alive) continue;
    if (e.dmg != null) {
      if (e.crit > 0 && roll(st) < e.crit) { // the one roll in combat: a critical hit
        e.dmg = e.critDmg; st.events.push({ k: 'crit', id: t.id }); log(st, `Critical hit on ${t.name}!`);
      }
      damage(st, t, e.dmg, u);
      if (a.basic && has(u, 'lifesteal') && u.alive) {
        const h = Math.min(u.maxhp - u.hp, Math.round(e.dmg * st.cfg.lifesteal_frac));
        if (h > 0) { u.hp += h; st.events.push({ k: 'heal', id: u.id, v: h, why: 'Lifesteal' }); }
      }
      const melee = !(a.kind === 'mag') && dist(u.x, u.y, t.x, t.y) === 1;
      if (melee && has(t, 'thorns') && u.alive) damage(st, u, Math.max(1, Math.round(e.dmg * st.cfg.thorns_frac)), t);
      if (!t.alive) continue;
      if (e.status === 'Slow') t.slow = st.cfg.status_turns;
      if (e.status === 'Hamstring') { t.ct = Math.max(0, t.ct - st.cfg.hamstring_ct); st.events.push({ k: 'status', id: t.id, s: 'Hamstring' }); }
      if (e.push) push(st, t, u.x, u.y, e.push);
      if (a.basic && melee && has(t, 'counter') && u.alive && t.alive && dist(u.x, u.y, t.x, t.y) === 1) {
        const c = hitDamage(st, t, u, { kind: 'phys', power: st.cfg.counter_mult, basic: true }, t.x, t.y);
        log(st, `${t.name} counters!`); damage(st, u, c.dmg, t);
      }
    } else if (e.heal != null) {
      if (e.heal > 0) { t.hp += e.heal; st.events.push({ k: 'heal', id: t.id, v: e.heal }); }
      if (e.status === 'Guard') t.guarded = 2;
      if (e.status === 'Haste') { t.haste = st.cfg.status_turns; st.events.push({ k: 'status', id: t.id, s: 'Haste' }); }
    } else if (e.status === 'Guard') { t.guarded = a.guard || 2; st.events.push({ k: 'status', id: t.id, s: 'Guard' }); }
    else if (e.status === 'Haste') { t.haste = st.cfg.status_turns; st.events.push({ k: 'status', id: t.id, s: 'Haste' }); }
    else if (e.status === 'Slow') { t.slow = st.cfg.status_turns; st.events.push({ k: 'status', id: t.id, s: 'Slow' }); }
  }
  if (a.selfDmg && u.alive) damage(st, u, Math.max(1, Math.round(u.maxhp * a.selfDmg)), null);
  if (!a.basic) u.cd = Math.max(0, (a.cd || 0) - (has(u, 'cooldown') ? 1 : 0)) + 1; // +1: counts down at own turn start
  if (u.alive && a.behind) settleOn(st, u);
}

/**
 * Apply one intent. Returns { ok, why }. Intents:
 *  { t:'move', team, x, y } · { t:'undo', team } · { t:'act', team, a:'attack'|'ability', x, y }
 *  { t:'end', team, facing } · { t:'surrender', team }
 */
function applyIntent(st, it) {
  if (st.over) return { ok: false, why: 'over' };
  if (it.t === 'surrender') {
    for (const u of st.units) if (u.team === it.team && u.alive) { u.alive = false; st.events.push({ k: 'ko', id: u.id }); }
    log(st, `${TEAM_NAMES[it.team]} surrenders.`);
    const a = activeUnit(st);
    if (!a || !a.alive) nextTurn(st); else checkWin(st);
    return { ok: true };
  }
  const u = activeUnit(st);
  if (!u || u.team !== it.team) return { ok: false, why: 'not your turn' };
  if (it.t === 'move') {
    if (st.moved) return { ok: false, why: 'already moved' };
    const path = pathTo(st, u, it.x, it.y);
    if (!path || unitAt(st, it.x, it.y)) return { ok: false, why: 'unreachable' };
    st.from = st.acted ? null : { x: u.x, y: u.y, facing: u.facing }; // no undo after acting
    const [px, py] = path.length > 1 ? path[path.length - 2] : [u.x, u.y];
    u.x = it.x; u.y = it.y; u.facing = faceToward(px, py, it.x, it.y, u.facing); st.moved = true;
    st.events.push({ k: 'move', id: u.id, path });
    const before = u.hp; settleOn(st, u);
    if (u.hp !== before) st.from = null; // cracked ice cannot be undone
    if (!u.alive) endTurn(st, u, u.facing);
    return { ok: true };
  }
  if (it.t === 'undo') {
    if (!st.moved || st.acted || !st.from) return { ok: false, why: 'cannot undo' };
    u.x = st.from.x; u.y = st.from.y; u.facing = st.from.facing; st.moved = false; st.from = null;
    st.events.push({ k: 'undo', id: u.id });
    return { ok: true };
  }
  if (it.t === 'act') {
    if (st.acted) return { ok: false, why: 'already acted' };
    const actId = it.a === 'ability' ? 'ability' : 'attack';
    if (actId === 'ability' && u.cd > 0) return { ok: false, why: 'cooling down' };
    if (!previewAction(st, u, actId, it.x, it.y)) return { ok: false, why: 'invalid target' };
    doAction(st, u, actId, it.x, it.y); st.acted = true; st.from = null;
    if (!u.alive) endTurn(st, u, u.facing);
    else checkWin(st);
    return { ok: true };
  }
  if (it.t === 'end') {
    endTurn(st, u, it.facing);
    return { ok: true };
  }
  return { ok: false, why: 'unknown' };
}

function endTurn(st, u, facing) {
  if (u.alive) {
    if (facing >= 0 && facing <= 3) u.facing = facing;
    u.ct -= st.moved && st.acted ? st.cfg.ct_cost_both : st.moved || st.acted ? st.cfg.ct_cost_one : st.cfg.ct_cost_none;
    if (u.haste > 0) u.haste--;
    if (u.slow > 0) u.slow--;
    if (u.guarded > 0) u.guarded--;
  }
  nextTurn(st);
}

function checkWin(st) {
  const teams = aliveTeams(st);
  if (teams.length <= 1 && !st.over) {
    st.over = true; st.winner = teams.length ? teams[0] : null;
    st.events.push({ k: 'over', winner: st.winner });
  }
}

if (typeof module !== 'undefined') module.exports = { cfgValues, computeUnit, createBattle, applyIntent, previewAction, reachable, targetTiles, forecast, jobAllowed };
