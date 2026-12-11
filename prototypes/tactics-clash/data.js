// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-10
// Game content: races, jobs, items, abilities, maps. All original (no borrowed names or art).
'use strict';

/** Race: stat modifiers (HP ATK DEF MATK MDEF SPD) and the jobs it cannot take. */
const RACES = {
  bunny:     { name: 'Bunny',     identity: 'Fast caster', mods: { hp: -6, atk: 0, def: -4, matk: 3, mdef: 1, spd: 4 },
               locks: ['knight', 'paladin', 'berserker', 'monk'] },
  armadillo: { name: 'Armadillo', identity: 'Tank, shell resists magic', mods: { hp: 14, atk: 2, def: 4, matk: -6, mdef: 2, spd: -4 },
               locks: ['blackmage', 'summoner', 'timemage', 'oracle', 'illusionist'] },
  chicken:   { name: 'Chicken',   identity: 'Scrapper, flexible', mods: { hp: 0, atk: 2, def: -2, matk: -2, mdef: -1, spd: 2 },
               locks: [] },
};
const RACE_IDS = ['bunny', 'armadillo', 'chicken'];

/** Weapon types: basic attack range and which stat it hits with. */
const WEAPON_TYPES = {
  sword: { range: [1, 1] }, axe: { range: [1, 1] }, spear: { range: [1, 2] }, bow: { range: [2, 4] },
  dagger: { range: [1, 1] }, fist: { range: [1, 1] }, staff: { range: [1, 1] }, rod: { range: [1, 1] },
  fan: { range: [1, 2] },
};

/** Ability definitions. kind: phys | mag | heal | buff | debuff. shape: single | diamond | line. */
const ABILITIES = {
  shieldbash: { name: 'Shield Bash', kind: 'phys', power: 0.8, range: [1, 1], shape: 'single', target: 'enemy', knock: 1, cd: 2,
    desc: '0.8x hit and push the target 1 tile (2 on frozen lake).' },
  holyward: { name: 'Holy Ward', kind: 'heal', power: 1.5, range: [0, 3], shape: 'single', target: 'ally', guard: 2, cd: 2,
    desc: 'Heal an ally and Guard them (-25% damage) for 2 turns.' },
  rampage: { name: 'Rampage', kind: 'phys', power: 1.6, range: [1, 1], shape: 'single', target: 'enemy', selfDmg: 0.1, cd: 2,
    desc: '1.6x hit; costs 10% of own max HP.' },
  pressure: { name: 'Pressure Point', kind: 'phys', power: 1.0, range: [1, 1], shape: 'single', target: 'enemy', hamstring: true, cd: 2,
    desc: '1.0x hit and Hamstring: -30 CT, delaying their turn.' },
  skyfall: { name: 'Skyfall', kind: 'phys', power: 1.3, range: [2, 3], shape: 'single', target: 'enemy', ignoreLow: true, cd: 2,
    desc: '1.3x leap strike from 2-3 tiles; no penalty for attacking upward.' },
  pinning: { name: 'Pinning Shot', kind: 'phys', power: 0.9, range: [2, 5], shape: 'single', target: 'enemy', slow: true, cd: 2,
    desc: '0.9x shot from 2-5 tiles that inflicts Slow.' },
  shadowstep: { name: 'Shadowstep', kind: 'phys', power: 1.0, range: [1, 4], shape: 'single', target: 'enemy', behind: true, cd: 2,
    desc: 'Teleport to the tile behind the target and strike its back.' },
  frostspire: { name: 'Frost Spire', kind: 'mag', power: 0.9, range: [0, 3], shape: 'diamond', r: 1, target: 'enemy', iceBonus: true, cd: 2,
    desc: '0.9x magic in a cross; x1.3 on targets standing on ice or lake.' },
  waltz: { name: 'Quickstep Waltz', kind: 'buff', range: [0, 0], shape: 'diamond', r: 2, target: 'ally', haste: true, cd: 3,
    desc: 'Haste for every ally within 2 tiles (including self).' },
  mending: { name: 'Mending Light', kind: 'heal', power: 2.0, range: [0, 3], shape: 'diamond', r: 1, target: 'ally', cd: 2,
    desc: 'Heal allies in a cross.' },
  ember: { name: 'Ember Burst', kind: 'mag', power: 1.2, range: [1, 4], shape: 'diamond', r: 1, target: 'enemy', cd: 2,
    desc: '1.2x magic burst in a cross.' },
  wyrm: { name: 'Glacier Wyrm', kind: 'mag', power: 1.0, range: [1, 4], shape: 'diamond', r: 2, target: 'enemy', cd: 3,
    desc: 'Summon: 1.0x magic on every enemy within 2 tiles of the point.' },
  chrono: { name: 'Chrono Shift', kind: 'buff', range: [0, 4], shape: 'single', target: 'any', chrono: true, cd: 2,
    desc: 'Ally gains Haste; enemy gains Slow.' },
  fateread: { name: 'Fate Read', kind: 'mag', power: 0.6, range: [1, 4], shape: 'single', target: 'enemy', hamstring: true, cd: 2,
    desc: '0.6x magic and Hamstring: -30 CT.' },
  mirage: { name: 'Mirage Wave', kind: 'mag', power: 0.9, range: [1, 1], shape: 'line', len: 4, target: 'enemy', pierce: 0.25, cd: 2,
    desc: '0.9x magic along a 4-tile line; ignores 25% MDEF.' },
};

