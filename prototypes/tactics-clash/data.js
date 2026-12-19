// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-18
// Game content: races, jobs, items, abilities, maps. All original (no borrowed names or art).
// Built the way Final Fantasy Tactics builds it: every race takes 15 jobs (12 shared, 3 only it
// can learn), and each job decides which kinds of weapon, shield, headgear and body gear it wears.
'use strict';

/** Races: stat modifiers (HP ATK DEF MATK MDEF SPD) and the three jobs only they can take. */
const RACES = {
  bunny:     { name: 'Bunny',     identity: 'Quick and nimble: duelists, marksmen and elemental casters',
               mods: { hp: -6, atk: 0, def: -4, matk: 3, mdef: 1, spd: 4 }, own: ['fencer', 'sniper', 'elementalist'] },
  armadillo: { name: 'Armadillo', identity: 'Shelled tinkerers: guns, gadgets and walls that do not move',
               mods: { hp: 14, atk: 2, def: 4, matk: -6, mdef: 2, spd: -4 }, own: ['gunner', 'tinker', 'shellguard'] },
  chicken:   { name: 'Chicken',   identity: 'Flexible scrappers: holy knights, swordmasters and shadows',
               mods: { hp: 0, atk: 2, def: -2, matk: -2, mdef: -1, spd: 2 }, own: ['paladin', 'samurai', 'ninja'] },
  owl:       { name: 'Owl',       identity: 'Wise night-watchers: summoners, sages and potion-makers',
               mods: { hp: -4, atk: -2, def: -2, matk: 4, mdef: 3, spd: 0 }, own: ['summoner', 'sage', 'alchemist'] },
  badger:    { name: 'Badger',    identity: 'Stubborn brawlers: dragoons, pit fighters and wardens',
               mods: { hp: 10, atk: 4, def: 2, matk: -4, mdef: -2, spd: -2 }, own: ['dragoon', 'gladiator', 'warden'] },
};
const RACE_IDS = ['bunny', 'armadillo', 'chicken', 'owl', 'badger'];

/** Weapon types: basic attack range and base critical chance. */
const WEAPON_TYPES = {
  sword: { name: 'Sword', range: [1, 1], crit: 0.05 }, katana: { name: 'Katana', range: [1, 1], crit: 0.12 },
  axe: { name: 'Axe', range: [1, 1], crit: 0.06 }, spear: { name: 'Spear', range: [1, 2], crit: 0.05 },
  dagger: { name: 'Dagger', range: [1, 1], crit: 0.1 }, fist: { name: 'Fist', range: [1, 1], crit: 0.08 },
  bow: { name: 'Bow', range: [2, 4], crit: 0.06 }, gun: { name: 'Gun', range: [2, 6], crit: 0.05 },
  staff: { name: 'Staff', range: [1, 1], crit: 0.02 }, rod: { name: 'Rod', range: [1, 1], crit: 0.02 },
  fan: { name: 'Fan', range: [1, 2], crit: 0.04 },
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
  // race-only jobs
  lunge: { name: 'Lunge', kind: 'phys', power: 1.1, range: [1, 2], shape: 'single', target: 'enemy', critBonus: 0.25, cd: 2,
    desc: '1.1x thrust from up to 2 tiles; +25% critical chance.' },
  headshot: { name: 'Headshot', kind: 'phys', power: 1.2, range: [3, 6], shape: 'single', target: 'enemy', critBonus: 0.3, cd: 3,
    desc: '1.2x shot from 3-6 tiles; +30% critical chance.' },
  gale: { name: 'Gale Slash', kind: 'mag', power: 1.0, range: [1, 1], shape: 'line', len: 3, target: 'enemy', cd: 2,
    desc: '1.0x wind magic along a 3-tile line.' },
  chargedshot: { name: 'Charged Shot', kind: 'phys', power: 1.3, range: [2, 7], shape: 'single', target: 'enemy', ignoreLow: true, cd: 3,
    desc: '1.3x shot from 2-7 tiles; no penalty for shooting upward.' },
  flashbang: { name: 'Flash Bomb', kind: 'debuff', range: [1, 4], shape: 'diamond', r: 1, target: 'enemy', status: 'Slow', cd: 3,
    desc: 'Throw a bomb: every enemy in a cross is Slowed.' },
  fortify: { name: 'Fortify', kind: 'buff', range: [0, 0], shape: 'diamond', r: 1, target: 'ally', guard: 2, cd: 3,
    desc: 'Guard (-25% damage) for 2 turns on self and adjacent allies.' },
  iaido: { name: 'Iaido', kind: 'phys', power: 1.0, range: [0, 0], shape: 'diamond', r: 1, target: 'enemy', critBonus: 0.15, cd: 2,
    desc: '1.0x draw-cut on every adjacent enemy; +15% critical chance.' },
  shuriken: { name: 'Shuriken', kind: 'phys', power: 0.9, range: [2, 5], shape: 'single', target: 'enemy', critBonus: 0.2, cd: 2,
    desc: '0.9x throw from 2-5 tiles; +20% critical chance.' },
  starfall: { name: 'Starfall', kind: 'mag', power: 1.3, range: [2, 5], shape: 'diamond', r: 1, target: 'enemy', cd: 3,
    desc: '1.3x magic in a cross, cast from afar.' },
  elixir: { name: 'Elixir', kind: 'heal', power: 1.6, range: [0, 4], shape: 'single', target: 'ally', haste: true, cd: 2,
    desc: 'Heal an ally and give them Haste.' },
  crushing: { name: 'Crushing Blow', kind: 'phys', power: 1.4, range: [1, 1], shape: 'single', target: 'enemy', pierce: 0.3, cd: 2,
    desc: '1.4x hit that ignores 30% DEF.' },
  breaker: { name: 'Breaker Line', kind: 'phys', power: 0.9, range: [1, 1], shape: 'line', len: 3, target: 'enemy', knock: 1, cd: 3,
    desc: '0.9x sweep along a 3-tile line; pushes each enemy hit.' },
};

