// Dragon Realms D&D — multiplayer server (no dependencies, just Node.js)
// Run:  node server.js     then open http://localhost:8080  (other devices: http://<your-ip>:8080)
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const PORT = process.env.PORT || 8080;
const PUB = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.svg': 'image/svg+xml' };

// ---- ⏱️ Boss Rush high scores (saved to rush.json) ----
const RUSH_FILE = path.join(__dirname, 'rush.json');
let rush = []; try { rush = JSON.parse(fs.readFileSync(RUSH_FILE, 'utf8')) || []; } catch (e) {}
const rushSort = (a, b) => (a.rounds + a.retries * 5) - (b.rounds + b.retries * 5) || a.ms - b.ms;
function rushApi(req, res) {
  const out = () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(rush.slice(0, 10))); };
  if (req.method !== 'POST') return out();
  let body = ''; req.on('data', d => { body += d; if (body.length > 2000) req.destroy(); });
  req.on('end', () => {
    try {
      const e = JSON.parse(body), n = x => Math.max(0, Math.min(1e9, Math.floor(+x || 0)));
      const entry = { name: String(e.name || 'Hero').replace(/[<>&"]/g, '').slice(0, 40), rounds: n(e.rounds), ms: n(e.ms), retries: n(e.retries) };
      if (entry.rounds > 0) { rush.push(entry); rush.sort(rushSort); rush = rush.slice(0, 50); fs.writeFile(RUSH_FILE, JSON.stringify(rush), () => {}); }
    } catch (err) {}
    out();
  });
}
// ---- 💬 Feedback (saved to feedback.json) ----
const FB_FILE = path.join(__dirname, 'feedback.json');
let feedback = []; try { feedback = JSON.parse(fs.readFileSync(FB_FILE, 'utf8')) || []; } catch (e) {}
const fbLast = new Map(); // ip -> time of last message (1 message every 10 seconds)
function feedbackApi(req, res) {
  const out = (extra) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(Object.assign({ list: feedback.slice(-30).reverse() }, extra || {}))); };
  if (req.method !== 'POST') return out();
  let body = ''; req.on('data', d => { body += d; if (body.length > 4000) req.destroy(); });
  req.on('end', () => {
    const ip = req.socket.remoteAddress || '?', now = Date.now();
    if (now - (fbLast.get(ip) || 0) < 10000) return out({ error: 'Wait a few seconds before sending more feedback' });
    try {
      const e = JSON.parse(body), clean = (t, n) => String(t || '').replace(/[<>]/g, '').trim().slice(0, n);
      const entry = { name: clean(e.name, 20) || 'A player', stars: Math.max(1, Math.min(5, Math.floor(+e.stars || 5))),
        kind: ['idea', 'bug', 'love', 'hard', 'easy'].includes(e.kind) ? e.kind : 'idea', text: clean(e.text, 500), time: new Date().toISOString() };
      if (!entry.text) return out({ error: 'Write something first' });
      fbLast.set(ip, now); feedback.push(entry); feedback = feedback.slice(-500);
      fs.writeFile(FB_FILE, JSON.stringify(feedback, null, 1), () => {});
      out({ ok: true });
    } catch (err) { out({ error: 'Could not read that' }); }
  });
}
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/api/rush') return rushApi(req, res);
  if (u === '/api/feedback') return feedbackApi(req, res);
  if (u === '/') u = '/index.html';
  const f = path.normalize(path.join(PUB, u));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(d);
  });
});

