// ===== Game engine: all rules run here (on the host / single player device) =====
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const roll = (n, s) => { const r = []; for (let i = 0; i < n; i++) r.push(rnd(1, s)); return r; };
const sumA = a => a.reduce((x, y) => x + y, 0);
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const xpNeed = l => 80 * l;
const blockedTile = tt => tt === 1 || tt === 3 || tt === 4;

// ---- derived stats (also used by the UI) ----
function isDesert(s) { return MAPS[s.map] && MAPS[s.map].key === 'desert' && s.phase === 'battle'; }
function gearOf(p, slot) { const e = p.equip && p.equip[slot], I = e && ITEMS[iid(e)]; return I && !(I.dur && idur(e) <= 0) ? I : null; } // broken gear does nothing
const GEAR_SLOTS = ['weapon', 'armor', 'offhand', 'pants', 'boots'];
function gearSet(p) { const w = gearOf(p, 'weapon'), a = gearOf(p, 'armor'); return w && a && w.set && w.set === a.set ? GEAR_SETS[w.set] : null; } // ✨ matching weapon + armor
function armorAc(p) { const a = p.equip && p.equip.armor; return a && idur(a) > 0 ? ITEMS[iid(a)].ac : 0; }
function isRiding(p) { return !!(p.riding && p.pet); }
function tally(p, k, n = 1) { if (!p || p.owner === undefined) return; p.tally = p.tally || {}; p.tally[k] = (p.tally[k] || 0) + n; } // for daily quests
function petLvl(p) { return p.pet ? p.pet.lvl + (p.cls === 'beastmaster' ? 1 : 0) + (p.pet.evo ? 2 : 0) : 0; }
function moveRange(p, s) {
  if (p.status.root || p.status.freeze || p.status.stun) return 0;
  let m = 2 + Math.floor(p.stats.spd / 3) + ((gearOf(p, 'boots') || {}).move || 0);
  if (isDesert(s)) m -= 1;
  if (p.status.haste) m += 3;
  m += toolBonus(p, 'walk');
  if (isRiding(p)) m += 2;
  if (p.status.slow) m = Math.ceil(m / 2);
  return Math.max(1, m);
}
function acOf(p) { const o = gearOf(p, 'offhand'), pa = gearOf(p, 'pants'), bo = gearOf(p, 'boots'); return 10 + (isRiding(p) ? 2 : 0) + CLASSES[p.cls].ac + Math.floor(p.stats.spd / 4) + armorAc(p) + (gearSet(p) ? SET_BONUS.ac : 0) + ((o && o.ac) || 0) + ((pa && pa.ac) || 0) + ((bo && bo.ac) || 0); }
function hitBonus(p, s) {
  const w = gearOf(p, 'weapon'), o = gearOf(p, 'offhand');
  return 2 + Math.floor(p.stats.lck / 3) + Math.floor(p.lvl / 2) + (p.status.inspired ? 3 : 0) - (p.status.blur ? 5 : 0) - (isDesert(s) ? 2 : 0) + ((w && w.hit) || 0) + ((o && o.hit) || 0) + toolBonus(p, 'hit');
}
function heroDmg(p) { const A = CLASSES[p.cls].atk; return (A.dice[0] * (A.dice[1] + 1) / 2 + dmgBonus(p, A.stat)) * (A.hits || 1); } // a hero's normal hit
function dmgBonus(p, stat) {
  const w = gearOf(p, 'weapon'), o = gearOf(p, 'offhand');
  return (stat ? Math.floor(p.stats[stat] * 0.6) : 0) + (p.status.rage ? 4 : 0) + (p.status.mighty ? 5 : 0) + (p.status.inspired ? 3 : 0) + ((w && w.dmg) || 0) + toolBonus(p, 'dmg') + (gearSet(p) ? SET_BONUS.dmg : 0) +
    (o && o.spell && stat === 'eng' ? o.spell : 0) + (p.pet && p.pet.type === 'fury' ? 1 + petLvl(p) : 0);
}
// SPEED: fast heroes can dodge (and then maybe fight back). Enemies can do it too!
function canDodge(t) { return !(t.status.root || t.status.freeze || t.status.stun); }
function heroDodge(p) { return canDodge(p) ? Math.min(0.5, Math.min(0.35, Math.max(0, (p.stats.spd - 4) * 0.025)) + (p.status.haste ? 0.15 : 0) + ((gearOf(p, 'armor') || {}).evade || 0) + toolBonus(p, 'dodge')) : 0; }
function enemyDodge(e) { if (!canDodge(e) || e.status.slow) return 0; const D = edef(e); return Math.min(0.22, (D.move || 3) * 0.04 + (e.chief ? 0.03 : 0)); }
const HERO_COUNTER = 0.5, ENEMY_COUNTER = 0.35;
function critAt(p) { return Math.max(15, Math.max(16, 20 - Math.floor(p.stats.lck / 5)) - ((gearOf(p, 'weapon') || {}).crit || 0)); }
function damageReduce(p) { return Math.floor(p.stats.res / 4) + (p.status && p.status.tough ? 4 : 0); }
function edef(e) { return e.kind === 'dragon' ? TRIBES[e.tribe] : PEOPLE[e.ptype]; }
function atkDice(e, which) { const A = edef(e)[which]; return A.dice || (which === 'a1' ? [3, 6, 2] : [2, 6, -2]); }

// ---- map layouts (COLS x ROWS = 14 x 9). tile: 0 floor, 1 obstacle, 2 mud, 3 void/sea, 4 water, 5 door ----
function buildTiles(key, stage, extra) {
  const t = [], d = [];
  for (let y = 0; y < ROWS; y++) { t.push(Array(COLS).fill(0)); d.push(Array(COLS).fill(null)); }
  const ob = (x, y, n) => { if (t[y] && t[y][x] !== undefined) { t[y][x] = 1; d[y][x] = n; } };
  const set = (x, y, v, n) => { t[y][x] = v; d[y][x] = n || null; };
  if (typeof CW !== 'undefined' && CW[key]) { // 💎 Story 2 worlds
    const w = CW[key], i = w.i, dc = w.deco, L = w.look;
    const spots = [[4, 2], [4, 6], [7, 1], [7, 7], [9, 3], [10, 6], [6, 3], [11, 2], [5, 5], [8, 5], [11, 7], [3, 1], [12, 1]];
    const n = 5 + ((i + stage) % 3);
    for (let k = 0; k < n; k++) { const [x, y] = spots[(k * 5 + i + stage * 3) % spots.length]; ob(x, y, 'w:' + dc[(k + i) % dc.length]); }
    if (L === 'end' || L === 'heaven' || L === 'storm') for (let x = 3; x < COLS; x++) for (const y of [0, 8]) if ((x + i + stage) % 3) set(x, y, 3); // gaps: void / clouds
    if (L === 'end') [[6, 2], [9, 7], [5, 7], [10, 1], [8, 3]].forEach(([x, y]) => set(x, y, 3));
    if (L === 'hell') [[5, 3], [8, 5], [10, 2], [6, 6], [9, 7]].forEach(([x, y]) => set(x, y, 7)); // lava pools
    if (L === 'core') { ob(7, 2, 'w:💎'); ob(7, 6, 'w:💎'); ob(4, 4, 'w:🔷'); }
    return { t, d };
  }
  if (key === 'ship') {
    // a FULL ship: stern on the left, pointed bow on the right, sea all around
    const span = [[3, 5], [2, 6], [1, 7], [1, 7], [1, 7], [1, 7], [1, 7], [1, 7], [1, 7], [1, 7], [1, 7], [2, 6], [3, 5], [4, 4]];
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if (y < span[x][0] || y > span[x][1]) set(x, y, 3);
    if (stage === 0) { ob(4, 2, 'crate'); ob(4, 6, 'crate'); ob(7, 3, 'barrel'); ob(8, 6, 'crate'); ob(9, 2, 'barrel'); ob(6, 5, 'crate'); }
    if (stage === 1) { [3, 6, 9].forEach(x => { ob(x, 1, 'cannon'); ob(x, 7, 'cannon'); }); ob(7, 4, 'barrel'); ob(5, 3, 'crate'); }
    if (stage === 2) { ob(4, 4, 'mast'); ob(9, 4, 'mast'); ob(6, 2, 'rope'); ob(7, 6, 'rope'); ob(2, 1, 'helm'); }
  } else if (key === 'pond') {
    [[6, 3], [7, 3], [6, 4], [7, 4], [8, 4], [6, 5], [7, 5], [7, 2]].forEach(([x, y]) => set(x, y, 4));
    const mud = [[2, 2], [3, 2], [3, 3], [2, 6], [3, 6], [4, 7], [10, 1], [10, 2], [11, 6], [10, 7], [5, 1], [9, 6]];
    if (stage >= 1) mud.push([1, 1], [2, 1], [4, 2], [3, 4], [3, 5], [4, 6], [9, 1], [11, 2], [9, 5], [10, 5], [11, 5], [11, 3]);
    if (stage >= 2) mud.push([5, 6], [5, 7], [9, 7], [12, 4], [11, 4], [5, 2], [9, 2]);
    mud.forEach(([x, y]) => set(x, y, 2));
    ob(1, 8, 'reed'); ob(5, 0, 'reed'); ob(12, 0, 'reed'); ob(12, 8, 'reed'); ob(10, 4, 'reed');
  } else if (key === 'desert') {
    [[[3, 4], [6, 2], [9, 5], [10, 2]], [[2, 3], [6, 4], [10, 6], [12, 5]], [[3, 3], [5, 5], [9, 3], [11, 5]]][Math.min(stage, 2)].forEach(([x, y]) => set(x, y, 6));
    if (stage === 0) { ob(4, 2, 'rock'); ob(5, 6, 'cactus'); ob(8, 1, 'cactus'); ob(9, 7, 'rock'); ob(11, 4, 'cactus'); ob(2, 7, 'rock'); }
    else if (stage === 1) { [[4, 0], [4, 1], [4, 2], [4, 3], [8, 5], [8, 6], [8, 7], [8, 8], [11, 2], [11, 3], [10, 0]].forEach(([x, y]) => ob(x, y, 'rock')); ob(2, 7, 'cactus'); ob(12, 7, 'cactus'); }
    else { ob(4, 1, 'pillar'); ob(4, 7, 'pillar'); ob(7, 3, 'pillar'); ob(7, 5, 'pillar'); ob(10, 1, 'pillar'); ob(10, 7, 'pillar'); }
  } else if (key === 'stronghold') {
    if (stage === 0) { [0, 1, 2, 6, 7, 8].forEach(y => ob(6, y, 'wall')); ob(3, 2, 'pillar'); ob(3, 6, 'pillar'); ob(10, 2, 'pillar'); ob(10, 6, 'pillar'); }
    else if (stage === 1) { for (let x = 0; x < COLS; x++) for (const y of [0, 1, 7, 8]) set(x, y, 3); for (const x of [4, 9]) { set(x, 2, 3); set(x, 6, 3); } ob(6, 4, 'pillar'); }
    else { ob(4, 2, 'pillar'); ob(4, 6, 'pillar'); ob(9, 2, 'pillar'); ob(9, 6, 'pillar'); ob(7, 4, 'hourglass'); }
  } else if (key === 'school') {
    const floor = stage + 1, doors = extra || [];
    for (let x = 0; x < COLS; x++) { ob(x, 0, 'locker'); ob(x, 8, 'locker'); }
    doors.forEach(dr => set(dr.x, dr.y, 5, 'door'));
    const props = [[[5, 4, 'plant'], [10, 6, 'trash']], [[6, 3, 'fountain'], [3, 6, 'bench']], [[8, 5, 'plant'], [5, 2, 'trash'], [11, 2, 'bench']],
      [[4, 4, 'fountain'], [9, 3, 'plant'], [9, 6, 'trash']], [[6, 5, 'bench'], [9, 2, 'plant'], [3, 3, 'trash']]][floor - 1] || [];
    props.forEach(([x, y, n]) => ob(x, y, n));
  } else if (key === 'arena') {
    // round sand pit with stone walls; 4 prisoner towers in the corners
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const dx = (x - 6.5) / 7.2, dy = (y - 4) / 4.6;
      if (dx * dx + dy * dy > 1) ob(x, y, 'arenawall');
    }
    [[2, 1], [11, 1], [2, 7], [11, 7]].forEach(([x, y]) => { t[y][x] = 1; d[y][x] = 'tower'; });
    if (stage >= 2) { ob(5, 2, 'pillar'); ob(8, 6, 'pillar'); }
  } else if (key === 'forest') {
    const L = [[[3, 1], [5, 6], [8, 2], [10, 7], [11, 1], [2, 7]], [[4, 2], [4, 6], [9, 3], [9, 7], [12, 2], [6, 4]], [[3, 3], [5, 7], [8, 1], [10, 5], [12, 7], [2, 1]]][Math.min(stage, 2)];
    L.forEach(([x, y], i) => ob(x, y, ['tree', 'bush', 'tree', 'log', 'tree', 'mushroom'][i]));
    [[6, 2], [7, 6], [11, 4]].forEach(([x, y]) => { if (!t[y][x]) set(x, y, 2); }); // muddy puddles
  } else if (key === 'tower') {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const dx = (x - 6.5) / 7.3, dy = (y - 4) / 4.7; if (dx * dx + dy * dy > 1) ob(x, y, 'arenawall'); }
    const L = [[[4, 2], [9, 6]], [[4, 6], [9, 2]], [[6, 2], [7, 6], [10, 4]], [[3, 4], [8, 3], [8, 5]]][stage % 4];
    L.forEach(([x, y]) => ob(x, y, 'pillar'));
  } else if (key === 'darkpeak') {
    const L = [[[3, 2], [5, 6], [8, 3], [10, 6], [11, 1]], [[4, 1], [4, 7], [7, 4], [10, 2], [10, 6]], [[4, 2], [4, 6], [9, 2], [9, 6]]][Math.min(stage, 2)];
    L.forEach(([x, y], i) => ob(x, y, stage === 2 ? 'pillar' : i % 2 ? 'ruin' : 'rock'));
    if (stage === 1) for (const x of [6, 7]) { set(x, 0, 3); set(x, 8, 3); }
  } else if (key === 'volcano') {
    if (stage === 0) { for (const y of [1, 2, 3, 5, 6, 7]) { ob(4, y, 'bars'); ob(9, y, 'bars'); } ob(6, 2, 'rock'); ob(7, 6, 'rock'); }
    else if (stage === 1) { for (let x = 0; x < COLS; x++) for (const y of [0, 8]) set(x, y, 3); [[5, 2], [8, 6], [10, 3]].forEach(([x, y]) => ob(x, y, 'rock')); }
    else { ob(4, 2, 'pillar'); ob(4, 6, 'pillar'); ob(9, 2, 'pillar'); ob(9, 6, 'pillar'); [[6, 1], [7, 7], [12, 1]].forEach(([x, y]) => set(x, y, 7)); }
  } else if (key === 'frost') {
    if (stage === 1) { for (let x = 0; x < COLS; x++) { ob(x, 0, 'crystal'); ob(x, 8, 'crystal'); } [[4, 2], [4, 6], [8, 3], [10, 6], [6, 5]].forEach(([x, y]) => ob(x, y, 'crystal')); }
    else if (stage === 2) { [[3, 2], [10, 6], [6, 1], [7, 7]].forEach(([x, y]) => ob(x, y, 'snowrock')); }
    else { [[3, 3], [5, 6], [8, 2], [10, 5], [11, 1], [2, 7]].forEach(([x, y], i) => ob(x, y, i % 2 ? 'snowrock' : 'pine')); }
  } else if (key === 'skytemple') {
    for (let x = 0; x < COLS; x++) { set(x, 0, 3); set(x, 8, 3); } for (const y of [1, 7]) { set(0, y, 3); set(13, y, 3); }
    [[3, 2], [3, 6], [10, 2], [10, 6]].forEach(([x, y]) => ob(x, y, 'pillar'));
  } else if (key === 'lab') {
    for (let x = 1; x < COLS - 1; x += 2) { ob(x, 0, 'cage'); ob(x, 8, 'cage'); }
    if (stage === 0) [[4, 3], [4, 5], [9, 3], [9, 5]].forEach(([x, y]) => ob(x, y, 'cage'));
    else if (stage === 1) [[6, 2], [6, 6], [3, 4]].forEach(([x, y]) => ob(x, y, 'machine'));
    else [[4, 2], [4, 6], [9, 2], [9, 6]].forEach(([x, y]) => ob(x, y, 'machine'));
  } else if (key === 'seakingdom') {
    const L = [[[3, 2], [5, 6], [8, 2], [10, 6], [11, 3], [6, 4]], [[4, 1], [4, 7], [7, 3], [7, 5], [10, 2], [10, 6]], [[4, 2], [4, 6], [9, 2], [9, 6]]][Math.min(stage, 2)];
    L.forEach(([x, y], i) => ob(x, y, stage === 1 ? 'pillar' : i % 2 ? 'seaweed' : 'coral'));
  } else if (key === 'battlefield') {
    [[3, 1], [6, 7], [8, 1], [4, 6]].forEach(([x, y], i) => ob(x, y, i % 2 ? 'fire' : 'ruin'));
  } else if (key === 'village') {
    const M = extra || {}, NPCS = villageNpcsOf(M);
    NPCS.forEach((n, i) => {
      if (n.house) { const [hx, hy] = n.house; for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) ob(hx + dx, hy + dy, dx || dy ? 'part' : 'house:' + i); }
      if (n.stall) ob(n.stall[0], n.stall[1], 'stall:' + i);
    });
    if (M.npcKey === 'frost') FROST_DECOR.forEach(([x, y, d]) => { if (!t[y][x]) ob(x, y, d); });
    else { ob(7, 4, 'fountain'); ob(12, 1, 'tree'); ob(11, 8, 'tree'); ob(0, 0, 'tree'); ob(0, 8, 'tree'); ob(4, 4, 'tree'); }
  }
  return { t, d };
}

function makeQuestion(subject, level) {
  if (subject === 'Math') {
    if (level >= 6 && Math.random() < 0.6) { // two-step problems on the later days
      const a = rnd(3, 12), b = rnd(3, 12), c = rnd(2, 20 + level * 3), plus = Math.random() < 0.5, ans = plus ? a * b + c : a * b - c;
      const opts = new Set([ans]); while (opts.size < 4) opts.add(ans + rnd(-12, 12));
      const arr = shuffle([...opts]);
      return { q: `What is ${a} × ${b} ${plus ? '+' : '-'} ${c}?`, a: arr.map(String), c: arr.indexOf(ans) };
    }
    const op = pick(level < 2 ? ['+', '-'] : level < 4 ? ['+', '-', '×'] : ['×', '÷', '+', '-']);
    let a = rnd(2, 10 + level * 8), b = rnd(2, 6 + level * 4), ans;
    if (op === '+') ans = a + b; if (op === '-') { if (b > a) [a, b] = [b, a]; ans = a - b; }
    if (op === '×') { a = rnd(2, 4 + level * 2); b = rnd(2, 12); ans = a * b; }
    if (op === '÷') { b = rnd(2, 12); ans = rnd(2, 12); a = b * ans; }
    const opts = new Set([ans]); while (opts.size < 4) opts.add(Math.max(0, ans + rnd(-10, 10)));
    const arr = shuffle([...opts]);
    return { q: `What is ${a} ${op} ${b}?`, a: arr.map(String), c: arr.indexOf(ans) };
  }
  const hard = level >= 7 || (level >= 5 && Math.random() < 0.5);
  const bank = hard && HARD_QUESTIONS[subject] ? HARD_QUESTIONS[subject] : (QUESTIONS[subject] || QUESTIONS.Science);
  const [q, a, c] = pick(bank);
  const order = shuffle([0, 1, 2, 3]);
  return { q, a: order.map(i => a[i]), c: order.indexOf(c) };
}

// a travel animation plays every time you reach a new place
const MAP_CUTSCENE = { volcano: 'captured', seakingdom: 'dive', school2: 'backtoschool', darkpeak: 'darkstalker', pond: 'mudfall', village: 'village_in', desert: 'village_out', forest: 'toforest', stronghold: 'tostronghold', school: 'timewarp' };

class Engine {
  constructor(onChange) { this.onChange = onChange; this.s = null; this.timer = null; this.hostOwner = 'local'; }
  changed() { if (this.onChange) this.onChange(this.s); }
  dif() { return DIFFICULTY[this.s && this.s.diff] || DIFFICULTY.normal; }
  init(mode, arena) {
    this.s = { phase: 'lobby', mode, arena: arena || null, map: 0, stage: 0, day: null, players: [], enemies: [], npcs: [], traps: [], doors: [], test: null,
      tiles: null, deco: null, order: [], cur: 0, side: 'players', eIdx: 0, round: 1, queens: [], log: [], fx: [], seq: 0, nid: 1, snapshot: null, stageName: '' };
    this.changed();
  }
  load(state) { this.s = state; }
  log(m) { this.s.log.push(m); if (this.s.log.length > 80) this.s.log.shift(); }
  fx(e) { e.seq = ++this.s.seq; this.s.fx.push(e); if (this.s.fx.length > 40) this.s.fx.shift(); }
  schedule(ms, fn) { clearTimeout(this.timer); this.timer = setTimeout(() => { this.timer = null; fn(); }, ms / (this.speed || 1)); }
  find(id) { return this.s.players.find(p => p.id === id) || this.s.enemies.find(e => e.id === id); }
  alivePlayers() { return this.s.players.filter(p => p.alive && !p.away); }
  aliveEnemies() { return this.s.enemies.filter(e => e.alive); }
  hostiles() { return this.s.enemies.filter(e => e.alive && e.hostile); }
  current() { return this.s.side === 'players' ? this.find(this.s.order[this.s.cur]) : null; }
  mine(sender, pid) { return this.s.players.find(q => q.id === pid && q.owner === sender); }