/**
 * Jobs: grades in order HP ATK DEF MATK MDEF SPD, move, jump, weapon types, shield, armor class
 * (heavy: armour + helm; medium and light: clothes + hat; robe: robe or clothes + hat), role,
 * ability, and race when only one race can take it.
 */
const JOBS = {
  knight:      { name: 'Iron Knight', role: 'Vanguard', g: 'ABSDCD', move: 3, jump: 1, weapons: ['sword', 'axe'], shield: true, armor: 'heavy', ability: 'shieldbash' },
  berserker:   { name: 'Berserker', role: 'Vanguard', g: 'BSCDDC', move: 4, jump: 1, weapons: ['axe', 'sword'], armor: 'heavy', ability: 'rampage' },
  monk:        { name: 'Monk', role: 'Vanguard', g: 'ABBDCC', move: 4, jump: 2, weapons: ['fist', 'staff'], armor: 'medium', ability: 'pressure' },
  archer:      { name: 'Archer', role: 'Skirmisher', g: 'CBDDDB', move: 4, jump: 2, weapons: ['bow', 'dagger'], armor: 'medium', ability: 'pinning' },
  phantom:     { name: 'Phantom', role: 'Skirmisher', g: 'DCDCCS', move: 5, jump: 2, weapons: ['dagger', 'sword'], armor: 'light', ability: 'shadowstep' },
  geomancer:   { name: 'Geomancer', role: 'Specialist', g: 'BBBBBC', move: 4, jump: 2, weapons: ['staff', 'sword'], shield: true, armor: 'medium', ability: 'frostspire' },
  dancer:      { name: 'Dancer', role: 'Support', g: 'CCDCCB', move: 4, jump: 2, weapons: ['fan', 'rod'], armor: 'light', ability: 'waltz' },
  whitemage:   { name: 'White Mage', role: 'Support', g: 'CDCAAC', move: 3, jump: 1, weapons: ['rod', 'staff'], armor: 'robe', ability: 'mending' },
  blackmage:   { name: 'Black Mage', role: 'Mage', g: 'DDDSCC', move: 3, jump: 1, weapons: ['rod', 'staff'], armor: 'robe', ability: 'ember' },
  timemage:    { name: 'Time Mage', role: 'Specialist', g: 'DCDABB', move: 3, jump: 1, weapons: ['rod', 'staff'], armor: 'robe', ability: 'chrono' },
  oracle:      { name: 'Oracle', role: 'Specialist', g: 'DCDABB', move: 3, jump: 1, weapons: ['rod', 'staff'], armor: 'robe', ability: 'fateread' },
  illusionist: { name: 'Illusionist', role: 'Mage', g: 'DCDABB', move: 3, jump: 1, weapons: ['rod', 'staff'], armor: 'robe', ability: 'mirage' },
  // Bunny only
  fencer:      { name: 'Fencer', role: 'Skirmisher', g: 'CADDCA', move: 4, jump: 2, weapons: ['sword', 'dagger'], armor: 'light', ability: 'lunge', race: 'bunny' },
  sniper:      { name: 'Sniper', role: 'Skirmisher', g: 'CADDDB', move: 3, jump: 2, weapons: ['bow'], armor: 'medium', ability: 'headshot', race: 'bunny' },
  elementalist:{ name: 'Elementalist', role: 'Mage', g: 'CCDACB', move: 4, jump: 2, weapons: ['sword', 'rod'], armor: 'light', ability: 'gale', race: 'bunny' },
  // Armadillo only
  gunner:      { name: 'Gunner', role: 'Skirmisher', g: 'CBCDCC', move: 3, jump: 1, weapons: ['gun', 'dagger'], armor: 'medium', ability: 'chargedshot', race: 'armadillo' },
  tinker:      { name: 'Tinker', role: 'Specialist', g: 'BBBCCC', move: 3, jump: 1, weapons: ['axe', 'rod'], armor: 'medium', ability: 'flashbang', race: 'armadillo' },
  shellguard:  { name: 'Shellguard', role: 'Vanguard', g: 'SCSDAD', move: 3, jump: 1, weapons: ['axe', 'fist'], shield: true, armor: 'heavy', ability: 'fortify', race: 'armadillo' },
  // Chicken only
  paladin:     { name: 'Paladin', role: 'Vanguard', g: 'ACACBD', move: 3, jump: 1, weapons: ['sword', 'rod'], shield: true, armor: 'heavy', ability: 'holyward', race: 'chicken' },
  samurai:     { name: 'Samurai', role: 'Vanguard', g: 'BADCCC', move: 4, jump: 1, weapons: ['katana'], armor: 'heavy', ability: 'iaido', race: 'chicken' },
  ninja:       { name: 'Ninja', role: 'Skirmisher', g: 'CBDDCS', move: 5, jump: 3, weapons: ['dagger', 'katana'], armor: 'light', ability: 'shuriken', race: 'chicken' },
  // Owl only
  summoner:    { name: 'Summoner', role: 'Mage', g: 'DDDSCD', move: 3, jump: 1, weapons: ['rod', 'staff'], armor: 'robe', ability: 'wyrm', race: 'owl' },
  sage:        { name: 'Sage', role: 'Mage', g: 'DDDSAD', move: 3, jump: 1, weapons: ['staff', 'rod'], armor: 'robe', ability: 'starfall', race: 'owl' },
  alchemist:   { name: 'Alchemist', role: 'Support', g: 'CDCBAC', move: 3, jump: 1, weapons: ['rod', 'dagger'], armor: 'robe', ability: 'elixir', race: 'owl' },
  // Badger only
  dragoon:     { name: 'Dragoon', role: 'Vanguard', g: 'BACDDC', move: 4, jump: 3, weapons: ['spear', 'sword'], shield: true, armor: 'heavy', ability: 'skyfall', race: 'badger' },
  gladiator:   { name: 'Gladiator', role: 'Vanguard', g: 'ASCDDC', move: 4, jump: 1, weapons: ['sword', 'axe'], shield: true, armor: 'heavy', ability: 'crushing', race: 'badger' },
  warden:      { name: 'Warden', role: 'Vanguard', g: 'ABADBD', move: 3, jump: 1, weapons: ['spear', 'sword'], shield: true, armor: 'heavy', ability: 'breaker', race: 'badger' },
};
const JOB_IDS = Object.keys(JOBS);
const SHARED_JOBS = JOB_IDS.filter(j => !JOBS[j].race);
/** The 15 jobs a race can take: the 12 shared ones, then its own 3. */
function jobsFor(race) { return SHARED_JOBS.concat(RACES[race].own); }

