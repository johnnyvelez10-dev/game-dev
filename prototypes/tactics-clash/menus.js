// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-18
// The screens outside battle: main menu, custom games, the shop (recruits and equipment), the
// armory (jobs, gear, battle party and PC boxes) and the Quick Play / Ranked queue.
// installMenus() runs inside the page script, so it can use the page's scenes, actions and UI.
'use strict';

function installMenus() {
  const say = (msg, ok) => { const el = document.getElementById('note'); if (el) { el.textContent = msg || ''; el.style.color = ok ? '#9ff0b0' : '#ffb0b0'; } };
  const goldTag = () => `<span style="color:#ffd65c;font-weight:bold">${ACCT.gold.toLocaleString()} gold</span>`;
  const gradeRow = j => STAT_KEYS.map((k, i) => `${STAT_LABEL[k]} <b>${JOBS[j].g[i]}</b>`).join(' ');
  const itemText = it => [modText(it.mods), it.bonus ? BONUSES[it.bonus].split(':')[0] : '', WEAPON_TYPES[it.kind] ? `crit ${Math.round(WEAPON_TYPES[it.kind].crit * 100)}%` : ''].filter(Boolean).join(' · ');
  const whoWears = it => JOB_IDS.filter(j => kindsFor(j, it.slot).includes(it.kind)).map(j => JOBS[j].name);
  const ed = u => esc(JSON.stringify({ name: u.name, race: u.race, job: u.job, eq: u.eq }));
  const topBar = title => `<div class="abs p row" style="left:16px;top:10px;right:16px;justify-content:space-between">
      <div style="font:bold 26px Georgia,serif;color:#f3dfae">${title}</div>
      <div class="row">${goldTag()}<button class="btn sm" data-a="leave">Main menu</button></div></div>
    <div class="abs" id="note" style="left:16px;bottom:8px;font-size:14px"></div>`;
  let mm = null; // the matchmaking search, while one runs

  // ---- Main menu --------------------------------------------------------------------------
  scenes.title = {
    enter() {
      NET.kind = 'hot'; NET.seat = 0; if (mm) { mm.cancel(); mm = null; } if (NET.link) { NET.link.close(); NET.link = null; }
      match = null; battle = null; HOST = null;
      const party = ACCT.party.map(id => ACCT.units[id]);
      UI.innerHTML = `
        <div class="abs" style="left:0;right:0;top:30px;text-align:center"><h1>TACTICS CLASH</h1>
          <div style="font:italic bold 19px Georgia,serif;color:#3a2a14;margin-top:6px">Build your party · read theirs · out-think them</div></div>
        <div class="abs panel p" style="left:40px;top:170px;width:330px;padding:14px">
          <h2>Play</h2>
          <div class="col">
            <button class="btn gold" data-a="queue" data-v="quick">Quick Play</button>
            <button class="btn gold" data-a="queue" data-v="ranked">Ranked</button>
            <button class="btn" data-a="custom">Custom Game</button>
          </div>
          <h2 style="margin-top:14px">Prepare</h2>
          <div class="col">
            <button class="btn" data-a="armory">Armory: jobs, gear and party</button>
            <button class="btn" data-a="shop">Shop: recruits and equipment</button>
            <button class="btn sm" data-a="figures">Meet the cast</button>
          </div>
        </div>
        <div class="abs panel p" style="left:870px;top:170px;width:370px;padding:14px">
          <div class="row"><input type="text" data-in="aname" value="${esc(ACCT.name)}" maxlength="16" style="width:190px"><span>${goldTag()}</span></div>
          <div style="margin:8px 0 2px">Rating <b style="font-size:20px;color:#ffd65c">${ACCT.elo}</b> · ${rankTitle(ACCT.elo)} <span class="tiny">(Season ${ACCT.season} · preseason, kept on this device)</span></div>
          <div class="small">Online record ${ACCT.wins} wins · ${ACCT.losses} losses · ranked ${ACCT.ranked.wins}/${ACCT.ranked.played}</div>
          <h3 style="margin-top:8px">Battle party (${party.length}/${tune.party_size})</h3>
          <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px">${party.map((u, i) => `<div class="pt" style="width:62px;height:62px" data-pt="0:${i}" data-ed="${ed(u)}" title="${esc(u.name)}"></div>`).join('')}</div>
          <div class="row small" style="margin-top:10px;flex-wrap:wrap"><span>Unit look</span>${styleButtons()}</div>
          <div class="row small" style="margin-top:6px"><span>Connection</span>
            <button class="btn sm ${NET.transport === 'peer' ? 'on' : ''}" data-a="transport" data-v="peer">Internet</button>
            <button class="btn sm ${NET.transport === 'tabs' ? 'on' : ''}" data-a="transport" data-v="tabs">Tabs of this browser (test)</button></div>
        </div>
        <div class="abs panel" style="left:440px;top:574px;width:400px;padding:8px 14px;font-size:13px;line-height:1.45">
          ${CONTROLS.map(c => esc(c)).join('<br>')}</div>
        <div class="abs" id="note" style="left:40px;top:640px;font-size:15px;font-weight:bold"></div>`;
    },
    update() {},
    draw(t) {
      clear(); if (GL_OK) R3.clear();
      if (paintedMode()) { // the painted cast, gently bobbing
        const cast = [['chicken', 'samurai', 0], ['owl', 'sage', 1], ['badger', 'warden', 2], ['bunny', 'fencer', 0], ['armadillo', 'gunner', 1]];
        cast.forEach(([race, job, team], i) => {
          const cv = unitSprite({ race, job }, team, JOBS[job].weapons[0], 'front', unitStyle());
          const w = 130, h = w * SPH / SPW, x = 392 + i * 96, y = 560 - h - Math.abs(Math.sin(t * 2.4 + i)) * 6;
          ctx.drawImage(cv, x, y, w, h);
        });
      }
      drawPortraits(t);
    },
  };
  inputs.aname = v => { ACCT.name = v.slice(0, 16) || 'Player'; saveAccount(); };
  actions.shop = () => go('shop');
  actions.armory = () => go('armory');
  actions.custom = () => go('custom');
  actions.figures = () => go('figures');
  actions.transport = v => { NET.transport = v; go(scene); };

  // ---- Custom game: same screen or an online room ------------------------------------------
  scenes.custom = {
    enter() { this.render(); },
    render() {
      const size = MAP_CHOICES.find(c => c.id === mapChoice).size;
      UI.innerHTML = `${topBar('Custom Game')}
        <div class="abs panel p" style="left:40px;top:70px;width:560px;padding:16px">
          <h2>Map</h2>${mapButtons()}
          <div class="small" style="margin-top:8px">Each map sets the battle size: this one is <b>${size}v${size}</b>. Three players always play free-for-all with ${tune.team_size_ffa} units each.</div>
          <h2 style="margin-top:16px">Same screen</h2>
          <div class="muted small" style="margin-bottom:8px">Pass the device. You bring your battle party; the other seats borrow a ready-made party. No gold for same-screen games.</div>
          <div class="row"><button class="btn gold" data-a="hot" data-v="2">2 players</button><button class="btn" data-a="hot" data-v="3">3 players (free-for-all)</button></div>
        </div>
        <div class="abs panel p" style="left:640px;top:70px;width:560px;padding:16px">
          <h2>Online with friends</h2>
          <div class="muted small" style="margin-bottom:10px">Host a room and read out the code, or type a friend's code. Only moves travel between you; every screen works out the same result. Online games pay gold.</div>
          <div class="col">
            <button class="btn gold" data-a="hostlobby">Host a room</button>
            <div class="row"><input type="text" id="code" maxlength="6" placeholder="ROOM CODE" style="width:160px;text-transform:uppercase">
              <button class="btn" data-a="join">Join</button></div>
            <div class="tiny" id="neterr" style="color:#ffb0b0"></div>
          </div>
        </div>`;
    },
    update() {}, draw(t) { clear(); if (GL_OK) R3.clear(); },
  };
  /** Enough units in the party for this map? */
  const partyCheck = need => { if (ACCT.party.length >= need) return true; say(`Your battle party needs at least ${need} units for this. Add some in the Armory.`); return false; };
  actions.hot = v => {
    const players = Number(v), mode = modeForMap(mapChoice, players);
    if (!partyCheck(modeSize(mode))) return;
    NET.kind = 'hot'; hostStart({ players });
  };

  // ---- Quick Play and Ranked: find a stranger with the same queue -------------------------
  scenes.queue = {
    enter(q) {
      if (NET.link) { NET.link.close(); NET.link = null; } if (mm) mm.cancel();
      this.q = q; this.status = 'Looking for an opponent…'; this.t0 = clock.now();
      if (!partyCheck(tune.team_size_war)) { this.status = 'Your party needs 6 units: maps can be 6v6.'; this.render(); return; }
      PEERS = { elos: [], names: [] };
      const self = this;
      mm = findMatch(NET.transport, q, {
        onStatus(t) { self.status = t; self.render(); },
        onHost(link) { NET.kind = 'host'; NET.seat = 0; NET.link = link; NET.joined = [true]; },
        onClient(link) { NET.kind = 'client'; NET.link = link; self.status = 'Opponent found! Waiting for the match…'; self.render(); },
        hostHooks: {
          maxSeats: 2,
          onJoin(seat) {
            NET.joined[seat] = true; NET.link.locked = true; sfx.turn(); self.status = 'Opponent found! Starting…'; self.render();
            setTimeout(() => { if (scene === 'queue') { // the host picks a random map; its size sets 4v4 or 6v6
              layoutMode = 'random';
              const choice = MAP_CHOICES[crypto.getRandomValues(new Uint32Array(1))[0] % MAP_CHOICES.length].id;
              hostStart({ players: 2, choice, ranked: q === 'ranked', queue: q });
            } }, 900);
          },
          onLeave(seat) { NET.joined[seat] = false; playerLeft(seat); if (scene !== 'results' && scene !== 'play') { NET.status = 'The other player left.'; go('wait', 'closed'); } },
          onMsg(seat, msg) { hostHandle(seat, msg); },
          onError(t) { self.status = 'Problem: ' + t; self.render(); },
        },
        clientHooks,
      });
      this.render();
    },
    render() {
      if (scene !== 'queue') return;
      const ranked = this.q === 'ranked';
      UI.innerHTML = `<div class="abs panel p" style="left:340px;top:200px;width:600px;padding:24px;text-align:center">
        <h2>${ranked ? 'Ranked' : 'Quick Play'}</h2>
        <div style="font-size:20px;margin:14px 0">${esc(this.status)}</div>
        <div class="small muted">${ranked ? `Your rating ${ACCT.elo} (${rankTitle(ACCT.elo)}). Wins pay ${Math.round(tune.win_gold * tune.ranked_bonus)} gold and move your rating.` : `Wins pay ${tune.win_gold} gold, losses ${tune.loss_gold}.`}
          The map is random: 4v4 or 6v6 by map. You will see their party, they will see yours.</div>
        <div class="small" style="margin-top:8px">${NET.transport === 'tabs' ? 'Connection: tabs of this browser (test).' : 'Connection: internet.'}</div>
        <button class="btn" style="margin-top:14px" data-a="leave">Cancel</button></div>`;
    },
    update() {}, draw() { clear(); if (GL_OK) R3.clear(); },
  };
  actions.queue = q => go('queue', q);

  // ---- Shop ---------------------------------------------------------------------------------
  const TABS = [['recruit', 'Recruits'], ['weapon', 'Weapons'], ['shield', 'Shields'], ['head', 'Headgear'], ['body', 'Body'], ['acc', 'Accessories']];
  const shop = { tab: 'recruit', race: 'bunny', job: 'fencer', kind: 'all', item: null };
  scenes.shop = {
    enter() { this.render(); },
    render() {
      const tabs = `<div class="abs p row" style="left:16px;top:52px">${TABS.map(([id, n]) => `<button class="btn sm ${shop.tab === id ? 'on' : ''}" data-a="stab" data-v="${id}">${n}</button>`).join('')}</div>`;
      UI.innerHTML = topBar('Shop') + tabs + (shop.tab === 'recruit' ? this.recruits() : this.items());
      const sc = UI.querySelector('.scroll'); if (sc && this.scroll) sc.scrollTop = this.scroll;
    },
    recruits() {
      const r = shop.race, jobs = jobsFor(r);
      if (!jobAllowed(r, shop.job)) shop.job = jobs[0];
      const j = JOBS[shop.job], ab = ABILITIES[j.ability], unit = makeUnit('Recruit', r, shop.job), c = computeUnit(cfgValues(), unit), price = recruitPrice(shop.job);
      const room = ACCT.party.length < tune.party_size ? 'joins your battle party' : freeBoxSlot() ? 'goes to a PC box (party full)' : 'no room: party and boxes full';
      return `<div class="abs panel p" style="left:16px;top:96px;width:760px;height:580px;padding:10px">
          <div class="row" style="flex-wrap:wrap">${RACE_IDS.map(id => `<button class="btn sm ${r === id ? 'on' : ''}" data-a="srace" data-v="${id}">${RACES[id].name}</button>`).join('')}</div>
          <div class="small" style="margin:6px 0">${esc(RACES[r].identity)}. ${statMods(RACES[r].mods)}</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${jobs.map(id => `<div class="card ${shop.job === id ? 'on' : ''}" data-a="sjob" data-v="${id}">
            <b>${JOBS[id].name}</b> ${JOBS[id].race ? `<span class="tag" style="background:#8a5a14">${RACES[r].name} only</span>` : ''}<br>
            <span class="tiny">${JOBS[id].role} · ${JOBS[id].weapons.map(w => WEAPON_TYPES[w].name).join(' / ')}</span><br>
            <span style="color:#ffd65c">${recruitPrice(id)} gold</span></div>`).join('')}</div>
        </div>
        <div class="abs panel p" style="left:786px;top:96px;width:478px;height:580px;padding:12px">
          <div class="row" style="align-items:flex-start">
            <div class="pt big" style="width:200px;height:240px" data-pt="0:0" data-ed="${ed(unit)}"></div>
            <div class="small" style="flex:1"><b style="font-size:18px">${RACES[r].name} ${j.name}</b><br>${j.role}${j.race ? ', race-only job' : ''}<br>
              Grades: ${gradeRow(shop.job)}<br>Move ${j.move} · Jump ${j.jump}<br>
              Wears: ${kindsFor(shop.job, 'head').map(k => KIND_NAME[k]).join('/')}, ${kindsFor(shop.job, 'body').map(k => KIND_NAME[k]).join('/')}${j.shield ? ', Shield' : ''}<br>
              With starter gear: ${statLine(c)} · Crit ${Math.round(c.crit * 100)}%</div></div>
          <div class="tip" style="margin-top:8px"><b style="color:#ffd65c">${ab.name}</b>: ${esc(ab.desc)} <span class="tiny">(cooldown ${ab.cd})</span></div>
          <div class="row" style="margin-top:12px"><input type="text" id="rname" maxlength="12" placeholder="Name (optional)" style="width:180px">
            <button class="btn gold" data-a="sbuyunit" ${ACCT.gold >= price ? '' : 'disabled'}>Recruit: ${price} gold</button></div>
          <div class="tiny" style="margin-top:6px">Comes with starter gear. The new unit ${room}. Units owned: ${unitCount()}.</div>
        </div>`;
    },
    items() {
      const slot = shop.tab;
      const kinds = [...new Set(ITEM_ROWS.map(r => r[0]).map(id => ITEMS[id]).filter(it => it.slot === slot).map(it => it.kind))];
      if (shop.kind !== 'all' && !kinds.includes(shop.kind)) shop.kind = 'all';
      const list = Object.values(ITEMS).filter(it => it.slot === slot && (shop.kind === 'all' || it.kind === shop.kind)).sort((a, b) => a.kind.localeCompare(b.kind) || a.price - b.price);
      if (!shop.item || !list.includes(ITEMS[shop.item])) shop.item = list[0] && list[0].id;
      const it = ITEMS[shop.item];
      return `<div class="abs panel p" style="left:16px;top:96px;width:760px;height:580px;padding:10px">
          ${kinds.length > 1 ? `<div class="row" style="flex-wrap:wrap;margin-bottom:6px"><button class="btn sm ${shop.kind === 'all' ? 'on' : ''}" data-a="skind" data-v="all">All</button>${kinds.map(k => `<button class="btn sm ${shop.kind === k ? 'on' : ''}" data-a="skind" data-v="${k}">${WEAPON_TYPES[k] ? WEAPON_TYPES[k].name : KIND_NAME[k]}</button>`).join('')}</div>` : ''}
          <div class="scroll p" style="height:${kinds.length > 1 ? 520 : 556}px;overflow-y:auto">
          <table class="st" style="width:100%;font-size:14px">${list.map(x => `<tr class="unitrow ${x.id === shop.item ? 'on' : ''}" data-a="sitem" data-v="${x.id}" style="display:table-row">
            <td><b>${esc(x.name)}</b><br><span class="tiny">${WEAPON_TYPES[x.kind] ? WEAPON_TYPES[x.kind].name : KIND_NAME[x.kind]}</span></td>
            <td class="small">${esc(itemText(x))}</td><td style="color:#ffd65c;text-align:right">${x.price}</td><td class="small" style="text-align:right">own ${ownedCount(x.id)}</td></tr>`).join('')}</table></div>
        </div>
        <div class="abs panel p" style="left:786px;top:96px;width:478px;height:580px;padding:14px">
          ${it ? `<h2>${esc(it.name)}</h2><div class="small">${WEAPON_TYPES[it.kind] ? WEAPON_TYPES[it.kind].name + ` · reach ${WEAPON_TYPES[it.kind].range.join('-')}` : KIND_NAME[it.kind]}</div>
          <div style="margin:8px 0;font-size:15px">${esc(modText(it.mods) || 'No stat change')}</div>
          ${it.bonus ? `<div style="color:#ffe08a">${esc(BONUSES[it.bonus])}</div>` : ''}
          ${WEAPON_TYPES[it.kind] ? `<div class="small">Critical chance ${Math.round(WEAPON_TYPES[it.kind].crit * 100)}% (x${tune.crit_mult} damage)</div>` : ''}
          <div class="small" style="margin-top:8px">Worn by: ${whoWears(it).join(', ')}</div>
          <div style="margin-top:14px">In your bag: <b>${ownedCount(it.id)}</b></div>
          <div class="row" style="margin-top:10px"><button class="btn gold" data-a="sbuy" ${ACCT.gold >= it.price ? '' : 'disabled'}>Buy: ${it.price} gold</button>
            <button class="btn" data-a="ssell" ${ownedCount(it.id) > 0 ? '' : 'disabled'}>Sell: ${sellPrice(it.id)} gold</button></div>
          <div class="tiny" style="margin-top:8px">Items in use by a unit are not in the bag; unequip them in the Armory to sell.</div>` : ''}
        </div>`;
    },
    update() {},
    draw(t) { clear(); if (GL_OK) R3.clear(); drawPortraits(t); },
  };
  const statMods = m => STAT_KEYS.map(k => m[k] ? `${STAT_LABEL[k]} ${m[k] > 0 ? '+' : ''}${m[k]}` : '').filter(Boolean).join(', ');
  const keepScroll = () => { const sc = UI.querySelector('.scroll'); scenes.shop.scroll = sc ? sc.scrollTop : 0; };
  actions.stab = v => { shop.tab = v; shop.kind = 'all'; shop.item = null; scenes.shop.scroll = 0; scenes.shop.render(); };
  actions.srace = v => { shop.race = v; scenes.shop.render(); };
  actions.sjob = v => { shop.job = v; scenes.shop.render(); };
  actions.skind = v => { shop.kind = v; shop.item = null; scenes.shop.scroll = 0; scenes.shop.render(); };
  actions.sitem = v => { keepScroll(); shop.item = v; scenes.shop.render(); };
  actions.sbuy = () => { keepScroll(); const e = buyItem(shop.item); sfx.lock(); scenes.shop.render(); say(e || `Bought ${ITEMS[shop.item].name}.`, !e); };
  actions.ssell = () => { keepScroll(); const e = sellItem(shop.item); scenes.shop.render(); say(e || `Sold ${ITEMS[shop.item].name}.`, !e); };
  actions.sbuyunit = () => {
    const name = ((document.getElementById('rname') || {}).value || '').trim().slice(0, 12);
    const r = buyRecruit(shop.race, shop.job, name);
    const ok = r && r.startsWith('u'); if (ok) sfx.win();
    scenes.shop.render(); say(ok ? `${ACCT.units[r].name} the ${RACES[shop.race].name} ${JOBS[shop.job].name} joined you.` : r, ok);
  };

  // ---- Armory -------------------------------------------------------------------------------
  const arm = { uid: null, box: 0, slot: 'weapon' };
  scenes.armory = {
    enter() { if (!ACCT.units[arm.uid]) arm.uid = ACCT.party[0] || Object.keys(ACCT.units)[0]; this.render(); },
    render() {
      const u = ACCT.units[arm.uid], home = u && unitHome(arm.uid);
      const party = ACCT.party, box = ACCT.boxes[arm.box];
      const left = `<div class="abs panel p" style="left:16px;top:52px;width:330px;height:620px;padding:8px">
          <h3>Battle party ${party.length}/${tune.party_size} <span class="tiny">you pick your fighters from these</span></h3>
          <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px">${[...Array(tune.party_size).keys()].map(i => { const id = party[i], x = ACCT.units[id];
            return x ? `<div class="pt" style="width:58px;height:58px;cursor:pointer;pointer-events:auto;${id === arm.uid ? 'border-color:#ffd65c;border-width:3px' : ''}" data-a="asel" data-v="${id}" data-pt="0:${i}" data-ed="${ed(x)}" title="${esc(x.name)}"></div>`
              : `<div class="pt" style="width:58px;height:58px;opacity:.35"></div>`; }).join('')}</div>
          <div class="row" style="margin-top:10px;flex-wrap:wrap">${ACCT.boxes.map((b, i) => `<button class="btn sm ${arm.box === i ? 'on' : ''}" data-a="abox" data-v="${i}">Box ${i + 1} (${b.filter(Boolean).length})</button>`).join('')}</div>
          <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:3px;margin-top:6px">${box.map((id, i) => { const x = ACCT.units[id];
            return x ? `<div class="pt" style="width:48px;height:48px;cursor:pointer;pointer-events:auto;${id === arm.uid ? 'border-color:#ffd65c;border-width:3px' : ''}" data-a="asel" data-v="${id}" data-pt="0:${i}" data-ed="${ed(x)}" title="${esc(x.name)}"></div>`
              : `<div class="pt" style="width:48px;height:48px;opacity:.25"></div>`; }).join('')}</div>
        </div>`;
      if (!u) { UI.innerHTML = topBar('Armory') + left; return; }
      const c = computeUnit(cfgValues(), u), j = JOBS[u.job], ab = ABILITIES[j.ability];
      const center = `<div class="abs panel p" style="left:356px;top:52px;width:430px;height:620px;padding:10px">
          <div class="row" style="align-items:flex-start">
            <div class="pt big" style="width:190px;height:230px" data-pt="0:0" data-ed="${ed(u)}"></div>
            <div style="flex:1"><input type="text" data-in="uname" value="${esc(u.name)}" maxlength="12" style="width:170px">
              <div style="margin:6px 0"><b>${RACES[u.race].name} ${j.name}</b><br><span class="small">${j.role} · Move ${c.move} · Jump ${c.jump} · Reach ${c.range.join('-')}</span></div>
              <table class="st">${STAT_KEYS.map(k => `<tr><td>${STAT_LABEL[k]}</td><td style="text-align:right"><b>${c.stats[k]}</b></td><td class="tiny">${j.g[STAT_KEYS.indexOf(k)]}</td></tr>`).join('')}
                <tr><td>Crit</td><td style="text-align:right"><b>${Math.round(c.crit * 100)}%</b></td><td></td></tr></table></div></div>
          <div class="tip" style="margin:6px 0"><b style="color:#ffd65c">${ab.name}</b>: ${esc(ab.desc)}</div>
          ${c.bonuses.length ? `<div class="small" style="color:#ffe08a">${c.bonuses.map(b => esc(BONUSES[b])).join('<br>')}</div>` : ''}
          <h3>Job</h3>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">${jobsFor(u.race).map(id => `<button class="btn sm ${u.job === id ? 'on' : ''}" style="padding:4px 2px;font-size:12px;${JOBS[id].race ? 'background-image:linear-gradient(180deg,#fff1c4,#f2c45a 60%,#d4952a)' : ''}" data-a="ajob" data-v="${id}">${JOBS[id].name}</button>`).join('')}</div>
          <div class="row" style="margin-top:8px">${home.where === 'party' ? `<button class="btn sm" data-a="atobox">Send to box</button>` : `<button class="btn sm" data-a="atoparty">Add to party</button>`}
            <button class="btn sm red" data-a="arelease">Release</button><span class="tiny">Gold race-only jobs</span></div>
        </div>`;
      const s = arm.slot, kinds = kindsFor(u.job, s);
      const owned = Object.keys(ACCT.items).filter(id => canEquip(u.job, s, id)).sort((a, b) => ITEMS[a].price - ITEMS[b].price);
      const right = `<div class="abs panel p" style="left:796px;top:52px;width:468px;height:620px;padding:10px">
          <h3>Equipment</h3>
          ${SLOTS.map(sl => { const it = ITEMS[u.eq[sl]], can = kindsFor(u.job, sl).length > 0;
            return `<div class="card ${arm.slot === sl ? 'on' : ''}" style="margin-bottom:4px;${can ? '' : 'opacity:.45'}" data-a="aslot" data-v="${sl}">
              <span class="tiny" style="display:inline-block;width:76px">${SLOT_NAME[sl]}</span><b>${it ? esc(it.name) : can ? '(empty)' : '(this job cannot)'}</b>
              ${it ? `<span class="small"> ${esc(itemText(it))}</span>` : ''}</div>`; }).join('')}
          <h3 style="margin-top:8px">${SLOT_NAME[s]}: ${kinds.length ? kinds.map(k => WEAPON_TYPES[k] ? WEAPON_TYPES[k].name : KIND_NAME[k]).join(' / ') : 'not for this job'} in your bag</h3>
          <div class="scroll p" style="height:250px;overflow-y:auto">
            ${s !== 'weapon' && u.eq[s] ? `<div class="card" style="margin-bottom:3px" data-a="aequip" data-v="">Take it off</div>` : ''}
            ${owned.map(id => { const it = ITEMS[id]; return `<div class="card" style="margin-bottom:3px" data-a="aequip" data-v="${id}"><b>${esc(it.name)}</b> ×${ownedCount(id)} <span class="small">${esc(itemText(it))}</span></div>`; }).join('')
              || `<div class="tiny">Nothing in your bag fits. <button class="btn sm" data-a="shop">Shop</button></div>`}
          </div>
        </div>`;
      UI.innerHTML = topBar('Armory') + left + center + right;
    },
    update() {},
    draw(t) { clear(); if (GL_OK) R3.clear(); drawPortraits(t); },
  };
  const act = (e, ok) => { scenes.armory.render(); say(e || ok || '', !e); };
  actions.asel = v => { arm.uid = v; scenes.armory.render(); };
  actions.abox = v => { arm.box = Number(v); scenes.armory.render(); };
  actions.ajob = v => act(changeJob(arm.uid, v), `Now a ${JOBS[v].name}.`);
  actions.aslot = v => { arm.slot = v; scenes.armory.render(); };
  actions.aequip = v => act(equipItem(arm.uid, arm.slot, v || null), v ? `Equipped ${ITEMS[v].name}.` : 'Taken off.');
  actions.atobox = () => act(toBox(arm.uid), 'Sent to a box.');
  actions.atoparty = () => act(toParty(arm.uid), 'Joined the battle party.');
  actions.arelease = () => {
    const u = ACCT.units[arm.uid]; if (!u || !confirm(`Release ${u.name}? Their gear goes back to your bag.`)) return;
    const e = releaseUnit(arm.uid); if (!e) arm.uid = ACCT.party[0]; act(e, 'Released.');
  };
  inputs.uname = v => { const u = ACCT.units[arm.uid]; if (u) { u.name = v.slice(0, 12) || 'Unit'; saveAccount(); } };
}