/** Jobs: grades in order HP ATK DEF MATK MDEF SPD, move, jump, weapons, armor class, role, ability. */
const JOBS = {
  knight:      { name: 'Iron Knight', role: 'Vanguard', g: 'ABSDCD', move: 3, jump: 1, weapons: ['sword', 'axe'], armor: 'heavy', ability: 'shieldbash' },
  paladin:     { name: 'Paladin', role: 'Vanguard', g: 'ACACBD', move: 3, jump: 1, weapons: ['sword', 'rod'], armor: 'heavy', ability: 'holyward' },
  berserker:   { name: 'Berserker', role: 'Vanguard', g: 'BSCDDC', move: 4, jump: 1, weapons: ['axe', 'sword'], armor: 'heavy', ability: 'rampage' },
  monk:        { name: 'Monk', role: 'Vanguard', g: 'ABBDCC', move: 4, jump: 2, weapons: ['fist', 'staff'], armor: 'medium', ability: 'pressure' },
  dragoon:     { name: 'Dragoon', role: 'Vanguard', g: 'BACDDC', move: 4, jump: 3, weapons: ['spear', 'sword'], armor: 'heavy', ability: 'skyfall' },
  archer:      { name: 'Archer', role: 'Skirmisher', g: 'CBDDDB', move: 4, jump: 2, weapons: ['bow', 'dagger'], armor: 'medium', ability: 'pinning' },
  phantom:     { name: 'Phantom', role: 'Skirmisher', g: 'DCDCCS', move: 5, jump: 2, weapons: ['dagger', 'sword'], armor: 'light', ability: 'shadowstep' },
  geomancer:   { name: 'Geomancer', role: 'Specialist', g: 'BBBBBC', move: 4, jump: 2, weapons: ['staff', 'sword'], armor: 'medium', ability: 'frostspire' },
  dancer:      { name: 'Dancer', role: 'Support', g: 'CCDCCB', move: 4, jump: 2, weapons: ['fan', 'rod'], armor: 'light', ability: 'waltz' },
  whitemage:   { name: 'White Mage', role: 'Support', g: 'CDCAAC', move: 3, jump: 1, weapons: ['rod', 'staff'], armor: 'robe', ability: 'mending' },
  blackmage:   { name: 'Black Mage', role: 'Mage', g: 'DDDSCC', move: 3, jump: 1, weapons: ['rod', 'staff'], armor: 'robe', ability: 'ember' },
  summoner:    { name: 'Summoner', role: 'Mage', g: 'DDDSCD', move: 3, jump: 1, weapons: ['rod', 'staff'], armor: 'robe', ability: 'wyrm' },
  timemage:    { name: 'Time Mage', role: 'Specialist', g: 'DCDABB', move: 3, jump: 1, weapons: ['rod', 'staff'], armor: 'robe', ability: 'chrono' },
  oracle:      { name: 'Oracle', role: 'Specialist', g: 'DCDABB', move: 3, jump: 1, weapons: ['rod', 'staff'], armor: 'robe', ability: 'fateread' },
  illusionist: { name: 'Illusionist', role: 'Mage', g: 'DCDABB', move: 3, jump: 1, weapons: ['rod', 'staff'], armor: 'robe', ability: 'mirage' },
};
const JOB_IDS = Object.keys(JOBS);