/** Bonus keywords an item can carry, with the line the armory shows. */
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
  keen: 'Keen: +10% critical chance',
};

/** Equipment slots, in the order the armory shows them. */
const SLOTS = ['weapon', 'shield', 'head', 'body', 'acc'];
const SLOT_NAME = { weapon: 'Weapon', shield: 'Shield', head: 'Head', body: 'Body', acc: 'Accessory' };
const KIND_NAME = { helm: 'Helm', hat: 'Hat', armor: 'Armour', clothes: 'Clothes', robe: 'Robe', shield: 'Shield', acc: 'Accessory' };

// Item rows: [id, name, kind (weapon type, shield, helm, hat, armor, clothes, robe, acc), mods, bonus, price]
const ITEM_ROWS = [
  ['bronzesword', 'Bronze Sword', 'sword', { atk: 1 }, null, 100], ['broadsword', 'Broadsword', 'sword', { atk: 2 }, null, 400],
  ['oathsword', 'Oath Sword', 'sword', { atk: 2, mdef: 1 }, null, 650], ['twinsaber', 'Twin Saber', 'sword', { atk: 1, spd: 1 }, null, 800],
  ['nightedge', 'Night Edge', 'sword', { atk: 3 }, null, 950], ['bulwarkblade', 'Bulwark Blade', 'sword', { atk: 1, def: 1 }, 'counter', 1100],
  ['aegisblade', 'Aegis Blade', 'sword', { def: 2 }, 'guard', 1200], ['drakesabre', 'Drake Sabre', 'sword', { atk: 1 }, 'pierce', 1300],
  ['handaxe', 'Hand Axe', 'axe', { atk: 1 }, null, 110], ['waraxe', 'War Axe', 'axe', { atk: 3, spd: -1 }, null, 500],
  ['cleaver', 'Cleaver', 'axe', { atk: 3 }, null, 950], ['bloodaxe', 'Blood Axe', 'axe', { atk: 1 }, 'lifesteal', 1200],
  ['ashspear', 'Ash Spear', 'spear', { atk: 1 }, null, 120], ['wyrmlance', 'Wyrm Lance', 'spear', { atk: 2 }, null, 500],
  ['breakerpike', 'Breaker Pike', 'spear', { atk: 3 }, null, 1000], ['skypike', 'Sky Pike', 'spear', { atk: 1 }, 'highground', 1100],
  ['ashigaru', 'Ashigaru Blade', 'katana', { atk: 1 }, null, 150], ['moonsteel', 'Moonsteel Katana', 'katana', { atk: 2 }, null, 600],
  ['heronkatana', 'Heron Katana', 'katana', { atk: 3 }, 'keen', 1400],
  ['knife', 'Knife', 'dagger', { atk: 1 }, null, 90], ['kris', 'Kris', 'dagger', { atk: 1 }, 'backstab', 450],
  ['skinningknife', 'Skinning Knife', 'dagger', { atk: 1, spd: 1 }, 'move1', 900], ['whisperdagger', 'Whisper Dagger', 'dagger', { spd: 1 }, 'lifesteal', 1000],
  ['leatherwraps', 'Leather Wraps', 'fist', { atk: 1 }, null, 80], ['ironknuckles', 'Iron Knuckles', 'fist', { atk: 2 }, null, 400],
  ['tigerclaws', 'Tiger Claws', 'fist', { atk: 1 }, 'counter', 1000],
  ['shortbow', 'Short Bow', 'bow', { atk: 1 }, null, 120], ['huntingbow', 'Hunting Bow', 'bow', { atk: 2 }, null, 450],
  ['longbow', 'Longbow', 'bow', { atk: 1 }, 'range1', 1100], ['hawkeyebow', 'Hawkeye Bow', 'bow', { atk: 2 }, 'keen', 1300],
  ['flintlock', 'Flintlock', 'gun', { atk: 1 }, null, 200], ['brassrifle', 'Brass Rifle', 'gun', { atk: 2 }, null, 700],
  ['starmusket', 'Star Musket', 'gun', { atk: 3 }, 'keen', 1500],
  ['oakstaff', 'Oak Staff', 'staff', { matk: 1 }, null, 100], ['cedarstaff', 'Cedar Staff', 'staff', { mdef: 2, hp: 6 }, null, 400],
  ['runestaff', 'Rune Staff', 'staff', { matk: 2 }, null, 600], ['glacierstaff', 'Glacier Staff', 'staff', { matk: 1 }, 'icewalk', 900],
  ['prayerstaff', 'Prayer Staff', 'staff', { mdef: 2 }, 'regen', 1100], ['spiritstaff', 'Spirit Staff', 'staff', { matk: 3, spd: -1 }, null, 1200],
  ['woodenrod', 'Wooden Rod', 'rod', { matk: 1 }, null, 100], ['flamerod', 'Flame Rod', 'rod', { matk: 2 }, null, 500],
  ['healingrod', 'Healing Rod', 'rod', { matk: 1 }, 'mend', 700], ['hourglassrod', 'Hourglass Rod', 'rod', { spd: 1 }, null, 800],
  ['cinderrod', 'Cinder Rod', 'rod', { matk: 1 }, 'focus', 1100], ['prismrod', 'Prism Rod', 'rod', { matk: 1 }, 'pierce', 1200],
  ['temporod', 'Tempo Rod', 'rod', { matk: 1 }, 'swift', 1200], ['beaconrod', 'Beacon Rod', 'rod', { matk: 1 }, 'cooldown', 1300],
  ['silkfan', 'Silk Fan', 'fan', { spd: 1 }, null, 150], ['peacockfan', 'Peacock Fan', 'fan', { atk: 2 }, null, 500],
  ['charmfan', 'Charm Fan', 'fan', { matk: 2 }, 'mend', 1000],
  ['buckler', 'Buckler', 'shield', { def: 1 }, null, 100], ['kiteshield', 'Kite Shield', 'shield', { def: 2 }, null, 450],
  ['mirrorshield', 'Mirror Shield', 'shield', { mdef: 2 }, null, 800], ['towershield', 'Tower Shield', 'shield', { def: 3, spd: -1 }, 'guard', 1400],
  ['bronzehelm', 'Bronze Helm', 'helm', { hp: 4 }, null, 100], ['ironhelm', 'Iron Helm', 'helm', { hp: 8, def: 1 }, null, 450],
  ['hornedhelm', 'Horned Helm', 'helm', { hp: 6, atk: 1 }, null, 900], ['glacierhelm', 'Glacier Helm', 'helm', { hp: 6 }, 'icewalk', 1100],
  ['feathercap', 'Feather Cap', 'hat', { hp: 3 }, null, 80], ['wizardhat', 'Wizard Hat', 'hat', { hp: 3, matk: 1 }, null, 400],
  ['headband', 'Headband', 'hat', { atk: 1 }, null, 400], ['sagecirclet', 'Sage Circlet', 'hat', { matk: 1, mdef: 1 }, null, 900],
  ['silkribbon', 'Silk Ribbon', 'hat', { mdef: 1 }, 'steady', 1200],
  ['leatherplate', 'Leather Plate', 'armor', { def: 1, hp: 4 }, null, 120], ['ironplate', 'Iron Plate', 'armor', { def: 3, spd: -1 }, null, 500],
  ['glaciermail', 'Glacier Mail', 'armor', { def: 2, mdef: 1 }, 'icewalk', 1000], ['spikedharness', 'Spiked Harness', 'armor', { def: 1, atk: 1 }, 'thorns', 1100],
  ['cottontunic', 'Cotton Tunic', 'clothes', { def: 1 }, null, 80], ['leatherjerkin', 'Leather Jerkin', 'clothes', { def: 2, hp: 6 }, null, 400],
  ['mirrorveil', 'Mirror Veil', 'clothes', { mdef: 3, hp: -4 }, null, 700], ['silkgarb', 'Silk Garb', 'clothes', { spd: 1, def: 1 }, null, 800],
  ['rangercoat', 'Ranger Coat', 'clothes', { def: 1 }, 'move1', 1000], ['shadowwrap', 'Shadow Wrap', 'clothes', { def: 1 }, 'backstab', 1000],
  ['mossvest', 'Moss Vest', 'clothes', { mdef: 2 }, 'regen', 1100],
  ['linenrobe', 'Linen Robe', 'robe', { mdef: 1 }, null, 90], ['scholarrobe', 'Scholar Robe', 'robe', { matk: 2, mdef: 1 }, null, 500],
  ['frostweave', 'Frostweave Robe', 'robe', { mdef: 3, hp: 6 }, null, 900], ['chronorobe', 'Chrono Robe', 'robe', { spd: 1 }, 'quickstart', 1200],
  ['copperring', 'Copper Ring', 'acc', { hp: 4 }, null, 100], ['jumpboots', 'Jump Boots', 'acc', {}, 'jump1', 600],
  ['bulltorc', 'Bull Torc', 'acc', { atk: 2 }, null, 700], ['manacrystal', 'Mana Crystal', 'acc', { matk: 2 }, null, 700],
  ['steadypin', 'Steady Pin', 'acc', { def: 1 }, 'steady', 700], ['anchorboots', 'Anchor Boots', 'acc', { hp: 4 }, 'iron', 600],
  ['oathring', 'Oath Ring', 'acc', { mdef: 1 }, 'guard', 800], ['halobrooch', 'Halo Brooch', 'acc', { mdef: 1 }, 'mend', 800],
  ['starcompass', 'Star Compass', 'acc', {}, 'highground', 900], ['quartzpendant', 'Quartz Pendant', 'acc', { matk: 1 }, 'focus', 900],
  ['keencharm', 'Keen Charm', 'acc', {}, 'keen', 1000], ['viperfang', 'Viper Fang', 'acc', { atk: 1 }, 'lifesteal', 1000],
  ['swiftsash', 'Swift Sash', 'acc', {}, 'swift', 1100], ['arcanelens', 'Arcane Lens', 'acc', {}, 'pierce', 1100],
  ['luckybell', 'Lucky Bell', 'acc', { spd: 1 }, 'cooldown', 1200], ['hawkfeather', 'Hawk Feather', 'acc', {}, 'range1', 1200],
  ['windanklet', 'Wind Anklet', 'acc', { spd: 1 }, 'move1', 1300],
];
/** Every item by id: { id, name, kind, slot, type (weapons), mods, bonus, price }. */
const ITEMS = {};
for (const [id, name, kind, mods, bonus, price] of ITEM_ROWS) {
  const slot = WEAPON_TYPES[kind] ? 'weapon' : kind === 'shield' ? 'shield' : kind === 'helm' || kind === 'hat' ? 'head'
    : kind === 'acc' ? 'acc' : 'body';
  ITEMS[id] = { id, name, kind, slot, type: slot === 'weapon' ? kind : null, mods, bonus, price };
}