  // ---------- players ----------
  addPlayer(owner, ch) {
    const s = this.s; if (!ch || !CLASSES[ch.cls]) return;
    if (s.phase !== 'lobby') { this.log(`${ch.name} tried to join, but the adventure already started.`); this.changed(); return; }
    const C = CLASSES[ch.cls], stats = {};
    let spent = 0;
    for (const k in STAT_NAMES) { stats[k] = Math.max(C.base[k], Math.min(40, Math.floor(+ch.stats?.[k] || 0))); spent += stats[k] - C.base[k]; }
    if (spent > START_POINTS) for (const k in STAT_NAMES) stats[k] = C.base[k] + 4;
    const p = { id: 'p' + (s.nid++), owner, name: String(ch.name || 'Hero').slice(0, 16), cls: ch.cls, lvl: 1, xp: 0, stats, points: 0, x: 0, y: 0,
      status: {}, shield: 0, god: 0, gold: START_GOLD, alive: true, away: false, moved: false, acted: false, itemUsed: false, hint: 0, pet: null,
      equip: { weapon: null, armor: 'a_cloth:' + ITEMS.a_cloth.dur, offhand: null, pants: 'p_cloth', boots: null }, pets: [],
      look: cleanLook(ch.look),
      inv: ['potion*3', 'mana', 'herb', 'ticket'].concat(Array(START_SLOTS - 4).fill(null)) };
    if (C.startPet && !p.pet) { p.pet = { type: 'battle', name: 'Blaze', tribe: 'sky', lvl: RIDE_LVL, xp: 0 }; this.log(`🐲 ${p.name} arrives riding Blaze, a full-grown dragon!`); }
    this.recalc(p); p.hp = p.maxHp; p.mp = p.maxMp;
    s.players.push(p); this.log(`⚔️ ${p.name} the ${C.name} joined the party!`); this.changed();
  }
  recalc(p) {
    p.tp = {}; const S0 = this.s; if (S0 && !S0.arena && !S0.pvp && !S0.rush) for (const k of (S0.tools || [])) for (const f in (STORY_TOOLS[k] || { fx: {} }).fx) p.tp[f] = (p.tp[f] || 0) + STORY_TOOLS[k].fx[f]; // 🧰 story tools
    const C = CLASSES[p.cls], w = gearOf(p, 'weapon'), B = this.partyBonus();
    p.maxHp = C.hp + p.stats.res * 3 + (p.lvl - 1) * 8 + (p.pet && p.pet.type === 'guard' ? 8 * petLvl(p) : 0) + ((gearOf(p, 'pants') || {}).hp || 0) + ((gearOf(p, 'armor') || {}).hp || 0) + toolBonus(p, 'hp') + B.hp;
    p.maxMp = 10 + p.stats.eng * 3 + ((w && w.mp) || 0) + ((gearOf(p, 'armor') || {}).mp || 0) + B.mp;
    p.hp = Math.min(p.hp ?? p.maxHp, p.maxHp); p.mp = Math.min(p.mp ?? p.maxMp, p.maxMp);
  }
  partyBonus() { // 🏆 trophies + 🛋️ furniture in your base
    const s = this.s; if (!s || s.pvp || s.arena || s.rush) return { hp: 0, mp: 0 };
    let hp = (s.trophies || []).length * 3, mp = 0;
    for (const k of (s.decor || [])) { const D = DECOR[k]; if (D) { hp += D.hp || 0; mp += D.mp || 0; } }
    return { hp, mp };
  }
  recalcAll() { for (const p of this.s.players) this.recalc(p); }
  addTrophy(k) {
    const s = this.s; if (s.rush || s.arena || s.pvp || !TROPHIES[k]) return;
    s.trophies = s.trophies || []; if (s.trophies.includes(k)) return;
    s.trophies.push(k); this.recalcAll();
    this.log(`🏆 New trophy for your base: ${TROPHIES[k][0]} ${TROPHIES[k][1]}! (everyone +3 max HP)`);
  }
  autoAlloc(p) { // companions spend their own points
    const main = CLASSES[p.cls].atk.stat || 'str', plan = [main, main, 'res', main, 'spd', 'lck'];
    let i = 0; while (p.points > 0) { p.stats[plan[i++ % plan.length]]++; p.points--; }
    this.recalc(p);
  }
  addCompanion(key) {
    const s = this.s, C = COMPANIONS[key]; if (!C || s.pvp || s.arena || s.rush) return 'No companions here';
    if (s.players.some(p => p.cmp === key)) return `${C.name} is already on your team`;
    if (s.players.filter(p => p.companion).length >= MAX_COMPANIONS) return `Your team is full (${MAX_COMPANIONS} companions max)`;
    const L = this.partyLvl(), ph = s.phase, stats = {};
    for (const k in STAT_NAMES) stats[k] = CLASSES[C.cls].base[k] + 4;
    s.phase = 'lobby'; this.addPlayer('cmp', { name: C.name, cls: C.cls, stats, look: C.look }); s.phase = ph;
    const p = s.players[s.players.length - 1]; p.companion = true; p.cmp = key;
    while (p.lvl < L) { p.lvl++; for (const k in p.stats) p.stats[k]++; p.points += LEVEL_POINTS; }
    this.autoAlloc(p); if (C.weapon) p.equip.weapon = C.weapon; this.recalc(p); p.hp = p.maxHp; p.mp = p.maxMp;
    const me = this.alivePlayers().find(q => q !== p);
    if (me && s.tiles) { const f = this.freeNear(me.x, me.y); p.x = f.x; p.y = f.y; } else { p.x = -9; p.y = -9; }
    if (s.phase === 'battle') s.order.push(p.id);
    this.log(C.join); this.log(`🤝 ${C.name} the ${CLASSES[C.cls].name} joined your team! (The computer plays companions.)`);
    this.fx({ kind: 'banner', text: `🤝 ${C.name} joins you!`, sub: `${CLASSES[C.cls].icon} ${CLASSES[C.cls].name} companion` });
    return null;
  }
  // the computer plays a companion's turn
  companionTurn(p) {
    const s = this.s; if (s.phase !== 'battle' || s.side !== 'players' || this.current() !== p || !p.alive) return;
    const C = CLASSES[p.cls], foes = this.hostiles();
    const weak = this.alivePlayers().filter(q => q.hp < q.maxHp * 0.45).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (weak && p.mp >= 3 && (C.healer || weak === p)) {
      if (cheb(p, weak) > 4) this.companionStep(p, weak, 3);
      if (cheb(p, weak) <= 4) this.doHeal(p, weak.id);
    }
    if (!p.acted && foes.length) {
      const opts = ['spell', 'ability', 'atk'].map(k => [k, abilitySpec(p, k)]).filter(([k, sp]) => sp && (sp.target || 'enemy') === 'enemy' && knows(p, k, s) && p.mp >= (sp.mp || 0));
      let [kind, sp] = opts[0] || ['atk', C.atk];
      const near = foes.reduce((a, b) => cheb(p, a) <= cheb(p, b) ? a : b);
      if (cheb(p, near) > sp.range) this.companionStep(p, near, sp.range);
      let inR = foes.filter(f => f.alive && cheb(p, f) <= sp.range);
      if (!inR.length && kind !== 'atk') { kind = 'atk'; sp = C.atk; inR = foes.filter(f => f.alive && cheb(p, f) <= sp.range); }
      if (inR.length) this.doAct(p, kind, inR.reduce((a, b) => a.hp <= b.hp ? a : b).id);
    }
    if (!p.acted && !p.moved && foes.length) this.companionStep(p, foes[0], 1);
    if (this.checkEnd() || s.phase !== 'battle') return;
    this.petAttack(p); if (this.checkEnd()) return;
    this.log(`🤝 ${p.name} ends the turn.`);
    this.changed(); this.schedule(450, () => this.nextPlayer());
  }
  companionStep(p, target, range) {
    if (p.moved || p.status.root) return;
    const s = this.s, r = this.reach(p, moveRange(p, s)); let best = null, bs = Math.max(0, cheb(p, target) - range) * 10;
    for (const v of r.values()) {
      if (!v.c || s.tiles[v.y][v.x] === 5 || s.tiles[v.y][v.x] === 7 || (s.exit && v.x === s.exit.x && v.y === s.exit.y)) continue;
      const sc = Math.max(0, cheb(v, target) - range) * 10 + v.c * 0.1;
      if (sc < bs) { bs = sc; best = v; }
    }
    if (best) this.doMove(p, best.x, best.y);
  }
  evolve(p) {
    if (!p.pet || p.pet.evo) return;
    p.pet.evo = true; this.recalc(p);
    this.log(`✨🐉 ${p.pet.name} glows… and EVOLVES into an ELDER DRAGON! It is bigger, stronger and now fights with you every turn${p.pet.type === 'guard' ? ' (and shields you +5 each turn)' : ''}!`);
    this.fx({ kind: 'level', id: p.id }); this.fx({ kind: 'confetti', id: p.id }); this.fx({ kind: 'trick', id: p.id, trick: 'fly' });
    this.fx({ kind: 'banner', text: `✨ ${p.pet.name} EVOLVED!`, sub: 'Your dragon became an Elder Dragon!' });
    this.fx({ kind: 'cutscene', id: 'evolve', tribe: p.pet.tribe, name: p.pet.name });
  }
  // 📜 side quests
  questTick(k) {
    const q = this.s.quests && this.s.quests[k]; if (!q || q.st !== 'active') return;
    q.n++; if (QUESTS[k].count && q.n >= QUESTS[k].count) { q.st = 'ready'; this.log(`📜✅ Quest done: ${QUESTS[k].icon} ${QUESTS[k].name}! Go back to the village for your reward.`); this.fx({ kind: 'banner', text: `📜 ${QUESTS[k].name} — done!`, sub: 'Go back to the village for your reward' }); }
  }
  doQuest(p, k, op) {
    const s = this.s, Q = QUESTS[k]; if (!Q) return 'Unknown quest';
    s.quests = s.quests || {}; const q = s.quests[k];
    if (op === 'take') {
      if (q) return 'You already took this quest';
      s.quests[k] = { st: k === 'pie' ? 'ready' : 'active', n: 0 };
      this.log(`📜 ${p.name} takes the quest ${Q.icon} ${Q.name}: "${Q.text}"`); return null;
    }
    if (!q || q.st === 'done') return 'Nothing to turn in';
    if (Q.need) {
      const have = invCounts(p.inv);
      const miss = Object.entries(Q.need).filter(([i, n]) => (have[i] || 0) < n);
      if (miss.length) return 'You still need: ' + miss.map(([i, n]) => `${n - (have[i] || 0)}× ${ITEMS[i].icon} ${ITEMS[i].name}`).join(', ');
      for (const [i, n] of Object.entries(Q.need)) invRemove(p.inv, i, n);
    } else if (q.st !== 'ready') return Q.count ? `Not done yet (${q.n}/${Q.count})` : 'Not done yet';
    q.st = 'done';
    s.players.forEach(x => { if (!x.companion) x.gold += Q.gold; });
    const got = [];
    for (const it of [Q.item, ...(Q.items || [])].filter(Boolean)) if (this.give(p, ITEMS[it].dur ? `${it}:${ITEMS[it].dur}` : it)) got.push(ITEMS[it].icon + ' ' + ITEMS[it].name);
    if (Q.slots) { const add = this.addSlots(p, Q.slots); if (add) got.push(`+${add} backpack slots`); }
    this.log(`📜🎉 "${Q.done}" Everyone gets 💰 ${Q.gold} gold${got.length ? ` and ${p.name} gets ${got.join(', ')}` : ''}!`);
    this.fx({ kind: 'confetti', id: p.id }); this.grantXp(120);
    return null;
  }
  doDecor(p, k) {
    const s = this.s, D = DECOR[k]; if (!D) return 'Unknown furniture';
    s.decor = s.decor || []; if (s.decor.includes(k)) return 'You already have that in your base';
    if (p.gold < D.price) return `That costs ${D.price} gold`;
    p.gold -= D.price; s.decor.push(k); this.recalcAll();
    this.log(`🏠 ${p.name} puts a ${D.icon} ${D.name} in your base! (everyone ${D.hp ? '+' + D.hp + ' max HP' : '+' + D.mp + ' max MP'})`);
    this.fx({ kind: 'buff', id: p.id, color: '#ffd166' }); return null;
  }
  // 🔀 story choices
  askChoice(id) {
    const s = this.s; s.phase = 'choice'; s.choice = id;
    this.log(`🔀 ${CHOICES[id].title} ${CHOICES[id].text}`); this.changed();
  }
  applyChoice(id, k) {
    const s = this.s, C = CHOICES[id], o = C.opts.find(x => x.k === k); if (!o) return 'Pick an option';
    s.choices = s.choices || {}; s.choices[id] = k; s.choice = null;
    this.log(`🔀 You chose: ${o.label}`);
    const heroes = s.players.filter(p => !p.companion);
    if (id === 'dark') {
      if (k === 'spare') this.log('🕊️ Darkstalker bows his head and flies away into the night. "I will not forget this, human."');
      else { heroes.forEach(p => p.gold += 500); this.grantXp(800); this.log('⚔️ You take Darkstalker\'s scroll of animus magic! (+500 gold each, +800 XP) Far away, his followers SCREAM with anger…'); }
    }
    if (id === 'prisoners') {
      this.returnGear();
      if (k === 'free') { this.log('🔓 You open every cage! The prisoners cheer and run free.'); this.addCompanion('kestrel'); }
      else { heroes.forEach(p => { p.gold += 400; this.give(p, 'elixir'); this.give(p, 'elixir'); }); this.log('🏃 You grab the Warden\'s treasure (+400 gold, 2 Phoenix Elixirs each) and run as the volcano explodes!'); }
    }
    if (id === 'crown') {
      if (k === 'return') { s.players.forEach(p => { for (const st in p.stats) p.stats[st] += 2; this.recalc(p); p.hp = p.maxHp; p.mp = p.maxMp; }); this.log('🤝 Prince Riptide smiles. The SeaWings sing a blessing over your team: +2 to ALL stats!'); }
      else { const p = heroes[0]; if (p && !this.give(p, 'o_crown')) { p.inv.push('o_crown'); } this.log(`👑 ${p ? p.name : 'You'} takes the Sea Crown. The SeaWings look away, sad…`); }
    }
    this.fx({ kind: 'banner', text: o.label, sub: 'Your choice changes the story…' });
    this.fx({ kind: 'cutscene', id: `choice_${id}_${k}` });
    s.phase = 'clear'; this.advance(); return null;
  }
  // 🌋 the volcano prison takes your gear (you get it back when you escape)
  stripGear() {
    const keepItems = this.s.choices && this.s.choices.dark === 'spare';
    for (const p of this.s.players) {
      if (p.vault || p.stash) continue;
      p.vault = { equip: p.equip, inv: keepItems ? null : p.inv };
      p.equip = { weapon: null, armor: null, offhand: null, pants: null, boots: null }; p.riding = false;
      if (!keepItems) p.inv = Array(p.inv.length).fill(null);
      this.recalc(p);
    }
    this.log(`⛓️ Darkstalker's followers ambush you and throw you into the VOLCANO PRISON! They take your weapons and armor${keepItems ? ' — but Darkstalker secretly let you keep your items (you spared him!)' : ' AND all your items'}!`);
    this.log('🔓 Fight your way out — your gear is locked in the Warden\'s vault at the top!');
  }
  returnGear() {
    for (const p of this.s.players) {
      if (!p.vault) continue;
      const v = p.vault; delete p.vault;
      const found = Object.values(p.equip).filter(Boolean);
      if (v.inv) { found.push(...p.inv.filter(Boolean)); const len = p.inv.length; p.inv = v.inv; while (p.inv.length < Math.min(len, MAX_SLOTS)) p.inv.push(null); }
      p.equip = v.equip; found.forEach(it => { if (!this.give(p, it)) p.gold += 20; });
      this.recalc(p); p.hp = p.maxHp; p.mp = p.maxMp;
    }
    this.log('🎒 You break open the Warden\'s vault and get ALL your gear back!');
  }
  spawnHunter(ptype, at) { // 🪤 human dragon hunters: always a little stronger than you
    const e = this.spawnPerson(ptype, at, true), L = this.partyLvl(), P = PEOPLE[ptype];
    e.hostile = true; e.lvl = L + rnd(1, 2); e.hp = e.maxHp = rnd(P.hp[0], P.hp[1]) + e.lvl * 7; e.pow = 2 + Math.floor(e.lvl * 0.6); e.ac = P.ac + Math.floor(e.lvl / 4);
    e.name = pick(['Brock', 'Vera', 'Gunther', 'Ilsa', 'Mort', 'Dax', 'Rena', 'Otto', 'Hilde', 'Silas']);
    this.log(`🪤 ${e.name} the ${P.title} (Lv ${e.lvl}) appears!`); return e;
  }
  storyTalk(key) { // 📖 talking scene (once per game)
    const s = this.s; if (s.arena || s.rush || s.pvp || typeof TALKS === 'undefined' || !TALKS[key]) return;
    s.seen = s.seen || {}; if (s.seen[key]) return; s.seen[key] = 1;
    const mi = MAPS.findIndex(m => key.startsWith(m.key + ':')), chapter = key.endsWith(':0') && mi >= 0 ? `Chapter ${mi + 1}: ${MAPS[mi].name.replace(/^The /, '')}` : null;
    this.fx({ kind: 'cutscene', id: 'talk', key, chapter });
  }
  canVisitVillage() {
    const s = this.s; if (!s || s.arena || s.pvp || s.rush || !s.crystal) return false;
    const M = MAPS[s.map], st = this.stageDef() || {}, vi = MAPS.findIndex(m => m.type === 'village');
    return M.type === 'dragon' && !M.noGear && !M.stripGear && !st.final && !st.darkBoss && !st.warden && !st.seaBoss && s.map > vi;
  }
  placeMerchant() {
    const s = this.s; if (s.pvp || s.arena || s.rush) return;
    const ok = (x, y) => s.tiles[y][x] === 0 && !this.occupant(x, y) && !(s.exit && s.exit.x === x && s.exit.y === y) && !(s.pickups || []).some(q => q.x === x && q.y === y);
    let spot = [[0, 8], [0, 0], [13, 8], [13, 0], [1, 8], [0, 7]].find(([x, y]) => ok(x, y));
    if (!spot) { // no free corner (like on the ship): the free tile closest to a corner
      let best = null, bd = 1e9;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (ok(x, y)) { const d = Math.min(x + (ROWS - 1 - y), x + y, (COLS - 1 - x) + y, (COLS - 1 - x) + (ROWS - 1 - y)); if (d < bd) { bd = d; best = [x, y]; } }
      spot = best;
    }
    if (spot) s.npcs.push({ id: 'merchant', merchant: true, name: MERCHANT.name, icon: MERCHANT.icon, shirt: MERCHANT.shirt, x: spot[0], y: spot[1] });
  }
  // 🤝 trading between players
  tradeOf(p) { return (this.s.trades || []).find(t => t.a === p.id || t.b === p.id); }
  doTrade(p, a) {
    const s = this.s; s.trades = s.trades || [];
    if (s.pvp) return 'No trading during a PvP fight!';
    if (a.op === 'start') {
      const q = s.players.find(x => x.id === a.with && !x.companion && !x.away);
      if (!q || q === p) return 'Pick another player to trade with';
      if (this.tradeOf(p) || this.tradeOf(q)) return 'One of you is already trading';
      s.trades.push({ id: 't' + (s.nid++), a: p.id, b: q.id, offer: { [p.id]: { slots: [], items: [], gold: 0 }, [q.id]: { slots: [], items: [], gold: 0 } }, ok: {} });
      this.log(`🤝 ${p.name} wants to trade with ${q.name}!`); return null;
    }
    const T = (s.trades || []).find(t => t.id === a.tid && (t.a === p.id || t.b === p.id)); if (!T) return 'That trade is over';
    if (a.op === 'set') {
      const slots = [...new Set((a.slots || []).map(Number))].filter(i => Number.isInteger(i) && p.inv[i]).slice(0, 10);
      T.offer[p.id] = { slots, items: slots.map(i => p.inv[i]), gold: Math.max(0, Math.min(p.gold, Math.floor(+a.gold || 0))) };
      T.ok = {}; return null;
    }
    if (a.op === 'ok') { T.ok[p.id] = true; if (T.ok[T.a] && T.ok[T.b]) return this.finishTrade(T); return null; }
    if (a.op === 'cancel') { s.trades = s.trades.filter(t => t !== T); this.log(`🤝 ${p.name} cancelled the trade.`); return null; }
    return 'Unknown';
  }
  finishTrade(T) {
    const s = this.s, A = s.players.find(x => x.id === T.a), B = s.players.find(x => x.id === T.b), oA = T.offer[T.a], oB = T.offer[T.b];
    const bad = msg => { T.ok = {}; return msg; };
    if (!A || !B) { s.trades = s.trades.filter(t => t !== T); return 'The other player left'; }
    for (const [p, o] of [[A, oA], [B, oB]]) {
      if (o.slots.some((i, k) => p.inv[i] !== o.items[k])) return bad(`${p.name}'s items changed — check the trade again`);
      if (p.gold < o.gold) return bad(`${p.name} doesn't have that much gold anymore`);
    }
    const after = (p, mine, theirs) => { const inv = p.inv.slice(); mine.slots.forEach(i => inv[i] = null); return theirs.items.every(it => invAdd(inv, it)) ? inv : null; };
    const invA = after(A, oA, oB), invB = after(B, oB, oA);
    if (!invA) return bad(`${A.name}'s backpack is too full`);
    if (!invB) return bad(`${B.name}'s backpack is too full`);
    A.inv = invA; B.inv = invB;
    A.gold += oB.gold - oA.gold; B.gold += oA.gold - oB.gold;
    s.trades = s.trades.filter(t => t !== T);
    const list = o => [...o.items.map(it => ITEMS[iid(it)].icon), o.gold ? `💰${o.gold}` : ''].filter(Boolean).join(' ') || 'nothing';
    this.log(`🤝✨ TRADE DONE! ${A.name} gave ${list(oA)} and ${B.name} gave ${list(oB)}.`);
    this.fx({ kind: 'confetti', id: A.id }); this.fx({ kind: 'confetti', id: B.id });
    return null;
  }
  // ⏱️ BOSS RUSH
  rushPrep(p) {
    while (p.lvl < RUSH_LVL) { p.lvl++; for (const k in p.stats) p.stats[k]++; p.points += LEVEL_POINTS; }
    this.autoAlloc(p);
    p.equip = { weapon: 'w_sword', armor: 'a_chain:' + ITEMS.a_chain.dur, offhand: 'o_shield', pants: 'p_leather', boots: 'b_leather' };
    p.inv = ['potion*5', 'mana*2', 'elixir', 'pot_str', 'pot_res', 'scale', 'bomb'].concat(Array(START_SLOTS - 7).fill(null));
    this.recalc(p); p.hp = p.maxHp; p.mp = p.maxMp;
  }
  rushStage() {
    const s = this.s, [k, i] = BOSS_RUSH[s.rush.i];
    s.map = MAPS.findIndex(m => m.key === k); s.stage = i; if (MAPS[s.map].type === 'school') s.day = 5;
    this.log(`⏱️ BOSS RUSH — boss ${s.rush.i + 1} of ${BOSS_RUSH.length}!`);
    this.buildStage();
  }
  rushNext() {
    const s = this.s;
    s.players.forEach(p => { p.alive = true; p.hp = p.maxHp; p.mp = p.maxMp; p.status = {}; p.shield = 0; });
    s.rush.i++;
    if (s.rush.i >= BOSS_RUSH.length) {
      s.rush.ms = Date.now() - s.rush.t0; s.rush.done = true; s.phase = 'victory';
      this.log(`⏱️🏆 BOSS RUSH COMPLETE! ${BOSS_RUSH.length} bosses in ${s.rush.rounds} rounds (${Math.round(s.rush.ms / 1000)} seconds, ${s.rush.retries} retries)!`);
      this.fx({ kind: 'confetti', id: s.players[0].id }); this.changed(); return;
    }
    this.rushStage();
  }
  envTick(p) { // air underwater, lava, evolved guardian shields
    const s = this.s, st = this.stageDef() || {}; if (!p.alive || s.pvp || s.arena) return;
    if (st.underwater) {
      p.air = (p.air == null ? AIR_MAX : p.air) - 1;
      if (p.air < 0) { p.air = 0; this.log(`🫧💀 ${p.name} is out of air and DROWNING! (-7 HP) Swim to a bubble 🫧!`); this.fx({ kind: 'text', id: p.id, text: '🫧 No air!', color: '#7df' }); this.hurt(p, 7, null, true); }
      else if (p.air <= 2) this.fx({ kind: 'text', id: p.id, text: `🫧 Air ${p.air}`, color: '#9df' });
    }
    if (p.alive && s.tiles[p.y] && s.tiles[p.y][p.x] === 7) { this.log(`🌋 ${p.name} is standing in LAVA! (-8 HP and burning)`); this.fx({ kind: 'boom', id: p.id }); this.hurt(p, 8, null, true); if (p.alive) this.addStatus(p, 'burn', 2); }
    if (p.alive && p.pet && p.pet.evo && p.pet.type === 'guard') p.shield += 5;
  }
  envRound() {
    const s = this.s, st = this.stageDef() || {};
    if (st.underwater && s.round % 2 === 0 && (s.pickups || []).filter(q => q.kind === 'bubble').length < 3) s.pickups.push({ ...this.randomSpot(2), kind: 'bubble' });
    if (st.lava && s.round % 2 === 0 && s.lavaX < 9) {
      s.lavaX++; const x = s.lavaX;
      for (let y = 0; y < ROWS; y++) if (!blockedTile(s.tiles[y][x]) && !(s.exit && s.exit.x === x && s.exit.y === y)) { s.tiles[y][x] = 7; s.deco[y][x] = null; }
      s.pickups = (s.pickups || []).filter(q => s.tiles[q.y][q.x] !== 7);
      this.log(`🌋 The lava RISES! Column ${x + 1} is now lava — keep moving right!`);
    }
  }
  give(p, id) { return invAdd(p.inv, id); }
  addSlots(p, n) { const add = Math.max(0, Math.min(n, MAX_SLOTS - p.inv.length)); for (let i = 0; i < add; i++) p.inv.push(null); return add; }
  markAway(owner) {
    const s = this.s;
    if (s.phase === 'lobby') { s.players = s.players.filter(p => p.owner !== owner); this.changed(); return; }
    let wasCur = false;
    s.players.forEach(p => { if (p.owner === owner) { p.away = true; this.log(`📴 ${p.name} disconnected.`); if (this.current() === p) wasCur = true; } });
    if (s.test && !this.alivePlayers().some(p => p.id === s.test.pid)) s.test = null;
    if (s.phase === 'battle' && !this.checkEnd() && wasCur) this.nextPlayer(); else this.changed();
  }