// ---------- tiny WebSocket implementation ----------
const rooms = new Map(); // code -> { code, clients:[], host, state }
const arena = new Set();  // clients in the online PvP lobby
const asks = new Map();   // asker cid -> { to, timer, kind: 'duel' | 'team' }
const everyone = new Set(); // every connected client
const SERVERS = 3;        // 3 servers to pick from (each has its own rooms + PvP lobby)
// ---- PvP trophies leaderboard (saved to leaderboard.json) ----
const BOARD_FILE = path.join(__dirname, 'leaderboard.json');
let board = {}; try { board = JSON.parse(fs.readFileSync(BOARD_FILE, 'utf8')) || {}; } catch (e) {}
let boardTimer = null;
function saveBoard() { clearTimeout(boardTimer); boardTimer = setTimeout(() => fs.writeFile(BOARD_FILE, JSON.stringify(board), () => {}), 1000); }
function boardOf(name) { const k = String(name || '?').toLowerCase(); return board[k] || (board[k] = { name: String(name).slice(0, 16), trophies: 0, wins: 0, losses: 0 }); }
function topBoard() { return Object.values(board).sort((a, b) => b.trophies - a.trophies || b.wins - a.wins).slice(0, 10); }
function sameSrv(c) { return [...arena].filter(x => x.srv === c.srv); }
function serverCounts() { const n = Array(SERVERS).fill(0); for (const x of everyone) n[(x.srv || 1) - 1]++; for (const x of everyone) send(x, { t: 'servers', counts: n }); }
let nextCid = 1;
const wchatHist = []; // 💬 world chat (main menu)
const BAD_WORDS = ['stupid', 'idiot', 'dumb', 'shut up', 'hate you', 'kill yourself', 'loser'];

server.on('upgrade', (req, sock) => {
  if ((req.headers['upgrade'] || '').toLowerCase() !== 'websocket') { sock.destroy(); return; }
  const key = req.headers['sec-websocket-key'];
  const acc = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
  sock.setNoDelay(true);
  const c = { id: 'c' + (nextCid++), sock, buf: Buffer.alloc(0), room: null, frag: [], closed: false, srv: 1 };
  everyone.add(c);
  sock.on('data', d => { c.buf = Buffer.concat([c.buf, d]); parse(c); });
  sock.on('close', () => leave(c));
  sock.on('error', () => leave(c));
});

function frame(data, op = 1) {
  const len = data.length; let h;
  if (len < 126) { h = Buffer.alloc(2); h[1] = len; }
  else if (len < 65536) { h = Buffer.alloc(4); h[1] = 126; h.writeUInt16BE(len, 2); }
  else { h = Buffer.alloc(10); h[1] = 127; h.writeBigUInt64BE(BigInt(len), 2); }
  h[0] = 0x80 | op;
  return Buffer.concat([h, data]);
}
function parse(c) {
  while (true) {
    const b = c.buf;
    if (b.length < 2) return;
    const fin = b[0] & 0x80, op = b[0] & 0x0f, masked = b[1] & 0x80;
    let len = b[1] & 0x7f, off = 2;
    if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
    const mOff = off; if (masked) off += 4;
    if (b.length < off + len) return;
    const payload = Buffer.from(b.subarray(off, off + len));
    if (masked) for (let i = 0; i < len; i++) payload[i] ^= b[mOff + (i & 3)];
    c.buf = b.subarray(off + len);
    if (op === 8) { try { c.sock.end(frame(Buffer.alloc(0), 8)); } catch (e) {} leave(c); return; }
    if (op === 9) { try { c.sock.write(frame(payload, 10)); } catch (e) {} continue; }
    if (op === 10) continue;
    c.frag.push(payload);
    if (fin) {
      const msg = Buffer.concat(c.frag).toString('utf8'); c.frag = [];
      try { onMsg(c, JSON.parse(msg)); } catch (e) { console.log('bad message', e.message); }
    }
  }
}
function send(c, obj) { if (c.closed) return; try { c.sock.write(frame(Buffer.from(JSON.stringify(obj)))); } catch (e) {} }

// ---------- rooms / relay ----------
function code() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s; do { s = ''; for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)]; } while (rooms.has(s)); return s; }