const STAT_KEYS = ['hp', 'atk', 'def', 'matk', 'mdef', 'spd'];
const STAT_LABEL = { hp: 'HP', atk: 'ATK', def: 'DEF', matk: 'MATK', mdef: 'MDEF', spd: 'SPD' };

/** The item kinds a job may put in a slot (empty list: the job cannot use that slot). */
function kindsFor(jobId, slot) {
  const j = JOBS[jobId];
  if (slot === 'weapon') return j.weapons;
  if (slot === 'shield') return j.shield ? ['shield'] : [];
  if (slot === 'head') return [j.armor === 'heavy' ? 'helm' : 'hat'];
  if (slot === 'body') return j.armor === 'heavy' ? ['armor'] : j.armor === 'robe' ? ['robe', 'clothes'] : ['clothes'];
  return ['acc'];
}
/** Can this job wear this item in this slot? */
function canEquip(jobId, slot, itemId) { const it = ITEMS[itemId]; return !!it && it.slot === slot && kindsFor(jobId, slot).includes(it.kind); }
/** The cheapest item of the job's first kind for a slot (the starter piece), or null. */
function starterItem(jobId, slot) {
  if (slot === 'acc') return null;
  const kinds = kindsFor(jobId, slot); if (!kinds.length) return null;
  let best = null;
  for (const id in ITEMS) { const it = ITEMS[id]; if (it.kind === kinds[0] && (!best || it.price < best.price)) best = it; }
  return best ? best.id : null;
}
/** A full set of starter gear for a job. */
function starterGear(jobId) { const eq = {}; for (const s of SLOTS) eq[s] = starterItem(jobId, s); return eq; }
/** The weapon type a unit swings (falls back to the job's first type). */
function weaponTypeOf(entry) { const it = entry.eq && ITEMS[entry.eq.weapon]; return it ? it.type : JOBS[entry.job].weapons[0]; }
/** Shop price of a new recruit: shared jobs and race-only jobs. */
function recruitPrice(jobId) { return JOBS[jobId].race ? 900 : 500; }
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

