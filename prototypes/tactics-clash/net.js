// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-10
// Online transports. The host is seat 0 and relays everything; clients send to the host only.
// Two kinds: 'peer' (PeerJS over the internet, loaded only when chosen) and 'tabs'
// (BroadcastChannel between tabs of one browser, for testing without the internet).
'use strict';

const PEERJS_URL = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const ROOM_PREFIX = 'tactics-clash-v1-';

/** Load PeerJS on demand. Resolves with the Peer constructor. */
function loadPeer() {
  if (window.Peer) return Promise.resolve(window.Peer);
  return new Promise((ok, fail) => {
    const s = document.createElement('script'); s.src = PEERJS_URL; s.async = true;
    s.onload = () => window.Peer ? ok(window.Peer) : fail(new Error('PeerJS did not load'));
    s.onerror = () => fail(new Error('Could not load PeerJS (are you online?)'));
    document.head.appendChild(s);
  });
}

/** A short room code people can read aloud. */
function makeCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = '';
  const r = crypto.getRandomValues(new Uint32Array(5));
  for (let i = 0; i < 5; i++) s += A[r[i] % A.length];
  return s;
}

/**
 * Host a room. h: { maxSeats, onOpen(code), onJoin(seat), onLeave(seat), onMsg(seat, msg), onError(text) }.
 * Returns { send(seat, msg), broadcast(msg), close() }.
 */
function createHost(kind, h) {
  const code = makeCode(), links = {}; // seat → send fn
  const freeSeat = () => { for (let s = 1; s < h.maxSeats; s++) if (!links[s]) return s; return -1; };
  const api = {
    code,
    send(seat, msg) { if (links[seat]) links[seat](msg); },
    broadcast(msg) { for (const s in links) links[s](msg); },
    close() {},
  };
  if (kind === 'tabs') {
    const ch = new BroadcastChannel(ROOM_PREFIX + code), cids = {};
    ch.onmessage = e => {
      const m = e.data;
      if (m.type === 'join') {
        const seat = freeSeat();
        if (seat < 0) { ch.postMessage({ to: m.cid, type: 'full' }); return; }
        cids[seat] = m.cid; links[seat] = msg => ch.postMessage({ to: m.cid, type: 'data', data: msg });
        ch.postMessage({ to: m.cid, type: 'welcome', seat }); h.onJoin(seat);
      } else if (m.type === 'data' && m.from != null && cids[m.from] === m.cid) h.onMsg(m.from, m.data);
      else if (m.type === 'leave') { for (const s in cids) if (cids[s] === m.cid) { delete links[s]; delete cids[s]; h.onLeave(Number(s)); } }
    };
    api.close = () => ch.close();
    setTimeout(() => h.onOpen(code), 0);
    return api;
  }
  loadPeer().then(Peer => {
    const peer = new Peer(ROOM_PREFIX + code);
    api.close = () => peer.destroy();
    peer.on('open', () => h.onOpen(code));
    peer.on('error', e => h.onError(String(e.type || e.message || e)));
    peer.on('connection', conn => {
      conn.on('open', () => {
        const seat = freeSeat();
        if (seat < 0) { conn.send({ type: 'full' }); setTimeout(() => conn.close(), 300); return; }
        links[seat] = msg => conn.send({ type: 'data', data: msg });
        conn.send({ type: 'welcome', seat }); h.onJoin(seat);
        conn.on('data', m => { if (m && m.type === 'data') h.onMsg(seat, m.data); });
        conn.on('close', () => { if (links[seat]) { delete links[seat]; h.onLeave(seat); } });
      });
    });
  }).catch(e => h.onError(e.message));
  return api;
}

/**
 * Join a room. h: { onWelcome(seat), onMsg(msg), onClose(), onError(text) }.
 * Returns { send(msg), close() }.
 */
function createClient(kind, code, h) {
  code = code.trim().toUpperCase();
  const api = { send() {}, close() {} };
  if (kind === 'tabs') {
    const ch = new BroadcastChannel(ROOM_PREFIX + code), cid = makeCode() + makeCode();
    let seat = null;
    ch.onmessage = e => {
      const m = e.data;
      if (m.to !== cid) return;
      if (m.type === 'welcome') { seat = m.seat; h.onWelcome(seat); }
      else if (m.type === 'full') h.onError('That room is full.');
      else if (m.type === 'data') h.onMsg(m.data);
    };
    api.send = msg => ch.postMessage({ type: 'data', from: seat, cid, data: msg });
    api.close = () => { ch.postMessage({ type: 'leave', cid }); ch.close(); };
    ch.postMessage({ type: 'join', cid });
    const t = setTimeout(() => { if (seat == null) h.onError('No room with that code is open in this browser.'); }, 2500);
    return api;
  }
  loadPeer().then(Peer => {
    const peer = new Peer();
    api.close = () => peer.destroy();
    peer.on('error', e => h.onError(e.type === 'peer-unavailable' ? 'No room with that code.' : String(e.type || e)));
    peer.on('open', () => {
      const conn = peer.connect(ROOM_PREFIX + code, { reliable: true });
      api.send = msg => conn.open && conn.send({ type: 'data', data: msg });
      conn.on('data', m => {
        if (!m) return;
        if (m.type === 'welcome') h.onWelcome(m.seat);
        else if (m.type === 'full') h.onError('That room is full.');
        else if (m.type === 'data') h.onMsg(m.data);
      });
      conn.on('close', () => h.onClose());
    });
  }).catch(e => h.onError(e.message));
  return api;
}
