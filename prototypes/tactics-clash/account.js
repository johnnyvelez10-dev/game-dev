// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-18
// The player's account, kept in this browser: gold, every unit they own (a battle party of 10
// plus PC boxes, like a creature-collector's storage), the items in their bag, and a local
// rating for ranked play. A server can take this over later; nothing here talks to the network.
'use strict';

const ACCT_KEY = 'tclash.account.v2';
let ACCT = null;

/** A fresh account: starting gold, a ready party of 10, empty boxes. */
function newAccount() {
  const a = { v: 2, name: 'Player', gold: CONFIG.start_gold.value, units: {}, nextId: 1, party: [], boxes: [], items: {},
    elo: CONFIG.elo_start.value, wins: 0, losses: 0, ranked: { played: 0, wins: 0 }, season: 1, history: [] };
  for (let b = 0; b < CONFIG.box_count.value; b++) a.boxes.push(Array(CONFIG.box_size.value).fill(null));
  for (const u of starterParty(0)) { const id = 'u' + a.nextId++; a.units[id] = u; a.party.push(id); }
  return a;
}
function saveAccount() { try { localStorage.setItem(ACCT_KEY, JSON.stringify(ACCT)); } catch (e) { /* storage blocked */ } }
function loadAccount() {
  try { const s = localStorage.getItem(ACCT_KEY); if (s) { const a = JSON.parse(s); if (a && a.v === 2) { ACCT = fixAccount(a); return ACCT; } } } catch (e) { /* storage blocked or damaged */ }
  ACCT = newAccount(); saveAccount(); return ACCT;
}
/** Repair anything a hand-edited or older save might hold. */
function fixAccount(a) {
  for (const id in a.units) { const u = a.units[id]; if (!RACES[u.race] || !jobAllowed(u.race, u.job)) delete a.units[id]; else u.eq = Object.assign(Object.fromEntries(SLOTS.map(s => [s, null])), u.eq); }
  a.party = (a.party || []).filter(id => a.units[id]).slice(0, CONFIG.party_size.value);
  while (a.boxes.length < CONFIG.box_count.value) a.boxes.push(Array(CONFIG.box_size.value).fill(null));
  a.boxes = a.boxes.map(b => b.map(id => (id && a.units[id] ? id : null)));
  for (const k in a.items) if (!ITEMS[k] || !(a.items[k] > 0)) delete a.items[k];
  return a;
}

/** Party units as plain roster entries (what a match sends). */
function partyRoster() { return ACCT.party.map(id => { const u = ACCT.units[id]; return { name: u.name, race: u.race, job: u.job, eq: { ...u.eq } }; }); }
function ownedCount(itemId) { return ACCT.items[itemId] || 0; }
function addItem(id, n) { if (!id) return; ACCT.items[id] = (ACCT.items[id] || 0) + n; if (ACCT.items[id] <= 0) delete ACCT.items[id]; }
/** Where a unit lives: { where: 'party', i } or { where: 'box', b, i }. */
function unitHome(id) {
  const p = ACCT.party.indexOf(id); if (p >= 0) return { where: 'party', i: p };
  for (let b = 0; b < ACCT.boxes.length; b++) { const i = ACCT.boxes[b].indexOf(id); if (i >= 0) return { where: 'box', b, i }; }
  return null;
}
function freeBoxSlot() { for (let b = 0; b < ACCT.boxes.length; b++) { const i = ACCT.boxes[b].indexOf(null); if (i >= 0) return { b, i }; } return null; }
function unitCount() { return Object.keys(ACCT.units).length; }

/** Buy a recruit with starter gear; joins the party if there is room, else the first free box. */
function buyRecruit(race, job, name) {
  if (!jobAllowed(race, job)) return 'That race cannot take that job.';
  const price = recruitPrice(job);
  if (ACCT.gold < price) return 'Not enough gold.';
  const slot = ACCT.party.length < CONFIG.party_size.value ? null : freeBoxSlot();
  if (ACCT.party.length >= CONFIG.party_size.value && !slot) return 'Your party and boxes are full.';
  const id = 'u' + ACCT.nextId++;
  ACCT.units[id] = makeUnit(name || UNIT_NAMES[(ACCT.nextId * 7) % UNIT_NAMES.length], race, job);
  if (slot) ACCT.boxes[slot.b][slot.i] = id; else ACCT.party.push(id);
  ACCT.gold -= price; saveAccount(); return id;
}
function buyItem(id) { const it = ITEMS[id]; if (!it) return 'No such item.'; if (ACCT.gold < it.price) return 'Not enough gold.'; ACCT.gold -= it.price; addItem(id, 1); saveAccount(); return null; }
function sellPrice(id) { return Math.floor(ITEMS[id].price * CONFIG.sell_frac.value); }
function sellItem(id) { if (!(ownedCount(id) > 0)) return 'You have none in the bag.'; addItem(id, -1); ACCT.gold += sellPrice(id); saveAccount(); return null; }