  // ---------- stages ----------
  start() {
    const s = this.s; if (!s.players.length) return;
    if (s.rush) { s.rush = { i: 0, t0: Date.now(), rounds: 0, retries: 0 }; s.players.forEach(p => this.rushPrep(p)); this.log('⏱️ BOSS RUSH! Beat every boss in a row — as fast as you can!'); this.fx({ kind: 'cutscene', id: 'rushstart' }); return this.rushStage(); }
    s.map = s.arena ? s.arena.map : s.story2 ? S2_START : 0; s.stage = 0; if (s.story2) s.shards = 0;
    s.tools = []; s.players.forEach(p => this.recalc(p));
    if (!s.arena) this.fx({ kind: 'cutscene', id: s.story2 ? 'crystal' : 'intro' });
    if (s.story2 && !s.arena) this.storyTalk('crystal:0');
    this.buildStage();
  }
  stageDef() {
    const s = this.s;
    if (s.pvp) return { name: 'PvP Arena', dragons: [] };
    if (s.arena) return { name: 'Dragon Arena', dragons: s.arena.dragons };
    const st = MAPS[s.map].stages[s.stage];
    return s.rush ? { ...st, rush: true, every: 0, kills: 0, exit: null } : st;
  }
  freeNear(x, y) {
    const s = this.s;
    for (let r = 0; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (blockedTile(s.tiles[ny][nx]) || s.tiles[ny][nx] === 5 || s.tiles[ny][nx] === 7) continue;
      if (this.occupant(nx, ny)) continue;
      if (s.exit && s.exit.x === nx && s.exit.y === ny) continue;
      return { x: nx, y: ny };
    }
    return { x, y };
  }
  // 🧰 story tools: hide the tool on a spot you can really walk to
  placeTool(st) {
    const s = this.s; s.needTool = null; if (s.arena || s.rush || s.pvp) return;
    s.tools = s.tools || []; s.players.forEach(p => this.recalc(p));
    const h = st.helpTool && s.tools.includes(st.helpTool) ? STORY_TOOLS[st.helpTool] : null;
    if (h && s.need > 2) { s.need--; this.later = `🧰${h.icon} Your ${h.name} shows you a shortcut! 1 fewer enemy to beat here.`; }
    const k = st.needTool; if (!k || s.tools.includes(k)) return;
    const from = this.alivePlayers()[0] || s.players[0], seen = new Set([from.x + ',' + from.y]), q = [{ x: from.x, y: from.y, d: 0 }], spots = [];
    while (q.length) { const c = q.shift();
      if (c.d >= 4 && s.tiles[c.y][c.x] === 0 && !this.occupant(c.x, c.y) && !s.pickups.some(o => o.x === c.x && o.y === c.y)) spots.push(c);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c.x + dx, y = c.y + dy, id = x + ',' + y;
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS || seen.has(id) || blockedTile(s.tiles[y][x]) || s.tiles[y][x] === 7 || (s.exit && s.exit.x === x && s.exit.y === y)) continue;
        seen.add(id); q.push({ x, y, d: c.d + 1 }); } }
    if (!spots.length) return; // no safe spot: the exit works like normal
    const at = pick(spots); s.needTool = k; s.pickups.push({ x: at.x, y: at.y, kind: 'tool', tool: k });
  }
  missingTool() { const s = this.s; return s.needTool && !(s.tools || []).includes(s.needTool) ? STORY_TOOLS[s.needTool] : null; }
  tryOpenExit() {
    const s = this.s; if (!s.exit || s.exitOpen || !s.need || s.kills < s.need) return;
    const T = this.missingTool();
    if (T) { this.log(`🔒 The enemies are beaten, but the way is still closed! Find the ${T.icon} ${T.name}. ${T.why}.`); this.fx({ kind: 'banner', text: `🔒 Find the ${T.name}!`, sub: 'It is on this map. Walk onto it.' }); return; }
    s.exitOpen = true;
    this.log(`🚪 The way is open! Walk to the exit ${s.exit.icon} to travel on.`);
    this.fx({ kind: 'banner', text: `${s.exit.icon} The exit is open!`, sub: 'Walk to the glowing tile to travel on' });
  }
  randomSpot(minD = 3) {
    const s = this.s, ps = this.alivePlayers(), spots = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (blockedTile(s.tiles[y][x]) || s.tiles[y][x] === 5 || s.tiles[y][x] === 7 || this.occupant(x, y)) continue;
      if (s.exit && s.exit.x === x && s.exit.y === y) continue;
      const d = ps.length ? Math.min(...ps.map(p => cheb(p, { x, y }))) : 9;
      if (d >= minD) spots.push({ x, y });
    }
    return spots.length ? pick(spots) : this.freeNear(11, 4);
  }
  occupant(x, y, ignore) {
    const s = this.s;
    return s.players.find(p => p.alive && !p.away && p.x === x && p.y === y && p.id !== ignore) ||
      s.enemies.find(e => e.alive && e.x === x && e.y === y && e.id !== ignore) ||
      (s.npcs || []).find(n => n.x === x && n.y === y && n.id !== ignore);
  }
  spawnDragon(tribe, at, chief, quiet) {
    const s = this.s, st = this.stageDef(), queen = chief && !!st.queen, boss = chief && !!st.boss;
    const hp = chief ? QUEEN.hp : rnd(50, 100);
    const e = { id: 'e' + (s.nid++), kind: 'dragon', tribe, name: boss ? st.boss : TRIBES[tribe].name + (queen ? ' Queen' : ''), boss: chief, queen, chief,
      hostile: true, hp, maxHp: hp, x: at.x, y: at.y, status: {}, shield: 0, alive: true,
      pow: (s.arena ? 1 : Math.min(8, (s.story2 ? Math.floor((s.map - S2_START) / 2) : s.map) + s.stage)) + (chief ? QUEEN.pow : 0), ac: TRIBES[tribe].ac + (chief ? QUEEN.ac : 0) };
    s.enemies.push(e);
    this.fx({ kind: 'spawn', id: e.id, tribe });
    if (!quiet) this.log(`🐉 A wild ${e.name} swoops in from ${['the clouds', 'nowhere', 'behind you', 'the shadows'][rnd(0, 3)]}!`);
    return e;
  }
  spawnPerson(ptype, at, quiet) {
    const s = this.s, P = PEOPLE[ptype], bully = P.kind === 'bully';
    const lvl = P.boss ? 12 : P.teacher ? rnd(10, 15) : bully ? rnd(5, 10) : Math.max(1, rnd(1, 3) + (s.day || 1) - 1);
    const hp = rnd(P.hp[0], P.hp[1]) + lvl * 5;
    const first = bully ? pick(BULLY_NAMES) : P.teacher ? pick(TEACHER_NAMES) : pick(FIRST_NAMES);
    const e = { id: 'e' + (s.nid++), kind: P.kind, ptype, name: first, title: P.title, lvl, hostile: bully, grudge: null,
      hp, maxHp: hp, x: at.x, y: at.y, status: {}, shield: 0, alive: true, pow: 1 + Math.floor(lvl / 2), ac: P.ac + Math.floor(lvl / 4) };
    s.enemies.push(e);
    this.fx({ kind: 'spawn', id: e.id, person: true });
    if (P.teacher) e.teacher = true;
    if (!quiet && bully) this.log(`😈 ${e.name} the ${P.title} (Lv ${lvl}) storms into the hallway!`);
    return e;
  }
  spawnWave() {
    const s = this.s, st = this.stageDef(), M = MAPS[s.map];
    if (s.arena) return;
    this.envRound();
    if (M.type === 'school') {
      const every = 4, bullies = s.enemies.filter(e => e.alive && e.kind === 'bully').length;
      if (s.round % every === 0 && bullies < 1 + Math.floor(st.floor / 2)) this.spawnPerson(pick(BULLY_TYPES), this.randomSpot(4), false);
      return;
    }
    if (!st.every) return;
    const alive = this.aliveEnemies().length, cap = 2 + this.alivePlayers().length;
    const due = s.round % st.every === 0 || (alive === 0 && !st.queen && !st.boss);
    if (due && alive < cap) { if (st.humans) this.spawnHunter(pick(st.humans), this.randomSpot()); else this.spawnDragon(this.stageTribe(), this.randomSpot(), false, false); }
  }
  stageTribe() { const st = this.stageDef(), M = MAPS[this.s.map]; return pick(st.tribes || [M.tribe]); }
  placePlayers(spawns) {
    const s = this.s;
    s.players.forEach(p => { p.x = -9; p.y = -9; });
    s.players.forEach((p, i) => { if (p.away) return; const sp = spawns[i % spawns.length]; const f = this.freeNear(sp[0], sp[1]); p.x = f.x; p.y = f.y; p.status = {}; p.shield = 0; p.reborn = false; p.notes = (gearOf(p, 'weapon') || {}).note && isMusician(p) ? 1 : 0; });
  }
  buildStage() {
    const s = this.s, M = MAPS[s.map];
    clearTimeout(this.timer);
    s.traps = []; s.enemies = []; s.npcs = []; s.doors = []; s.test = null; s.exit = null; s.exitOpen = false; s.kills = 0; s.need = 0; s.pickups = [];
    this.fx({ kind: 'wipe' });
    if (!s.arena && M.type === 'village') return this.buildVillage();
    if (!s.arena && M.type === 'school') return this.buildFloor();
    const st = this.stageDef();
    const tl = buildTiles(M.key, s.arena ? (s.arena.stage || 0) : s.stage);
    s.tiles = tl.t; s.deco = tl.d; s.stageName = (st.rush ? `⏱️ Boss ${s.rush.i + 1}/${BOSS_RUSH.length}: ` : '') + st.name;
    this.placePlayers([[1, 4], [1, 3], [1, 5], [2, 4], [2, 3], [2, 5], [0, 4], [2, 2]]);
    const n = s.players.filter(p => !p.away).length;
    s.need = st.kills || 0;
    if (st.exit) { const [ex, ey] = st.exit; s.tiles[ey][ex] = 0; s.deco[ey][ex] = null; s.exit = { x: ex, y: ey, icon: st.exitIcon || '➡️' }; }
    if (s.pvp) {
      const spots = [[2, 4], [11, 4], [6, 1], [7, 7], [3, 2], [10, 6]], tSpots = { A: [[2, 3], [2, 5], [1, 4]], B: [[11, 3], [11, 5], [12, 4]] }, used = { A: 0, B: 0 };
      s.players.forEach((p, i) => { if (p.away) return; const sp = p.team && tSpots[p.team] ? tSpots[p.team][used[p.team]++ % 3] : spots[i % spots.length]; const f = this.freeNear(sp[0], sp[1]); p.x = f.x; p.y = f.y; });
      if (s.players.some(p => p.team)) this.log(`⚔️ TEAM BATTLE! 🔵 ${s.players.filter(p => p.team === 'A').map(p => p.name).join(' & ')} vs 🔴 ${s.players.filter(p => p.team === 'B').map(p => p.name).join(' & ')} — the last team standing wins!`);
      else this.log('⚔️ PvP BATTLE! Heroes fight each other — the last hero standing wins!');
    }
    if (s.arena) {
      const eSp = [[10, 4], [10, 3], [11, 5], [9, 2], [9, 6], [11, 4]];
      st.dragons.forEach((tr, i) => { const f = this.freeNear(eSp[i % eSp.length][0], eSp[i % eSp.length][1]); this.spawnDragon(tr, f, false, true); });
    } else {
      if (st.prisoner) {
        const d = this.spawnDragon(st.prisoner, this.freeNear(10, 4), false, true);
        d.name = 'Prisoner ' + TRIBES[st.prisoner].name; d.hp = d.maxHp = 55 + s.stage * 15 + (n - 1) * 20; d.pow = 3 + s.stage;
      } else if (st.allGenerals) {
        const spots = [[10, 2], [11, 4], [10, 6], [12, 2], [12, 6]];
        [1, 2, 3, 4, 5].forEach((k, i) => { const d = this.spawnDragon('gen' + k, this.freeNear(spots[i][0], spots[i][1]), true, true);
          d.name = CRYSTAL_GENERALS[k].name.split(',')[0]; d.hp = d.maxHp = 70 + k * 5 + (n - 1) * 25; d.pow = 6; d.ac = 15; d.summoned = true; });
        this.alivePlayers().forEach(p => this.addStatus(p, 'inspired', 3));
      } else if (st.allQueens) {
        const spots = [[10, 2], [11, 4], [10, 6], [12, 2], [12, 6]];
        st.allQueens.forEach((tr, i) => { const d = this.spawnDragon(tr, this.freeNear(spots[i][0], spots[i][1]), true, true);
          d.queen = true; d.name = TRIBES[tr].name + ' Queen'; d.hp = d.maxHp = 110 + (n - 1) * 30; d.pow = 7; d.summoned = true; });
        this.alivePlayers().forEach(p => this.addStatus(p, 'inspired', 3));
      } else if (st.final) {
        const d = this.spawnDragon(st.bossTribe, this.freeNear(10, 4), true, true);
        d.hp = d.maxHp = 340 + (n - 1) * 90; d.pow = 9; d.summoned = true; d.ac = 17;
        if (!s.rush) this.fx({ kind: 'cutscene', id: 'pearl' });
      } else {
        if (st.humanBoss) { const b = this.spawnHunter(st.humanBoss, this.freeNear(10, 4)); b.chief = true; b.boss = true; b.name = st.boss; b.hp = b.maxHp = 300 + (n - 1) * 80; b.pow = 8; b.ac = 16; }
        else if (st.queen || st.boss) this.spawnDragon(st.bossTribe || M.tribe, this.freeNear(10, 4), true, true);
        if (st.testDragons) for (let i = 0; i < 2; i++) { const d = this.spawnDragon(pick(st.testDragons), this.randomSpot(), false, true); d.name = 'Test Dragon ' + TRIBES[d.tribe].name; d.collar = true; }
        const count = st.rush ? 0 : (st.start || 1) + Math.floor((n - 1) / 2);
        for (let i = 0; i < count; i++) { if (st.humans) this.spawnHunter(pick(st.humans), this.randomSpot()); else this.spawnDragon(this.stageTribe(), this.randomSpot(), false, true); }
      }
    }
    if (st.darkBoss) {
      const d = s.enemies.find(e => e.chief); if (d) { d.hp = d.maxHp = 420 + (n - 1) * 100; d.pow = 10; d.ac = 16; d.summoned = true; }
      if (!s.rush) this.fx({ kind: 'cutscene', id: 'darkboss' });
    }
    if (st.shard) { // 💎 a Shard Guardian
      const d = s.enemies.find(e => e.chief); if (d) { d.hp = d.maxHp = 100 + st.shard * 6 + (n - 1) * 45; d.pow = 4 + Math.floor(st.shard / 3); d.summoned = true; }
      this.log(`💎 ${st.boss} holds the ${CW[M.key].shard}! Defeat it to take the shard back. (${s.shards || 0}/${TOTAL_SHARDS} shards)`);
      this.fx({ kind: 'banner', text: `💎 ${st.boss}`, sub: `Guardian of the ${CW[M.key].shard}` });
    }
    if (st.miniBoss) { // ⚔️ a world's mini-boss
      const d = s.enemies.find(e => e.chief); if (d) { d.hp = d.maxHp = 60 + st.miniBoss * 4 + (n - 1) * 30; d.pow = 3 + Math.floor(st.miniBoss / 3); d.summoned = true; }
    }
    if (st.genBoss) { // 💎 a Crystal General ambush
      const d = s.enemies.find(e => e.chief); if (d) { d.hp = d.maxHp = 80 + st.genBoss * 25 + (n - 1) * 45; d.pow = 5 + st.genBoss; d.ac = 14 + Math.ceil(st.genBoss / 2); d.summoned = true; }
    }
    if (st.riftBoss) { // 🌀 a Rift Keeper
      const d = s.enemies.find(e => e.chief); if (d) { d.hp = d.maxHp = 120 + st.riftBoss * 12 + (n - 1) * 50; d.pow = 5 + st.riftBoss * 2; d.ac = 14 + Math.ceil(st.riftBoss / 2); d.summoned = true; }
    }
    if (st.vexBoss) { // 🦾 Dr. Vex ambush
      const d = s.enemies.find(e => e.chief); if (d) { d.hp = d.maxHp = 140 + st.vexBoss * 12 + (n - 1) * 60; d.pow = 6 + Math.ceil(st.vexBoss * 1.5); d.ac = 15 + st.vexBoss; d.summoned = true; }
    }
    if (st.crystalBoss) {
      const d = s.enemies.find(e => e.chief); if (d) { d.hp = d.maxHp = 700 + (n - 1) * 220; d.fixedHp = true; d.pow = 12; d.ac = 17; d.summoned = true; }
      this.log('💠 Dr. Vex grabs the Star Crystal and FUSES with it… he turns into CRYSTAL VEX, a giant crystal dragon!');
    }
    if (st.godBoss) {
      const d = s.enemies.find(e => e.chief); if (d) { d.hp = d.maxHp = 650 + (n - 1) * 220; d.fixedHp = true; d.pow = 13; d.ac = 18; d.summoned = true; }
      this.log('☀️ ORIGIN, THE FIRST DRAGON, spreads his golden wings across the whole sky. This is the gods\' final test!');
    }
    if (st.warden) {
      const d = s.enemies.find(e => e.chief); if (d) { d.hp = d.maxHp = 380 + (n - 1) * 90 + (s.choices && s.choices.dark === 'finish' ? 100 : 0); d.pow = 9; d.ac = 16; d.summoned = true; }
      if (!s.rush) this.fx({ kind: 'cutscene', id: 'warden' });
    }
    if (st.seaBoss) {
      const d = s.enemies.find(e => e.chief); if (d) { d.hp = d.maxHp = 400 + (n - 1) * 95; d.pow = 10; d.ac = 16; d.summoned = true; }
      if (!s.rush) this.fx({ kind: 'cutscene', id: 'leviathan' });
    }
    if (st.underwater) { s.players.forEach(p => p.air = AIR_MAX); s.pickups.push({ ...this.randomSpot(2), kind: 'bubble' }, { ...this.randomSpot(2), kind: 'bubble' }); }
    if (st.lava) s.lavaX = -1;
    if (!s.rush && s.quests && s.quests.lostpet && s.quests.lostpet.st === 'active' && !st.boss && !st.queen && !st.prisoner && !st.allQueens && !st.final && Math.random() < 0.5) s.pickups.push({ ...this.randomSpot(3), kind: 'lostpet' });
    if (st.towerFloor) {
      s.enemies.forEach(e => { e.pow = 3 + Math.floor(st.towerFloor / 2); e.hp = e.maxHp = rnd(50, 80) + st.towerFloor * 5 + (n - 1) * 15; e.name = 'Tower Guard ' + TRIBES[e.tribe].name; });
      this.log(`🗼 Floor ${st.towerFloor} of 15 — beat the 2 guards, then climb the stairs ${st.towerFloor < 15 ? '🪜' : 'to the queens 👑'}!`);
    }
    if (!s.arena && !st.prisoner && !st.final && !st.allQueens && Math.random() < 0.8) s.pickups.push({ ...this.randomSpot(2), kind: M.snow ? 'gift' : 'chest' });
    if (!s.arena && M.snow && !st.queen) s.pickups.push({ ...this.randomSpot(2), kind: 'gift' });
    this.placeTool(st);
    this.placeMerchant();
    s.snapshot = JSON.stringify(s.players);
    s.phase = 'battle'; s.round = 1;
    this.log(`🗺️ ${M.name}: ${st.name}`);
    if (this.later) { this.log(this.later); this.later = null; }
    { const T = this.missingTool(); if (T) this.log(`🧰 STORY TOOL: find the ${T.icon} ${T.name} on this map! ${T.why}.`); }
    if (s.pickups.some(q => q.kind === 'chest')) this.log('🧰 There is a treasure chest somewhere here — walk onto it to open it!');
    if (st.underwater) this.log(`🫧 You are UNDERWATER! You lose 1 air every turn (you have ${AIR_MAX}). Walk onto bubbles 🫧 to breathe — at 0 air you start drowning!`);
    if (st.lava) this.log('🌋 The volcano is erupting! Every 2 rounds the LAVA moves one column to the right. Do not stand in it!');
    if (s.pickups.some(q => q.kind === 'lostpet')) this.log('🐣 You hear a tiny squeak… Squeaky, the lost baby dragon, is hiding here! Walk onto him!');
    if (!s.arena) {
      if (st.queen) this.log(`👑 The ${s.enemies[0].name} rules here. Defeat her to make peace with her tribe! More ${TRIBES[M.tribe].name}s will keep coming.`);
      else if (st.prisoner) this.log(`⛓️ The SkyWings drag out a chained prisoner: a ${TRIBES[st.prisoner].name}! The crowd roars. Beat it to survive!`);
      else if (st.final) this.log('🐚 The crowd goes wild… PEARL, the undefeated arena champion, enters! Beat her to win your freedom!');
      else if (st.darkBoss) this.log('🌑 DARKSTALKER lands on the peak under the three moons. He can read your mind… beat him anyway!');
      else if (st.warden) this.log('🌋 WARDEN MAGMAW rises from the lava! Beat him to get the keys — and your gear — back!');
      else if (st.seaBoss) this.log('🐍 THE LEVIATHAN uncoils from the trench, Prince Riptide trapped behind it! Watch your air 🫧!');
      else if (st.humanBoss) this.log('🎩 PROFESSOR GRIMSBY, leader of the Dragon Hunters, blocks the control room! Beat him to open every cage!');
      else if (st.crystalBoss) this.log('💠 CRYSTAL VEX blocks the Crystal Core! Beat him to put the Star Crystal back together!');
      else if (st.miniBoss) this.log(`⚔️ ${st.boss}, the mini-boss of ${CW[M.key].name}, blocks the way! Beat it to reach the Shard Guardian!`);
      else if (st.genBoss) this.log(`💎 ${st.boss} drops out of a crystal portal! "Dr. Vex sent me for your shards!" Beat this Crystal General! (${st.genBoss}/5)`);
      else if (st.allGenerals) this.log('💎💎💎 ALL 5 CRYSTAL GENERALS block the Crystal Gate at once! Beat them all to reach Dr. Vex!');
      else if (st.riftBoss) this.log(`🌀 The way to the next world is torn open… ${st.boss} crawls out of the rift and pulls dragons through from other worlds! (Rift Keeper ${st.riftBoss}/6)`);
      else if (st.vexBoss) this.log(`🦾 DR. VEX jumps out in ${st.boss}! "Give me those shards!" Beat his machine to keep them safe!`);
      else if (st.shard) this.log(`💎 ${TRIBES[st.bossTribe].name} holds the ${CRYSTAL_WORLDS[st.shard - 1].shard}! Beat it to win the shard back!`);
      else if (st.boss) this.log(`⏳ The ${st.boss} guards the Time Vault. Defeat it to open the time portal!`);
      else if (st.allQueens) this.log('👑👑👑 ALL THE QUEENS land in front of you at once! This is the LAST STAND!');
      else if (st.humans) this.log(`🪤 Dragon hunters! Beat ${s.need} of them to open the exit ${s.exit.icon}.`);
      else this.log(`🎯 Defeat ${s.need} ${st.tribes ? 'dragons (' + st.tribes.map(t => TRIBES[t].name).join(', ') + ')' : TRIBES[M.tribe].name + 's'} to open the exit ${s.exit.icon}, then walk there.`);
    }
    const chief = s.enemies.find(e => e.chief);
    if (!s.arena) this.storyTalk(M.key + ':' + s.stage);
    this.fx({ kind: 'banner', text: st.allQueens ? '👑 ALL THE QUEENS 👑' : st.allGenerals ? '💎 THE 5 CRYSTAL GENERALS 💎' : chief ? (chief.queen ? '👑 ' : st.final ? '🐚 ' : st.darkBoss ? '🌑 ' : st.warden ? '🌋 ' : st.seaBoss ? '🐍 ' : st.humanBoss ? '🎩 ' : st.godBoss ? '☀️ ' : st.crystalBoss ? '💠 ' : st.shard ? '💎 ' : st.miniBoss ? '⚔️ ' : st.vexBoss ? '🦾 ' : st.riftBoss ? RIFT_KEEPERS[st.riftBoss].icon + ' ' : st.genBoss ? CRYSTAL_GENERALS[st.genBoss].icon + ' ' : '⏳ ') + chief.name : st.name,
      sub: chief ? (chief.queen ? 'Defeat the Queen to make peace!' : st.final ? 'The arena champion!' : st.darkBoss ? 'The most powerful NightWing EVER!' : st.warden ? 'The Warden of the Volcano Prison!' : st.seaBoss ? 'The monster of the deep!' : st.humanBoss ? 'Leader of the Dragon Hunters!' : st.godBoss ? 'The First Dragon — the gods\' final test!' : st.rush ? 'Boss Rush!' : st.crystalBoss ? 'Win back the Star Crystal!' : st.shard ? `Shard Guardian — win the ${CRYSTAL_WORLDS[st.shard - 1].shard}!` : st.miniBoss ? 'Mini-boss — beat it to reach the Shard Guardian!' : st.vexBoss ? `Dr. Vex attacks! (${st.vexBoss}/5)` : st.riftBoss ? `Rift Keeper ${st.riftBoss} of 6!` : st.genBoss ? `Crystal General ${st.genBoss} of 5!` : 'Defeat it to open the time portal!') : st.prisoner ? 'A chained prisoner is forced to fight you!' : M.name });
    this.startRound();
  }
  buildVillage() {
    const s = this.s, st = this.stageDef(), tl = buildTiles('village', 0, MAPS[s.map]);
    s.tiles = tl.t; s.deco = tl.d; s.stageName = (st.rush ? `⏱️ Boss ${s.rush.i + 1}/${BOSS_RUSH.length}: ` : '') + st.name;
    s.npcs = villageNpcsOf(MAPS[s.map]).map((n, i) => ({ id: 'n' + i, idx: i, role: n.role, name: n.name, icon: n.icon, shirt: n.shirt, x: n.x, y: n.y }));
    const [ex, ey] = st.exit; s.exit = { x: ex, y: ey, icon: st.exitIcon }; s.exitOpen = true;
    this.placePlayers([[1, 4], [2, 4], [1, 5], [2, 5], [1, 3], [2, 3], [3, 5], [3, 3]]);
    s.players.forEach(p => { if (!p.alive) p.alive = true; p.hp = p.maxHp; p.mp = p.maxMp; p.status = {}; });
    s.phase = 'explore'; s.side = 'players';
    if (!s.crystal) {
      s.crystal = true; this.fx({ kind: 'cutscene', id: 'chef' });
      this.log('💎 Chef Gus gave you the VILLAGE CRYSTAL! If your party ever falls, it teleports you back here, fully healed.');
    }
    this.log('🏘️ A peaceful village! Walk around and click people to talk, shop, train dragons and spin the wheel. Walk to 🏜️ to leave.');
    this.storyTalk(MAPS[s.map].key + ':0');
    this.fx({ kind: 'banner', text: '🏘️ Peaceful Village', sub: 'Walk around and talk to people' });
    this.changed();
  }
  buildFloor() {
    const s = this.s, st = this.stageDef(), floor = st.floor;
    if (!s.day) s.day = 1;
    const spots = st.doors === 0 ? [] : st.doors === 1 ? [[7, floor % 2 ? 0 : 8]] : [[4, 0], [10, 8]];
    s.doors = spots.map(([x, y], i) => ({ x, y, subject: SUBJECTS[(floor * 2 + i + s.day) % SUBJECTS.length], passed: false }));
    const tl = buildTiles('school', s.stage, s.doors);
    s.tiles = tl.t; s.deco = tl.d; s.stageName = (st.rush ? `⏱️ Boss ${s.rush.i + 1}/${BOSS_RUSH.length}: ` : MAPS[s.map].revisit ? 'The Return — ' : `Day ${s.day} — `) + st.name;
    s.exit = { x: 13, y: 4, icon: st.bed ? '🛏️' : '🪜' }; s.tiles[4][13] = 0; s.deco[4][13] = null;
    this.placePlayers([[1, 4], [1, 3], [1, 5], [2, 4], [2, 3], [2, 5], [0, 4], [2, 2]]);
    const n = this.alivePlayers().length;
    for (let i = 0; i < 3 + Math.floor(floor / 2); i++) this.spawnPerson(pick(STUDENT_TYPES), this.randomSpot(2), true);
    const bullies = Math.max(1, Math.floor(floor / 2)) + Math.floor((n - 1) / 2);
    for (let i = 0; i < bullies; i++) this.spawnPerson(pick(BULLY_TYPES), this.randomSpot(4), true);
    if (s.day === BULLY_BOSS_DAY && st.bed) {
      const k = this.spawnPerson('bullyking', this.freeNear(11, 4), true); this.storyTalk('school:bully');
      k.name = 'Brutus'; k.boss = true; k.chief = true; k.pow = 4; k.ac = 13; k.hp = k.maxHp = 120;
      this.log('👑😈 The BULLY KING, Brutus, blocks the way to the bed! He attacks with EVERYTHING he has. Beat him to sleep tonight!');
    }
    if (st.mecha) {
      s.exit = null;
      const k = this.spawnPerson('mechabrutus', this.freeNear(11, 4), true);
      k.name = 'MECHA-BRUTUS'; k.boss = true; k.chief = true; k.lvl = 15; k.pow = 7; k.ac = 15; k.hp = k.maxHp = 260 + (n - 1) * 70;
      this.log('🤖👑 CLANK… CLANK… Brutus is BACK — inside a giant ROBOT SUIT! Beat MECHA-BRUTUS!');
      if (!s.rush) this.fx({ kind: 'cutscene', id: 'mecha' });
    }
    const teach = this.spawnPerson('teacher', this.randomSpot(3), true);
    this.placeMerchant();
    this.storyTalk(MAPS[s.map].revisit ? MAPS[s.map].key + ':' + s.stage : s.day === 1 ? 'school:' + s.stage : '-');
    s.pickups = [];
    for (let i = 0; i < 1 + (Math.random() < 0.4 ? 1 : 0); i++) s.pickups.push({ ...this.randomSpot(2), kind: 'pizza' });
    if (floor === 5) s.pickups.push({ ...this.randomSpot(3), kind: 'chest' });
    if (st.dance) {
      for (let i = 0; i < 4; i++) s.pickups.push({ ...this.randomSpot(1), kind: 'pizza' });
      this.spawnPerson(pick(BULLY_TYPES), this.randomSpot(4), true);
      this.log('🪩🎶 It\'s the SCHOOL DANCE! Disco lights, music and pizza everywhere… but the bullies came to ruin it!'); this.fx({ kind: 'foodfight' });
    }
    if (Math.random() < 0.3) {
      for (let i = 0; i < 3; i++) s.pickups.push({ ...this.randomSpot(1), kind: 'pizza' });
      this.log('🍕🥪 FOOD FIGHT! Food is flying everywhere — grab a slice of pizza to heal!'); this.fx({ kind: 'foodfight' });
    }
    this.log(`🍎 ${teach.name} is on hallway duty and will stop any bully they see!`);
    if (s.day === 4) { // something attacks on day 4…
      for (let i = 0; i < (floor >= 3 ? 2 : 1); i++) {
        const tr = pick(['sea', 'mud', 'sky']), d = this.spawnDragon(tr, this.randomSpot(4), false, true);
        d.name = 'Scout ' + TRIBES[tr].name; d.hp = d.maxHp = rnd(30, 40); d.pow = 2;
      }
      this.log('🐉 CRASH! Dragons smash through the windows! The rumors were TRUE — something is attacking the school!');
    }
    s.snapshot = JSON.stringify(s.players);
    s.phase = 'battle'; s.round = 1;
    this.log(`🏫 Yorkson Creek Middle — Day ${s.day}, ${st.name}. Enter the classroom door${s.doors.length > 1 ? 's' : ''} 🚪 and pass the test${s.doors.length > 1 ? 's' : ''} to unlock the ${st.bed ? 'bed 🛏️' : 'stairs 🪜'}.`);
    this.log('🧑‍🎓 Students are friendly (talk to them for test hints) — but they fight back if attacked. 😈 Bullies chase you!');
    this.fx({ kind: 'banner', text: st.mecha ? '🤖 MECHA-BRUTUS' : st.dance ? '🪩 The School Dance' : s.enemies.some(e => e.ptype === 'bullyking') ? '👑 THE BULLY KING' : `🏫 Day ${s.day} — ${st.name}`, sub: st.mecha ? 'The Bully King built a giant robot!' : st.dance ? 'Dance, grab pizza, beat the bullies!' : s.enemies.some(e => e.ptype === 'bullyking') ? 'Brutus attacks with EVERYTHING he has!' : s.day === 4 ? '🐉 Dragons are attacking the school!' : 'Pass the tests • watch out for bullies' });
    this.startRound();
  }
  // dragons match the heroes' level: more HP, better aim, harder hits
  partyLvl() { const ps = this.alivePlayers(); return ps.length ? Math.round(ps.reduce((a, p) => a + p.lvl, 0) / ps.length) : 1; }
  levelEnemies() {
    const L = this.partyLvl();
    for (const e of this.s.enemies) {
      if (e.leveled || !e.alive || e.kind !== 'dragon') continue;
      e.leveled = true; e.lvl = L + rnd(1, 2) + (e.chief ? 1 : 0); // always a little stronger than you!
      // 💪 dragons get stronger every level; bosses get MUCH stronger the higher your level is
      const ng = this.s.ngp || 0, bossMul = e.chief && !this.s.arena ? 1.2 + Math.min(0.8, L * 0.07) : 1, lvlMul = e.fixedHp ? 1 : 1 + (e.lvl - 1) * (e.chief ? 0.08 : 0.12);
      const mul = lvlMul * (1 + ng * 0.25) * bossMul; e.maxHp = Math.round(e.maxHp * mul); e.hp = Math.round(e.hp * mul);
      e.pow = Math.max(e.pow, 3 + Math.floor(e.lvl * 0.6) + (e.chief ? 3 + Math.floor(L / 3) : 0)) + ng; if (e.chief && !this.s.arena && L >= 4) e.ac += 2;
      const heroes = this.alivePlayers().filter(p => !p.companion), s = this.s;
      if (L >= LEGEND_DRAGON_LVL && !e.chief && !e.illusion && !e.collar && !s.arena && !s.pvp && !s.rush && heroes.length && !s.enemies.some(x => x.alive && x.legendDragon) && Math.random() < LEGEND_DRAGON_CHANCE) { // 🐉👑 LEGENDARY dragon
        e.tribe = LEGEND_BY_TRIBE[e.tribe] || 'ancientfire'; const T = TRIBES[e.tribe]; e.legendDragon = true; e.name = '👑 ' + T.name; e.lvl += 3; e.ac = T.ac;
        e.maxHp = e.hp = Math.round(Math.max(...heroes.map(p => p.maxHp)) * 3); e.eliteDmg = Math.max(6, Math.round(Math.max(...heroes.map(heroDmg)))); e.pow += 3;
        this.log(`🐉👑 The ground shakes… a LEGENDARY dragon appears: ${T.name}! ${e.maxHp} HP and it attacks TWICE a turn. Beat it for HUGE rewards!`);
        this.fx({ kind: 'spawn', id: e.id, tribe: e.tribe }); this.fx({ kind: 'banner', text: '🐉👑 ' + T.name, sub: 'A LEGENDARY DRAGON APPEARS!' }); this.fx({ kind: 'boom', id: e.id }); continue;
      }
      if (L >= ELITE_LVL && !e.chief && !e.illusion && !s.arena && !s.pvp && !s.rush && heroes.length && Math.random() < ELITE_CHANCE) { // ⭐ ELITE dragon
        e.elite = true; e.maxHp = e.hp = Math.round(Math.max(...heroes.map(p => p.maxHp)) * 1.5);
        e.eliteDmg = Math.max(4, Math.round(Math.max(...heroes.map(heroDmg)) * 2 / 3)); e.name = '⭐ Elite ' + e.name; e.ac += 1;
        this.log(`⭐ An ELITE ${TRIBES[e.tribe].name} appears! ${e.maxHp} HP (1.5× yours) and it hits for about ${e.eliteDmg}. Be careful!`);
        this.fx({ kind: 'text', id: e.id, text: '⭐ ELITE!', color: '#ffd700' });
      }
    }
  }
  startRound() {
    const s = this.s; s.side = 'players'; this.levelEnemies();
    s.order = this.alivePlayers().sort((a, b) => b.stats.spd - a.stats.spd).map(p => p.id);
    s.cur = -1; this.nextPlayer();
  }
  nextPlayer() {
    const s = this.s; if (s.phase !== 'battle') return;
    while (true) {
      s.cur++;
      if (s.cur >= s.order.length) { this.enemyPhase(); return; }
      const p = this.find(s.order[s.cur]);
      if (p && p.alive && !p.away) break;
    }
    const p = this.current();
    p.moved = p.acted = p.itemUsed = false;
    p.mp = Math.min(p.maxMp, p.mp + 2 + Math.floor(p.stats.eng / 5) + toolBonus(p, 'mpTurn'));
    p.god = Math.min(6, p.god + 1);
    const skip = this.tickStatus(p), rg = (gearOf(p, 'armor') || {}).regen;
    if (rg && p.alive && p.hp < p.maxHp) this.heal(p, rg);
    this.envTick(p);
    if (this.checkEnd()) return;
    if (!p.alive) { this.changed(); this.schedule(900, () => this.nextPlayer()); return; }
    if (skip) { this.log(`${STATUS[skip].icon} ${p.name} is ${STATUS[skip].name.toLowerCase()} and loses the turn!`); this.changed(); this.schedule(1300, () => this.nextPlayer()); return; }
    this.changed();
    if (p.companion) this.schedule(750, () => this.companionTurn(p));
  }
  tickStatus(e) {
    let skip = null;
    for (const k of Object.keys(e.status)) {
      const def = STATUS[k];
      if (def.dot && e.alive) { this.log(`${def.icon} ${e.name} takes ${def.dot} ${k} damage.`); this.hurt(e, def.dot, null, true); }
      if (def.skip && !skip) skip = k;
      e.status[k]--; if (e.status[k] <= 0) delete e.status[k];
    }
    return e.alive ? skip : null;
  }
  enemyPhase() {
    const s = this.s; s.side = 'enemies'; s.eIdx = 0; this.changed();
    this.schedule(600, () => this.enemyStep());
  }
  enemyStep() {
    const s = this.s; if (s.phase !== 'battle' || s.side !== 'enemies') return;
    while (s.eIdx < s.enemies.length && !s.enemies[s.eIdx].alive) s.eIdx++;
    if (s.eIdx >= s.enemies.length) { this.endRound(); return; }
    const e = s.enemies[s.eIdx++];
    s.active = e.id;
    const skip = this.tickStatus(e);
    if (this.checkEnd()) return;
    const calm = !e.hostile && !e.foe;
    if (e.alive && !skip && e.kind === 'dragon' && s.tiles[e.y] && s.tiles[e.y][e.x] === 2 && e.hp < e.maxHp) {
      const h = this.heal(e, e.tribe === 'mud' ? 10 : 5); if (h) this.log(`🟤 ${e.name} soaks in the mud puddle and heals ${h} HP!`);
    }
    if (e.alive && skip) this.log(`${STATUS[skip].icon} ${e.name} is ${STATUS[skip].name.toLowerCase()} and can't act!`);
    else if (e.alive) this.ai(e);
    this.changed();
    if (this.checkEnd()) return;
    this.schedule(calm ? 200 : 1100, () => this.enemyStep());
  }
  endRound() {
    const s = this.s; s.round++; s.active = null;
    s.traps.forEach(t => t.ttl--); s.traps = s.traps.filter(t => t.ttl > 0);
    this.spawnWave();
    this.startRound();
  }
  resume() { // after host migration
    const s = this.s; if (!s || s.phase !== 'battle') return;
    if (s.side === 'enemies') this.schedule(800, () => this.enemyStep());
    else { const p = this.current(); if (!p || p.away || !p.alive) this.nextPlayer(); }
  }
  checkEnd() {
    const s = this.s; if (s.phase !== 'battle') return true;
    if (s.pvp) {
      const alive = this.alivePlayers(), teams = new Set(alive.map(p => p.team || p.id));
      if (teams.size <= 1) { clearTimeout(this.timer); s.winner = alive.length ? alive.map(p => p.name).join(' & ') : null;
        s.winners = alive.map(p => p.owner); s.duelNo = (s.duelNo || 0) + 1; alive.forEach(p => tally(p, 'duels')); s.phase = 'victory';
        this.log(alive[0] ? `🏆 ${s.winner} ${alive.length > 1 ? 'WIN' : 'WINS'} the PvP battle!` : '🤝 Everyone fell — it\'s a draw!');
        this.fx({ kind: 'banner', text: alive[0] ? `🏆 ${s.winner} win${alive.length > 1 ? '' : 's'}!` : '🤝 Draw!', sub: 'PvP battle over' }); this.changed(); return true; }
      return false;
    }
    const st = this.stageDef();
    if ((s.arena || st.prisoner) && !this.aliveEnemies().length) { this.stageClear(); return true; }
    if (!s.arena && (st.queen || st.boss || st.allQueens || st.allGenerals) && !s.enemies.some(e => e.chief && e.alive)) { this.stageClear(); return true; }
    if (!this.alivePlayers().some(p => !p.companion) && this.dif().revive && s.players.some(p => !p.away)) { // 📖 Story difficulty: you can't lose
      s.players.forEach(p => { if (p.away) return; p.alive = true; p.hp = p.maxHp; p.mp = p.maxMp; p.status = {}; });
      this.log('🌟 The gods won\'t let your story end here! Everyone gets back up with full health!'); this.fx({ kind: 'god', id: s.players[0].id });
      this.fx({ kind: 'banner', text: '🌟 Back on your feet!', sub: 'Story difficulty: the gods help you' }); return false;
    }
    if (!this.alivePlayers().some(p => !p.companion)) { clearTimeout(this.timer); s.test = null; s.phase = 'over'; this.log('💀 The party has fallen...'); this.changed(); return true; }
    return false;
  }
  stageClear() {
    const s = this.s, st = this.stageDef(); clearTimeout(this.timer); s.phase = 'clear'; s.active = null; s.test = null;
    const q = s.enemies.find(e => e.chief);
    if (s.rush) s.rush.rounds += s.round;
    if (!s.rush && !s.arena) {
      const tk = st.allQueens ? 'allqueens' : q && q.queen ? q.tribe : st.final ? 'pearl' : st.darkBoss ? 'darkstalker' : st.warden ? 'warden' : st.seaBoss ? 'leviathan' : q && st.boss && MAPS[s.map].key === 'stronghold' ? 'timekeeper' : null;
      if (tk) this.addTrophy(tk);
    }
    if (st.shard && !s.rush) { // 💎 got a shard!
      s.shards = Math.max(s.shards || 0, st.shard); const w = CW[MAPS[s.map].key];
      this.log(`💎✨ You got the ${w.shard}! (${s.shards}/${TOTAL_SHARDS} shards) ${w.name} is safe again — its dragons calm down and fly home.`);
      this.fx({ kind: 'banner', text: `💎 ${w.shard}!`, sub: `Shards: ${s.shards} / ${TOTAL_SHARDS}` });
      s.players.forEach(p => { if (!p.companion) p.gold = (p.gold || 0) + 60 + st.shard * 10; }); this.log(`💰 Everyone gets ${60 + st.shard * 10} gold!`);
    }
    if (st.miniBoss && !s.rush) {
      const g = 25 + st.miniBoss * 4; s.players.forEach(p => { if (!p.companion) p.gold = (p.gold || 0) + g; });
      this.log(`⚔️ ${st.boss} is beaten! 💰 Everyone gets ${g} gold. The Shard Guardian is next…`);
      this.fx({ kind: 'banner', text: `⚔️ ${st.boss} defeated!`, sub: 'Next: the Shard Guardian!' });
    }
    if (st.genBoss && !s.rush) {
      const g = 80 + st.genBoss * 30; s.players.forEach(p => { if (!p.companion) p.gold = (p.gold || 0) + g; });
      this.bossGear('genBoss', st.genBoss);
      this.log(`💎💥 ${st.boss} cracks and flies away! "The other generals will get you!" 💰 Everyone gets ${g} gold!`);
      this.fx({ kind: 'banner', text: `${CRYSTAL_GENERALS[st.genBoss].icon} ${st.boss.split(',')[0]} beaten!`, sub: `Crystal Generals beaten: ${st.genBoss} / 5` });
    }
    if (st.allGenerals && !s.rush) {
      s.players.forEach(p => { if (!p.companion) p.gold = (p.gold || 0) + 400; });
      this.log('💎💥 ALL 5 CRYSTAL GENERALS shatter at once! The Crystal Gate swings open… 💰 Everyone gets 400 gold!');
      this.fx({ kind: 'banner', text: '💎 The Crystal Gate is open!', sub: 'All 5 generals are beaten. Dr. Vex is next!' }); this.fx({ kind: 'confetti', id: (this.alivePlayers()[0] || s.players[0]).id });
    }
    if (st.riftBoss && !s.rush) {
      const g = 60 + st.riftBoss * 40; s.players.forEach(p => { if (!p.companion) p.gold = (p.gold || 0) + g; });
      this.bossGear('riftBoss', st.riftBoss);
      this.log(`🌀💥 ${st.boss} is pulled back into the rift, and the rift zips shut! 💰 Everyone gets ${g} gold!`);
      this.fx({ kind: 'banner', text: `${RIFT_KEEPERS[st.riftBoss].icon} Rift closed!`, sub: `Rift Keepers beaten: ${st.riftBoss} / 6` }); this.fx({ kind: 'confetti', id: (this.alivePlayers()[0] || s.players[0]).id });
    }
    if (st.vexBoss && !s.rush) {
      const g = 100 * st.vexBoss; s.players.forEach(p => { if (!p.companion) p.gold = (p.gold || 0) + g; });
      this.bossGear('vexBoss', st.vexBoss);
      this.log(`🦾💥 ${st.boss} explodes into sparks! Dr. Vex escapes through a portal: "${st.vexBoss < 5 ? 'I\'ll be BACK with a bigger machine!' : 'Fine! I\'ll wait for you at the Crystal Core…'}" 💰 Everyone gets ${g} gold!`);
      this.fx({ kind: 'banner', text: `🦾 ${st.boss} destroyed!`, sub: st.vexBoss < 5 ? 'Dr. Vex got away… for now' : 'Dr. Vex runs to the Crystal Core!' }); this.fx({ kind: 'confetti', id: (this.alivePlayers()[0] || s.players[0]).id });
    }
    if (st.crystalBoss && !s.rush) { this.addTrophy('crystal'); this.storyTalk('crystalcore:after'); }
    if (st.allQueens) {
      this.log('👑💥 You defeated ALL THE QUEENS at once! The dragons bow down. The war between dragons and humans is OVER!');
      this.fx({ kind: 'banner', text: '🕊️ The war is over!', sub: 'You beat every queen at once!' });
    } else if (q && q.queen && !s.arena) {
      if (!s.queens.includes(q.tribe)) s.queens.push(q.tribe);
      if (q.tribe === 'ice' && MAPS[s.map].key === 'frost') this.storyTalk('frost:after');
      if (!s.rush) { let got = 0; s.players.forEach(p => { if (!p.companion) got = Math.max(got, this.addSlots(p, QUEEN_POUCH)); }); if (got) this.log(`👝 The queen gives everyone a QUEEN'S POUCH: +${got} backpack slots!`); }
      this.log(`🕊️ The ${q.name} bows down. The ${TRIBES[q.tribe].name}s agree to peace! (${s.queens.length}/${TOTAL_QUEENS} queens)`);
      this.fx({ kind: 'banner', text: '🕊️ Peace with the ' + TRIBES[q.tribe].name + 's!', sub: `Queens defeated: ${s.queens.length} / ${TOTAL_QUEENS}` });
      if (!s.rush) this.fx({ kind: 'cutscene', id: 'queenfall', tribe: q.tribe });
    } else if (st.prisoner) {
      const k = s.stage + 1;
      for (const p of s.players) {
        const goal = p.stash && p.stash.lvl ? 1 + Math.round((p.stash.lvl - 1) * k / 4) : p.lvl;
        const before = p.lvl; while (p.lvl < goal) this.levelUp(p);
        if (p.lvl > before) this.log(`⛓️💪 ${p.name} remembers their power: back to level ${p.lvl}! (${k}/4 prisoners beaten)`);
      }
      this.fx({ kind: 'banner', text: `⛓️ Prisoner ${k}/4 defeated!`, sub: k < 4 ? 'You feel your power coming back…' : 'ALL your power is back! Now… PEARL.' });
    } else if (q && !s.arena && st.final) {
      this.log('🐚 PEARL crashes onto the sand! The crowd goes silent… then the chains holding the prisoners SNAP!');
      this.fx({ kind: 'banner', text: '🐚 Pearl is defeated!', sub: 'The chains are falling…' });
      if (!s.rush) this.fx({ kind: 'cutscene', id: 'chains' });
    } else if (q && !s.arena && st.darkBoss) {
      this.log('🌑💥 DARKSTALKER falls! His animus magic breaks apart and the three moons shine bright again. The world is FREE!');
      this.fx({ kind: 'banner', text: '🌑 Darkstalker is defeated!', sub: 'The three moons shine again!' }); this.fx({ kind: 'confetti', id: (this.alivePlayers()[0] || s.players[0]).id });
    } else if (q && !s.arena && st.warden) {
      this.log('🌋💥 WARDEN MAGMAW crumbles into cooling rock! His keys fall at your feet…');
      this.fx({ kind: 'banner', text: '🌋 The Warden is defeated!', sub: 'The keys are yours!' });
    } else if (q && !s.arena && st.seaBoss) {
      this.log('🐍💥 THE LEVIATHAN sinks into the dark! Prince Riptide swims free!');
      this.fx({ kind: 'banner', text: '🐍 The Leviathan is defeated!', sub: 'The SeaWing prince is free!' });
    } else if (q && !s.arena && st.godBoss) {
      this.log('☀️💥 ORIGIN, THE FIRST DRAGON, BOWS DOWN TO YOU! You passed the gods\' final test!');
      this.fx({ kind: 'banner', text: '☀️ YOU ARE WORTHY!', sub: 'You beat Origin, the First Dragon!' }); this.fx({ kind: 'confetti', id: (this.alivePlayers()[0] || s.players[0]).id });
      if (!s.rush) { this.addTrophy('origin'); this.storyTalk('skytemple:after'); }
    } else if (q && !s.arena && st.humanBoss) {
      this.log('🎩💥 Professor Grimsby falls! His control panel sparks and EVERY cage in the lab clicks open!');
      this.fx({ kind: 'banner', text: '⛓️ The dragons are FREE!', sub: 'Professor Grimsby is beaten!' }); this.fx({ kind: 'confetti', id: (this.alivePlayers()[0] || s.players[0]).id });
      this.addTrophy('grimsby'); this.storyTalk('lab:after');
    } else if (q && !s.arena && st.mecha) {
      this.log('🤖💥 MECHA-BRUTUS explodes into a pile of bolts! Brutus crawls out: "Okay, okay… I give up. For REAL this time."');
      this.fx({ kind: 'banner', text: '🤖 Mecha-Brutus is defeated!', sub: 'The school is safe forever!' });
      if (!s.rush) this.fx({ kind: 'cutscene', id: 'mechafall' });
    } else if (q && !s.arena && s.rush) {
      this.fx({ kind: 'banner', text: `⏱️ ${q.name} defeated!`, sub: `Boss ${s.rush.i + 1} of ${BOSS_RUSH.length}` });
    } else if (q && !s.arena && !s.story2) {
      if (!s.rush) { s.emberGone = true; this.storyTalk('stronghold:after'); }
      this.log(`⏳ The ${q.name} falls! The Time Vault glows… a portal opens and pulls you into the FUTURE!`);
      this.fx({ kind: 'banner', text: '⏳ The time portal opens!', sub: 'You are pulled into the future…' });
      this.fx({ kind: 'warp' });
    } else if (st.bed) {
      this.log(`😴 Everyone sleeps. Day ${s.day} survived!`);
      this.fx({ kind: 'banner', text: `😴 Day ${s.day} survived!`, sub: s.day >= SCHOOL_DAYS ? 'That was the last day!' : 'Sleep well…' });
    } else if (!st.miniBoss && !st.vexBoss && !st.riftBoss && !st.genBoss && !st.allGenerals && !st.shard) this.fx({ kind: 'banner', text: s.arena ? 'Victory!' : 'Onward!', sub: s.stageName + ' cleared' });
    if (s.enemies.some(e => e.alive && e.hostile) && !s.arena) this.log('🏃 The enemies left behind give up the chase.');
    this.log(`🏆 ${s.stageName} complete!`);
    this.changed();
  }
  win(msg) { const s = this.s; s.phase = 'victory'; this.log(msg); this.changed(); }
  advance() {
    const s = this.s, M = MAPS[s.map], st = this.stageDef();
    s.players.forEach(p => {
      if (!p.alive) { p.alive = true; p.hp = Math.ceil(p.maxHp / 2); }
      else p.hp += Math.ceil((p.maxHp - p.hp) / 2);
      p.mp += Math.ceil((p.maxMp - p.mp) / 2); p.status = {}; p.shield = 0;
    });
    if (s.arena) { s.phase = 'victory'; this.changed(); return; }
    if (s.rush) return this.rushNext();
    if (M.type === 'village' && s.back) { const b = s.back; s.back = null; s.map = b.map; s.stage = b.stage; s.day = b.day;
      if (b.next) { this.log('🚶 Healed and ready — on with the journey!'); return this.advance(); }
      this.log('🚶 Healed and ready — back to the fight!'); return this.buildStage(); }
    s.choices = s.choices || {};
    const ask = st.darkBoss ? 'dark' : st.warden ? 'prisoners' : st.seaBoss ? 'crown' : null;
    if (ask && !s.choices[ask]) return this.askChoice(ask);
    if (M.key === 'arena' && st.final) { this.restoreGear(); s.phase = 'theend'; this.log('🏁 THE END… or is it?'); this.changed(); return; }
    if (M.type === 'school' && !M.revisit) {
      if (st.bed) {
        s.day++;
        if (s.day > SCHOOL_DAYS) {
          s.day = SCHOOL_DAYS;
          this.log('🌙 You climb into bed… CRASH! All the dragon queens and their armies burst through the front doors and attack the students!');
          this.log('🌀 The sky RIPS open — a hole to another timeline pulls you in!');
          this.fx({ kind: 'cutscene', id: 'invasion' });
          s.map++; s.stage = 0;
          this.enterArena();
          return this.buildStage();
        }
        s.stage = 0;
        s.players.forEach(p => { p.hp = p.maxHp; p.mp = p.maxMp; if (this.give(p, 'ticket')) this.log(`🎟️ ${p.name} gets a free Wheel Ticket for the new day!`); });
        this.log(`☀️ Good morning! Day ${s.day} begins on Floor 1.`);
      } else s.stage++;
      return this.buildStage();
    }
    s.stage++;
    if (s.stage >= M.stages.length) { s.map++; s.stage = 0; }
    if (s.story2 && s.map >= MAPS.length) { // 💎 the end of Story 2
      s.map = MAPS.length - 1; s.stage = 0;
      this.fx({ kind: 'cutscene', id: 'crystalend' }); this.fx({ kind: 'cutscene', id: 'credits' });
      return this.win(`🏆💠 You beat STORY 2! All ${TOTAL_SHARDS} shards are home, the Star Crystal is whole again, and all ${TOTAL_SHARDS} worlds are saved!`);
    }
    if (!s.story2 && (s.map >= MAPS.length || MAPS[s.map].story2)) {
      s.map = S2_START - 1; s.stage = MAPS[s.map].stages.length - 1; this.restoreGear(); this.returnGear();
      s.ending = endingOf(s.choices); const E = ENDINGS[s.ending];
      this.storyTalk('ending'); this.fx({ kind: 'cutscene', id: 'ending' }); this.fx({ kind: 'cutscene', id: 'credits' });
      return this.win(`🏆 You beat the WHOLE game — ${E.icon} ${E.name}! ${E.text}`);
    }
    if (s.stage === 0 && MAP_CUTSCENE[MAPS[s.map].key]) this.fx({ kind: 'cutscene', id: MAP_CUTSCENE[MAPS[s.map].key] });
    if (MAPS[s.map].key === 'pond' && s.stage === 0) this.log('🚢💥 The ship crashes onto land and you fall face-first into the MUD… then you look up and see MudWings!');
    const NM = MAPS[s.map];
    if (NM.type === 'school' && NM.revisit) { if (s.stage === 0) { s.day = 5; this.log('🏫 You walk back into Yorkson Creek Middle… and EVERY bully in school is waiting for you!'); this.addCompanion('nova'); } }
    else if (NM.type === 'school') { s.day = 1; this.log('🌀 WHOOSH! You land in the future… at Yorkson Creek Middle School!'); }
    if (NM.key === 'seakingdom' && s.stage === 0) this.log('🌊 A SeaWing messenger begs for help: the Leviathan took Prince Riptide! You dive into the ocean…');
    if (NM.stripGear && s.stage === 0) this.stripGear();
    this.buildStage();
  }
  // the arena in another timeline: you arrive with NOTHING (gear is given back at the end)
  enterArena() {
    for (const p of this.s.players) {
      if (p.stash || p.unlimited) continue;
      p.stash = { inv: p.inv, equip: p.equip, pet: p.pet, lvl: p.lvl };
      p.inv = Array(p.inv.length).fill(null); p.equip = { weapon: null, armor: null, offhand: null, pants: null, boots: null }; p.pet = null; p.riding = false;
      const B = CLASSES[p.cls].base; p.stats = {}; for (const k in B) p.stats[k] = B[k] + 4;
      p.lvl = 1; p.xp = 0; p.points = 0;
      this.recalc(p); p.hp = p.maxHp; p.mp = p.maxMp;
    }
    this.log('😱 You land in the SkyWing Arena of another timeline… your weapons, armor, items and dragon are GONE — and you are back to LEVEL 1!');
    this.log('⛓️ Beat the 4 prisoner dragons to get ALL your levels and stat points back.');
  }
  restoreGear() {
    for (const p of this.s.players) {
      if (!p.stash) continue;
      const found = p.inv.filter(Boolean);
      const len = p.inv.length; p.inv = p.stash.inv; while (p.inv.length < Math.min(len, MAX_SLOTS)) p.inv.push(null); p.equip = p.stash.equip; p.pet = p.stash.pet; delete p.stash;
      found.forEach(it => this.give(p, it));
      this.recalc(p); p.hp = p.maxHp; p.mp = p.maxMp;
    }
    this.log('🎒 You got all your gear and your dragon back!');
  }
  grantXp(amount) {
    amount = Math.round(amount * this.dif().reward);
    if (MAPS[this.s.map] && MAPS[this.s.map].noGear && !this.s.arena) return; // in the arena you only level up by beating prisoners
    for (const p of this.s.players) {
      p.xp += Math.round(amount * (1 + toolBonus(p, 'xp')));
      while (p.xp >= xpNeed(p.lvl)) { p.xp -= xpNeed(p.lvl); this.levelUp(p); }
    }
  }
  levelUp(p) {
    {
      {
        p.lvl++;
        for (const k in p.stats) p.stats[k]++;
        p.points += LEVEL_POINTS; if (p.companion) this.autoAlloc(p);
        if (!p.companion && !p.stash && p.lvl % SLOT_EVERY === 0 && this.addSlots(p, 1)) this.log(`🎒 ${p.name}'s backpack grows: +1 slot (${p.inv.length} now)!`); this.recalc(p); p.hp = p.maxHp; p.mp = p.maxMp;
        this.log(`⭐ ${p.name} reached level ${p.lvl}! (+1 all stats, +${LEVEL_POINTS} points)`);
        for (const a of ALL_ABILITIES) if (a.lvl === p.lvl) {
          const nm = abilityName(p, a);
          this.log(`📖 ${p.name} learned a new ability: ${a.icon} ${nm}!`);
          this.fx({ kind: 'text', id: p.id, text: `📖 NEW: ${nm}!`, color: '#7df' });
        }
        this.fx({ kind: 'level', id: p.id });
      }
    }
  }

  // ---------- shops / village / gear / pets / wheel ----------
  priceOf(id) { return (BAGS[id] || ITEMS[id] || {}).price || 0; }
  sold(id) { return BAGS[id] || VILLAGE_NPCS.concat(FROST_NPCS).some(n => (n.goods || []).includes(id)); }
  doBuy(p, id) {
    if (!this.sold(id)) return 'Not for sale';
    const price = this.priceOf(id);
    if (p.gold < price) return 'Not enough gold';
    if (BAGS[id]) {
      if (p.inv.length >= MAX_SLOTS) return `Backpack is already the biggest (${MAX_SLOTS} slots)`;
      const add = Math.min(BAGS[id].slots, MAX_SLOTS - p.inv.length);
      for (let i = 0; i < add; i++) p.inv.push(null);
      p.gold -= price; this.log(`${BAGS[id].icon} ${p.name} buys a ${BAGS[id].name}! Inventory is now ${p.inv.length} slots.`);
      this.fx({ kind: 'buff', id: p.id, color: '#c8964a' });
      return null;
    }
    if (!this.give(p, ITEMS[id].dur ? `${id}:${ITEMS[id].dur}` : id)) return 'Inventory full — buy a backpack!';
    p.gold -= price;
    this.log(`🛒 ${p.name} buys ${ITEMS[id].icon} ${ITEMS[id].name} for ${price} gold.`);
    return null;
  }
  doSell(p, slot) {
    const e = p.inv[slot]; if (!e) return 'Empty slot';
    const I = ITEMS[iid(e)], price = Math.floor((I.price || 20) / 2);
    invTake(p.inv, slot); p.gold += price;
    this.log(`💰 ${p.name} sells ${I.icon} ${I.name} for ${price} gold.`);
    return null;
  }
  bossGear(kind, n) { // 🎁 every hero gets the boss's special gear (a full bag turns it into gold)
    for (const id of ((BOSS_GEAR[kind] || {})[n] || [])) for (const p of this.s.players) {
      if (p.companion) continue; const I = ITEMS[id];
      if (this.give(p, `${id}:${I.dur}`)) this.log(`🎁⚔️ ${p.name} gets ${I.icon} ${I.name}! ${I.desc}`);
      else { const g = Math.floor(I.price / 2); p.gold = (p.gold || 0) + g; this.log(`🎒 ${p.name}'s bag is full, so ${I.icon} ${I.name} turns into 💰 ${g} gold.`); }
    }
  }
  doEquip(p, slot) {
    const e = p.inv[slot], I = e && ITEMS[iid(e)];
    if (!I || !I.slot) return 'That is not gear';
    const old = p.equip[I.slot];
    p.equip[I.slot] = I.dur ? `${iid(e)}:${idur(e)}` : iid(e);
    p.inv[slot] = old || null;
    this.recalc(p);
    this.log(`🧰 ${p.name} equips ${I.icon} ${I.name}.`);
    const set = (I.slot === 'weapon' || I.slot === 'armor') && gearSet(p); if (set) { this.log(`✨${set.icon} ${p.name} wears the full ${set.name}! +${SET_BONUS.dmg} damage and +${SET_BONUS.ac} armor!`); this.fx({ kind: 'text', id: p.id, text: `✨ ${set.name}!`, color: '#ffe066' }); }
    return null;
  }
  doUnequip(p, which) {
    const e = p.equip[which]; if (!e) return 'Nothing there';
    if (!this.give(p, e)) return 'Inventory full';
    p.equip[which] = null; this.recalc(p);
    return null;
  }
  repairCost(p) { let c = 0; for (const k of GEAR_SLOTS) { const e = p.equip[k], I = e && ITEMS[iid(e)]; if (I && I.dur) c += (I.dur - idur(e)) * 2; } return c; }
  wear(p, slot, n = 1) { // gear wears out a little every time you use it
    const e = p.equip && p.equip[slot], I = e && ITEMS[iid(e)]; if (!I || !I.dur || idur(e) <= 0) return;
    const d = Math.max(0, idur(e) - n); p.equip[slot] = `${iid(e)}:${d}`;
    if (d === 0) { this.log(`💔 ${p.name}'s ${I.name} BROKE! It does nothing until you fix it (Repair Kit or Blacksmith Hilda).`); this.fx({ kind: 'text', id: p.id, text: `💔 ${I.icon} broke!`, color: '#f88' }); this.recalc(p); }
    else if (d === Math.ceil(I.dur * 0.2)) this.log(`⚠️ ${p.name}'s ${I.name} is almost broken (${d}/${I.dur}). Repair it soon!`);
  }
  doRepair(p) {
    const cost = this.repairCost(p); if (!cost) return 'All your gear is already perfect';
    if (p.gold < cost) return `Repair costs ${cost} gold`;
    p.gold -= cost; for (const k of GEAR_SLOTS) { const e = p.equip[k], I = e && ITEMS[iid(e)]; if (I && I.dur) p.equip[k] = `${iid(e)}:${I.dur}`; }
    this.recalc(p); this.log(`⚒️ Blacksmith Hilda fixes ALL of ${p.name}'s gear for ${cost} gold.`);
    return null;
  }
  trainCost(p) { return p.pet ? 60 * p.pet.lvl : 0; }
  doTrain(p) {
    if (!p.pet) return 'You need a pet dragon first — hatch an egg!';
    if (p.pet.lvl >= PET_MAX) return `${p.pet.name} is already max level`;
    const cost = this.trainCost(p); if (p.gold < cost) return `Training costs ${cost} gold`;
    p.gold -= cost; p.pet.lvl++; this.recalc(p); if (p.pet.lvl >= PET_MAX) this.evolve(p);
    this.log(`🐲 Dragon Keeper Ash trains ${p.pet.name}! It is now level ${p.pet.lvl}.`);
    this.fx({ kind: 'buff', id: p.id, color: '#ffb347' });
    return null;
  }
  canRespawn() { const s = this.s, M = MAPS[s.map]; return s.crystal && !s.arena && M.type !== 'village' && !M.noGear && !M.epilogue; }
  doPet(p, a) {
    p.pets = p.pets || [];
    if (a.type === 'petswitch') {
      if (this.s.phase === 'battle' && this.current() !== p) return 'Switch dragons on your own turn';
      const i = +a.idx, nxt = p.pets[i]; if (!nxt) return 'No dragon there';
      p.pets.splice(i, 1); if (p.pet) p.pets.push(p.pet); p.pet = nxt; this.recalc(p);
      this.log(`🐉 ${p.name} calls ${p.pet.name} to their side!`); this.fx({ kind: 'trick', id: p.id, trick: 'fly' });
      return null;
    }
    if (a.type === 'petname') {
      const nm = String(a.name || '').replace(/[<>&"]/g, '').trim().slice(0, 14); if (!nm) return 'Type a name';
      const d = a.idx === 'active' ? p.pet : p.pets[+a.idx]; if (!d) return 'No dragon there';
      this.log(`✏️ ${p.name} renamed ${d.name} to ${nm}!`); d.name = nm; return null;
    }
    if (a.type === 'pettrick') {
      if (!p.pet) return 'Hatch a dragon first';
      const tr = ['fire', 'spin', 'love', 'fly'].includes(a.trick) ? a.trick : 'spin';
      this.fx({ kind: 'trick', id: p.id, trick: tr });
      this.log(`🐲 ${p.pet.name} ${{ fire: 'breathes a big fireball into the sky! 🔥', spin: 'does a loop-de-loop! 🌀', love: 'snuggles you! ❤️', fly: 'flies a lap around you! 🕊️' }[tr]}`);
      return null;
    }
  }
  hatch(p, type) {
    p.pets = p.pets || [];
    if (p.pet && p.pets.length >= 5) return 'Your dragon area is full (6 dragons max)!';
    const baby = { type, name: pick(PET_NAMES), tribe: pick(ARENA_TRIBES), lvl: 1 };
    if (p.pet) { p.pets.push(baby); this.log(`🥚✨ ${baby.name} the ${PETS[type].name} dragon hatched and joined your dragon area! Switch to it any time.`); this.fx({ kind: 'hatch', id: p.id, tribe: baby.tribe }); return null; }
    p.pet = baby;
    this.recalc(p); if (type === 'guard') p.hp = Math.min(p.maxHp, p.hp + 8);
    this.log(`🥚✨ The egg cracks… ${p.name} hatched ${p.pet.name}, a baby ${PETS[type].name} dragon! (${PETS[type].desc})`);
    this.fx({ kind: 'hatch', id: p.id, tribe: p.pet.tribe });
    return null;
  }
  spin(p, free) {
    if (!free) { if (p.gold < WHEEL_COST) return `A spin costs ${WHEEL_COST} gold`; p.gold -= WHEEL_COST; }
    const total = sumA(WHEEL.map(w => w.w)); let r = Math.random() * total, idx = 0;
    for (; idx < WHEEL.length; idx++) { r -= WHEEL[idx].w; if (r < 0) break; }
    idx = Math.min(idx, WHEEL.length - 1);
    const W = WHEEL[idx]; let got = W.label;
    if (W.gold) p.gold += W.gold;
    const items = W.items ? W.items.slice() : W.egg ? [pick(['egg_guard', 'egg_fury', 'egg_battle'])] : [];
    for (const id of items) if (!this.give(p, ITEMS[id].dur ? `${id}:${ITEMS[id].dur}` : id)) { p.gold += 20; got += ' (bag full: +20 gold instead)'; }
    if (W.egg) got = ITEMS[items[0]].name;
    this.log(`🎡 ${p.name} spins the Wheel of Fortune… ${W.gold || items.length ? '🎉 ' : '😅 '}${got}!`);
    this.fx({ kind: 'wheel', pid: p.id, idx, label: got });
    return null;
  }

  // ---------- damage / heal ----------
  hurt(t, amt, src, raw) {
    if (!t.alive) return 0;
    const isP = t.owner !== undefined;
    const ar = isP && !raw && amt > 0 ? gearOf(t, 'armor') : null; // special armor powers
    if (ar && ar.warp && src && Math.random() < ar.warp) { this.fx({ kind: 'text', id: t.id, text: '🌀 WARPED!', color: '#ce93d8' }); return 0; }
    if (isP && !raw && amt > 0) {
      amt = Math.max(1, amt - damageReduce(t));
      const o = gearOf(t, 'offhand');
      if (o && o.block && Math.random() < o.block) { amt = Math.ceil(amt / 2); this.fx({ kind: 'text', id: t.id, text: '🛡️ BLOCK!', color: '#9df' }); }
      for (const k of ['offhand', 'pants', 'boots']) if (Math.random() < 0.4) this.wear(t, k, 1);
      const a = t.equip && t.equip.armor;
      if (a && idur(a) > 0) {
        const d = Math.max(0, idur(a) - (amt >= 15 ? 2 : 1));
        t.equip.armor = `${iid(a)}:${d}`;
        if (d === 0) { this.log(`💔 ${t.name}'s ${ITEMS[iid(a)].name} BROKE! Repair it with a Repair Kit or the Blacksmith.`); this.fx({ kind: 'text', id: t.id, text: '💔 Armor broke!', color: '#f88' }); this.recalc(t); }
      }
    }
    if (!isP && (t.kind === 'dragon' || t.kind === 'bully' || t.kind === 'hunter') && amt > 0) amt = Math.max(1, Math.round(amt / this.dif().hp));
    if (t.shield > 0) { const a = Math.min(t.shield, amt); t.shield -= a; amt -= a; if (a) this.fx({ kind: 'text', id: t.id, text: `🛡️-${a}`, color: '#9ad' }); }
    t.hp -= amt;
    this.fx({ kind: 'dmg', id: t.id, amount: amt });
    if (ar && ar.thorns && src && src !== t && src.alive && src.kind !== 'student' && cheb(src, t) <= 1) { this.fx({ kind: 'text', id: src.id, text: `${ar.icon} OUCH!`, color: '#ffb347' }); this.hurt(src, ar.thorns, t, true); }
    if (!isP && t.kind === 'student' && src && src.kind === 'bully' && t.foe !== src.id && t.hp > 0) {
      const was = t.foe; t.foe = src.id;
      if (!t.teacher && !was) this.log(`💪 ${t.name} the ${t.title} stands up to ${src.name} the bully and fights back!`);
      if (!was) this.fx({ kind: 'text', id: t.id, text: '💪 Fight back!', color: '#7df' });
    }
    if (!isP && t.kind === 'student' && src && src.owner !== undefined && t.hp > 0) { // students only ever fight bullies
      t.scared = 2;
      this.log(`😣 ${t.name} the ${t.title}: "OW! Hey, I'm on YOUR side!"`);
      this.fx({ kind: 'text', id: t.id, text: '😣 OW!', color: '#f99' });
    }
    if (t.hp <= 0 && isP && CLASSES[t.cls] && CLASSES[t.cls].rebirth && !t.reborn) { // ☀️ the Phoenix rises again!
      t.reborn = true; t.hp = Math.ceil(t.maxHp / 2); this.log(`☀️🔥 ${t.name} bursts into flames… and RISES FROM THE ASHES with ${t.hp} HP!`);
      this.fx({ kind: 'boom', id: t.id }); this.fx({ kind: 'text', id: t.id, text: '☀️ REBIRTH!', color: '#ffb347' }); return amt;
    }
    if (t.hp <= 0) {
      t.hp = 0; t.alive = false;
      if (isP) { this.log(`💀 ${t.name} has fallen!`); if (this.s.test && this.s.test.pid === t.id) this.s.test = null; }
      else this.onKill(t, src);
    }
    return amt;
  }
  onKill(t, src) {
    const s = this.s;
    this.fx({ kind: 'die', id: t.id });
    if (t.kind === 'student') {
      if (src && src.kind === 'bully') { this.log(`😵 ${src.name} the bully knocked out ${t.name}! They're off to the nurse.`); return; }
      this.log(`😵 ${t.name} is knocked out and sent to the nurse. (Not very nice…)`); this.grantXp(15); return; }
    this.log(`☠️ ${t.kind === 'bully' ? t.name + ' the ' + t.title : t.name} is defeated!`);
    s.kills = (s.kills || 0) + 1;
    if (src && src.owner !== undefined) { tally(src, 'kills'); if (t.tribe) tally(src, 'k_' + t.tribe); }
    if (t.kind === 'dragon' && t.hostile) this.questTick('escort');
    if (t.kind === 'hunter') this.questTick('freedom');
    if (t.collar) { this.log(`⛓️💥 ${t.name}'s shock collar breaks! The dragon flies away, free at last.`); this.fx({ kind: 'text', id: t.id, text: '⛓️ FREE!', color: '#7dff9a' }); }
    for (const p of s.players) if (p.pet && p.alive && !p.away && p.pet.lvl < PET_MAX) { // 🐲 your dragon grows from fighting too!
      p.pet.xp = (p.pet.xp || 0) + 10 + Math.floor(t.maxHp / 8); const need = 60 * p.pet.lvl;
      if (p.pet.xp >= need) { p.pet.xp -= need; p.pet.lvl++; this.recalc(p); this.log(`🐲⬆️ ${p.pet.name} grew from the battle! Now level ${p.pet.lvl}${p.pet.lvl === RIDE_LVL ? ' — big enough to RIDE!' : ''}.`); this.fx({ kind: 'text', id: p.id, text: `🐲 ${p.pet.name} Lv ${p.pet.lvl}!`, color: '#ffd166' }); if (p.pet.lvl >= PET_MAX) this.evolve(p); }
    }
    this.tryOpenExit();
    if (t.kind === 'bully') {
      const king = t.ptype === 'bullyking' || t.ptype === 'mechabrutus', turns = king ? 5 : 2, hp = king ? 30 : 6;
      for (const q of this.alivePlayers()) { this.addStatus(q, 'inspired', turns); this.heal(q, hp); if (king) q.mp = q.maxMp; }
      this.log(king ? '🎉👑 The BULLY KING is defeated! The whole school CHEERS! Everyone is INSPIRED for 5 turns, heals 30 HP and gets full MP!'
        : `🎉 The hallway cheers! Everyone feels INSPIRED (+3 to hit & damage for ${turns} turns) and heals ${hp} HP.`);
      s.enemies.filter(e => e.alive && e.kind === 'student').forEach(e => this.fx({ kind: 'text', id: e.id, text: '🎉 Yay!', color: '#ffe066' }));
      if (king) {
        this.fx({ kind: 'banner', text: t.ptype === 'mechabrutus' ? '🎉 Mecha-Brutus is defeated!' : '🎉 The Bully King is defeated!', sub: 'The whole school cheers!' }); this.addTrophy(t.ptype === 'mechabrutus' ? 'mecha' : 'bullyking');
        if (s.doors.length && s.doors.every(d => d.passed)) { s.exitOpen = true; this.log('🛏️ The bed is free now — walk there to sleep!'); }
      }
    }
    const xp = Math.round((t.kind === 'bully' ? ((t.ptype === 'bullyking' || t.ptype === 'mechabrutus') ? 300 : 30 + t.lvl * 6) : 40 + Math.floor(t.maxHp / 3)) * 1.5 * (t.legendDragon ? 5 : 1));
    if (t.legendDragon) { this.log(`🐉👑✨ You defeated the LEGENDARY ${t.name.replace('👑 ', '')}!`); this.fx({ kind: 'banner', text: '🐉👑 LEGENDARY VICTORY!', sub: '5× XP and rare treasure!' }); this.fx({ kind: 'confetti', id: (this.alivePlayers()[0] || s.players[0]).id }); this.addTrophy('legend');
      const who = s.players.find(p => !p.companion && p.alive) || s.players[0]; for (const it of [pick(['egg_battle', 'egg_fury', 'egg_guard']), 'gem', 'gem', 'scale', pick(['w_dragon', 'w_scythe', 'a_phoenix', 'a_frost', 'elixir', 'elixir'])]) if (this.give(who, ITEMS[it].dur ? `${it}:${ITEMS[it].dur}` : it)) this.log(`🎁 ${who.name} gets ${ITEMS[it].icon} ${ITEMS[it].name}!`);
      s.players.forEach(p => p.gold += 250); }
    this.grantXp(xp);
    const gold = Math.round((t.chief ? GOLD_PER_QUEEN : t.kind === 'bully' ? rnd(5, 12) : rnd(GOLD_PER_KILL[0], GOLD_PER_KILL[1])) * this.dif().reward);
    s.players.forEach(p => p.gold = (p.gold || 0) + gold);
    this.log(`✨ Everyone gains ${xp} XP and 💰 ${gold} gold.`);
    const drops = Math.random() < (t.kind === 'bully' ? 0.4 : 1) ? [pick(LOOT_TABLE)] : [];
    if (Math.random() < 0.4) drops.push(pick(LOOT_TABLE));
    if (t.chief) drops.push(pick(['egg_guard', 'egg_fury', 'egg_battle']));
    if (t.kind === 'dragon' && Math.random() < 0.35) drops.push(pick(['ore', 'ore', 'gem'])); // crafting materials
    for (const it of drops) {
      const order = [src, ...s.players].filter(p => p && p.owner !== undefined && !p.companion);
      const who = order.find(p => canGive(p.inv, it));
      if (who) { this.give(who, ITEMS[it].dur ? `${it}:${ITEMS[it].dur}` : it); this.log(`🎁 ${who.name} found ${ITEMS[it].icon} ${ITEMS[it].name}!`); }
    }
  }
  heal(t, amt) {
    const before = t.hp; t.hp = Math.min(t.maxHp, t.hp + amt);
    this.fx({ kind: 'heal', id: t.id, amount: t.hp - before });
    return t.hp - before;
  }
  cleanse(t) { for (const k of Object.keys(t.status)) if (STATUS[k].bad) delete t.status[k]; }
  // 💪 BOSS FURY: every boss heals a little each turn, goes into RAGE at half HP and blasts nearby heroes every 3rd turn
  bossFury(e, ps) {
    const s = this.s; if (!e.chief || !e.alive || s.arena || s.pvp || s.diff === 'story' || !e.hostile && e.hostile !== undefined) return;
    e.furyT = (e.furyT || 0) + 1;
    if (e.hp < e.maxHp && !e.status.burn && !e.status.poison) { const h = Math.min(8, Math.max(2, Math.round(e.maxHp * 0.012))); this.heal(e, h); this.fx({ kind: 'text', id: e.id, text: `💚 +${h}`, color: '#7f7' }); }
    if (!e.rage && e.hp < e.maxHp * 0.5) { e.rage = true; e.pow += 2; e.ac += 1; this.cleanse(e);
      this.log(`💢 ${e.name} goes into a BOSS RAGE! Stronger hits, better armor, and it attacks TWICE every turn!`); this.fx({ kind: 'boom', id: e.id }); this.fx({ kind: 'banner', text: '💢 BOSS RAGE!', sub: `${e.name} is furious — two attacks a turn!` }); }
    if (e.furyT % 3 === 0) { const near = ps.filter(p => p.alive && cheb(e, p) <= 3);
      if (near.length) { this.log(`💥 ${e.name} unleashes a FURY SHOCKWAVE!`); this.fx({ kind: 'boom', id: e.id }); this.fx({ kind: 'text', id: e.id, text: '💥 FURY!', color: '#ff5a3c' });
        for (const p of near) this.hurt(p, Math.max(1, Math.round((e.pow + rnd(3, 8)) * this.dif().dmg)), e); } }
  }
  addStatus(t, k, turns) {
    if (k === 'random') k = pick(['burn', 'freeze', 'stun', 'blur', 'poison', 'slow']);
    if (t.owner !== undefined && ((k === 'blur' && toolBonus(t, 'noblur')) || (k === 'hexed' && toolBonus(t, 'nohex')))) { this.fx({ kind: 'text', id: t.id, text: `🧰 No ${STATUS[k].icon}!`, color: '#9df' }); return k; }
    const safe = t.owner !== undefined && gearOf(t, 'armor');
    if (safe && safe.immune && safe.immune.includes(k)) { this.fx({ kind: 'text', id: t.id, text: `${safe.icon} No ${STATUS[k].icon}!`, color: '#9df' }); return k; }
    if (t.chief && ['stun', 'freeze', 'root', 'sleep'].includes(k) && turns > 1) { turns = 1; this.fx({ kind: 'text', id: t.id, text: '🛡️ Boss armor!', color: '#ffd166' }); } // bosses shake off stuns fast
    t.status[k] = Math.max(t.status[k] || 0, turns);
    this.fx({ kind: 'text', id: t.id, text: STATUS[k].icon + ' ' + STATUS[k].name.split(' ')[0], color: '#ffd' });
    return k;
  }

  // ---------- path finding ----------
  reach(ent, maxCost, fly) {
    const s = this.s, best = new Map(), key = (x, y) => x + ',' + y;
    best.set(key(ent.x, ent.y), { c: 0, x: ent.x, y: ent.y, prev: null });
    const q = [{ x: ent.x, y: ent.y, c: 0 }];
    while (q.length) {
      q.sort((a, b) => a.c - b.c); const cur = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.x + dx, ny = cur.y + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const tt = s.tiles[ny][nx];
        if (!fly && blockedTile(tt)) continue;
        if (tt === 5 && ent.owner === undefined) continue; // only heroes enter classrooms
        if (this.occupant(nx, ny, ent.id)) continue;
        const c = cur.c + (!fly && tt === 2 ? 2 : 1);
        if (c > maxCost) continue;
        const k = key(nx, ny), old = best.get(k);
        if (!old || old.c > c) { best.set(k, { c, x: nx, y: ny, prev: key(cur.x, cur.y) }); q.push({ x: nx, y: ny, c }); }
      }
    }
    if (fly) for (const [k, v] of best) if (blockedTile(s.tiles[v.y][v.x])) best.delete(k);
    return best;
  }
  stepToward(e, target, steps, want, fly) {
    const s = this.s, r = this.reach(e, steps, fly);
    let best = null, bs = 1e9;
    for (const v of r.values()) {
      if (s.exit && v.x === s.exit.x && v.y === s.exit.y) continue;
      const d = cheb(v, target), sc = Math.max(0, d - want) * 10 + v.c * 0.1;
      if (sc < bs) { bs = sc; best = v; }
    }
    if (best) { e.x = best.x; e.y = best.y; }
  }

  // ---------- AI ----------
  ai(e) {
    const s = this.s, D = edef(e), ps = this.alivePlayers(); if (!ps.length) return;
    this.bossFury(e, ps); if (!e.alive || !this.alivePlayers().length) return;
    // a student you hit runs away from you (they never fight heroes)
    if (e.kind === 'student' && e.scared > 0) {
      e.scared--;
      const r = [...this.reach(e, D.move).values()], near = ps.reduce((a, b) => cheb(e, a) <= cheb(e, b) ? a : b);
      const far = r.reduce((a, c) => cheb(near, a) >= cheb(near, c) ? a : c, r[0]); if (far) { e.x = far.x; e.y = far.y; }
      return;
    }
    // the teacher on hallway duty goes after the nearest bully
    if (e.teacher && !e.hostile && !s.enemies.some(x => x.id === e.foe && x.alive)) {
      const bs = s.enemies.filter(x => x.alive && (x.kind === 'bully' || x.kind === 'dragon'));
      e.foe = bs.length ? bs.reduce((a, b) => cheb(e, a) <= cheb(e, b) ? a : b).id : null;
    }
    // students who were attacked by a bully fight that bully back
    if (e.kind === 'student' && !e.hostile && e.foe) {
      const b = s.enemies.find(x => x.id === e.foe && x.alive);
      if (!b) { e.foe = null; }
      else if (e.hp < e.maxHp * 0.3 && !e.teacher) {
        const r = [...this.reach(e, D.move).values()];
        const far = r.reduce((a, c) => cheb(b, a) >= cheb(b, c) ? a : c, r[0]);
        if (far) { e.x = far.x; e.y = far.y; }
        this.heal(e, 10); e.foe = null;
        this.log(`🏃 ${e.name} runs away from ${b.name} to patch up (+10 HP).`);
        return;
      } else {
        const wantA2 = Math.random() < 0.45, want = wantA2 ? D.a2.range : 1;
        if (!e.status.root) { let mv = D.move; if (e.status.slow) mv = Math.ceil(mv / 2); this.stepToward(e, b, mv, want); }
        const d = cheb(e, b);
        const which = wantA2 && d <= D.a2.range ? 'a2' : d <= 1 ? 'a1' : d <= D.a2.range ? 'a2' : null;
        if (which) this.enemyAttack(e, b, which);
        else this.log(e.teacher ? `🍎 ${e.name} marches toward ${b.name}: "You! Principal's office, NOW!"` : `💪 ${e.name} chases ${b.name} the bully down the hall!`);
        return;
      }
    }
    // students: friendly unless you attacked them
    if (e.kind === 'student' && !e.hostile) {
      if (Math.random() < 0.6 && !e.status.root) { const r = [...this.reach(e, 1).values()].filter(v => v.c === 1); if (r.length) { const v = pick(r); e.x = v.x; e.y = v.y; } }
      return;
    }
    if (e.kind === 'student' && e.hp < e.maxHp * 0.3 && !e.retreated) { // smart: retreat and patch up
      e.retreated = true;
      const r = [...this.reach(e, D.move).values()];
      const far = r.reduce((a, b) => Math.min(...ps.map(p => cheb(p, a))) >= Math.min(...ps.map(p => cheb(p, b))) ? a : b, r[0]);
      if (far) { e.x = far.x; e.y = far.y; }
      this.heal(e, 10);
      if (Math.random() < 0.5) { e.hostile = false; this.log(`🩹 ${e.name} runs off, uses a band-aid and decides you're not worth it.`); }
      else this.log(`🩹 ${e.name} smartly backs off and patches up (+10 HP).`);
      return;
    }
    if (D.shieldPower && !e.shield && Math.random() < 0.35) { e.shield = D.shieldPower; this.log(`🤖 ${e.name}'s Robo Buddy builds a shield (+${D.shieldPower})!`); this.fx({ kind: 'text', id: e.id, text: '🤖 Shield!', color: '#9df' }); return; }
    if (e.kind === 'dragon') {
      const T = D;
      if (e.chief && !e.summoned && e.hp < e.maxHp / 2) {
        e.summoned = true;
        const f = this.freeNear(e.x + 1, e.y);
        const g = this.spawnDragon(e.tribe, f, false, true); g.name = 'Royal Guard'; g.hp = g.maxHp = QUEEN.guardHp; g.pow = e.pow - 1;
        this.log(`👑 The ${e.name} roars: "GUARDS!" A Royal Guard ${T.name} flies in!`);
        this.fx({ kind: 'text', id: e.id, text: '👑 GUARDS!', color: '#ffd700' });
        return;
      }
      if (e.tribe === 'sky' && isDesert(s) && s.traps.length < 8 && Math.random() < 0.35) {
        let placed = 0;
        for (let tries = 0; tries < 30 && placed < 2; tries++) {
          const p = pick(ps), x = p.x + rnd(-2, 2), y = p.y + rnd(-2, 2);
          if (x < 0 || y < 0 || x >= COLS || y >= ROWS || s.tiles[y][x] !== 0 || this.occupant(x, y) || s.traps.some(t => t.x === x && t.y === y)) continue;
          if (s.exit && s.exit.x === x && s.exit.y === y) continue;
          s.traps.push({ x, y, ttl: 8 }); placed++;
        }
        this.log(`🪤 ${e.name} hides fire traps in the sand!`);
        this.fx({ kind: 'trap', id: e.id });
        return;
      }
      if (e.tribe === 'rain' && !e.status.camo && Math.random() < 0.22) { e.status.camo = 2; this.log(`🦎 ${e.name} changes color and vanishes (camouflage)!`); this.fx({ kind: 'text', id: e.id, text: '👻 Camouflage', color: '#afa' }); return; }
      if (e.tribe === 'mud' && !e.bathed && e.hp < e.maxHp * 0.4) { e.bathed = true; this.heal(e, 15); this.log(`🟤 ${e.name} rolls in the mud and heals!`); return; }
      if (e.tribe === 'night' && !e.status.camo && Math.random() < 0.25) { e.status.camo = 1; this.log(`🌙 ${e.name} reads your minds and will dodge attacks!`); this.fx({ kind: 'text', id: e.id, text: '🧠 Mind Read', color: '#c9f' }); }
    }
    let target;
    // bullies pick on EVERYONE: heroes and students alike
    const pool = e.kind === 'bully' ? ps.concat(s.enemies.filter(x => x.alive && x.kind === 'student')) : ps;
    if (e.grudge) target = pool.find(p => p.id === e.grudge);
    if (!target && e.kind === 'bully') target = pool.reduce((a, b) => cheb(e, a) <= cheb(e, b) ? a : b);
    if (!target) {
      if (e.tribe === 'night') target = ps.reduce((a, b) => a.hp <= b.hp ? a : b);
      else if (e.tribe === 'sky') target = pick(ps);
      else target = ps.reduce((a, b) => cheb(e, a) <= cheb(e, b) ? a : b);
    }
    // Rumor Ghost teleports next to you
    if (D.blink && cheb(e, target) > 2 && Math.random() < 0.5) {
      const f = this.freeNear(target.x + (e.x > target.x ? 1 : -1), target.y);
      if (cheb(f, target) <= 2) { e.x = f.x; e.y = f.y; this.log(`👻 ${e.name} teleports right next to ${target.name}!`); this.fx({ kind: 'text', id: e.id, text: '👻 Poof!', color: '#ccc' }); }
    }
    if (D.moves && e.tribe === 'crystalvex' && !e.illusion) { // 💠 CRYSTAL VEX: three phases
      if (!e.p2 && e.hp < e.maxHp * 0.7) { e.p2 = true; for (let i = 0; i < 2; i++) { const w = pick(CRYSTAL_WORLDS), c = this.spawnDragon(w.key, this.freeNear(e.x + (i ? 2 : -2), e.y + (i ? 1 : -1)), false, true); c.name = 'Shard Echo ' + TRIBES[w.key].name; c.illusion = true; c.hp = c.maxHp = 110; c.pow = 8; }
        this.log('💠 CRYSTAL VEX: "The worlds belong to ME!" Two dragons from the shard worlds appear!'); this.fx({ kind: 'banner', text: '💠 SHARD ECHOES', sub: 'Dragons from the 20 worlds!' }); }
      if (!e.p3 && e.hp < e.maxHp * 0.45) { e.p3 = true; e.shield = 100; this.cleanse(e); this.log('💎 CRYSTAL VEX grows a CRYSTAL ARMOR (+100 shield)!'); this.fx({ kind: 'text', id: e.id, text: '💎 +100', color: '#7df9ff' }); }
      if (!e.p4 && e.hp < e.maxHp * 0.2) { e.p4 = true; e.enraged = true; e.pow += 3; this.heal(e, 150); this.log('💥💠 The crystal CRACKS — CRYSTAL VEX goes wild! He heals 150 HP and attacks THREE times a turn!'); this.fx({ kind: 'boom', id: e.id }); this.fx({ kind: 'banner', text: '💥 CRACKED CRYSTAL!', sub: 'Three attacks a turn — finish him!' }); }
    }
    if (D.moves && e.tribe === 'origin' && !e.illusion) { // ☀️ ORIGIN: four phases
      if (!e.p2 && e.hp < e.maxHp * 0.75) { e.p2 = true; for (let i = 0; i < 2; i++) { const c = this.spawnDragon(pick(['sky', 'ice', 'sea', 'night']), this.freeNear(e.x + (i ? 2 : -2), e.y + (i ? 1 : -1)), false, true); c.name = 'Child of Origin'; c.illusion = true; c.hp = c.maxHp = 120; c.pow = 9; }
        this.log('☀️ ORIGIN: "MY CHILDREN, COME!" Two dragons he created appear!'); this.fx({ kind: 'banner', text: '☀️ CHILDREN OF ORIGIN', sub: 'He calls the dragons he made!' }); }
      if (!e.p3 && e.hp < e.maxHp * 0.5) { e.p3 = true; e.shield = 120; this.cleanse(e); this.log('🛡️ ORIGIN wraps himself in a SHIELD OF STARS (+120 shield)!'); this.fx({ kind: 'text', id: e.id, text: '🛡️ +120', color: '#fff3a0' }); }
      if (!e.p4 && e.hp < e.maxHp * 0.25) { e.p4 = true; e.enraged = true; e.pow += 3; this.heal(e, 200); this.log('🌞💢 ORIGIN BLAZES LIKE THE SUN! He heals 200 HP and attacks THREE times a turn!'); this.fx({ kind: 'boom', id: e.id }); this.fx({ kind: 'banner', text: '🌞 FINAL FORM!', sub: 'Three attacks a turn — hold on!' }); }
      if (Math.random() < 0.15) { const ps2 = this.alivePlayers(); this.log('⚖️ ORIGIN casts DIVINE JUDGMENT on everyone!'); ps2.forEach(p => this.hurt(p, 6 + rnd(0, 6), e)); this.fx({ kind: 'god', id: e.id }); }
    }
    if (D.moves && e.tribe === 'magmaw' && !e.illusion) { // WARDEN MAGMAW
      if (!e.p2 && e.hp < e.maxHp * 0.5) {
        e.p2 = true; let made = 0;
        for (let tries = 0; tries < 80 && made < 8; tries++) { const x = rnd(1, COLS - 2), y = rnd(0, ROWS - 1); if (s.tiles[y][x] !== 0 || (s.exit && s.exit.x === x && s.exit.y === y)) continue; s.tiles[y][x] = 7; s.deco[y][x] = null; made++; }
        for (let i = 0; i < 2; i++) { const c = this.spawnDragon('sky', this.freeNear(e.x + (i ? 2 : -2), e.y), false, true); c.name = 'Prison Guard'; c.illusion = true; c.hp = c.maxHp = 60; c.pow = 6; }
        this.log('🌋💥 The volcano ERUPTS! Lava pools burst out of the floor and two Prison Guards fly in!'); this.fx({ kind: 'boom', id: e.id }); this.fx({ kind: 'banner', text: '🌋 ERUPTION!', sub: 'Lava everywhere — watch your step!' });
      }
      if (!e.p3 && e.hp < e.maxHp * 0.25) { e.p3 = true; e.enraged = true; e.pow += 2; this.heal(e, 60); this.cleanse(e); this.log('🔥 MAGMAW boils over with rage! He heals 60 HP and attacks THREE times a turn!'); this.fx({ kind: 'banner', text: '🔥 MAGMAW IS ENRAGED!', sub: 'Three attacks a turn!' }); }
    }
    if (D.moves && e.tribe === 'leviathan' && !e.illusion) { // THE LEVIATHAN
      if (!e.p2 && e.hp < e.maxHp * 0.6) {
        e.p2 = true;
        for (let i = 0; i < 2; i++) { const c = this.spawnDragon('sea', this.freeNear(e.x + (i ? 2 : -2), e.y + (i ? 1 : -1)), false, true); c.name = 'Sea Serpent'; c.illusion = true; c.hp = c.maxHp = 60; c.pow = 6; }
        this.log('🐍🐍 The Leviathan calls its babies — two Sea Serpents slither out of the trench!'); this.fx({ kind: 'text', id: e.id, text: '🐍 SERPENTS!', color: '#5ff2d0' });
      }
      if (!e.p3 && e.hp < e.maxHp * 0.3) { e.p3 = true; e.enraged = true; e.pow += 2; this.heal(e, 70); this.cleanse(e); this.log('⚡🐍 The Leviathan CRACKLES with lightning! It heals 70 HP and attacks THREE times a turn!'); this.fx({ kind: 'boom', id: e.id }); this.fx({ kind: 'banner', text: '⚡ STORM OF THE DEEP!', sub: 'Three attacks a turn!' }); }
    }
    if (e.ptype === 'grimsby') {
      if (!e.p2 && e.hp < e.maxHp * 0.6) { e.p2 = true; for (let i = 0; i < 2; i++) { const d = this.spawnDragon(pick(['sky', 'sea', 'ice']), this.freeNear(e.x + (i ? 2 : -2), e.y), false, true); d.name = 'Test Dragon ' + TRIBES[d.tribe].name; d.collar = true; d.illusion = true; }
        this.log('🎩 GRIMSBY presses a button: "Release the TEST DRAGONS!" Two dragons in shock collars fly in!'); this.fx({ kind: 'banner', text: '⛓️ TEST DRAGONS!', sub: 'They don\'t want to fight — but the collars make them!' }); }
      if (!e.p3 && e.hp < e.maxHp * 0.3) { e.p3 = true; e.enraged = true; e.pow += 2; this.heal(e, 60); this.log('🎩💢 GRIMSBY drinks a strange potion: "I will NOT lose to a child!" He heals 60 and attacks 3 times a turn!'); this.fx({ kind: 'banner', text: '🧪 GRIMSBY GOES WILD!', sub: 'Three attacks a turn!' }); }
    }
    if (e.ptype === 'mechabrutus' && !e.p3 && e.hp < e.maxHp * 0.3) { e.p3 = true; e.enraged = true; e.pow += 2; this.heal(e, 50); this.log('🤖🔥 MECHA-BRUTUS: "OVERDRIVE MODE!" His robot heals 50 HP and attacks THREE times a turn!'); this.fx({ kind: 'banner', text: '🤖 OVERDRIVE!', sub: 'Three attacks a turn!' }); }
    if (D.moves && e.tribe === 'darkstalker' && !e.illusion) { // DARKSTALKER: animus magic phases
      if (!e.p2 && e.hp < e.maxHp * 0.6) {
        e.p2 = true;
        for (let i = 0; i < 2; i++) { const c = this.spawnDragon('night', this.freeNear(e.x + (i ? 2 : -2), e.y + (i ? 1 : -1)), false, true); c.name = 'Animus Shadow'; c.illusion = true; c.hp = c.maxHp = 55; c.pow = 6; }
        this.log('✨🌑 DARKSTALKER uses ANIMUS MAGIC — two Animus Shadows rise from the ground!'); this.fx({ kind: 'text', id: e.id, text: '✨ ANIMUS MAGIC!', color: '#c9a0ff' });
      }
      if (!e.p3 && e.hp < e.maxHp * 0.3) {
        e.p3 = true; e.enraged = true; e.pow += 2; this.heal(e, 80); this.cleanse(e);
        this.log('🌕🌕🌕 DARKSTALKER drinks the power of the three moons! He heals 80 HP and now attacks THREE times a turn!');
        this.fx({ kind: 'boom', id: e.id }); this.fx({ kind: 'banner', text: '🌕 THREE MOONS POWER!', sub: 'Darkstalker attacks three times a turn!' });
      }
      if (Math.random() < 0.15) { this.log(`🔮 Darkstalker reads your mind: "I knew you would do that."`); this.fx({ kind: 'text', id: e.id, text: '🔮 I see your future…', color: '#c9a0ff' }); }
    }
    if (D.moves && e.tribe === 'pearl' && !e.illusion) { // PEARL: three phases
      if (!e.p2 && e.hp < e.maxHp * 0.66) {
        e.p2 = true;
        for (let i = 0; i < 2; i++) { const c = this.spawnDragon('pearl', this.freeNear(e.x + (i ? 2 : -2), e.y + (i ? 1 : -1)), false, true);
          c.name = 'Pearl Illusion'; c.illusion = true; c.hp = c.maxHp = 45; c.pow = 5; c.ac = 13; }
        this.log('🪞 PEARL splits into MIRROR IMAGES! Two Pearl Illusions shimmer into the arena!'); this.fx({ kind: 'text', id: e.id, text: '🪞 MIRROR IMAGES!', color: '#ffd6ea' });
      }
      if (!e.p3 && e.hp < e.maxHp * 0.33) {
        e.p3 = true; e.enraged = true; e.pow += 2; this.heal(e, 60); this.cleanse(e);
        this.log('💢🐚 PEARL IS ENRAGED! She heals 60 HP, shakes off every effect, and now attacks THREE times a turn!');
        this.fx({ kind: 'boom', id: e.id }); this.fx({ kind: 'banner', text: '💢 PEARL IS ENRAGED!', sub: 'She attacks three times a turn!' });
      }
      if (!e.shield && Math.random() < 0.18) { e.shield = 30; this.log('🪩 Pearl raises a MIRROR SHIELD (+30)!'); this.fx({ kind: 'text', id: e.id, text: '🪩 +30 shield', color: '#bfe' }); }
    }
    if (D.moves) { // the Bully King / Pearl
      if (!e.summoned && e.hp < e.maxHp / 2 && (e.ptype === 'bullyking' || e.ptype === 'mechabrutus')) {
        e.summoned = true;
        for (let i = 0; i < 2; i++) this.spawnPerson(pick(BULLY_TYPES), this.freeNear(e.x + (i ? 1 : -1), e.y), true);
        this.log(`👑 ${e.name}: "GET 'EM, BOYS!" Two bullies run in to help him!`); this.fx({ kind: 'text', id: e.id, text: '👑 BACKUP!', color: '#f66' });
      }
      if (!e.status.root) { let mv = D.move; if (e.status.slow) mv = Math.ceil(mv / 2); this.stepToward(e, target, mv, Math.random() < 0.5 ? 1 : 3); }
      const used = [];
      for (let n = 0; n < (e.illusion ? 1 : e.enraged ? 3 : 2); n++) {
        if (!target.alive) { const alive = pool.filter(q => q.alive); if (!alive.length) break; target = alive.reduce((a, b) => cheb(e, a) <= cheb(e, b) ? a : b); }
        const d = cheb(e, target), ok = D.moves.filter(k => D[k].range >= d && !used.includes(k));
        if (!ok.length) break;
        const k = pick(ok); used.push(k); this.enemyAttack(e, target, k);
      }
      if (!used.length) this.log(`👑 ${e.name} cracks his knuckles and stomps closer…`);
      return;
    }
    const wantA2 = Math.random() < 0.45, want = wantA2 ? D.a2.range : 1;
    if (!e.status.root) { let mv = D.move; if (e.status.slow) mv = Math.ceil(mv / 2); this.stepToward(e, target, mv, want, !!D.fly); }
    let d = cheb(e, target), which = null;
    if (wantA2 && d <= D.a2.range) which = 'a2';
    else if (d <= 1) which = 'a1';
    else if (d <= D.a2.range) which = 'a2';
    else { const o = pool.find(p => cheb(e, p) <= D.a2.range); if (o) { target = o; which = 'a2'; } }
    if (!which) { this.log(e.kind === 'dragon' ? `🐉 ${e.name} roars and circles closer...` : e.kind === 'hunter' ? `🪤 ${e.name} the ${e.title} sneaks closer with a net…` : `😈 ${e.name} chases ${target.owner !== undefined ? 'you' : target.name} down the hall...`); return; }
    this.enemyAttack(e, target, which);
    if (e.chief && e.alive && target.alive && (e.rage || Math.random() < 0.4 + Math.min(0.3, this.partyLvl() * 0.025))) { const d2 = cheb(e, target), w2 = d2 <= 1 ? 'a1' : d2 <= D.a2.range ? 'a2' : null; if (w2) { this.log(`💢 ${e.name} attacks AGAIN!`); this.enemyAttack(e, target, w2); } } // bosses are super strong
  }
  enemyAttack(e, t, which) {
    const D = edef(e), A = D[which], dz = atkDice(e, which);
    const tP = t.owner !== undefined;
    const d20 = rnd(1, 20), bonus = 5 + e.pow - (e.status.blur ? 5 : 0), ac = tP ? acOf(t) : t.ac;
    const dhit = tP && e.kind !== 'student' ? this.dif().hit : 0;
    let hit = d20 === 20 || (d20 !== 1 && d20 + bonus + dhit >= ac), dodged = false;
    if (hit && t.status.camo && Math.random() < 0.5) { hit = false; dodged = true; }
    let speedDodge = false;
    if (hit && tP && !this.inCounter && d20 !== 20 && Math.random() < heroDodge(t)) { hit = false; dodged = true; speedDodge = true; this.fx({ kind: 'text', id: t.id, text: '💨 DODGE!', color: '#9df' }); }
    const dice = roll(dz[0], dz[1]);
    let dmg = Math.max(0, sumA(dice) + dz[2]);
    if (d20 === 20) dmg += 5;
    if (tP && (e.kind === 'dragon' || e.kind === 'hunter') && e.lvl) dmg += Math.floor(e.lvl / 2); // higher-level dragons hit harder
    if (tP && e.kind !== 'student') dmg = Math.round(dmg * this.dif().dmg);
    if (tP && e.ptype !== 'mechabrutus' && (e.kind === 'bully' || (MAPS[this.s.map] && MAPS[this.s.map].type === 'school'))) dmg = Math.ceil(dmg * 0.6); // school is easy
    if ((e.elite || e.legendDragon) && tP) dmg = Math.round(e.eliteDmg * (0.85 + Math.random() * 0.3) * this.dif().dmg) + (d20 === 20 ? 5 : 0); // ⭐ elites hit for 2/3 of your damage
    if (e.kind === 'dragon') this.fx({ kind: A.range > 1 ? 'breath' : 'slash', from: e.id, to: t.id, style: D.fx, aoe: A.aoe || 0 });
    else this.fx({ kind: A.range > 1 ? 'bolt' : 'slash', from: e.id, to: t.id, color: D.shirt, aoe: A.aoe || 0 });
    const rolls = [{ s: 20, v: d20 }, ...dice.map(v => ({ s: dz[1], v }))];
    const aoe = e.chief && which === 'a2' ? Math.max(1, A.aoe || 0) : (A.aoe || 0);
    const pool = e.kind === 'bully' ? this.alivePlayers().concat(this.s.enemies.filter(x => x.alive && x.kind === 'student'))
      : tP ? this.alivePlayers() : this.s.enemies.filter(x => x.alive && x.kind === 'bully');
    const victims = aoe ? pool.filter(p => cheb(p, t) <= aoe) : [t];
    let res;
    if (!hit) res = speedDodge ? `${t.name} is too FAST and dodges! 💨` : dodged ? `${t.name} dodged!` : `Miss! (${d20}+${bonus} vs AC ${ac})`;
    else {
      const parts = [];
      for (const v of victims) {
        const dealt = this.hurt(v, dmg, e);
        let txt = `${v.name} -${dealt}`;
        if (A.status && v.alive && Math.random() < (A.chance || 1)) {
          const turns = A.turns ? rnd(A.turns[0], A.turns[1]) : Math.max(1, rnd(2, 5) - Math.floor(((v.stats && v.stats.res) || 0) / 8));
          const k = this.addStatus(v, A.status, turns); txt += ` ${STATUS[k].icon}${turns}`;
        }
        parts.push(txt);
      }
      if ((A.steal || (D.steal && which === 'a2' && !D.moves)) && t.alive && tP) {
        const items = t.inv.map((x, i) => x ? i : -1).filter(i => i >= 0);
        if (t.gold >= 10 && (Math.random() < 0.6 || !items.length)) { const g = Math.min(t.gold, rnd(10, 25)); t.gold -= g; parts.push(`stole 💰${g}!`); }
        else if (items.length) { const i = pick(items); parts.push(`stole ${ITEMS[iid(t.inv[i])].icon}!`); invTake(t.inv, i); }
      }
      res = parts.join(', ');
    }
    const who = e.kind === 'dragon' ? `🐉 ${e.name}` : e.kind === 'bully' ? `😈 ${e.name}` : e.kind === 'hunter' ? `🪤 ${e.name}` : e.teacher ? `🍎 ${e.name}` : `🧑‍🎓 ${e.name}`;
    this.log(`${who} ${this.inCounter ? 'fights back with' : 'uses'} ${A.name}${d20 === 20 ? ' (CRITICAL!)' : ''}: ${res}`);
    this.fx({ kind: 'dice', who: e.name, label: (this.inCounter ? '⚡ ' : '') + A.name, rolls, result: res, enemy: true });
    if (speedDodge && t.alive && e.alive && Math.random() < HERO_COUNTER) this.heroCounter(t, e);
  }
  heroCounter(p, e) { // the hero dodged — and strikes back!
    const A = CLASSES[p.cls].atk; if (cheb(p, e) > A.range) { this.log(`💨 ${p.name} dodged, but ${e.name} is too far away to hit back.`); return; }
    const dice = roll(A.dice[0], A.dice[1]), dmg = sumA(dice) + Math.floor(dmgBonus(p, A.stat) / 2);
    this.fx({ kind: A.range <= 2 ? 'pslash' : 'bolt', from: p.id, to: e.id, color: CLASSES[p.cls].color, cls: p.cls, move: 'atk' });
    this.fx({ kind: 'text', id: p.id, text: '⚡ COUNTER!', color: '#ffd700' });
    const dealt = this.hurt(e, dmg, p);
    this.log(`⚡ ${p.name} dodges and FIGHTS BACK with ${A.name}: ${e.name} -${dealt}!`);
    this.fx({ kind: 'dice', who: p.name, label: '⚡ Counter: ' + A.name, rolls: dice.map(v => ({ s: A.dice[1], v })), result: `${e.name} -${dealt}` });
  }
  doCraft(p, R) {
    if (!R) return 'Unknown recipe';
    const have = invCounts(p.inv);
    const miss = Object.entries(R.need).filter(([k, n]) => (have[k] || 0) < n);
    if (miss.length) return 'You still need: ' + miss.map(([k, n]) => `${n - (have[k] || 0)}× ${ITEMS[k].icon} ${ITEMS[k].name}`).join(', ');
    for (const [k, n] of Object.entries(R.need)) invRemove(p.inv, k, n);
    const O = ITEMS[R.out]; this.give(p, O.dur ? `${R.out}:${O.dur}` : R.out); tally(p, 'crafts');
    this.log(`🛠️ ${p.name} crafted ${O.icon} ${O.name}!`); this.fx({ kind: 'buff', id: p.id, color: '#ffd166' }); this.fx({ kind: 'text', id: p.id, text: `🛠️ ${O.icon} ${O.name}!`, color: '#ffd166' });
    return null;
  }
  petAttack(p) {
    if (!p.pet || (p.pet.type !== 'battle' && !isRiding(p) && !p.pet.evo) || !p.alive) return;
    const pool = this.s.pvp ? this.alivePlayers().filter(q => q !== p && !(p.team && q.team === p.team)) : this.hostiles();
    const foes = pool.filter(e => cheb(e, p) <= (isRiding(p) ? 4 : 3));
    if (!foes.length) return;
    const t = foes.reduce((a, b) => a.hp <= b.hp ? a : b), dmg = Math.round((rnd(1, 6) + 2 * petLvl(p)) * (isRiding(p) ? 1.5 : 1));
    if (isRiding(p)) { this.fx({ kind: 'breath', from: p.id, to: t.id, style: TRIBES[p.pet.tribe].fx }); this.log(`🐉🔥 ${p.name} rides ${p.pet.name}, who breathes on ${t.name} for ${this.hurt(t, dmg, p)}!`); return; }
    if (p.pet.evo) { // ELDER dragon: breath hits everyone around the target
      this.fx({ kind: 'breath', from: p.id, to: t.id, style: TRIBES[p.pet.tribe].fx, aoe: 1 });
      const hit = pool.filter(e => e.alive && cheb(e, t) <= 1).map(e => `${e.name} -${this.hurt(e, dmg, p)}`);
      this.log(`✨🐉 Elder dragon ${p.pet.name} breathes a huge blast: ${hit.join(', ')}!`); return;
    }
    this.fx({ kind: 'bolt', from: p.id, to: t.id, color: TRIBES[p.pet.tribe].wing });
    this.log(`🐲 ${p.pet.name} attacks ${t.name} for ${this.hurt(t, dmg, p)}!`);
  }

  // ---------- player actions ----------
  apply(sender, a) {
    const s = this.s; if (!s || !a) return 'No game';
    const isHost = sender === this.hostOwner;
    switch (a.type) {
      case 'start': if (isHost && s.phase === 'lobby') this.start(); return;
      case 'next': if (isHost && s.phase === 'clear') { if (s.players.some(p => p.points > 0)) { s.phase = 'levelup'; this.changed(); } else this.advance(); } return;
      case 'force': if (isHost && s.phase === 'levelup') this.advance(); return;
      case 'choose': if (isHost && s.phase === 'choice' && s.choice) return this.applyChoice(s.choice, a.k); return;
      case 'tovillage': if (isHost && s.phase === 'clear' && this.canVisitVillage()) {
        s.back = { map: s.map, stage: s.stage, day: s.day, next: true }; s.map = MAPS.findIndex(m => m.type === 'village'); s.stage = 0;
        this.log('🏘️ The party takes a trip back to the Peaceful Village!'); this.fx({ kind: 'warp' }); this.buildStage();
      } return;
      case 'retry': if (isHost && s.phase === 'over') { if (s.rush) s.rush.retries++; const away = new Set(s.players.filter(p => p.away).map(p => p.id)); s.players = JSON.parse(s.snapshot); s.players.forEach(p => { if (away.has(p.id)) p.away = true; }); this.log('🔁 Trying again!'); this.buildStage(); } return;
      case 'again': if (isHost && (s.phase === 'victory' || s.phase === 'over')) {
        if (a.harder && !s.rush && !s.arena && !s.pvp) { const order = Object.keys(DIFFICULTY), i = order.indexOf(s.diff || 'normal'); s.diff = order[Math.min(order.length - 1, Math.max(i + 1, order.indexOf('normal')))]; s.ngp = (s.ngp || 0) + 1;
          this.log(`🔥 NEW GAME+ ${s.ngp}! You keep your levels, gear and dragons — but everything is ${DIFFICULTY[s.diff].name.toUpperCase()} and ${s.ngp * 25}% stronger!`); }
        if (s.rush) { s.rush = { i: 0, t0: Date.now(), rounds: 0, retries: 0 }; s.players.forEach(p => { p.alive = true; p.hp = p.maxHp; p.mp = p.maxMp; }); return this.rushStage(); }
        if (!s.arena) { this.returnGear(); s.choices = {}; s.ending = null; s.seen = {}; s.emberGone = false; this.restoreGear(); s.map = s.story2 ? S2_START : 0; s.stage = 0; s.shards = 0; s.queens = []; s.day = null; s.tools = []; s.players.forEach(p => this.recalc(p)); } s.players.forEach(p => { p.alive = true; p.hp = p.maxHp; p.mp = p.maxMp; }); this.buildStage(); } return;
      case 'alloc': {
        if (s.phase !== 'levelup') return;
        const p = this.mine(sender, a.pid); if (!p || p.points <= 0) return;
        let spent = 0; const ns = {};
        for (const k in STAT_NAMES) { ns[k] = Math.floor(+a.stats[k]); if (!(ns[k] >= p.stats[k])) return 'Bad stats'; spent += ns[k] - p.stats[k]; }
        if (spent > p.points) return 'Too many points';
        p.stats = ns; p.points -= spent; this.recalc(p); p.hp = p.maxHp; p.mp = p.maxMp;
        this.log(`📈 ${p.name} trained their stats.`);
        if (s.players.every(q => q.points <= 0 || q.away)) this.advance(); else this.changed();
        return;
      }
      case 'respawn': if (isHost && s.phase === 'over' && this.canRespawn()) {
        s.back = { map: s.map, stage: s.stage, day: s.day };
        s.map = MAPS.findIndex(m => m.type === 'village'); s.stage = 0;
        this.log('💎 The Village Crystal glows… you wake up safe in the village, fully healed!');
        this.fx({ kind: 'warp' }); this.buildStage();
      } return;
      case 'keepgoing': if (isHost && s.phase === 'theend') {
        s.map = MAPS.findIndex(m => m.key === 'tower'); s.stage = 0;
        this.fx({ kind: 'cutscene', id: 'fightcredits' });
        this.fx({ kind: 'cutscene', id: 'summoned' });
        this.fx({ kind: 'cutscene', id: 'towerclimb' });
        this.log('🙏 Far away, the last humans pray to the gods for help… and SUMMON you!');
        this.buildStage();
      } return;
      case 'endgame': if (isHost && s.phase === 'theend') { this.fx({ kind: 'cutscene', id: 'credits' }); this.win('🏆 You beat the whole game! Roll the credits!'); } return;
      case 'petfree': { // 🕊️ let a dragon go back to the wild
        const p = this.mine(sender, a.pid); if (!p) return;
        if (s.phase === 'battle' && this.current() !== p) return 'Do that on your own turn';
        const d = a.idx === 'active' ? p.pet : (p.pets || [])[+a.idx]; if (!d) return 'No dragon there';
        if (a.idx === 'active') { p.pet = (p.pets || []).shift() || null; p.riding = false; } else p.pets.splice(+a.idx, 1);
        this.recalc(p); this.give(p, 'scale');
        this.log(`🕊️ ${p.name} sets ${d.name} free. ${d.name} nuzzles them one last time… then flies off into the sky, happy and free. (It left a 🐲 Dragon Scale as a goodbye gift.)`);
        this.fx({ kind: 'text', id: p.id, text: `🕊️ Bye, ${d.name}!`, color: '#ffd6ea' }); this.fx({ kind: 'trick', id: p.id, trick: 'fly' });
        this.changed(); return;
      }
      case 'petswitch': case 'petname': case 'pettrick': {
        const p = this.mine(sender, a.pid); if (!p) return;
        const err = this.doPet(p, a); if (!err) this.changed(); return err;
      }
      case 'ride': {
        const p = this.mine(sender, a.pid); if (!p) return;
        if (!p.pet) return 'You need a pet dragon to ride! Hatch an egg first.';
        if (!p.riding && petLvl(p) < RIDE_LVL) return `${p.pet.name} must be level ${RIDE_LVL} before you can ride it — feed it 🍖 Dragon Treats!`;
        if (s.phase === 'battle' && this.current() !== p) return 'Climb on or off on your own turn';
        p.riding = !p.riding;
        this.log(p.riding ? `🐉 ${p.name} jumps on ${p.pet.name}'s back! (+2 walk, +2 armor, and ${p.pet.name} breathes fire every turn)` : `🚶 ${p.name} climbs down from ${p.pet.name}.`);
        this.fx({ kind: 'trick', id: p.id, trick: 'spin' }); this.fx({ kind: 'text', id: p.id, text: p.riding ? '🐉 RIDING!' : '🚶 On foot', color: '#ffd166' });
        this.changed(); return;
      }
      case 'craft': {
        const p = this.mine(sender, a.pid); if (!p) return;
        if (s.phase === 'battle') return 'You can only craft when you are not fighting (win the fight first, or go to the village).';
        const err = this.doCraft(p, CRAFTS[a.idx]); if (!err) this.changed(); return err;
      }
      case 'emote': {
        const p = this.mine(sender, a.pid); if (!p || !EMOTES.includes(a.e)) return;
        const now = Date.now(); if (p.lastEmote && now - p.lastEmote < 1200) return; p.lastEmote = now;
        this.fx({ kind: 'say', id: p.id, text: a.e }); this.changed(); return;
      }
      case 'daily': {
        const p = this.mine(sender, a.pid); if (!p) return;
        const gold = Math.max(0, Math.min(400, Math.floor(+a.gold || 0))), xp = Math.max(0, Math.min(600, Math.floor(+a.xp || 0)));
        p.gold += gold; p.xp += xp; while (p.xp >= xpNeed(p.lvl)) { p.xp -= xpNeed(p.lvl); this.levelUp(p); }
        this.log(`🎯 ${p.name} finished a daily quest: +💰 ${gold} gold and +${xp} XP!`); this.fx({ kind: 'confetti', id: p.id }); this.changed(); return;
      }
      case 'merchant': {
        const p = this.mine(sender, a.pid); if (!p || s.phase === 'lobby') return;
        if (!(s.npcs || []).some(n => n.merchant)) return 'The trader isn\'t here';
        let err;
        if (a.op === 'sell') err = this.doSell(p, a.slot);
        else if (a.op === 'buy') err = MERCHANT.goods.includes(a.item) ? this.doBuy(p, a.item) : 'Trader Tibbs doesn\'t sell that';
        else err = 'Unknown';
        if (!err) this.changed(); return err;
      }
      case 'trade': {
        const p = this.mine(sender, a.pid); if (!p || s.phase === 'lobby') return;
        const err = this.doTrade(p, a); if (!err) this.changed(); else this.changed(); return err;
      }
      case 'drop': {
        const p = this.mine(sender, a.pid); if (!p || !p.inv[a.slot]) return;
        this.log(`🗑️ ${p.name} dropped ${ITEMS[iid(p.inv[a.slot])].name}.`); invTake(p.inv, a.slot); this.changed(); return;
      }
      case 'equip': case 'unequip': {
        const p = this.mine(sender, a.pid); if (!p) return;
        if (s.phase === 'battle' && this.current() !== p) return 'Change gear on your own turn';
        const err = a.type === 'equip' ? this.doEquip(p, a.slot) : this.doUnequip(p, a.which);
        if (!err) this.changed(); return err;
      }
    }
    // ---- village (free walking) ----
    if (s.phase === 'explore') {
      const p = this.mine(sender, a.pid); if (!p) return 'Not your hero';
      let err = null;
      switch (a.type) {
        case 'walk': {
          const r = this.reach(p, 80), v = r.get(a.x + ',' + a.y);
          if (!v) return 'Can\'t walk there';
          p.x = v.x; p.y = v.y;
          if (s.exit && p.x === s.exit.x && p.y === s.exit.y) { this.log(`🚶 ${p.name} leads the party out of the village…`); this.advance(); return; }
          break;
        }
        case 'rest': s.players.forEach(q => { q.hp = q.maxHp; q.mp = q.maxMp; q.status = {}; if (!q.alive) q.alive = true; }); this.log('🛏️ Innkeeper Rosa heals everyone to full!'); this.fx({ kind: 'buff', id: p.id, color: '#7dffa0' }); break;
        case 'buy': err = this.doBuy(p, a.item); break;
        case 'sell': err = this.doSell(p, a.slot); break;
        case 'repair': err = this.doRepair(p); break;
        case 'train': err = this.doTrain(p); break;
        case 'spin': err = this.spin(p, false); break;
        case 'item': err = this.doItem(p, a.slot, a.target || p.id, true); break;
        case 'quest': err = this.doQuest(p, a.q, a.op); break;
        case 'decor': err = this.doDecor(p, a.item); break;
        case 'hire': { const C = COMPANIONS[a.who]; if (!C || !C.price) { err = 'They can\'t join'; break; } if (s.players.some(q => q.cmp === a.who)) { err = `${C.name} is already on your team`; break; } if (p.gold < C.price) { err = `${C.name} wants ${C.price} gold to join`; break; } err = this.addCompanion(a.who); if (!err) p.gold -= C.price; break; }
        default: return 'Not here';
      }
      if (!err) this.changed(); return err;
    }
    if (a.type === 'item' && (s.phase === 'clear' || s.phase === 'levelup')) {
      const p = this.mine(sender, a.pid); if (!p) return;
      const err = this.doItem(p, a.slot, a.target || p.id, true); if (!err) this.changed(); return err;
    }
    if (s.phase !== 'battle' || s.side !== 'players') return 'Not your turn';
    const p = this.current();
    if (!p || p.id !== a.pid || p.owner !== sender) return 'Not your turn';
    if (s.test && a.type !== 'answer') return 'Finish your test first!';
    let err;
    switch (a.type) {
      case 'move': err = this.doMove(p, a.x, a.y); break;
      case 'act': err = this.doAct(p, a.kind, a.target); break;
      case 'heal': err = this.doHeal(p, a.target); break;
      case 'item': err = this.doItem(p, a.slot, a.target); break;
      case 'god': err = this.doGod(p); break;
      case 'dash': err = this.doDash(p); break;
      case 'talk': err = this.doTalk(p, a.target); break;
      case 'answer': err = this.doAnswer(p, a.choice); break;
      case 'end': this.petAttack(p); this.log(`⏭️ ${p.name} ends the turn.`); if (this.checkEnd()) return; this.nextPlayer(); return;
      default: return 'Unknown action';
    }
    if (err) return err;
    this.changed();
    if (this.checkEnd()) return;
    if (!p.alive) this.schedule(900, () => this.nextPlayer());
  }
  collect(p, q) {
    const s = this.s;
    if (q.kind === 'bubble') { p.air = AIR_MAX; this.log(`🫧 ${p.name} breathes a big air bubble: air back to ${AIR_MAX}!`); this.fx({ kind: 'text', id: p.id, text: '🫧 Fresh air!', color: '#9df' }); return; }
    if (q.kind === 'lostpet') { const L = s.quests && s.quests.lostpet; if (L && L.st === 'active') L.st = 'ready'; this.log(`🐣 ${p.name} found SQUEAKY, the lost baby dragon! Bring him back to Dragon Keeper Ash in the village.`); this.fx({ kind: 'text', id: p.id, text: '🐣 Found Squeaky!', color: '#ffd166' }); this.fx({ kind: 'confetti', id: p.id }); return; }
    if (q.kind === 'tool') { const T = STORY_TOOLS[q.tool]; if (!T) return; s.tools = s.tools || []; if (!s.tools.includes(q.tool)) s.tools.push(q.tool);
      s.players.forEach(x => { const m0 = x.maxHp; this.recalc(x); if (x.alive && x.maxHp > m0) x.hp += x.maxHp - m0; });
      this.log(`🧰✨ ${p.name} found the ${T.icon} ${T.name}! The whole team gets: ${T.power}.`); this.fx({ kind: 'text', id: p.id, text: `${T.icon} ${T.name}!`, color: '#ffe066' }); this.fx({ kind: 'level', id: p.id, tool: true });
      this.storyTalk('tool:' + q.tool); this.tryOpenExit(); return; }
    if (q.kind === 'pizza') { const h = this.heal(p, 15); this.log(`🍕 ${p.name} grabs a slice of pizza: +${h} HP!`); this.fx({ kind: 'text', id: p.id, text: '🍕 Yum!', color: '#ffb347' }); return; }
    const gold = Math.round(rnd(15, 40) * this.dif().reward * (toolBonus(p, 'chest') || 1)), it = pick(LOOT_TABLE.concat(CHEST_EXTRA));
    p.gold += gold; this.fx({ kind: 'chest', id: p.id }); tally(p, 'chests'); this.questTick('chests');
    const got = this.give(p, ITEMS[it].dur ? `${it}:${ITEMS[it].dur}` : it);
    this.log(`${q.kind === 'gift' ? '🎁✨' : '🧰✨'} ${p.name} opens a ${q.kind === 'gift' ? 'GIFT BOX' : 'treasure chest'}: 💰 ${gold} gold${got ? ` and ${ITEMS[it].icon} ${ITEMS[it].name}` : ' (bag full!)'}!`);
    if (q.kind === 'gift' && this.give(p, pick(['pie', 'stew', 'treat', 'clover', 'tpstone']))) this.log('🎀 There was a little surprise inside too!');
  }
  doMove(p, x, y) {
    if (p.moved) return 'Already walked';
    const s = this.s, r = this.reach(p, moveRange(p, s)), v = r.get(x + ',' + y);
    if (!v || v.c === 0) return 'Can\'t walk there';
    const path = []; let k = x + ',' + y;
    while (k) { const n = r.get(k); path.unshift(n); k = n.prev; }
    p.moved = true;
    for (const step of path.slice(1)) {
      p.x = step.x; p.y = step.y;
      const ti = s.traps.findIndex(t => t.x === step.x && t.y === step.y);
      if (ti >= 0) {
        s.traps.splice(ti, 1);
        const turns = rnd(5, 10), dmg = sumA(roll(1, 6));
        this.log(`🪤🔥 ${p.name} stepped on a SkyWing fire trap! Burning for ${turns} rounds!`);
        this.fx({ kind: 'boom', id: p.id });
        this.hurt(p, dmg, null); if (p.alive) this.addStatus(p, 'burn', turns);
        break;
      }
      const pk = (s.pickups || []).findIndex(q => q.x === step.x && q.y === step.y);
      if (pk >= 0) this.collect(p, s.pickups.splice(pk, 1)[0]);
      if (s.tiles[step.y][step.x] === 6) { // quicksand!
        this.log(`⏳🏜️ ${p.name} steps in QUICKSAND and starts sinking! Stuck for a turn (-3 HP).`);
        this.fx({ kind: 'sink', id: p.id }); this.hurt(p, 3, null, true); if (p.alive) this.addStatus(p, 'root', 2);
        break;
      }
    }
    if (!p.alive) return null;
    const door = s.doors.find(dr => dr.x === p.x && dr.y === p.y);
    if (door) {
      if (door.passed) this.log(`🚪 ${p.name} already passed the ${door.subject} test here.`);
      else if (p.acted) this.log(`🚪 ${p.name} is too tired for a test right now — come back next turn!`);
      else this.startTest(p, door);
    }
    if (s.exitOpen && s.exit && p.x === s.exit.x && p.y === s.exit.y) {
      this.log(s.doors.length && this.stageDef().bed ? `🛏️ ${p.name} jumps into bed!` : `🚶 ${p.name} leads the party onward!`);
      this.stageClear();
    }
    return null;
  }
  startTest(p, door) {
    const s = this.s, level = Math.min(3, this.stageDef().floor);
    const n = 3, need = 2; // school is easy: always 2 of 3
    const qs = Array.from({ length: n }, () => makeQuestion(door.subject, level));
    if (p.hint > 0) { // a smart student's hint hides one wrong answer on each question
      p.hint--; qs.forEach(q => { const wrong = [0, 1, 2, 3].filter(i => i !== q.c); q.hide = pick(wrong); });
    }
    s.test = { pid: p.id, door: s.doors.indexOf(door), subject: door.subject, qs, i: 0, right: 0, last: null, need };
    this.log(`📝 ${p.name} enters the classroom: ${door.subject} test! Get ${need} of ${n} right to pass.`);
  }
  doAnswer(p, choice) {
    const s = this.s, T = s.test; if (!T || T.pid !== p.id) return 'No test';
    const q = T.qs[T.i], ok = +choice === q.c;
    T.last = { ok, correct: q.a[q.c] };
    if (ok) { T.right++; this.fx({ kind: 'text', id: p.id, text: '✔️ Correct!', color: '#7f7' }); }
    else { this.fx({ kind: 'text', id: p.id, text: '❌ Wrong!', color: '#f77' }); const hd = 3; this.hurt(p, hd, null, true); this.log(`🤯 Wrong! (${q.a[q.c]}) ${p.name} gets a headache (-${hd} HP).`); }
    T.i++;
    if (!p.alive) { s.test = null; return null; }
    if (T.i >= T.qs.length) {
      const door = s.doors[T.door]; p.acted = true; s.test = null;
      if (T.right >= (T.need || 2)) {
        door.passed = true;
        const st = this.stageDef(), xp = 40 + st.floor * 10, gold = 10 + st.floor * 2;
        this.grantXp(xp); p.gold += gold;
        this.log(`🎓 ${p.name} PASSED the ${door.subject} test (${T.right}/${T.qs.length})! +${xp} XP for everyone, +${gold} gold.`);
        this.fx({ kind: 'level', id: p.id }); this.fx({ kind: 'confetti', id: p.id });
        if (s.doors.every(d => d.passed) && s.enemies.some(e => e.alive && e.ptype === 'bullyking')) {
          this.log('👑 All tests passed — but the BULLY KING still blocks the bed! Beat him!');
        } else if (s.doors.every(d => d.passed)) {
          s.exitOpen = true;
          this.log(`🔓 All tests passed! The ${st.bed ? 'bed 🛏️' : 'stairs 🪜'} ${st.bed ? 'is ready' : 'are unlocked'}!`);
          this.fx({ kind: 'banner', text: st.bed ? '🛏️ Bedtime is unlocked!' : '🪜 Stairs unlocked!', sub: 'Walk there to continue' });
        }
      } else this.log(`📉 ${p.name} FAILED the ${door.subject} test (${T.right}/${T.qs.length}). Try again next turn!`);
    }
    return null;
  }
  doTalk(p, targetId) {
    const s = this.s, e = s.enemies.find(x => x.id === targetId && x.alive);
    if (!e || (e.kind !== 'student' && e.kind !== 'bully')) return 'You can\'t talk to that';
    if (e.kind === 'student' && e.hostile) return `${e.name} is too angry to talk!`;
    if (cheb(p, e) > 1) return 'Walk next to them first';
    if ((e.chats || 0) >= 3) return `${e.name} has nothing more to say`;
    e.chats = (e.chats || 0) + 1;
    const pet = p.pet ? p.pet.name : null, bully = e.kind === 'bully', day = s.day || 1;
    let line;
    if (e.chats === 1) line = pick(TALK[(bully ? 'bully' : 'student') + (pet ? 'Pet' : 'NoPet')]).replace('{pet}', pet);
    else line = bully ? pick(TALK.bullyRumor) : pick(day >= 5 ? TALK.rumorDay5 : day === 4 ? TALK.rumorDay4 : TALK.rumorEarly);
    this.log(`💬 ${e.name} the ${e.title}: "${line}"`);
    this.fx({ kind: 'say', id: e.id, text: line, bully });
    if (!bully && !e.talked) {
      e.talked = true; p.hint = (p.hint || 0) + 1;
      this.log(`💡 ${e.name} also gives ${p.name} a study tip: "${pick(STUDENT_TIPS)}" (+1 test hint: one wrong answer gets crossed out)`);
    }
    return null;
  }
  doAct(p, kind, targetId) {
    if (p.acted) return 'Already acted this turn';
    const C = CLASSES[p.cls], spec = abilitySpec(p, kind);
    if (!spec) return 'Unknown';
    if (!knows(p, kind, this.s)) return `You learn ${spec.name} at level ${learnLvl(kind)}`;
    const mp = spec.mp || 0; if (p.mp < mp) return 'Not enough MP';
    const tt = spec.target || 'enemy', s = this.s;
    let t = null;
    if (tt === 'enemy') {
      t = s.enemies.find(e => e.id === targetId && e.alive) || (s.pvp ? s.players.find(q => q.id === targetId && q.alive && q !== p && !q.away && !(p.team && q.team === p.team)) : null);
      if (!t) return 'Pick a target';
      if (cheb(p, t) > spec.range && !p.unlimited) return 'Out of range';
    }
    p.mp -= mp; p.acted = true; if (tt === 'enemy') this.wear(p, 'weapon', 1);
    const rolls = [], parts = [], torch = gearOf(p, 'offhand'), wp = gearOf(p, 'weapon'); let counterBy = null;
    if (t) {
      const foes = s.pvp ? this.alivePlayers().filter(q => q !== p && !(p.team && q.team === p.team)) : this.aliveEnemies();
      const victims = spec.aoe ? foes.filter(e => cheb(e, t) <= spec.aoe) : [t];
      this.fx({ kind: spec.range <= 2 ? 'pslash' : 'bolt', from: p.id, to: t.id, color: C.color, aoe: spec.aoe || 0, cls: p.cls, move: kind });
      const hits = spec.hits || 1;
      let bonus = dmgBonus(p, spec.stat); if (hits > 1) bonus = Math.ceil(bonus / 2);
      for (let h = 0; h < hits; h++) for (const v of victims) {
        if (!v.alive) continue;
        const d20 = rnd(1, 20), hb = hitBonus(p, s);
        const vIsHero = v.owner !== undefined, vac = vIsHero ? acOf(v) : v.ac;
        let hit = spec.auto || d20 === 20 || (d20 !== 1 && d20 + hb >= vac);
        const crit = hit && d20 >= critAt(p);
        if (hit && !spec.auto && v.status.camo && Math.random() < 0.5) { hit = false; parts.push(`${v.name} dodged`); continue; }
        if (hit && !spec.auto && d20 !== 20 && vIsHero && Math.random() < heroDodge(v)) { // PvP: fast heroes dodge each other too
          parts.push(`${v.name} is too fast and DODGES 💨`); this.fx({ kind: 'text', id: v.id, text: '💨 DODGE!', color: '#9df' }); continue;
        }
        if (hit && !spec.auto && d20 !== 20 && v.hostile && Math.random() < enemyDodge(v)) {
          parts.push(`${v.name} is too fast and DODGES 💨`); this.fx({ kind: 'text', id: v.id, text: '💨 DODGE!', color: '#fc9' });
          if (!counterBy) counterBy = v; continue;
        }
        const first = v === victims[0];
        if (first) rolls.push({ s: 20, v: d20, crit });
        if (!hit) { parts.push(`miss (${d20}+${hb} vs AC ${vac})`); continue; }
        const dice = roll(spec.dice[0] * (crit ? 2 : 1), spec.dice[1]);
        if (first) dice.forEach(x => rolls.push({ s: spec.dice[1], v: x }));
        let dmg = sumA(dice) + (spec.flat || 0) + bonus;
        if (v.status.hexed) dmg += rnd(1, 6);
        const dealt = this.hurt(v, dmg, p);
        let txt = `${crit ? 'CRIT! ' : ''}${v.name} -${dealt}`;
        if (spec.lifesteal) { const hgain = this.heal(p, Math.ceil(dealt * spec.lifesteal)); if (hgain) txt += ` (+${hgain} HP)`; }
        if (spec.effect && v.alive && Math.random() < spec.effect.chance) {
          const k = this.addStatus(v, spec.effect.type, rnd(spec.effect.turns[0], spec.effect.turns[1])); txt += ` ${STATUS[k].icon}`;
        }
        if (wp && wp.inflict && v.alive && Math.random() < wp.inflict[2] / (hits > 1 ? 2 : 1)) { const k = this.addStatus(v, wp.inflict[0], wp.inflict[1]); txt += ` ${wp.icon}${STATUS[k].icon}`; }
        if (wp && wp.drain && dealt > 0) { const g = this.heal(p, Math.ceil(dealt * wp.drain)); if (g) txt += ` (${wp.icon}+${g} HP)`; }
        if (wp && wp.splash && dealt > 0 && first && !spec.aoe) for (const o of foes.filter(e => e !== v && e.alive && cheb(e, v) <= 1)) { const d2 = this.hurt(o, Math.ceil(dealt * wp.splash), p); txt += `, ${wp.icon} ${o.name} -${d2}`; }
        if (torch && torch.burn && v.alive && Math.random() < torch.burn) { this.addStatus(v, 'burn', 2); txt += ' 🔥'; }
        parts.push(txt);
      }
    } else this.fx({ kind: 'buff', id: p.id, color: C.color, song: isMusician(p) ? p.cls : undefined });
    const targets = tt === 'party' ? this.alivePlayers() : (tt === 'self' ? [p] : []);
    for (const q of targets) {
      if (spec.party) this.addStatus(q, spec.party.type, spec.party.turns);
      if (spec.cleanse) this.cleanse(q);
      if (spec.shield) { q.shield += spec.shield; this.fx({ kind: 'text', id: q.id, text: `🛡️+${spec.shield}`, color: '#9df' }); }
      const hd = spec.partyHeal || spec.selfHeal;
      if (hd) { const dice = roll(hd[0], hd[1]); if (q === targets[0]) dice.forEach(x => rolls.push({ s: hd[1], v: x })); const g = this.heal(q, sumA(dice) + Math.floor(p.stats.eng / 3)); parts.push(`${q.name} +${g}`); }
    }
    if (spec.self) this.addStatus(p, spec.self.type, spec.self.turns);
    if (!parts.length) parts.push(spec.desc || 'Done!');
    const res = parts.join(', ');
    this.log(`${C.icon} ${p.name} uses ${spec.name}: ${res}`);
    this.fx({ kind: 'dice', who: p.name, label: spec.name, rolls, result: res });
    this.playNote(p);
    if (counterBy && counterBy.alive && p.alive && Math.random() < ENEMY_COUNTER) { // the enemy fights back!
      const D = edef(counterBy);
      if (cheb(counterBy, p) <= D.a1.range) { this.fx({ kind: 'text', id: counterBy.id, text: '⚡ COUNTER!', color: '#f66' }); this.inCounter = true; this.enemyAttack(counterBy, p, 'a1'); this.inCounter = false; this.checkEnd(); }
    }
    return null;
  }
  doDash(p) {
    if (p.acted) return 'Already acted';
    if (!knows(p, 'dash', this.s)) return `You learn Dash at level ${learnLvl('dash')}`;
    if (p.mp < 2) return 'Not enough MP (needs 2)';
    if (!p.moved) return 'Walk first, then Dash to walk again';
    p.mp -= 2; p.acted = true; p.moved = false;
    this.log(`💨 ${p.name} DASHES — they can walk again!`); this.fx({ kind: 'text', id: p.id, text: '💨 DASH!', color: '#9df' });
    return null;
  }
  doHeal(p, targetId) {
    if (p.acted) return 'Already acted';
    if (p.mp < 3) return 'Not enough MP (needs 3)';
    const t = this.s.players.find(q => q.id === targetId && q.alive);
    if (!t) return 'Pick an ally'; if (cheb(p, t) > 4) return 'Too far (range 4)';
    const C = CLASSES[p.cls]; p.mp -= 3; p.acted = true;
    const dice = roll(C.heal[0], C.heal[1]);
    const g = this.heal(t, sumA(dice) + Math.floor(p.stats.eng / 2));
    let extra = '';
    if (C.healer) { const bad = Object.keys(t.status).find(k => STATUS[k].bad); if (bad) { delete t.status[bad]; extra = ` and cures ${STATUS[bad].icon}`; } }
    const res = `${t.name} +${g} HP${extra}`;
    this.log(`💚 ${p.name} heals ${res}`);
    this.fx({ kind: 'dice', who: p.name, label: 'Heal', rolls: dice.map(v => ({ s: C.heal[1], v })), result: res });
    this.playNote(p);
    return null;
  }
  // 🎵 Musicians: every move plays a note. Enough notes = ENCORE: the team heals and gets Inspired, and nearby enemies get blasted
  notesNeeded(p) { return ENCORE_AT - (this.alivePlayers().filter(q => isMusician(q) && (q === p || !this.s.pvp || (p.team && q.team === p.team))).length > 1 ? 1 : 0); }
  playNote(p) {
    const s = this.s; if (!isMusician(p) || s.phase !== 'battle' || !p.alive) return;
    p.notes = (p.notes || 0) + 1; const need = p.noteMax = this.notesNeeded(p);
    if (p.notes < need) { this.fx({ kind: 'text', id: p.id, text: `🎵 ${p.notes}/${need}`, color: '#ff9ff3' }); return; }
    p.notes = 0; const C = CLASSES[p.cls], mine = q => q === p || !s.pvp || (p.team && q.team === p.team);
    this.fx({ kind: 'encore', id: p.id, cls: p.cls });
    const h = sumA(roll(2, 6)) + p.lvl, dmg = sumA(roll(2, 6)) + p.lvl;
    for (const q of this.alivePlayers().filter(mine)) { this.heal(q, h); this.addStatus(q, 'inspired', 2); }
    const foes = (s.pvp ? this.alivePlayers().filter(q => !mine(q)) : this.aliveEnemies()).filter(e => cheb(e, p) <= 5);
    for (const e of foes) this.hurt(e, dmg, p);
    this.log(`🎶🎉 ${p.name} plays an ENCORE! ${C.icon} The team heals ${h} and is Inspired${foes.length ? `, and the music blasts ${foes.length} ${foes.length > 1 ? 'enemies' : 'enemy'} for ${dmg}` : ''}!${need < ENCORE_AT ? ' (🎼 BAND BONUS: only 3 notes needed!)' : ''}`);
  }
  doItem(p, slot, targetId, free) {
    if (!free && p.itemUsed) return 'Only 1 item per turn';
    const e = p.inv[slot]; if (!e) return 'Empty slot';
    const id = iid(e), I = ITEMS[id], s = this.s;
    if (I.slot) return this.doEquip(p, slot);
    let t = p;
    if (I.target === 'ally') { t = s.players.find(q => q.id === (targetId || p.id) && !q.away); if (!t || (!t.alive && !I.dead)) return 'Pick an ally'; if (!free && cheb(p, t) > 1) return 'Must stand next to them'; }
    if (I.target === 'enemy') {
      if (free) return 'Use bombs in battle';
      t = s.enemies.find(x => x.id === targetId && x.alive); if (!t) return 'Pick a target'; if (cheb(p, t) > 5) return 'Out of range (5)';
    }
    if (['t_horn', 't_smoke', 't_hourglass'].includes(id) && s.phase !== 'battle') return `Save the ${I.name} for a battle!`;
    if (I.mat) return `${I.name} is a crafting material — use it in 🛠️ Crafting!`;
    let res = '';
    switch (id) {
      case 'potion': res = `${t.name} +${this.heal(t, 25)} HP`; break;
      case 'mana': p.mp = Math.min(p.maxMp, p.mp + 15); res = '+15 MP'; break;
      case 'herb': this.cleanse(t); res = `${t.name} is cleansed`; break;
      case 'bomb': { this.fx({ kind: 'bolt', from: p.id, to: t.id, color: '#ff7b00' }); const dice = roll(3, 6); this.fx({ kind: 'dice', who: p.name, label: 'Fire Bomb', rolls: dice.map(v => ({ s: 6, v })), result: '' }); res = `${t.name} -${this.hurt(t, sumA(dice), p)}`; break; }
      case 't_net': this.fx({ kind: 'bolt', from: p.id, to: t.id, color: '#e8e8e8' }); this.addStatus(t, 'root', 2); this.addStatus(t, 'slow', 2); res = `${t.name} is caught in the net!`; break;
      case 't_dynamite': { this.fx({ kind: 'boom', id: t.id }); const dice = roll(4, 6), hit = s.enemies.filter(x => x.alive && x.hostile !== false && cheb(x, t) <= 1); if (!hit.includes(t)) hit.push(t);
        this.fx({ kind: 'dice', who: p.name, label: 'Dynamite', rolls: dice.map(v => ({ s: 6, v })), result: 'KABOOM!' }); res = 'KABOOM! ' + hit.map(x => `${x.name} -${this.hurt(x, sumA(dice), p)}`).join(', '); break; }
      case 't_firstaid': res = this.alivePlayers().map(x => `${x.name} +${this.heal(x, 20)}`).join(', '); break;
      case 't_horn': this.alivePlayers().forEach(x => this.addStatus(x, 'inspired', 2)); this.fx({ kind: 'buff', id: p.id, color: '#ffd166' }); res = 'TOOOOT! The whole team is Inspired!'; break;
      case 't_smoke': this.addStatus(p, 'camo', 2); res = 'POOF! Hidden in smoke for 2 turns'; break;
      case 't_hourglass': if (!p.acted) return 'Use your action first, then turn back time!'; p.acted = false; this.fx({ kind: 'text', id: p.id, text: '⏳ AGAIN!', color: '#ffe066' }); res = 'Time turns back. Act again!'; break;
      case 'scale': p.shield += 15; res = '+15 shield'; break;
      case 'clover': this.addStatus(p, 'inspired', 3); res = 'Inspired!'; break;
      case 'elixir': if (!t.alive) { t.alive = true; t.hp = 0; this.heal(t, Math.ceil(t.maxHp / 2)); res = `${t.name} is REVIVED!`; } else res = `${t.name} +${this.heal(t, t.maxHp)} HP`; break;
      case 'repair': { let fixed = 0; for (const k of GEAR_SLOTS) { const e = p.equip[k], I2 = e && ITEMS[iid(e)]; if (I2 && I2.dur && idur(e) < I2.dur) { p.equip[k] = `${iid(e)}:${Math.min(I2.dur, idur(e) + 15)}`; fixed++; } }
        if (!fixed) return 'All your gear is already perfect'; this.recalc(p); res = `fixed ${fixed} piece${fixed > 1 ? 's' : ''} of gear (+15 each)`; break; }
      case 'tpstone': { // 💫 teleport to the village after a fight
        if (this.s.phase !== 'clear' || !this.canVisitVillage()) return 'The stone fizzles… you can only teleport after winning a fight (not here).';
        invTake(p.inv, slot); this.log(`💫 ${p.name} holds up the Teleport Stone… WHOOSH!`);
        this.apply(this.hostOwner, { type: 'tovillage' }); return null; }
      case 'pie': res = `${t.name} +${this.heal(t, 40)} HP`; break;
      case 'cocoa': delete t.status.freeze; delete t.status.slow; res = `${t.name} +${this.heal(t, 30)} HP and warm again! ☕`; break;
      case 'stew': this.addStatus(p, 'inspired', 3); res = `+${this.heal(p, 15)} HP and Inspired!`; break;
      case 'treat': if (!p.pet) return 'You need a pet dragon'; if (p.pet.lvl >= PET_MAX) return 'Your dragon is max level'; p.pet.lvl++; this.recalc(p); res = `${p.pet.name} grows to level ${p.pet.lvl}!`; if (p.pet.lvl >= PET_MAX) this.evolve(p); break;
      case 'ticket': { invTake(p.inv, slot); this.spin(p, true); if (!free) p.itemUsed = true; return null; }
      default:
        if (I.buff) { this.addStatus(p, I.buff, 4); this.fx({ kind: 'buff', id: p.id, color: { haste: '#9df', mighty: '#ff6b6b', tough: '#c8a46a' }[I.buff] }); this.fx({ kind: 'text', id: p.id, text: I.icon + ' ' + STATUS[I.buff].name.split(' ')[0] + '!', color: '#ffd166' }); res = `${STATUS[I.buff].name} for 4 turns!`; tally(p, 'potions'); }
        else if (I.egg) { const err = this.hatch(p, I.egg); if (err) return err; res = 'hatched!'; } break;
    }
    invTake(p.inv, slot); if (!free) p.itemUsed = true;
    this.log(`${I.icon} ${p.name} uses ${I.name}: ${res}`);
    return null;
  }
  doGod(p) {
    if (this.s.pvp) return 'The gods stay out of PvP fights!';
    if (p.acted) return 'Already acted';
    if (p.god < 6) return 'God power not charged';
    p.god = 0; p.acted = true;
    this.fx({ kind: 'god', id: p.id });
    for (const q of this.s.players) {
      if (q.away) continue;
      if (!q.alive) { q.alive = true; q.hp = 0; this.heal(q, Math.ceil(q.maxHp * 0.3)); }
      else this.heal(q, Math.ceil(q.maxHp * 0.4));
      this.cleanse(q);
    }
    const dice = roll(2, 10);
    for (const e of this.hostiles()) { delete e.status.camo; this.hurt(e, sumA(dice) + p.lvl * 2, p); }
    this.log(`🌟 ${p.name} calls on the GODS: Divine Balance! Allies healed & revived, enemies smitten for ${sumA(dice) + p.lvl * 2}!`);
    this.fx({ kind: 'dice', who: p.name, label: 'Divine Balance', rolls: dice.map(v => ({ s: 10, v })), result: 'The world is balanced!' });
    return null;
  }
}