/** Bonus keywords an item can carry, with the line the builder shows. */
const BONUSES = {
  counter: 'Counter: strikes back at melee attackers (0.5x)',
  regen: 'Regen: heals 8% max HP each turn',
  move1: '+1 Move', jump1: '+1 Jump',
  backstab: 'Backstab: +25% damage from behind',
  quickstart: 'Quick Start: begins battle with +40 CT',
  lifesteal: 'Lifesteal: heals 25% of attack damage',
  thorns: 'Thorns: melee attackers take 15% back',
  iron: 'Anchored: cannot be pushed',
  icewalk: 'Ice Walker: thin ice holds, lake does not double pushes',
  range1: '+1 attack range',
  pierce: 'Pierce: ignores 30% of DEF / MDEF',
  guard: 'Bulwark: -20% damage from the front',
  focus: 'Focus: ability power x1.2',
  cooldown: 'Quick Cast: ability cooldown -1',
  swift: 'Swift: starts battle with Haste',
  steady: 'Steady: immune to Slow and Hamstring',
  mend: 'Mend: heals x1.3',
  highground: 'High Ground: height bonus doubled',
};

// Item rows: [name, weapon type (weapons only), stat mods, bonus or null]
function mkWeapon(name, type, mods, bonus) { return { name, type, mods, bonus: bonus || null }; }
function mkArmor(name, mods, bonus) { return { name, mods, bonus: bonus || null }; }

/** Three weapons per job. */
const WEAPONS = {
  knight: [mkWeapon('Broadsword', 'sword', { atk: 2 }), mkWeapon('War Axe', 'axe', { atk: 3, spd: -1 }), mkWeapon('Bulwark Blade', 'sword', { atk: 1, def: 1 }, 'counter')],
  paladin: [mkWeapon('Oath Sword', 'sword', { atk: 2 }), mkWeapon('Sun Rod', 'rod', { matk: 2 }, 'mend'), mkWeapon('Aegis Blade', 'sword', { def: 2 }, 'guard')],
  berserker: [mkWeapon('Cleaver', 'axe', { atk: 3 }), mkWeapon('Blood Axe', 'axe', { atk: 1 }, 'lifesteal'), mkWeapon('Twin Saber', 'sword', { atk: 1, spd: 1 })],
  monk: [mkWeapon('Iron Knuckles', 'fist', { atk: 2 }), mkWeapon('Prayer Staff', 'staff', { mdef: 2 }, 'regen'), mkWeapon('Tiger Claws', 'fist', { atk: 1 }, 'counter')],
  dragoon: [mkWeapon('Wyrm Lance', 'spear', { atk: 2 }), mkWeapon('Sky Pike', 'spear', { atk: 1 }, 'highground'), mkWeapon('Drake Sabre', 'sword', { atk: 1 }, 'pierce')],
  archer: [mkWeapon('Longbow', 'bow', { atk: 1 }, 'range1'), mkWeapon('Hunting Bow', 'bow', { atk: 2 }), mkWeapon('Skinning Knife', 'dagger', { atk: 1, spd: 1 }, 'move1')],
  phantom: [mkWeapon('Kris', 'dagger', { atk: 1 }, 'backstab'), mkWeapon('Night Edge', 'sword', { atk: 2 }), mkWeapon('Whisper Dagger', 'dagger', { spd: 1 }, 'lifesteal')],
  geomancer: [mkWeapon('Rune Staff', 'staff', { matk: 2 }), mkWeapon('Earth Blade', 'sword', { atk: 2 }), mkWeapon('Glacier Staff', 'staff', { matk: 1 }, 'icewalk')],
  dancer: [mkWeapon('Silk Fan', 'fan', { spd: 1 }), mkWeapon('Peacock Fan', 'fan', { atk: 2 }), mkWeapon('Charm Rod', 'rod', { matk: 2 }, 'mend')],
  whitemage: [mkWeapon('Healing Rod', 'rod', { matk: 1 }, 'mend'), mkWeapon('Cedar Staff', 'staff', { mdef: 2, hp: 6 }), mkWeapon('Dawn Staff', 'staff', { matk: 2 })],
  blackmage: [mkWeapon('Flame Rod', 'rod', { matk: 3 }), mkWeapon('Storm Staff', 'staff', { matk: 1 }, 'pierce'), mkWeapon('Cinder Rod', 'rod', { matk: 1 }, 'focus')],
  summoner: [mkWeapon('Totem Staff', 'staff', { matk: 2, hp: 6 }), mkWeapon('Beacon Rod', 'rod', { matk: 1 }, 'cooldown'), mkWeapon('Spirit Staff', 'staff', { matk: 3, spd: -1 })],
  timemage: [mkWeapon('Hourglass Rod', 'rod', { spd: 1 }), mkWeapon('Aeon Staff', 'staff', { matk: 2 }), mkWeapon('Tempo Rod', 'rod', { matk: 1 }, 'swift')],
  oracle: [mkWeapon('Seer Rod', 'rod', { matk: 2 }), mkWeapon('Omen Staff', 'staff', { mdef: 2 }, 'steady'), mkWeapon('Fate Rod', 'rod', { matk: 1 }, 'focus')],
  illusionist: [mkWeapon('Prism Rod', 'rod', { matk: 2 }), mkWeapon('Mirror Staff', 'staff', { matk: 1 }, 'pierce'), mkWeapon('Dream Rod', 'rod', { spd: 1 }, 'focus')],
};