/** Match formats. The map decides 4v4 or 6v6; a custom game can also seat three players. */
const MODES = {
  duel: { name: '4v4', seats: 2, size: 4, map: 'frostpeak' },
  war: { name: '6v6', seats: 2, size: 6, map: 'glacierwar' },
  ffa: { name: '1v1v1', seats: 3, size: 4, map: 'frostcross' },
};
/** Maps a player can choose, and the team size each one is built for. */
const MAP_CHOICES = [
  { id: 'frostpeak', name: 'Frostpeak', size: 4, blurb: 'Snow and ice: thin ice cracks under heavy armour, the frozen lake doubles pushes.' },
  { id: 'ashveil', name: 'Ashveil Caldera', size: 4, blurb: 'Volcano: lava burns units that start their turn on it; a basalt island rises from the lava.' },
  { id: 'sunscar', name: 'Sunscar Dunes', size: 4, blurb: 'Desert: quicksand Slows any unit that stops on it; dunes and mesas give height.' },
  { id: 'mosswall', name: 'Mosswall Ruins', size: 6, blurb: 'Forest: trees and ruin walls block the way; moss heals units that start their turn on it.' },
  { id: 'saltmarsh', name: 'Saltmarsh Delta', size: 6, blurb: 'Swamp: deep channels cannot be crossed, bog costs double movement, mud banks give height.' },
];
/** The format a map is played in: three players always free-for-all, otherwise the map's size. */
function modeForMap(choice, players) {
  if (players === 3) return 'ffa';
  return (MAP_CHOICES.find(c => c.id === choice) || MAP_CHOICES[0]).size === 6 ? 'war' : 'duel';
}
/** The map id to play for a choice and a mode. */
function mapFor(choice, mode) { return !choice || choice === 'frostpeak' ? MODES[mode].map : choice; }
/** Tiles nobody can enter or stand on: trees, ruin walls, deep water, boulders. */
const IMPASSABLE = 'fwox';
const TEAM_COLORS = ['#3b7bff', '#ff4a4a', '#ffc21a'];
const TEAM_NAMES = ['Blue', 'Red', 'Gold'];