function onMsg(c, m) {
  const room = c.room;
  switch (m.t) {
    case 'hello': { // pick one of the 3 servers
      const n = Math.max(1, Math.min(SERVERS, Math.floor(+m.srv) || 1));
      if (n !== c.srv) { const old = c.srv; if (c.room) leaveRoom(c); breakTeam(c); if (arena.delete(c)) arenaList(old); c.srv = n; }
      send(c, { t: 'srv', srv: c.srv }); serverCounts();
      break;
    }
    case 'create': {
      const r = { code: code(), clients: [c], host: c, state: null, srv: c.srv };
      rooms.set(r.code, r); c.room = r;
      send(c, { t: 'welcome', cid: c.id, host: true, room: r.code });
      console.log(`Room ${r.code} created by ${c.id}`);
      break;
    }
    case 'join': {
      const r = rooms.get(String(m.room || '').toUpperCase());
      if (!r) { send(c, { t: 'error', msg: 'Room not found. Check the code!' }); return; }
      if (r.srv !== c.srv) { send(c, { t: 'error', msg: `That room is on Server ${r.srv}. Switch to Server ${r.srv} to join it!` }); return; }
      const spec = !!m.spectate;
      if (!spec && r.clients.filter(x => !x.spectator).length >= 6) { send(c, { t: 'error', msg: 'Room is full (6 players max). You can still join as a 👀 spectator!' }); return; }
      if (r.clients.length >= 26) { send(c, { t: 'error', msg: 'Room is full.' }); return; }
      c.spectator = spec;
      r.clients.push(c); c.room = r;
      send(c, { t: 'welcome', cid: c.id, host: false, room: r.code, spectator: spec });
      if (!spec) send(r.host, { t: 'peerJoin', cid: c.id, char: m.char });
      if (r.state) send(c, { t: 'state', state: r.state });
      specCount(r);
      console.log(`${c.id} joined room ${r.code}${spec ? ' as a spectator' : ''}`);
      break;
    }
    case 'act':
      if (room && room.host !== c) send(room.host, { t: 'act', from: c.id, action: m.action });
      break;
    case 'state':
      if (room && room.host === c) { room.state = m.state; for (const o of room.clients) if (o !== c) send(o, { t: 'state', state: m.state }); }
      break;
    case 'arenaJoin': { // enter the PvP lobby (also used to come back after a duel)
      if (c.room) leaveRoom(c);
      const h = m.char || {};
      c.hero = { name: String(h.name || 'Hero').slice(0, 16), cls: String(h.cls || ''), lvl: +h.lvl || 1, look: h.look && typeof h.look === 'object' && !(h.look.drawn && (typeof h.look.drawn !== 'string' || h.look.drawn.length > 12000)) ? h.look : null };
      c.char = m.char; const isNew = !arena.has(c); arena.add(c);
      send(c, { t: 'arenaHi', cid: c.id, srv: c.srv });
      if (isNew) for (const o of sameSrv(c)) send(o, { t: 'lchat', sys: true, text: `👋 ${c.hero.name} joined the lobby` });
      arenaList(c.srv);
      break;
    }
    case 'lchat': { // lobby chat
      if (!arena.has(c)) return;
      const text = String(m.text || '').slice(0, 200).trim(); if (!text) return;
      const now = Date.now(); if (c.lastChat && now - c.lastChat < 700) return; c.lastChat = now;
      for (const o of sameSrv(c)) send(o, { t: 'lchat', name: c.hero.name, text });
      break;
    }
    case 'leaveTeam': if (c.partner) { const p = c.partner; breakTeam(c); send(p, { t: 'lchat', sys: true, text: `💔 ${c.hero.name} left your team.` }); arenaList(c.srv); } break;
    case 'duelEnd': { // the duel host reports who won
      const r = c.room; if (!r || !r.duel || r.host !== c || r.lastNo === m.no) return; r.lastNo = m.no;
      const win = new Set(Array.isArray(m.winners) ? m.winners : []), players = r.clients.filter(x => !x.spectator && x.hero);
      if (!win.size || win.size >= players.length) return;
      for (const x of players) {
        const b = boardOf(x.hero.name), won = win.has(x.id), delta = won ? 30 : -Math.min(15, b.trophies);
        b.trophies += delta; if (won) b.wins++; else b.losses++; b.name = x.hero.name;
        send(x, { t: 'trophies', delta, total: b.trophies, won });
      }
      saveBoard(); arenaList(c.srv);
      break;
    }
    case 'challenge': {
      const to = [...arena].find(x => x.id === m.to), kind = m.kind === 'team' ? 'team' : 'duel';
      if (!arena.has(c) || !to || to === c || to.srv !== c.srv) return send(c, { t: 'declined', name: '?', why: 'That player is gone.' });
      if (to.room || c.room) return send(c, { t: 'declined', name: to.hero.name, why: `${to.hero.name} is already in a fight.` });
      if (kind === 'team' && c.partner === to) return send(c, { t: 'declined', name: to.hero.name, why: `${to.hero.name} is already on your team!` });
      if (kind === 'duel' && c.partner === to) return send(c, { t: 'declined', name: to.hero.name, why: `${to.hero.name} is your teammate! Leave the team first to fight them.` });
      cancelAsk(c);
      const v2 = kind === 'duel' && is2v2(c, to);
      const timer = setTimeout(() => { if (asks.get(c.id)?.to === to) { asks.delete(c.id); send(c, { t: 'declined', name: to.hero.name, why: `${to.hero.name} did not answer.` }); send(to, { t: 'askGone', from: c.id }); } }, 30000);
      asks.set(c.id, { to, timer, kind });
      send(to, { t: 'challenged', from: c.id, hero: c.hero, kind, v2, mate: c.partner ? c.partner.hero.name : null });
      send(c, { t: 'askSent', to: to.id, name: to.hero.name, kind, v2 });
      break;
    }
    case 'cancelAsk': cancelAsk(c); break;
    case 'answer': { // m.from = challenger cid, m.ok = true/false
      const from = [...arena].find(x => x.id === m.from), a = from && asks.get(from.id);
      if (!a || a.to !== c) return send(c, { t: 'askGone', from: m.from });
      clearTimeout(a.timer); asks.delete(from.id);
      if (!m.ok) return send(from, { t: 'declined', name: c.hero.name, why: `${c.hero.name} said no.` });
      if (from.room || c.room) return send(c, { t: 'askGone', from: m.from });
      if (a.kind === 'team') { // 🤝 make a team of 2
        breakTeam(from); breakTeam(c); from.partner = c; c.partner = from;
        for (const x of [from, c]) send(x, { t: 'lchat', sys: true, text: `🤝 ${from.hero.name} and ${c.hero.name} are now a TEAM! Challenge another team for a 2v2!` });
        arenaList(c.srv); break;
      }
      // start a duel room: the challenger hosts it (2v2 when both players have a free teammate)
      const v2 = is2v2(from, c), teamA = v2 ? [from, from.partner] : [from], teamB = v2 ? [c, c.partner] : [c], all = teamA.concat(teamB);
      const r = { code: code(), clients: all, host: from, state: null, duel: true, srv: from.srv };
      rooms.set(r.code, r); all.forEach(x => { x.room = r; x.spectator = false; });
      for (const [k, v] of [...asks]) if (all.includes(v.to) || all.some(x => x.id === k)) cancelAsk({ id: k });
      const foeOf = x => (teamA.includes(x) ? teamB : teamA).map(y => y.hero.name).join(' & ');
      all.forEach(x => send(x, { t: 'welcome', cid: x.id, host: x === from, room: r.code, duel: true, foe: foeOf(x), size: all.length, team: v2 ? (teamA.includes(x) ? 'A' : 'B') : null }));
      all.forEach(x => { if (x !== from) send(from, { t: 'peerJoin', cid: x.id, char: x.char, team: v2 ? (teamA.includes(x) ? 'A' : 'B') : null }); });
      console.log(`Duel ${r.code}: ${teamA.map(x => x.hero.name).join(' & ')} vs ${teamB.map(x => x.hero.name).join(' & ')}`);
      arenaList(from.srv);
      break;
    }
    case 'wchatJoin': c.wchat = true; send(c, { t: 'wchatHist', list: wchatHist }); break;
    case 'wchat': {
      const now = Date.now(); if (now - (c.lastW || 0) < 1500) { send(c, { t: 'wchatErr', why: 'Slow down! Wait a second between messages.' }); break; } c.lastW = now;
      let text = String(m.text || '').replace(/[<>]/g, '').trim().slice(0, 200); if (!text) break;
      for (const w of BAD_WORDS) text = text.replace(new RegExp(w, 'gi'), '***');
      const msg = { name: String(m.name || 'Player').replace(/[<>]/g, '').slice(0, 16), text, time: now };
      wchatHist.push(msg); if (wchatHist.length > 40) wchatHist.shift();
      for (const x of everyone) if (x.wchat) send(x, { t: 'wchat', ...msg });
      break;
    }
    case 'chat':
      if (room) for (const o of room.clients) send(o, { t: 'chat', name: String(m.name || '?').slice(0, 20), text: String(m.text || '').slice(0, 200) });
      break;
  }
}