/** Three clothes per armor class (armor is locked to the job). */
const CLOTHES = {
  heavy: [mkArmor('Iron Plate', { def: 3, spd: -1 }), mkArmor('Glacier Mail', { def: 2, mdef: 1 }, 'icewalk'), mkArmor('Spiked Harness', { def: 1, atk: 1 }, 'thorns')],
  medium: [mkArmor('Leather Jerkin', { def: 2, hp: 6 }), mkArmor('Ranger Coat', { def: 1 }, 'move1'), mkArmor('Moss Vest', { mdef: 2 }, 'regen')],
  light: [mkArmor('Silk Garb', { spd: 1, def: 1 }), mkArmor('Shadow Wrap', { def: 1 }, 'backstab'), mkArmor('Mirror Veil', { mdef: 3, hp: -4 })],
  robe: [mkArmor('Scholar Robe', { matk: 2, mdef: 1 }), mkArmor('Frostweave Robe', { mdef: 3, hp: 6 }), mkArmor('Chrono Robe', { spd: 1 }, 'quickstart')],
};

/** Three accessories per role. */
const ACCESSORIES = {
  Vanguard: [mkArmor('Anchor Boots', { hp: 4 }, 'iron'), mkArmor('Bull Torc', { atk: 2 }), mkArmor('Oath Ring', { mdef: 1 }, 'guard')],
  Skirmisher: [mkArmor('Hawk Feather', {}, 'range1'), mkArmor('Wind Anklet', { spd: 1 }, 'move1'), mkArmor('Viper Fang', { atk: 1 }, 'lifesteal')],
  Specialist: [mkArmor('Star Compass', {}, 'highground'), mkArmor('Steady Pin', { def: 1 }, 'steady'), mkArmor('Quartz Pendant', { matk: 1 }, 'focus')],
  Support: [mkArmor('Swift Ribbon', {}, 'swift'), mkArmor('Halo Brooch', { mdef: 1 }, 'mend'), mkArmor('Lucky Bell', { spd: 1 }, 'cooldown')],
  Mage: [mkArmor('Arcane Lens', {}, 'pierce'), mkArmor('Mana Crystal', { matk: 2 }), mkArmor('Hourglass Pin', { mdef: 1 }, 'cooldown')],
};

const STAT_KEYS = ['hp', 'atk', 'def', 'matk', 'mdef', 'spd'];
const STAT_LABEL = { hp: 'HP', atk: 'ATK', def: 'DEF', matk: 'MATK', mdef: 'MDEF', spd: 'SPD' };

/** Item lists for a job: { weapon:[3], clothes:[3], acc:[3] }. */
function itemsFor(jobId) {
  const j = JOBS[jobId];
  return { weapon: WEAPONS[jobId], clothes: CLOTHES[j.armor], acc: ACCESSORIES[j.role] };
}

/**
 * Maps. Tiles are "<type><height>": s snow, r stone ledge, t tower top, l frozen lake,
 * i thin ice. Spawns per seat count list the tiles each seat may deploy on, and the
 * facing a deployed unit starts with (0 N, 1 E, 2 S, 3 W; north is row 0).
 */