/** Put an item from the bag on a unit (null empties the slot); the old piece goes back in the bag. */
function equipItem(uid, slot, itemId) {
  const u = ACCT.units[uid]; if (!u) return 'No such unit.';
  if (itemId && !canEquip(u.job, slot, itemId)) return `${JOBS[u.job].name} cannot use that.`;
  if (itemId && ownedCount(itemId) < 1) return 'None left in the bag.';
  if (!itemId && slot === 'weapon') return 'Every unit keeps a weapon.';
  addItem(u.eq[slot], 1); u.eq[slot] = itemId || null; if (itemId) addItem(itemId, -1);
  saveAccount(); return null;
}
/** Change job: gear the new job cannot use goes to the bag; an empty weapon hand takes the best owned fit. */
function changeJob(uid, job) {
  const u = ACCT.units[uid]; if (!u || !jobAllowed(u.race, job)) return 'That race cannot take that job.';
  u.job = job;
  for (const s of SLOTS) if (u.eq[s] && !canEquip(job, s, u.eq[s])) { addItem(u.eq[s], 1); u.eq[s] = null; }
  if (!u.eq.weapon) {
    const own = Object.keys(ACCT.items).filter(id => canEquip(job, 'weapon', id)).sort((a, b) => ITEMS[b].price - ITEMS[a].price)[0];
    if (own) { u.eq.weapon = own; addItem(own, -1); } else u.eq.weapon = starterItem(job, 'weapon'); // a plain training weapon comes with the job
  }
  saveAccount(); return null;
}
/** Move a unit between the party and the boxes. */
function toBox(uid) {
  const h = unitHome(uid); if (!h || h.where !== 'party') return null;
  const f = freeBoxSlot(); if (!f) return 'The boxes are full.';
  ACCT.party.splice(h.i, 1); ACCT.boxes[f.b][f.i] = uid; saveAccount(); return null;
}
function toParty(uid) {
  const h = unitHome(uid); if (!h || h.where !== 'box') return null;
  if (ACCT.party.length >= CONFIG.party_size.value) return 'The party is full (10). Send someone to a box first.';
  ACCT.boxes[h.b][h.i] = null; ACCT.party.push(uid); saveAccount(); return null;
}
/** Swap a party unit with a boxed one in one step. */
function swapUnits(a, b) {
  const ha = unitHome(a), hb = unitHome(b); if (!ha || !hb) return;
  const put = (h, id) => { if (h.where === 'party') ACCT.party[h.i] = id; else ACCT.boxes[h.b][h.i] = id; };
  put(ha, b); put(hb, a); saveAccount();
}
/** Let a unit go: its gear returns to the bag. */
function releaseUnit(uid) {
  const u = ACCT.units[uid], h = unitHome(uid); if (!u || !h) return;
  if (h.where === 'party' && ACCT.party.length <= 1) return 'Keep at least one unit.';
  for (const s of SLOTS) addItem(u.eq[s], 1);
  if (h.where === 'party') ACCT.party.splice(h.i, 1); else ACCT.boxes[h.b][h.i] = null;
  delete ACCT.units[uid]; saveAccount(); return null;
}

/** Expected score and new rating after a ranked game (Elo). */
function eloAfter(mine, theirs, score) { const e = 1 / (1 + Math.pow(10, (theirs - mine) / 400)); return Math.round(mine + CONFIG.elo_k.value * (score - e)); }
/** Pay out and record a finished online match. score: 1 win, 0 loss, 0.5 draw. Returns a summary. */
function recordMatch(score, ranked, oppElo) {
  const base = score === 1 ? CONFIG.win_gold.value : CONFIG.loss_gold.value;
  const gold = Math.round(base * (ranked ? CONFIG.ranked_bonus.value : 1));
  const before = ACCT.elo;
  ACCT.gold += gold;
  if (score === 1) ACCT.wins++; else if (score === 0) ACCT.losses++;
  if (ranked) { ACCT.elo = eloAfter(ACCT.elo, oppElo ?? CONFIG.elo_start.value, score); ACCT.ranked.played++; if (score === 1) ACCT.ranked.wins++; }
  ACCT.history.unshift({ score, ranked: !!ranked, gold, elo: ACCT.elo, t: Date.now() }); ACCT.history.length = Math.min(ACCT.history.length, 30);
  saveAccount();
  return { gold, eloBefore: before, eloAfter: ACCT.elo };
}
/** Rank title shown next to the rating. */
function rankTitle(elo) { return elo >= 1600 ? 'Grandmaster' : elo >= 1400 ? 'Master' : elo >= 1250 ? 'Diamond' : elo >= 1100 ? 'Gold' : elo >= 950 ? 'Silver' : 'Bronze'; }