function cancelAsk(c) {
  const a = asks.get(c.id); if (!a) return;
  clearTimeout(a.timer); asks.delete(c.id); send(a.to, { t: 'askGone', from: c.id });
}
function arenaList(srv) {
  const here = [...arena].filter(x => srv == null || x.srv === srv), top = topBoard();
  const list = here.map(x => ({ cid: x.id, ...x.hero, busy: !!x.room, mate: x.partner ? x.partner.id : null, trophies: (board[x.hero.name.toLowerCase()] || {}).trophies || 0 }));
  for (const o of here) send(o, { t: 'arenaList', list, board: top, srv });
}
function is2v2(a, b) { const ok = x => x.partner && arena.has(x.partner) && !x.partner.room && x.partner !== a && x.partner !== b; return ok(a) && ok(b); }
function breakTeam(c) { if (c.partner) { if (c.partner.partner === c) c.partner.partner = null; c.partner = null; } }
function leave(c) {
  if (c.closed) return; c.closed = true;
  everyone.delete(c); serverCounts();
  if (c.partner) { const p = c.partner; breakTeam(c); send(p, { t: 'lchat', sys: true, text: `💔 ${c.hero ? c.hero.name : 'Your teammate'} left — your team is broken up.` }); }
  cancelAsk(c);
  for (const [k, v] of [...asks]) if (v.to === c) { clearTimeout(v.timer); asks.delete(k); const from = [...arena].find(x => x.id === k); if (from) send(from, { t: 'declined', name: c.hero ? c.hero.name : '?', why: 'That player left.' }); }
  leaveRoom(c);
  if (arena.delete(c)) arenaList(c.srv);
}
function leaveRoom(c) {
  const r = c.room; if (!r) return; c.room = null;
  r.clients = r.clients.filter(x => x !== c);
  if (!r.clients.length) { rooms.delete(r.code); console.log(`Room ${r.code} closed`); return; }
  if (r.host === c) {
    r.host = r.clients.find(x => !x.spectator) || r.clients[0];
    send(r.host, { t: 'promote', state: r.state });
    console.log(`Host left ${r.code}; ${r.host.id} is now host`);
  }
  if (!c.spectator) send(r.host, { t: 'peerLeave', cid: c.id });
  specCount(r);
  if (r.duel) arenaList(r.srv);
}
function specCount(r) { const n = r.clients.filter(x => x.spectator).length; for (const o of r.clients) send(o, { t: 'specs', n }); }

server.listen(PORT, () => {
  console.log('\n🐉  Dragon Realms D&D server is running!\n');
  console.log(`   This computer:   http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces()))
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log(`   Other devices:   http://${a.address}:${PORT}`);
  console.log('\n   (Devices must be on the same Wi-Fi. Press Ctrl+C to stop.)\n');
});