const MAPS = {
  frostpeak: {
    name: 'Frostpeak Fortress', size: '10x10', biome: 'frost',
    rows: [
      's0 s0 s0 s0 r1 r1 r2 t3 t3 t3',
      's0 s0 s0 s0 s0 r1 s0 r2 t3 t3',
      's0 s0 s0 i0 i0 s0 s0 s0 r2 r1',
      'r1 s0 s0 i0 l0 l0 s0 s0 s0 s0',
      'r2 r1 s0 l0 l0 l0 i0 s0 s0 r1',
      'r1 s0 s0 i0 l0 l0 l0 s0 r1 r2',
      's0 s0 s0 s0 l0 l0 i0 s0 s0 r1',
      'r1 r2 s0 s0 s0 i0 i0 s0 s0 s0',
      't3 t3 r2 s0 r1 s0 s0 s0 s0 s0',
      't3 t3 t3 r2 r1 r1 s0 s0 s0 s0',
    ],
    spawns: [
      { tiles: [[6, 9], [7, 9], [8, 9], [9, 9], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8], [7, 7], [8, 7], [9, 7]], facing: 0 },
      { tiles: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [0, 2], [1, 2], [2, 2]], facing: 2 },
    ],
  },
  frostcross: {
    name: 'Frostpeak Crossing', size: '13x13', biome: 'frost',
    rows: [
      's0 s0 s0 s0 r1 r2 t3 r2 r1 s0 s0 s0 s0',
      's0 s0 s0 s0 s0 r1 r2 r1 s0 s0 s0 s0 s0',
      's0 s0 s0 i0 s0 s0 s0 s0 s0 i0 s0 s0 s0',
      's0 s0 i0 i0 s0 s0 r1 s0 s0 i0 i0 s0 s0',
      'r1 s0 s0 s0 l0 l0 l0 l0 l0 s0 s0 s0 r1',
      'r2 s0 s0 l0 l0 l0 l0 l0 l0 l0 s0 s0 r2',
      't3 r2 s0 l0 l0 l0 i0 l0 l0 l0 s0 r2 t3',
      'r2 s0 s0 l0 l0 l0 l0 l0 l0 l0 s0 s0 r2',
      'r1 s0 s0 s0 l0 l0 l0 l0 l0 s0 s0 s0 r1',
      's0 s0 i0 s0 s0 s0 s0 s0 s0 s0 i0 s0 s0',
      's0 s0 s0 s0 r1 s0 s0 s0 r1 s0 s0 s0 s0',
      's0 s0 s0 s0 s0 s0 s0 s0 s0 s0 s0 s0 s0',
      's0 s0 s0 s0 s0 s0 s0 s0 s0 s0 s0 s0 s0',
    ],
    spawns: [
      { tiles: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [0, 2], [1, 2], [2, 2]], facing: 2 },
      { tiles: [[12, 0], [11, 0], [10, 0], [9, 0], [12, 1], [11, 1], [10, 1], [9, 1], [8, 1], [12, 2], [11, 2], [10, 2]], facing: 2 },
      { tiles: [[4, 11], [5, 11], [6, 11], [7, 11], [8, 11], [3, 12], [4, 12], [5, 12], [6, 12], [7, 12], [8, 12], [9, 12]], facing: 0 },
    ],
  },
  glacierwar: {
    name: 'Frostpeak Warfront', size: '13x13', biome: 'frost',
    rows: [
      's0 s0 s0 s0 s0 r1 r1 s0 s0 r1 r2 t3 t3',
      's0 s0 s0 s0 s0 s0 r1 s0 s0 s0 r2 t3 t3',
      's0 s0 s0 s0 i0 s0 s0 s0 s0 s0 s0 r2 r1',
      'r1 s0 s0 i0 i0 s0 s0 r1 s0 s0 s0 s0 s0',
      'r2 r1 s0 s0 s0 l0 l0 l0 s0 s0 i0 s0 s0',
      't3 r2 s0 s0 l0 l0 l0 l0 l0 s0 i0 s0 r1',
      'r1 s0 i0 l0 l0 l0 r1 l0 l0 l0 i0 s0 r1',
      'r1 s0 i0 s0 l0 l0 l0 l0 l0 s0 s0 r2 t3',
      's0 s0 i0 s0 s0 l0 l0 l0 s0 s0 s0 r1 r2',
      's0 s0 s0 s0 s0 r1 s0 s0 i0 i0 s0 s0 r1',
      'r1 r2 s0 s0 s0 s0 s0 s0 i0 s0 s0 s0 s0',
      't3 t3 r2 s0 s0 s0 r1 s0 s0 s0 s0 s0 s0',
      't3 t3 r2 r1 s0 s0 r1 r1 s0 s0 s0 s0 s0',
    ],
    spawns: [
      { tiles: [[12,12],[11,12],[10,12],[9,12],[8,12],[12,11],[11,11],[10,11],[9,11],[8,11],[7,11],[12,10],[11,10],[10,10],[9,10]], facing: 0 },
      { tiles: [[0,0],[1,0],[2,0],[3,0],[4,0],[0,1],[1,1],[2,1],[3,1],[4,1],[5,1],[0,2],[1,2],[2,2],[3,2]], facing: 2 },
    ],
  },
  ashveil: {
    name: 'Ashveil Caldera', size: '13x13', biome: 'ash',
    rows: [
      'a0 a0 a0 a0 a0 a0 k1 a0 a0 a0 a0 a0 a0',
      'a0 a0 a0 a0 a0 k1 k2 k1 a0 a0 a0 a0 a0',
      'a0 a0 a0 a0 a0 a0 a0 a0 a0 a0 a0 a0 a0',
      'a0 a0 a0 a0 k1 a0 a0 a0 v0 a0 a0 a0 a0',
      'a0 a0 k1 k1 a0 k1 k1 a0 v0 v0 x1 a0 a0',
      'a0 k1 a0 a0 k1 v0 v0 v0 a0 a0 v0 v0 a0',
      'k3 k2 a0 a0 x1 v0 k2 v0 x1 a0 a0 k2 k3',
      'a0 v0 v0 a0 a0 v0 v0 v0 k1 a0 a0 k1 a0',
      'a0 a0 x1 v0 v0 a0 k1 k1 a0 k1 k1 a0 a0',
      'a0 a0 a0 a0 v0 a0 a0 a0 k1 a0 a0 a0 a0',
      'a0 a0 a0 a0 a0 a0 a0 a0 a0 a0 a0 a0 a0',
      'a0 a0 a0 a0 a0 k1 k2 k1 a0 a0 a0 a0 a0',
      'a0 a0 a0 a0 a0 a0 k1 a0 a0 a0 a0 a0 a0',
    ],
    spawns: [
      { tiles: [[12,12],[11,12],[10,12],[9,12],[12,11],[11,11],[10,11],[9,11],[12,10],[11,10],[10,10],[9,10]], facing: 0 },
      { tiles: [[0,0],[1,0],[2,0],[3,0],[0,1],[1,1],[2,1],[3,1],[0,2],[1,2],[2,2],[3,2]], facing: 2 },
      { tiles: [[9,0],[10,0],[11,0],[12,0],[9,1],[10,1],[11,1],[12,1],[9,2],[10,2],[11,2],[12,2]], facing: 2 },
    ],
  },
  mosswall: {
    name: 'Mosswall Ruins', size: '13x13', biome: 'moss',
    rows: [
      'n0 n0 n0 n0 f0 n0 n0 n0 f0 n0 n0 n0 n0',
      'n0 n0 n0 n0 f0 n0 n0 n0 f0 n0 n0 n0 n0',
      'n0 n0 n0 n0 n0 n0 m0 n0 n0 n0 n0 n0 n0',
      'n0 n0 n0 m0 n0 f0 n0 c1 n0 f0 n0 n0 n0',
      'f0 f0 n0 n0 w2 n0 n0 m0 n0 n0 m0 n0 n0',
      'n0 n0 c1 n0 w2 n0 c1 n0 w2 n0 m0 n0 n0',
      'n0 c3 c2 n0 n0 c1 c2 c1 n0 n0 c2 c3 n0',
      'n0 n0 m0 n0 w2 n0 c1 n0 w2 n0 c1 n0 n0',
      'n0 n0 m0 n0 n0 m0 n0 n0 w2 n0 n0 f0 f0',
      'n0 n0 n0 f0 n0 c1 n0 f0 n0 m0 n0 n0 n0',
      'n0 n0 n0 n0 n0 n0 m0 n0 n0 n0 n0 n0 n0',
      'n0 n0 n0 n0 f0 n0 n0 n0 f0 n0 n0 n0 n0',
      'n0 n0 n0 n0 f0 n0 n0 n0 f0 n0 n0 n0 n0',
    ],
    spawns: [
      { tiles: [[12,12],[11,12],[10,12],[9,12],[12,11],[11,11],[10,11],[9,11],[12,10],[11,10],[10,10],[9,10]], facing: 0 },
      { tiles: [[0,0],[1,0],[2,0],[3,0],[0,1],[1,1],[2,1],[3,1],[0,2],[1,2],[2,2],[3,2]], facing: 2 },
      { tiles: [[9,0],[10,0],[11,0],[12,0],[9,1],[10,1],[11,1],[12,1],[9,2],[10,2],[11,2],[12,2]], facing: 2 },
    ],
  },
  sunscar: {
    name: 'Sunscar Dunes', size: '13x13', biome: 'sand',
    rows: [
      'd0 d0 d0 d0 d0 u2 u3 u2 d0 d0 d0 d0 d0',
      'd0 d0 d0 d0 d0 d1 u1 d0 d0 d0 d0 d0 d0',
      'd0 d0 d0 d0 d0 d0 d0 x1 d0 d0 d0 d0 d0',
      'd0 d0 d0 d0 d2 d1 d0 d0 d0 d0 d0 d0 d0',
      'd0 d0 q0 d1 d1 d0 d0 d0 d0 u1 d0 d0 d0',
      'd0 q0 d0 d0 d0 d1 q0 q0 d1 d2 u1 d0 d0',
      'd0 d0 x1 d0 d0 d0 q0 d0 d0 d0 x1 d0 d0',
      'd0 d0 u1 d2 d1 q0 q0 d1 d0 d0 d0 q0 d0',
      'd0 d0 d0 u1 d0 d0 d0 d0 d1 d1 q0 d0 d0',
      'd0 d0 d0 d0 d0 d0 d0 d1 d2 d0 d0 d0 d0',
      'd0 d0 d0 d0 d0 x1 d0 d0 d0 d0 d0 d0 d0',
      'd0 d0 d0 d0 d0 d0 u1 d1 d0 d0 d0 d0 d0',
      'd0 d0 d0 d0 d0 u2 u3 u2 d0 d0 d0 d0 d0',
    ],
    spawns: [
      { tiles: [[12,12],[11,12],[10,12],[9,12],[12,11],[11,11],[10,11],[9,11],[12,10],[11,10],[10,10],[9,10]], facing: 0 },
      { tiles: [[0,0],[1,0],[2,0],[3,0],[0,1],[1,1],[2,1],[3,1],[0,2],[1,2],[2,2],[3,2]], facing: 2 },
      { tiles: [[9,0],[10,0],[11,0],[12,0],[9,1],[10,1],[11,1],[12,1],[9,2],[10,2],[11,2],[12,2]], facing: 2 },
    ],
  },
  saltmarsh: {
    name: 'Saltmarsh Delta', size: '13x13', biome: 'marsh',
    rows: [
      'e0 e0 e0 e0 e0 e0 o0 e0 e0 e0 e0 e0 e0',
      'e0 e0 e0 e0 e0 b0 o0 b0 e0 e0 e0 e0 e0',
      'e0 e0 e0 e0 e0 e0 e0 e0 e0 e0 e0 e0 e0',
      'e0 e0 e0 b0 b0 e0 o0 e0 j1 j1 e0 e0 e0',
      'e0 e0 j1 e0 e0 b0 o0 e0 e0 j2 b0 b0 e0',
      'e0 e0 e0 e0 e0 e0 j1 e0 b0 e0 e0 e0 e0',
      'o0 o0 b0 o0 o0 j1 j2 j1 o0 o0 b0 o0 o0',
      'e0 e0 e0 e0 b0 e0 j1 e0 e0 e0 e0 e0 e0',
      'e0 b0 b0 j2 e0 e0 o0 b0 e0 e0 j1 e0 e0',
      'e0 e0 e0 j1 j1 e0 o0 e0 b0 b0 e0 e0 e0',
      'e0 e0 e0 e0 e0 e0 e0 e0 e0 e0 e0 e0 e0',
      'e0 e0 e0 e0 e0 b0 o0 b0 e0 e0 e0 e0 e0',
      'e0 e0 e0 e0 e0 e0 o0 e0 e0 e0 e0 e0 e0',
    ],
    spawns: [
      { tiles: [[12,12],[11,12],[10,12],[9,12],[12,11],[11,11],[10,11],[9,11],[12,10],[11,10],[10,10],[9,10]], facing: 0 },
      { tiles: [[0,0],[1,0],[2,0],[3,0],[0,1],[1,1],[2,1],[3,1],[0,2],[1,2],[2,2],[3,2]], facing: 2 },
      { tiles: [[9,0],[10,0],[11,0],[12,0],[9,1],[10,1],[11,1],[12,1],[9,2],[10,2],[11,2],[12,2]], facing: 2 },
    ],
  },
};
const MODES = {
  duel: { name: '1v1', seats: 2, map: 'frostpeak' },
  ffa: { name: '1v1v1', seats: 3, map: 'frostcross' },
  war: { name: 'Warfront 6v6', seats: 2, map: 'glacierwar' },
};
/** Maps a player can choose; Frostpeak picks its layout by mode, the others fit every mode. */
const MAP_CHOICES = [
  { id: 'frostpeak', name: 'Frostpeak', blurb: 'Snow and ice: thin ice cracks under heavy armour, the frozen lake doubles pushes.' },
  { id: 'ashveil', name: 'Ashveil Caldera', blurb: 'Volcano: lava burns units that start their turn on it; a basalt island rises from the lava.' },
  { id: 'mosswall', name: 'Mosswall Ruins', blurb: 'Forest: trees and ruin walls block the way; moss heals units that start their turn on it.' },
  { id: 'sunscar', name: 'Sunscar Dunes', blurb: 'Desert: quicksand Slows any unit that stops on it; dunes and mesas give height.' },
  { id: 'saltmarsh', name: 'Saltmarsh Delta', blurb: 'Swamp: deep channels cannot be crossed, bog costs double movement, mud banks give height.' },
];
/** The map id to play for a choice and a mode. */
function mapFor(choice, mode) { return !choice || choice === 'frostpeak' ? MODES[mode].map : choice; }
/** Tiles nobody can enter or stand on: trees, ruin walls, deep water, boulders. */
const IMPASSABLE = 'fwox';
const TEAM_COLORS = ['#3b7bff', '#ff4a4a', '#ffc21a'];
const TEAM_NAMES = ['Blue', 'Red', 'Gold'];