const UNIT_NAMES = ['Pip', 'Moss', 'Tumble', 'Clover', 'Bramble', 'Juniper', 'Pebble', 'Sorrel', 'Thistle', 'Wren',
  'Barley', 'Fennel', 'Nettle', 'Quill', 'Rook', 'Sable', 'Tansy', 'Umber', 'Vetch', 'Yarrow',
  'Acorn', 'Briar', 'Cinder', 'Dapple', 'Ember', 'Flint', 'Gale', 'Hazel', 'Ivy', 'Kestrel',
  'Lark', 'Marlow', 'Nutmeg', 'Oriel', 'Pike', 'Russet', 'Sorrow', 'Teasel', 'Wicket', 'Zephyr'];

/** A unit with starter gear: the shape every roster, party and box holds. */
function makeUnit(name, race, job) { return { name, race, job, eq: starterGear(job) }; }

/** A ready-made party of 10 (new accounts and hotseat guests), two of each race. */
function starterParty(n) {
  const sets = [
    [['chicken', 'knight'], ['owl', 'whitemage'], ['badger', 'berserker'], ['bunny', 'blackmage'], ['bunny', 'archer'],
     ['chicken', 'phantom'], ['badger', 'dragoon'], ['owl', 'timemage'], ['armadillo', 'geomancer'], ['armadillo', 'gunner']],
    [['armadillo', 'shellguard'], ['chicken', 'whitemage'], ['badger', 'monk'], ['owl', 'summoner'], ['bunny', 'sniper'],
     ['chicken', 'ninja'], ['badger', 'gladiator'], ['owl', 'oracle'], ['bunny', 'fencer'], ['armadillo', 'tinker']],
    [['chicken', 'paladin'], ['owl', 'alchemist'], ['badger', 'warden'], ['bunny', 'elementalist'], ['armadillo', 'archer'],
     ['bunny', 'phantom'], ['chicken', 'samurai'], ['owl', 'sage'], ['badger', 'geomancer'], ['armadillo', 'dancer']],
  ];
  return sets[n % 3].map(([race, job], i) => makeUnit(UNIT_NAMES[(n % 3) * 10 + i], race, job));
}