/** A starter roster of 10 for a seat; every player edits their own. */
function defaultRoster(seat) {
  const sets = [
    [['chicken', 'knight'], ['bunny', 'whitemage'], ['armadillo', 'berserker'], ['bunny', 'blackmage'], ['chicken', 'archer'],
     ['bunny', 'phantom'], ['armadillo', 'dragoon'], ['bunny', 'timemage'], ['chicken', 'geomancer'], ['chicken', 'dancer']],
    [['armadillo', 'knight'], ['chicken', 'whitemage'], ['chicken', 'monk'], ['bunny', 'summoner'], ['bunny', 'archer'],
     ['chicken', 'phantom'], ['chicken', 'dragoon'], ['bunny', 'oracle'], ['armadillo', 'paladin'], ['bunny', 'illusionist']],
    [['armadillo', 'paladin'], ['bunny', 'whitemage'], ['chicken', 'berserker'], ['bunny', 'blackmage'], ['bunny', 'archer'],
     ['bunny', 'phantom'], ['chicken', 'dragoon'], ['chicken', 'timemage'], ['armadillo', 'geomancer'], ['bunny', 'dancer']],
  ];
  const first = ['Pip', 'Moss', 'Tumble', 'Clover', 'Bramble', 'Juniper', 'Pebble', 'Sorrel', 'Thistle', 'Wren',
    'Barley', 'Fennel', 'Nettle', 'Quill', 'Rook', 'Sable', 'Tansy', 'Umber', 'Vetch', 'Yarrow',
    'Acorn', 'Briar', 'Cinder', 'Dapple', 'Ember', 'Flint', 'Gale', 'Hazel', 'Ivy', 'Kestrel'];
  return sets[seat % 3].map(([race, job], i) => ({
    name: first[(seat % 3) * 10 + i], race, job, weapon: (i + seat) % 3, clothes: i % 3, acc: (i * 2 + seat) % 3,
  }));
}
