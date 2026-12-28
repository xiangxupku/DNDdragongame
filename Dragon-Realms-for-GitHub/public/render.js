// ===== Canvas renderer: maps, heroes, dragons (each tribe animated differently), particles =====
const TS = 64;
const FX_COLORS = {
  fire: ['#ff3b00', '#ff8c00', '#ffd000'], ice: ['#ffffff', '#bbddff', '#77ccff'], water: ['#1e90ff', '#7fdbff', '#ffffff'],
  venom: ['#9acd32', '#6b8e23', '#dfff4f'], mud: ['#6b4423', '#8b5a2b', '#4a2f17'], acid: ['#7fff00', '#adff2f', '#e0ff70'],
  dark: ['#7a2cff', '#3b0a8f', '#d0a0ff'], silk: ['#ffffff', '#fde2ec', '#e0d8ff'], sting: ['#ffd700', '#ffef80', '#333333'],
  leaf: ['#2ecc40', '#7fd85b', '#1b7a2b'],
};
const STATUS_AMBIENT = { burn: FX_COLORS.fire, poison: ['#7d3', '#5a2'], melt: FX_COLORS.acid, bleed: ['#b00', '#800'], freeze: ['#fff', '#bdf'] };

class Renderer {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d');
    canvas.width = COLS * TS; canvas.height = ROWS * TS;
    this.vis = {}; this.parts = []; this.texts = []; this.proj = []; this.marks = []; this.rings = []; this.anims = [];
    this.lunge = {}; this.flash = {}; this.dying = {}; this.breathGlow = {};
    this.shake = 0; this.godFlash = 0; this.banner = null; this.lastSeq = -1; this.s = null; this.ui = {}; this.onDice = null;
    const loop = () => { this.draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  now() { return performance.now(); }
  center(id) {
    const v = this.vis[id]; if (v) return { x: v.x, y: v.y };
    const e = this.ent(id); return e ? { x: e.x * TS + TS / 2, y: e.y * TS + TS / 2 } : { x: 0, y: 0 };
  }
  ent(id) { const s = this.s; return s && (s.players.find(p => p.id === id) || s.enemies.find(e => e.id === id)); }
  setState(s) {
    this.s = s;
    if (typeof music !== 'undefined' && (s.phase === 'battle' || s.phase === 'explore')) {
      const pos = this.lastPos || {}, now = {}; let moved = 0;
      for (const e of s.players.concat(s.enemies)) { if (!e.alive) continue; const k = e.x + ',' + e.y; now[e.id] = k; if (pos[e.id] && pos[e.id] !== k) moved++; }
      if (moved && this.lastPos && this.lastMap === s.map + '|' + s.stage) for (let i = 0; i < 3; i++) setTimeout(() => music.sfx('step'), i * 140);
      this.lastPos = now; this.lastMap = s.map + '|' + s.stage;
    }
    if (this.lastSeq < 0) { this.lastSeq = s.phase === 'lobby' ? 0 : s.seq; return; }
    if (s.seq < this.lastSeq) this.lastSeq = 0; // new game
    const evs = s.fx.filter(e => e.seq > this.lastSeq); this.lastSeq = s.seq;
    let delay = 0;
    for (const ev of evs) {
      const d = (ev.kind === 'dmg' || ev.kind === 'heal' || ev.kind === 'text' || ev.kind === 'die') ? 380 : 0;
      setTimeout(() => this.play(ev), d + delay);
      if (ev.kind === 'dmg') delay += 60;
    }
  }
  play(ev) {
    if (typeof music !== 'undefined') music.ev(ev);
    const now = this.now();
    switch (ev.kind) {
      case 'dice': if (this.onDice) this.onDice(ev); break;
      case 'banner': this.banner = { text: ev.text, sub: ev.sub, t0: now }; break;
      case 'spawn': { // dragon swoops down from the sky (SeaWings rise from below, MudWings bubble up)
        const e = this.ent(ev.id); if (!e) break;
        const tx = e.x * TS + TS / 2, ty = e.y * TS + TS / 2;
        if (ev.person) { // kids run in from the side of the hallway
          this.vis[e.id] = { x: e.x < COLS / 2 ? -40 : COLS * TS + 40, y: ty };
          if (e.kind === 'bully') setTimeout(() => this.rings.push({ x: tx, y: ty, t0: this.now(), r: 50, color: '#f44' }), 500);
          break;
        }
        const fromY = ev.tribe === 'sea' ? ty + 260 : ev.tribe === 'mud' ? ty + 40 : ty - 320;
        this.vis[e.id] = { x: tx + (ev.tribe === 'sky' ? -200 : 0), y: fromY };
        setTimeout(() => { this.rings.push({ x: tx, y: ty, t0: this.now(), r: 70, color: TRIBES[ev.tribe].wing }); this.burst(tx, ty, 25, FX_COLORS[TRIBES[ev.tribe].fx] || ['#fff']); }, 450);
        break;
      }
      case 'breath': {
        const a = this.center(ev.from), b = this.center(ev.to), cols = FX_COLORS[ev.style] || FX_COLORS.fire;
        this.lunge[ev.from] = { t0: now, dx: b.x - a.x, dy: b.y - a.y };
        this.breathGlow[ev.from] = { t0: now, color: cols[0] };
        const sx = a.x + Math.sign(b.x - a.x || -1) * 34, sy = a.y - 18;
        for (let i = 0; i < 70; i++) {
          const life = 26 + Math.random() * 14, spread = (Math.random() - 0.5) * 40;
          this.parts.push({ x: sx, y: sy, vx: (b.x - sx) / life + (Math.random() - .5), vy: (b.y + spread - sy) / life + (Math.random() - .5), life, max: life, delay: i * 0.35,
            color: cols[i % cols.length], size: 3 + Math.random() * 5, type: ev.style === 'leaf' ? 'leaf' : ev.style === 'silk' ? 'silk' : ev.style === 'ice' ? 'spark' : 'dot', grow: ev.style === 'fire' || ev.style === 'dark' ? 0.15 : 0 });
        }
        if (ev.aoe) this.rings.push({ x: b.x, y: b.y, t0: now + 400, r: TS * 1.5, color: cols[0] });
        break;
      }
      case 'slash': case 'pslash': {
        if (ev.cls && this.attackAnim(ev)) break;
        const a = this.center(ev.from), b = this.center(ev.to);
        this.lunge[ev.from] = { t0: now, dx: b.x - a.x, dy: b.y - a.y };
        const col = ev.kind === 'slash' ? '#fff' : (ev.color || '#fff');
        setTimeout(() => { this.marks.push({ x: b.x, y: b.y, t0: this.now(), color: col }); this.burst(b.x, b.y, 10, [col, '#fff']); }, 180);
        if (ev.aoe) this.rings.push({ x: b.x, y: b.y, t0: now + 200, r: TS * 1.5, color: col });
        break;
      }
      case 'bolt': {
        if (ev.cls && this.attackAnim(ev)) break;
        const a = this.center(ev.from), b = this.center(ev.to);
        this.lunge[ev.from] = { t0: now, dx: (b.x - a.x) * 0.2, dy: (b.y - a.y) * 0.2 };
        this.proj.push({ sx: a.x, sy: a.y - 10, tx: b.x, ty: b.y - 10, t0: now, dur: 380, color: ev.color || '#fff', aoe: ev.aoe });
        break;
      }
      case 'dmg': {
        const c = this.center(ev.id);
        this.texts.push({ x: c.x, y: c.y - 30, text: ev.amount > 0 ? '-' + ev.amount : '0', color: '#ff4d4d', t0: now, big: ev.amount >= 12 });
        this.flash[ev.id] = now; if (ev.amount > 0) { this.burst(c.x, c.y - 8, 8 + Math.min(14, ev.amount), ['#ffffff', '#fff3a0', '#ffb347']); this.rings.push({ x: c.x, y: c.y - 8, t0: now, r: 26 + Math.min(30, ev.amount * 1.5), color: '#ffffff' }); } if (ev.amount >= 10) this.shake = Math.min(14, ev.amount / 1.5); if (ev.amount >= 16) { this.flashT = now; this.rings.push({ x: c.x, y: c.y, t0: now, r: 60, color: '#fff3a0' }); }
        break;
      }
      case 'heal': { if (!ev.amount) break; const c = this.center(ev.id); for (let i = 0; i < 12; i++) this.parts.push({ x: c.x + (Math.random() - .5) * 36, y: c.y + 14, vx: 0, vy: -1 - Math.random(), life: 40, max: 40, delay: i * 1.5, color: i % 2 ? '#7dff9a' : '#d8ffe0', size: 4, type: 'spark' }); this.texts.push({ x: c.x, y: c.y - 30, text: '+' + ev.amount, color: '#5dff8a', t0: now });
        for (let i = 0; i < 18; i++) this.parts.push({ x: c.x + (Math.random() - .5) * 40, y: c.y + 10, vx: 0, vy: -1 - Math.random() * 1.5, life: 40, max: 40, color: '#7dffa0', size: 3, type: 'spark' }); break; }
      case 'text': { const c = this.center(ev.id); this.texts.push({ x: c.x, y: c.y - 50, text: ev.text, color: ev.color || '#fff', t0: now, small: true }); break; }
      case 'die': this.dying[ev.id] = now; { const c = this.center(ev.id); this.burst(c.x, c.y, 40, ['#fff', '#ffd700', '#f80']); this.rings.push({ x: c.x, y: c.y, t0: now, r: 70, color: '#fff' });
        for (let i = 0; i < 18; i++) this.parts.push({ x: c.x + (Math.random() - .5) * 30, y: c.y, vx: (Math.random() - .5) * 0.6, vy: -1.2 - Math.random() * 1.6, life: 60, max: 60, delay: i, color: i % 2 ? '#fff6c8' : '#9fe2ff', size: 3, type: 'spark' }); } break;
      case 'level': { const c = this.center(ev.id); if (typeof ANIM !== 'undefined') ANIM.holy(this, c, c, {}, '#ffd700'); this.rings.push({ x: c.x, y: c.y, t0: now, r: 90, color: '#ffd700' }); this.texts.push({ x: c.x, y: c.y - 60, text: ev.tool ? '🧰 STORY TOOL!' : 'LEVEL UP!', color: '#ffd700', t0: now, big: true }); break; }
      case 'trap': { const c = this.center(ev.id); this.burst(c.x, c.y, 25, FX_COLORS.fire); break; }
      case 'boom': { const c = this.center(ev.id); this.burst(c.x, c.y, 50, FX_COLORS.fire); this.shake = 12; this.rings.push({ x: c.x, y: c.y, t0: now, r: 70, color: '#f60' }); break; }
      case 'encore': { const c = this.center(ev.id); if (typeof ANIM !== 'undefined') ANIM.encore(this, c); this.texts.push({ x: c.x, y: c.y - 64, text: '🎶 ENCORE! 🎶', color: '#ff9ff3', t0: now, big: true }); break; }
      case 'god': this.godFlash = now; this.shake = 16; break;
      case 'warp': this.warp = now; this.shake = 10; break;
      case 'wipe': this.wipeT = now; break;
      case 'trick': (this.tricks || (this.tricks = {}))[ev.id] = { trick: ev.trick, t0: now }; break;
      case 'chest': { const c = this.center(ev.id); this.texts.push({ x: c.x, y: c.y - 60, text: '🧰 TREASURE!', color: '#ffd700', t0: now, big: true });
        for (let i = 0; i < 30; i++) { const a = Math.random() * 7, v = 2 + Math.random() * 5; this.parts.push({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, life: 50, max: 50, color: i % 3 ? '#ffd700' : '#fff8b0', size: 3 + Math.random() * 3, type: 'spark' }); } break; }
      case 'confetti': { const c = this.center(ev.id); const cols = ['#ff4d4d', '#ffd700', '#4dff88', '#4db8ff', '#d24dff', '#ff9f1a'];
        for (let i = 0; i < 70; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 4 + Math.random() * 7; this.parts.push({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 70, max: 70, color: cols[i % cols.length], size: 3 + Math.random() * 3, type: 'dot', grav: 0.18 }); }
        this.texts.push({ x: c.x, y: c.y - 70, text: '🎉 PASSED! 🎉', color: '#7dff9a', t0: now, big: true }); break; }
      case 'sink': { const c = this.center(ev.id); this.texts.push({ x: c.x, y: c.y - 40, text: '⏳ SINKING!', color: '#ffcf70', t0: now });
        for (let i = 0; i < 25; i++) this.parts.push({ x: c.x + (Math.random() - .5) * 40, y: c.y + 20, vx: (Math.random() - .5) * 3, vy: -1 - Math.random() * 3, life: 40, max: 40, color: '#d9b26a', size: 3, type: 'dot', grav: 0.15 }); break; }
      case 'foodfight': this.foodT = now; break;
      case 'say': (this.says || (this.says = [])).push({ id: ev.id, text: ev.text, bully: ev.bully, t0: now }); break;
      case 'cutscene': if (this.onCutscene) this.onCutscene(ev.id, ev); break;
      case 'wheel': if (this.onWheel) this.onWheel(ev); break;
      case 'hatch': { const c = this.center(ev.id); this.burst(c.x, c.y - 20, 40, ['#fff', '#ffe066', TRIBES[ev.tribe].wing]); this.rings.push({ x: c.x, y: c.y, t0: now, r: 80, color: '#ffe066' });
        this.texts.push({ x: c.x, y: c.y - 60, text: '🥚 HATCHED!', color: '#ffe066', t0: now, big: true }); break; }
      case 'buff': { const c = this.center(ev.id); if (ev.song && typeof ANIM !== 'undefined') ANIM.songbuff(this, c); this.rings.push({ x: c.x, y: c.y, t0: now, r: 60, color: ev.color });
        for (let i = 0; i < 24; i++) this.parts.push({ x: c.x + (Math.random() - .5) * 40, y: c.y + 20, vx: 0, vy: -1.5 - Math.random(), life: 45, max: 45, color: ev.color, size: 3, type: 'spark' }); break; }
    }
  }
  addAnim(dur, delay, draw) { this.anims.push({ t0: this.now() + delay, dur, draw }); if (this.anims.length > 120) this.anims.shift(); }
  attackAnim(ev) { // ⚔️ every class has its own animation for its attack, ability and magic
    if (typeof ANIM === 'undefined') return false;
    const st = ev.move === 'finisher' ? ['meteor', '#ff7a1a'] : ev.move === 'bolt' ? ['arcane', ev.color || '#c08bff'] : ((ATTACK_STYLES[ev.cls] || {})[ev.move]);
    if (!st || !ANIM[st[0]]) return false;
    const a = this.center(ev.from), b = this.center(ev.to);
    try { ANIM[st[0]](this, a, b, ev, st[1] || ev.color || '#fff'); } catch (e) { return false; }
    if (typeof music !== 'undefined') { const snd = { arrow: 'arrow', volley: 'arrow', bullet: 'gun', bullet3: 'gun', fire: 'fire', ice: 'ice', bone: 'ice', lightning: 'thunder', holy: 'magic', moon: 'magic', arcane: 'magic', missiles: 'magic', chaos: 'magic',
      dark: 'dark', nature: 'magic', music: 'chirp', guitar: 'guitar', solo: 'solo', drums: 'drums', quake: 'drumroll', record: 'scratch', bass: 'bassdrop', voice: 'highnote', lullaby: 'lullaby', potion: 'goo', water: 'water', pan: 'bonk', axe: 'bighit', hammer: 'bonk', punch: 'punch', flurry: 'punch', time: 'tick', meteor: 'boom', bite: 'bite', claw: 'bite', falcon: 'chirp' }[st[0]]; if (snd) setTimeout(() => music.sfx(snd), 60); }
    if (ev.aoe) setTimeout(() => this.rings.push({ x: b.x, y: b.y, t0: this.now(), r: TS * 1.5, color: st[1] || '#fff' }), 300);
    return true;
  }
  burst(x, y, n, cols) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 4;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 25 + Math.random() * 20, max: 45, color: cols[i % cols.length], size: 2 + Math.random() * 4, type: 'dot' }); }
  }

  // ---------------- main draw ----------------
  draw() {
    const g = this.g, s = this.s, t = this.now() / 1000;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!s || !s.tiles) { g.fillStyle = '#111'; g.fillRect(0, 0, this.c.width, this.c.height); return; }
    let sx = 0, sy = 0; if (this.shake > 0.3) { sx = (Math.random() - .5) * this.shake; sy = (Math.random() - .5) * this.shake; this.shake *= 0.88; }
    // spectator camera: smoothly zoom in on the hero (or dragon) being followed
    const W = COLS * TS, H = ROWS * TS, cam = this.cam, cv = cam && this.vis[cam.id];
    this.camZ = (this.camZ || 1) + ((cv ? cam.zoom : 1) - (this.camZ || 1)) * 0.08;
    let z = this.camZ, ox = 0, oy = 0;
    if (z > 1.01) {
      const tx = cv ? cv.x : W / 2, ty = cv ? cv.y : H / 2;
      if (!this.camC) this.camC = { x: tx, y: ty };
      this.camC.x += (tx - this.camC.x) * 0.1; this.camC.y += (ty - this.camC.y) * 0.1;
      ox = Math.max(0, Math.min(W - W / z, this.camC.x - W / (2 * z))); oy = Math.max(0, Math.min(H - H / z, this.camC.y - H / (2 * z)));
    } else { z = 1; this.camC = null; }
    this.view = { z, ox, oy };
    g.setTransform(z, 0, 0, z, sx - ox * z, sy - oy * z);
    const key = MAPS[s.map].skin || MAPS[s.map].key;
    this.drawMap(g, s, key, t); this.worldTex(g, s, t); this.drawHighlights(g, s, t);
    // traps
    for (const tr of s.traps) { const a = 0.18 + 0.12 * Math.sin(t * 5 + tr.x); g.fillStyle = `rgba(255,90,0,${a})`; g.beginPath(); g.arc(tr.x * TS + 32, tr.y * TS + 32, 16, 0, 7); g.fill();
      g.strokeStyle = `rgba(255,200,0,${a + 0.1})`; g.lineWidth = 2; g.stroke(); }
    // pickups: treasure chests and pizza slices
    for (const q of (s.pickups || [])) { const X = q.x * TS + 32, Y = q.y * TS + 36 + Math.sin(t * 3 + q.x) * 3;
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(X, q.y * TS + 54, 18, 5, 0, 0, 7); g.fill();
      if (q.kind === 'chest') { g.fillStyle = `rgba(255,215,0,${0.25 + 0.2 * Math.sin(t * 4)})`; g.beginPath(); g.arc(X, Y, 26, 0, 7); g.fill();
        g.fillStyle = '#8b5a2b'; g.fillRect(X - 16, Y - 8, 32, 20); g.fillStyle = '#a0522d'; g.beginPath(); g.ellipse(X, Y - 8, 16, 8, 0, Math.PI, 0); g.fill();
        g.fillStyle = '#ffd700'; g.fillRect(X - 16, Y - 2, 32, 3); g.fillRect(X - 3, Y - 4, 6, 8);
        if (Math.random() < 0.1) this.parts.push({ x: X + (Math.random() - .5) * 30, y: Y - 10, vx: 0, vy: -0.8, life: 25, max: 25, color: '#fff6a0', size: 2, type: 'spark' }); }
      else if (q.kind === 'bubble') { const r = 16 + Math.sin(t * 4 + q.x) * 2; g.fillStyle = 'rgba(160,230,255,0.25)'; g.strokeStyle = 'rgba(220,250,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(X, Y - 4, r, 0, 7); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(X - 6, Y - 10, 4, 0, 7); g.fill();
        if (Math.random() < 0.08) this.parts.push({ x: X + (Math.random() - .5) * 20, y: Y - 10, vx: 0, vy: -1, life: 40, max: 40, color: 'rgba(200,240,255,0.8)', size: 2, type: 'dot' }); }
      else if (q.kind === 'lostpet') { g.save(); g.translate(X, Y - 6 + Math.abs(Math.sin(t * 5)) * -6); g.scale(0.32, 0.32);
        this.drawDragon(g, { id: 'lostpet', tribe: 'sky', status: {}, alive: true, hp: 1, maxHp: 1, name: '', petMini: true }, 0, 0, t); g.restore();
        g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffd166'; g.fillText('Squeaky?', X, Y - 26); }
      else if (q.kind === 'tool') { const T = STORY_TOOLS[q.tool] || {}, a = 0.5 + 0.3 * Math.sin(t * 4); g.save(); g.translate(X, Y - 6); g.save(); g.rotate(t * 0.6); g.fillStyle = `rgba(255,224,102,${a * 0.45})`; for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(-4, 0); g.lineTo(0, -36); g.lineTo(4, 0); g.fill(); } g.restore();
        g.fillStyle = `rgba(20,14,8,0.75)`; g.strokeStyle = '#ffe066'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 21, 0, 7); g.fill(); g.stroke(); g.font = '26px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(T.icon || '🧰', 0, 9); g.restore();
        g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(T.name || '', X, Y - 34); g.fillStyle = '#ffe066'; g.fillText(T.name || '', X, Y - 34);
        if (Math.random() < 0.15) this.parts.push({ x: X + (Math.random() - .5) * 36, y: Y - 10, vx: 0, vy: -0.9, life: 30, max: 30, color: '#fff6a0', size: 2, type: 'spark' }); }
      else if (q.kind === 'gift') { g.fillStyle = `rgba(255,120,200,${0.2 + 0.15 * Math.sin(t * 4)})`; g.beginPath(); g.arc(X, Y, 24, 0, 7); g.fill();
        g.fillStyle = '#e74c3c'; g.fillRect(X - 14, Y - 8, 28, 22); g.fillStyle = '#c0392b'; g.fillRect(X - 16, Y - 12, 32, 7); g.fillStyle = '#ffd700'; g.fillRect(X - 3, Y - 12, 6, 26); g.fillRect(X - 14, Y + 1, 28, 4);
        g.beginPath(); g.ellipse(X - 6, Y - 15, 6, 4, -0.5, 0, 7); g.ellipse(X + 6, Y - 15, 6, 4, 0.5, 0, 7); g.fill();
        if (Math.random() < 0.08) this.parts.push({ x: X + (Math.random() - .5) * 28, y: Y - 10, vx: 0, vy: -0.7, life: 25, max: 25, color: '#fff6a0', size: 2, type: 'spark' }); }
      else { g.font = '26px sans-serif'; g.textAlign = 'center'; g.fillText('🍕', X, Y + 8); } }
    // entities
    const ents = [];
    for (const p of s.players) if (!p.away && p.x >= 0) ents.push({ e: p, pl: true });
    for (const e of s.enemies) if (e.alive || (this.dying[e.id] && this.now() - this.dying[e.id] < 1400)) ents.push({ e, pl: false });
    for (const n of (s.npcs || [])) ents.push({ e: n, npc: true });
    for (const o of ents) { const e = o.e, tx = e.x * TS + TS / 2, ty = e.y * TS + TS / 2; let v = this.vis[e.id]; if (!v) v = this.vis[e.id] = { x: tx, y: ty }; v.x += (tx - v.x) * 0.15; v.y += (ty - v.y) * 0.15; }
    ents.sort((a, b) => this.vis[a.e.id].y - this.vis[b.e.id].y);
    const cur = s.side === 'players' ? s.order[s.cur] : s.active;
    for (const o of ents) {
      const e = o.e, v = this.vis[e.id];
      let x = v.x, y = v.y;
      const L = this.lunge[e.id];
      if (L) { const k = (this.now() - L.t0) / 350; if (k > 1) delete this.lunge[e.id]; else { const d = Math.hypot(L.dx, L.dy) || 1, m = Math.sin(k * Math.PI) * 16; x += L.dx / d * m; y += L.dy / d * m; } }
      if (this.cam && this.cam.id === e.id) { // followed by a spectator
        g.strokeStyle = `rgba(90,220,255,${0.6 + 0.4 * Math.sin(t * 5)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(v.x, v.y + 20, 36, 13, 0, 0, 7); g.stroke();
        g.font = '18px sans-serif'; g.textAlign = 'center'; g.fillText('👀', v.x, v.y - 62 + Math.sin(t * 3) * 3);
      }
      if (s.phase === 'battle' && cur === e.id) { g.strokeStyle = `rgba(255,215,0,${0.6 + 0.4 * Math.sin(t * 6)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(v.x, v.y + 20, 28, 10, 0, 0, 7); g.stroke();
        const ay = v.y - (o.pl ? 66 : e.kind === 'dragon' ? (e.boss ? 98 : 80) : 66) - Math.abs(Math.sin(t * 5)) * 7; g.save(); g.shadowColor = '#ffb300'; g.shadowBlur = 10; g.fillStyle = '#ffd700'; g.strokeStyle = '#5a3a00'; g.lineWidth = 2; g.beginPath(); g.moveTo(v.x - 9, ay - 10); g.lineTo(v.x + 9, ay - 10); g.lineTo(v.x, ay); g.closePath(); g.fill(); g.stroke(); g.restore(); }
      if (o.pl && e.alive && !e.away) { g.save(); g.globalCompositeOperation = 'lighter'; const hl = g.createRadialGradient(v.x, v.y + 10, 4, v.x, v.y + 10, 60); hl.addColorStop(0, 'rgba(255,210,140,0.16)'); hl.addColorStop(1, 'rgba(255,210,140,0)'); g.fillStyle = hl; g.beginPath(); g.arc(v.x, v.y + 10, 60, 0, 7); g.fill(); g.restore(); }
      const small = key === 'arena' ? 0.68 : 1, sink = o.pl && s.tiles[e.y] && s.tiles[e.y][e.x] === 6 ? 12 + Math.sin(t * 2) * 2 : 0;
      g.save(); g.translate(x, y + sink); if (small !== 1) g.scale(small, small);
      if (!o.pl && !o.npc && e.chief && e.alive) this.bossAura(g, e, t, x, y);
      if (o.pl && e.riding && e.pet && e.alive) { // riding your dragon!
        g.save(); g.translate(0, 10); g.scale(0.95, 0.95); this.drawDragonTex(g, { id: e.id + 'mount', tribe: e.pet.tribe, status: {}, alive: true, hp: 1, maxHp: 1, name: '', petMini: true }, t, e.look); g.restore();
        g.save(); g.translate(0, -24); this.drawPlayer(g, e, 0, 0, t); g.restore();
      } else if (o.pl) { this.drawPet(g, e, 0, 0, t); this.drawPlayer(g, e, 0, 0, t); if (e.companion && e.alive) { g.font = '14px sans-serif'; g.textAlign = 'center'; g.fillText('🤝', 22, -40); } }
      else if (o.npc || e.kind !== 'dragon') this.drawPerson(g, e, 0, 0, t, !!o.npc);
      else { if ((e.legendDragon || e.tribe === 'origin') && e.alive) { const pul = 0.5 + 0.5 * Math.sin(t * 3), god = e.tribe === 'origin'; g.save(); g.globalCompositeOperation = 'lighter';
          const lg = g.createRadialGradient(0, -10, 10, 0, -10, god ? 110 : 80); lg.addColorStop(0, god ? `rgba(255,240,180,${0.45 + 0.2 * pul})` : `rgba(255,60,90,${0.3 + 0.15 * pul})`); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.beginPath(); g.arc(0, -10, god ? 110 : 80, 0, 7); g.fill(); g.restore();
          g.font = '22px sans-serif'; g.textAlign = 'center'; g.fillText(god ? '☀️' : '👑', 0, (god ? -96 : -78) + pul * -4); g.scale(god ? 1.55 : 1.3, god ? 1.55 : 1.3);
          if (Math.random() < 0.15) this.parts.push({ x: x + (Math.random() - .5) * 80, y: y + (Math.random() - .5) * 60, vx: 0, vy: -0.8, life: 30, max: 30, color: god ? '#fff3a0' : '#ff6b8a', size: 2.5, type: 'spark' }); }
        if (e.elite && e.alive) { const pul = 0.5 + 0.5 * Math.sin(t * 4); g.save(); g.globalCompositeOperation = 'lighter'; const eg = g.createRadialGradient(0, -6, 6, 0, -6, 58); eg.addColorStop(0, `rgba(255,215,0,${0.25 + 0.15 * pul})`); eg.addColorStop(1, 'rgba(255,215,0,0)'); g.fillStyle = eg; g.beginPath(); g.arc(0, -6, 58, 0, 7); g.fill(); g.restore();
          g.strokeStyle = `rgba(255,215,0,${0.6 + 0.4 * pul})`; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 22, 34 + pul * 4, 10, 0, 0, 7); g.stroke(); g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText('⭐', 0, -58 + pul * -3); }
        if (MAPS[s.map].snow && e.alive) { g.fillStyle = 'rgba(30,50,90,0.38)'; g.beginPath(); g.ellipse(0, 24, 38, 11, 0, 0, 7); g.fill(); g.save(); g.shadowColor = 'rgba(20,40,90,0.9)'; g.shadowBlur = 10; this.drawDragon(g, e, 0, 0, t); g.restore(); } else this.drawDragon(g, e, 0, 0, t); if (e.collar && e.alive) { g.strokeStyle = `rgba(255,60,60,${0.6 + 0.4 * Math.sin(t * 10)})`; g.lineWidth = 4; g.beginPath(); g.ellipse(-12, -20, 12, 5, 0, 0, 7); g.stroke();
        if (Math.random() < 0.15) this.parts.push({ x: x - 12 + (Math.random() - .5) * 20, y: y - 20, vx: (Math.random() - .5) * 2, vy: -1, life: 10, max: 10, color: '#7df9ff', size: 2, type: 'spark' }); } }
      g.restore();
      if (sink) { g.fillStyle = '#c9a25a'; g.beginPath(); g.ellipse(x, y + 22, 26, 9, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(120,80,30,0.6)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y + 22, 18 + Math.sin(t * 4) * 3, 6, 0, 0, 7); g.stroke(); }
      this.ambient(e, v.x, v.y);
    }
    this.drawParticles(g, t);
    this.ambience(g, s, key, t);
    this.drawOverlay(g, s, key, t);
    if (s.phase === 'battle' || s.enemies.some(e => e.chief && e.alive)) this.bossBar(g, s, t);
  }

  // 👑 bosses: glowing rune circle, and a burning red aura in BOSS RAGE
  bossAura(g, e, t, ex, ey) {
    const pul = 0.5 + 0.5 * Math.sin(t * 4), rage = e.rage || e.enraged;
    g.save(); g.translate(0, 22); g.scale(1, 0.36); g.rotate(t * 0.6);
    g.strokeStyle = rage ? `rgba(255,60,40,${0.55 + 0.35 * pul})` : `rgba(190,120,255,${0.35 + 0.25 * pul})`; g.lineWidth = 3;
    g.beginPath(); g.arc(0, 0, 50, 0, 7); g.stroke(); g.setLineDash([10, 8]); g.beginPath(); g.arc(0, 0, 42, 0, 7); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(Math.cos(a) * 42, Math.sin(a) * 42); g.lineTo(Math.cos(a + 1.05) * 42, Math.sin(a + 1.05) * 42); g.stroke(); }
    g.restore();
    if (rage) { g.save(); g.globalCompositeOperation = 'lighter'; const r = 70 + pul * 10, gr = g.createRadialGradient(0, -10, 8, 0, -10, r);
      gr.addColorStop(0, `rgba(255,70,30,${0.35 + 0.2 * pul})`); gr.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, -10, r, 0, 7); g.fill(); g.restore();
      if (Math.random() < 0.5) { this.parts.push({ x: ex + (Math.random() - .5) * 70, y: ey + 10, vx: (Math.random() - .5) * 0.6, vy: -1.5 - Math.random() * 1.5, life: 35, max: 35, color: Math.random() < 0.5 ? '#ff5a1f' : '#ffcf4a', size: 3, type: 'spark' }); } }
  }
  // 👑 big boss health bar at the top of the battle map
  bossBar(g, s, t) {
    const b = s.enemies.find(e => e.chief && e.alive && e.hostile !== false); if (!b || s.pvp) return;
    const W = COLS * TS, w = Math.min(560, W * 0.6), x = (W - w) / 2, y = 16, f = Math.max(0, b.hp / b.maxHp), rage = b.rage || b.enraged;
    const tr = this.trail || (this.trail = {}); let lag = tr['bb' + b.id]; if (lag === undefined || lag < f) lag = f; else lag += (f - lag) * 0.03; tr['bb' + b.id] = lag;
    g.save(); g.globalAlpha = 0.92;
    g.fillStyle = 'rgba(10,5,5,0.78)'; this.rr(g, x - 6, y - 4, w + 12, 30, 9); g.fill(); g.strokeStyle = rage ? `rgba(255,70,40,${0.7 + 0.3 * Math.sin(t * 8)})` : '#c9973a'; g.lineWidth = 2; g.stroke();
    if (lag > f) { g.fillStyle = '#fff1c1'; this.rr(g, x, y + 10, w * lag, 12, 5); g.fill(); }
    if (f > 0) { const gr = g.createLinearGradient(0, y + 10, 0, y + 22); gr.addColorStop(0, rage ? '#ff7a4d' : '#e0457b'); gr.addColorStop(1, rage ? '#9e1a0a' : '#7a1238'); g.fillStyle = gr; this.rr(g, x, y + 10, Math.max(10, w * f), 12, 5); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + 4, y + 11, Math.max(0, w * f - 8), 2);
      const sx = x + ((t * 120) % (w + 80)) - 40; if (sx < x + w * f - 10) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(Math.max(x, sx), y + 10, 10, 12); } }
    if (b.shield > 0) { g.fillStyle = '#7fd3ff'; g.fillRect(x, y + 23, Math.min(w, w * b.shield / b.maxHp), 2); }
    g.font = 'bold 12px Georgia, serif'; g.textAlign = 'left'; g.fillStyle = rage ? '#ffb199' : '#ffd166'; g.fillText(`${b.legendDragon ? '🐉 ' : '👑 '}${b.name}${rage ? '  💢 RAGE' : ''}`, x + 2, y + 6);
    g.textAlign = 'right'; g.fillStyle = '#fff'; g.fillText(`${Math.max(0, b.hp)} / ${b.maxHp}`, x + w - 2, y + 6);
    g.restore();
  }

  ambience(g, s, key, t) { // ✨ better graphics: weather, cave darkness and a soft vignette
    const W = COLS * TS, H = ROWS * TS, M = MAPS[s.map] || {}, st = (M.stages || [])[s.stage] || {};
    if (M.snow) { // footprints in the snow, breath clouds, dragon shadows, baby snow dragons
      this.prints = this.prints || []; const now = this.now();
      for (const e of s.players.concat(s.enemies)) { if (!e.alive || !this.vis[e.id]) continue; const v = this.vis[e.id], lp = this.lastPrint || (this.lastPrint = {}), o = lp[e.id];
        if (o && Math.hypot(v.x - o.x, v.y - o.y) > 18) { this.prints.push({ x: v.x, y: v.y + 22, t0: now, big: e.kind === 'dragon', side: (o.n = (o.n || 0) + 1) % 2 }); lp[e.id] = { x: v.x, y: v.y, n: o.n }; } else if (!o) lp[e.id] = { x: v.x, y: v.y, n: 0 };
        if (!st.cave && Math.random() < 0.012) this.parts.push({ x: v.x + (e.kind === 'dragon' ? -26 : 6), y: v.y - (e.kind === 'dragon' ? 28 : 26), vx: (Math.random() - .5) * 0.4, vy: -0.35, life: 40, max: 40, color: 'rgba(255,255,255,0.55)', size: 3, type: 'dot', grow: 0.12 }); }
      this.prints = this.prints.filter(p => now - p.t0 < 9000).slice(-160);
      for (const p of this.prints) { const a = 0.4 * (1 - (now - p.t0) / 9000); g.fillStyle = `rgba(110,140,180,${a})`; const o = p.side ? 5 : -5;
        if (p.big) { for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(p.x + o + (k - 1) * 4, p.y - 4, 2, 4, (k - 1) * 0.4, 0, 7); g.fill(); } } else { g.beginPath(); g.ellipse(p.x + o, p.y, 4, 2.4, 0, 0, 7); g.fill(); } }
      if (!st.cave) { const cyc = (now / 1000) % 14; if (cyc < 4) { const k = cyc / 4, sx = -200 + k * (W + 400), sy = H * 0.3 + Math.sin(this.shadowSeed = (this.shadowSeed || 1)) * H * 0.2;
        g.save(); g.translate(sx, sy); g.fillStyle = 'rgba(20,30,60,0.22)'; g.beginPath(); g.ellipse(0, 0, 80, 22, 0, 0, 7); g.fill();
        const flap = Math.sin(now / 160) * 20; g.beginPath(); g.moveTo(-10, -6); g.quadraticCurveTo(10, -70 - flap, 60, -60 - flap); g.lineTo(20, 0); g.fill(); g.beginPath(); g.moveTo(-10, 6); g.quadraticCurveTo(10, 70 + flap, 60, 60 + flap); g.lineTo(20, 0); g.fill();
        g.beginPath(); g.moveTo(70, 0); g.lineTo(110, -6); g.lineTo(110, 6); g.fill(); g.beginPath(); g.moveTo(-70, 0); g.quadraticCurveTo(-130, 20, -170, 0); g.lineWidth = 8; g.strokeStyle = 'rgba(20,30,60,0.2)'; g.stroke(); g.restore(); }
        else if (cyc > 13.9) this.shadowSeed = Math.random() * 6; }
      if (key === 'village') { this.critters = this.critters || [0, 1, 2].map(i => ({ x: (3 + i * 4) * TS, y: 4.5 * TS, tx: 0, ty: 0, t: 0, tribe: ['snow', 'frostfang', 'aurora'][i] }));
        for (const c of this.critters) { if (now > c.t) { c.tx = (1 + Math.random() * 12) * TS; c.ty = (Math.random() < 0.5 ? 4.5 : 1 + Math.random() * 7) * TS; c.t = now + 3000 + Math.random() * 3000; }
          const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy); if (d > 2) { c.x += dx / d * 0.6; c.y += dy / d * 0.6; }
          const hop = d > 2 ? Math.abs(Math.sin(now / 120)) * -6 : 0; g.save(); g.translate(c.x, c.y + hop); g.scale(dx < 0 ? 0.26 : -0.26, 0.26);
          this.drawDragon(g, { id: 'critter' + c.tribe, tribe: c.tribe, status: {}, alive: true, hp: 1, maxHp: 1, name: '', petMini: true }, 0, 0, now / 1000); g.restore();
          if (Math.random() < 0.003) this.texts.push({ x: c.x, y: c.y - 24, text: pick(['❄️', '💙', 'rawr!', '✨']), color: '#dff1ff', t0: now, small: true }); } }
    }
    if (M.snow && !st.cave) { this.snow = this.snow || Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 0.5 + Math.random(), r: 1 + Math.random() * 2.5 }));
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (const f of this.snow) { f.y += f.v; f.x += Math.sin(t + f.y / 40) * 0.4; if (f.y > H) { f.y = -5; f.x = Math.random() * W; } g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); } }
    if (st.cave && s.phase !== 'lobby') { // dark cave: only light around the heroes, Ember and crystals
      const c = this.caveCv || (this.caveCv = document.createElement('canvas')); c.width = W; c.height = H; const cg = c.getContext('2d');
      cg.fillStyle = 'rgba(5,3,15,0.82)'; cg.fillRect(0, 0, W, H); cg.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r) => { const gr = cg.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cg.fillStyle = gr; cg.beginPath(); cg.arc(x, y, r, 0, 7); cg.fill(); };
      for (const p of s.players) if (p.alive && !p.away && this.vis[p.id]) hole(this.vis[p.id].x, this.vis[p.id].y, 150);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (s.deco[y][x] === 'crystal') hole(x * TS + 32, y * TS + 32, 60 + Math.sin(t * 2 + x) * 6);
      if (s.exit && s.exitOpen) hole(s.exit.x * TS + 32, s.exit.y * TS + 32, 80);
      g.drawImage(c, 0, 0);
    }
    if (key === 'village' && M.snow) { g.fillStyle = 'rgba(200,225,255,0.10)'; g.fillRect(0, 0, W, H); }
    // ✨ floating light motes (embers, bubbles, fireflies or golden dust) and soft sun rays
    if (!M.snow && s.phase !== 'lobby') {
      const kind = ['volcano', 'desert', 'darkpeak', 'battlefield'].includes(key) ? 'ember' : ['pond', 'seakingdom'].includes(key) || key === 'ship' && s.stage > 0 ? 'bubble' : ['forest', 'village', 'school', 'school2'].includes(key) ? 'fly' : 'dust';
      if (!this.motes || this.moteKind !== kind) { this.moteKind = kind; this.motes = Array.from({ length: 34 }, () => ({ x: Math.random() * W, y: Math.random() * H, p: Math.random() * 7, s: 0.3 + Math.random() * 0.7 })); }
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const m of this.motes) {
        if (kind === 'ember') { m.y -= m.s * 0.9; m.x += Math.sin(t + m.p) * 0.4; } else if (kind === 'bubble') { m.y -= m.s * 0.7; m.x += Math.sin(t * 2 + m.p) * 0.3; } else { m.x += Math.sin(t * 0.5 + m.p) * 0.35; m.y += Math.cos(t * 0.4 + m.p) * 0.3 - 0.05; }
        if (m.y < -10) { m.y = H + 5; m.x = Math.random() * W; } if (m.y > H + 10) m.y = -5; if (m.x < -10) m.x = W + 5; if (m.x > W + 10) m.x = -5;
        const a = 0.35 + 0.35 * Math.sin(t * 2 + m.p * 3);
        if (kind === 'bubble') { g.strokeStyle = `rgba(200,240,255,${a})`; g.lineWidth = 1; g.beginPath(); g.arc(m.x, m.y, 2 + m.s * 3, 0, 7); g.stroke(); continue; }
        const col = kind === 'ember' ? `255,${120 + (m.p * 20 | 0)},40` : kind === 'fly' ? '200,255,120' : '255,225,150', r = kind === 'ember' ? 2 : 2.5 + m.s * 2;
        const gr = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, r * 3); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.beginPath(); g.arc(m.x, m.y, r * 3, 0, 7); g.fill(); }
      if (!st.cave && !['lab', 'ship', 'seakingdom'].includes(key)) { // gentle sun rays from the top-left
        for (let i = 0; i < 4; i++) { const x0 = W * (0.1 + i * 0.22) + Math.sin(t * 0.3 + i) * 30, a = 0.035 + 0.02 * Math.sin(t * 0.7 + i * 2);
          const gr = g.createLinearGradient(x0, 0, x0 + H * 0.5, H); gr.addColorStop(0, `rgba(255,240,200,${a})`); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr;
          g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + 70, 0); g.lineTo(x0 + 70 + H * 0.5, H); g.lineTo(x0 + H * 0.5 - 40, H); g.closePath(); g.fill(); } }
      g.restore();
    }
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.32)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }
  drawMap(g, s, key, t) {
    const W = COLS * TS, H = ROWS * TS;
    if (key === 'ship') {
      if (s.stage === 0) { // inside the hull: dark ribs instead of sea
        g.fillStyle = '#1a0f08'; g.fillRect(0, 0, W, H);
        g.strokeStyle = '#3a2414'; g.lineWidth = 10; for (let x = 20; x < W; x += 56) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 10, H / 2, x, H); g.stroke(); }
      } else {
        g.fillStyle = '#0b3d62'; g.fillRect(0, 0, W, H);
        g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2;
        for (let i = 0; i < 14; i++) { g.beginPath(); for (let x = 0; x <= W; x += 16) g.lineTo(x, i * 45 + Math.sin(x / 40 + t * 2 + i) * 5); g.stroke(); }
        // hull shadow / outline so the whole ship shows
        g.fillStyle = 'rgba(0,0,0,0.35)';
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (s.tiles[y][x] !== 3) g.fillRect(x * TS + 6, y * TS + 8, TS, TS);
      }
      const base = ['#4a3020', '#6e4a2c', '#8f6440'][s.stage % 3];
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (s.tiles[y][x] === 3) continue;
        g.fillStyle = base; g.fillRect(x * TS, y * TS, TS, TS);
        for (let k = 0; k < 4; k++) { g.fillStyle = (x * 7 + y * 3 + k) % 3 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.04)'; g.fillRect(x * TS, y * TS + k * 16, TS, 15); }
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x * TS + ((y % 2) ? 20 : 44), y * TS, 2, TS);
      }
      // rails
      g.strokeStyle = '#2b1a0e'; g.lineWidth = 6;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (s.tiles[y][x] === 3) continue;
        const v = (xx, yy) => xx < 0 || yy < 0 || xx >= COLS || yy >= ROWS || s.tiles[yy][xx] === 3;
        g.beginPath();
        if (v(x, y - 1)) { g.moveTo(x * TS, y * TS + 3); g.lineTo(x * TS + TS, y * TS + 3); }
        if (v(x, y + 1)) { g.moveTo(x * TS, y * TS + TS - 3); g.lineTo(x * TS + TS, y * TS + TS - 3); }
        if (v(x + 1, y)) { g.moveTo(x * TS + TS - 3, y * TS); g.lineTo(x * TS + TS - 3, y * TS + TS); }
        if (v(x - 1, y)) { g.moveTo(x * TS + 3, y * TS); g.lineTo(x * TS + 3, y * TS + TS); }
        g.stroke();
      }
    } else if (key === 'pond') {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const tt = s.tiles[y][x], X = x * TS, Y = y * TS;
        g.fillStyle = (x + y) % 2 ? '#56632f' : '#4f5c2b'; g.fillRect(X, Y, TS, TS);
        if (tt === 2) { g.fillStyle = '#5b3a1e'; g.beginPath(); g.ellipse(X + 32, Y + 32, 34, 28, 0, 0, 7); g.fill(); g.fillStyle = '#6e4826'; g.beginPath(); g.ellipse(X + 26, Y + 28, 14, 9, 0, 0, 7); g.fill();
          const b = (t * 0.7 + x * 0.37 + y * 0.53) % 1; g.strokeStyle = `rgba(160,120,70,${1 - b})`; g.lineWidth = 1.5; g.beginPath(); g.arc(X + 40, Y + 38, 2 + b * 7, 0, 7); g.stroke(); }
        if (tt === 4) { g.fillStyle = '#2f5d50'; g.fillRect(X, Y, TS, TS); g.strokeStyle = 'rgba(200,255,230,0.25)'; g.lineWidth = 1.5;
          const r = ((t * 15 + x * 13 + y * 7) % 30); g.beginPath(); g.ellipse(X + 32, Y + 32, r, r * 0.5, 0, 0, 7); g.stroke();
          if ((x + y) % 2) { g.fillStyle = '#3e8e41'; g.beginPath(); g.arc(X + 20, Y + 22, 8, 0.4, 6.0); g.lineTo(X + 20, Y + 22); g.fill(); } }
      }
    } else if (key === 'stronghold') {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const X = x * TS, Y = y * TS;
        g.fillStyle = (x + y) % 2 ? '#3b3a4a' : '#34333f'; g.fillRect(X, Y, TS, TS);
        g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 2; g.strokeRect(X + 1, Y + 1, TS - 2, TS - 2);
        if ((x * 3 + y * 5) % 7 === 0) { g.fillStyle = 'rgba(120,80,200,0.12)'; g.fillRect(X + 8, Y + 8, 20, 10); }
      }
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (s.tiles[y][x] === 3) { // the abyss under the Night Bridge
        g.fillStyle = '#07060d'; g.fillRect(x * TS, y * TS, TS, TS); if ((x + y + Math.floor(t * 2)) % 7 === 0) { g.fillStyle = 'rgba(170,120,255,0.25)'; g.fillRect(x * TS + 20, y * TS + 20, 3, 3); } }
      if (MAPS[s.map].stages[s.stage] && MAPS[s.map].stages[s.stage].boss) { // swirling time energy
        const cx = 7.5 * TS, cy = 4.5 * TS; g.save(); g.translate(cx, cy); g.rotate(t * 0.5);
        for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.strokeStyle = `rgba(170,120,255,${0.15 + 0.1 * Math.sin(t * 2 + i)})`; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 150 + i * 20, 0, 1.4); g.stroke(); }
        g.restore();
      }
    } else if (key === 'school') {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const X = x * TS, Y = y * TS;
        g.fillStyle = (x + y) % 2 ? '#d9dee3' : '#c9d1d8'; g.fillRect(X, Y, TS, TS);
        g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 1; g.strokeRect(X, Y, TS, TS);
      }
      g.fillStyle = 'rgba(40,90,160,0.18)'; g.fillRect(0, 3.5 * TS, W, 2 * TS); // hallway carpet stripe
      g.fillStyle = '#1b4f72'; g.font = 'bold 14px sans-serif'; g.textAlign = 'left';
      g.fillText(`YORKSON CREEK MIDDLE • FLOOR ${s.stage + 1} • DAY ${s.day || 1}`, 12, 1.4 * TS);
    } else if (key === 'village') {
      const snowV = MAPS[s.map].snow; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { g.fillStyle = snowV ? ((x + y) % 2 ? '#e6eef6' : '#dbe6f0') : (x + y) % 2 ? '#62a043' : '#5a983c'; g.fillRect(x * TS, y * TS, TS, TS); }
      if (MAPS[s.map].npcKey === 'frost') { // a round stone plaza around the frozen pond, with paths to the gate
        g.fillStyle = '#9fb0c0'; g.beginPath(); g.ellipse(7 * TS, 5 * TS, 4.2 * TS, 3.1 * TS, 0, 0, 7); g.fill();
        g.fillStyle = '#b8c6d4'; g.beginPath(); g.ellipse(7 * TS, 5 * TS, 3.6 * TS, 2.5 * TS, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(80,100,120,0.35)'; g.lineWidth = 1; for (let r = 0.8; r < 3.6; r += 0.7) { g.beginPath(); g.ellipse(7 * TS, 5 * TS, r * TS, r * 0.7 * TS, 0, 0, 7); g.stroke(); }
        g.fillStyle = '#9fb0c0'; g.fillRect(10 * TS, 4 * TS + 10, 4 * TS, TS - 20); g.fillRect(0, 4 * TS + 10, 3.5 * TS, TS - 20);
      } else { g.fillStyle = snowV ? '#a8b8c8' : '#b8935a'; g.fillRect(0, 4 * TS + 8, W, TS - 16); g.fillRect(3 * TS + 8, 0, TS - 16, H); g.fillRect(8 * TS + 8, 0, TS - 16, H); }
      g.fillStyle = 'rgba(0,0,0,0.07)'; for (let x = 0; x < W; x += 30) g.fillRect(x, 4 * TS + 30, 12, 4);
    } else if (key === 'forest') {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const X = x * TS, Y = y * TS, tt = s.tiles[y][x];
        g.fillStyle = (x + y) % 2 ? '#2f6b2a' : '#2a6326'; g.fillRect(X, Y, TS, TS);
        if ((x * 5 + y * 3) % 4 === 0) { g.fillStyle = '#3f8a36'; g.beginPath(); g.arc(X + 20, Y + 40, 6, 0, 7); g.arc(X + 44, Y + 18, 4, 0, 7); g.fill(); }
        if (tt === 2) { g.fillStyle = '#4a3a1e'; g.beginPath(); g.ellipse(X + 32, Y + 32, 30, 22, 0, 0, 7); g.fill(); const b = (t * 0.7 + x * 0.4) % 1; g.strokeStyle = `rgba(160,120,70,${1 - b})`; g.beginPath(); g.arc(X + 36, Y + 34, 2 + b * 8, 0, 7); g.stroke(); } }
      g.fillStyle = 'rgba(255,255,180,0.07)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(150 + i * 230 + Math.sin(t / 3 + i) * 20, 0); g.lineTo(230 + i * 230, 0); g.lineTo(130 + i * 230, H); g.lineTo(60 + i * 230, H); g.fill(); }
      if (Math.random() < 0.25) this.parts.push({ x: Math.random() * W, y: -5, vx: 0.6, vy: 1.2, life: 220, max: 220, color: pick(['#6ab04c', '#badc58', '#e1b12c']), size: 3, type: 'leaf' });
    } else if (key === 'tower') {
      const fl = s.stage + 1, sky = Math.min(1, fl / 15);
      g.fillStyle = `rgb(${40 + sky * 80},${50 + sky * 110},${90 + sky * 140})`; g.fillRect(0, 0, W, H); // sky outside gets brighter as you climb
      for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,255,255,0.5)'; const cx = ((i * 230 + t * (8 + fl)) % (W + 200)) - 100; g.beginPath(); g.ellipse(cx, 30 + (i % 2) * (H - 60), 70, 14, 0, 0, 7); g.fill(); }
      g.fillStyle = '#4b4452'; g.beginPath(); g.ellipse(W / 2, H / 2, 7.3 * TS * 0.98, 4.7 * TS * 0.98, 0, 0, 7); g.fill();
      g.save(); g.beginPath(); g.ellipse(W / 2, H / 2, 7.3 * TS * 0.9, 4.7 * TS * 0.9, 0, 0, 7); g.clip();
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { g.fillStyle = (x + y) % 2 ? '#6e6676' : '#665e6e'; g.fillRect(x * TS, y * TS, TS, TS); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.strokeRect(x * TS + 1, y * TS + 1, TS - 2, TS - 2); }
      g.strokeStyle = 'rgba(255,215,0,0.25)'; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, H / 2, 70, 0, 7); g.stroke();
      g.restore();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = W / 2 + Math.cos(a) * 7.3 * TS * 0.94, y = H / 2 + Math.sin(a) * 4.7 * TS * 0.94; // wall torches
        g.fillStyle = `rgba(255,170,60,${0.25 + 0.1 * Math.sin(t * 8 + i)})`; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText('🔥', x, y + 6); }
      g.font = 'bold 16px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#ffd700'; g.fillText(`🗼 FLOOR ${fl} / 15`, W / 2, H / 2 + 6);
      if (fl > 8 && Math.random() < 0.3) this.parts.push({ x: -5, y: Math.random() * H, vx: 5 + Math.random() * 3, vy: (Math.random() - .5), life: 150, max: 150, color: 'rgba(255,255,255,0.5)', size: 1.5, type: 'dot' });
    } else if (key === 'darkpeak') {
      g.fillStyle = '#17122a'; g.fillRect(0, 0, W, H);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const X = x * TS, Y = y * TS; g.fillStyle = (x + y) % 2 ? '#2a2340' : '#251f3a'; g.fillRect(X, Y, TS, TS);
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.strokeRect(X + 1, Y + 1, TS - 2, TS - 2);
        if ((x * 5 + y * 3) % 9 === 0) { g.fillStyle = 'rgba(160,120,255,0.15)'; g.beginPath(); g.arc(X + 32, Y + 32, 10, 0, 7); g.fill(); } }
      for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(230,230,255,${0.16 + 0.05 * Math.sin(t + i)})`; g.beginPath(); g.arc(W - 90 - i * 110, 40 + i * 8, 22 - i * 4, 0, 7); g.fill(); } // the three moons
      if (Math.random() < 0.3) this.parts.push({ x: Math.random() * W, y: H + 5, vx: (Math.random() - .5) * 0.5, vy: -1 - Math.random(), life: 140, max: 140, color: pick(['#8a5cff', '#c9a0ff', '#4b2a8a']), size: 2, type: 'spark' });
    } else if (key === 'volcano') {
      g.fillStyle = '#1a0c08'; g.fillRect(0, 0, W, H);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const X = x * TS, Y = y * TS, tt = s.tiles[y][x];
        if (tt === 3) { g.fillStyle = `rgb(${200 + 40 * Math.sin(t * 2 + x)},${70 + 30 * Math.sin(t * 3 + y)},10)`; g.fillRect(X, Y, TS, TS); continue; } // lava river
        g.fillStyle = (x + y) % 2 ? '#3a2a24' : '#33241f'; g.fillRect(X, Y, TS, TS);
        g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 2; g.strokeRect(X + 1, Y + 1, TS - 2, TS - 2);
        if ((x * 7 + y * 5) % 6 === 0) { g.strokeStyle = `rgba(255,110,0,${0.3 + 0.2 * Math.sin(t * 3 + x)})`; g.beginPath(); g.moveTo(X + 10, Y + 20); g.lineTo(X + 30, Y + 34); g.lineTo(X + 48, Y + 30); g.stroke(); } }
      g.fillStyle = `rgba(255,60,0,${0.06 + 0.04 * Math.sin(t * 2)})`; g.fillRect(0, 0, W, H);
      if (Math.random() < 0.5) this.parts.push({ x: Math.random() * W, y: H + 5, vx: (Math.random() - .5), vy: -1.2 - Math.random() * 2, life: 120, max: 120, color: pick(['#ff7b00', '#ffcc00', '#ff3b00']), size: 2, type: 'spark' });
    } else if (key === 'seakingdom') {
      const deep = s.stage >= 2 ? 0.55 : s.stage === 1 ? 0.3 : 0;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const X = x * TS, Y = y * TS;
        g.fillStyle = s.stage === 1 ? ((x + y) % 2 ? '#3d6f7a' : '#386873') : ((x + y) % 2 ? '#d8c58e' : '#d0bc85'); g.fillRect(X, Y, TS, TS);
        if (s.stage === 1) { g.strokeStyle = 'rgba(255,215,0,0.2)'; g.lineWidth = 2; g.strokeRect(X + 3, Y + 3, TS - 6, TS - 6); }
        else if ((x * 3 + y * 7) % 5 === 0) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(X + 20, Y + 40, 3, 0, 7); g.arc(X + 44, Y + 20, 2, 0, 7); g.fill(); } }
      g.fillStyle = `rgba(10,${70 - deep * 50},${130 - deep * 60},${0.38 + deep * 0.3})`; g.fillRect(0, 0, W, H); // the water
      g.fillStyle = 'rgba(180,240,255,0.08)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(100 + i * 200 + Math.sin(t / 2 + i) * 30, 0); g.lineTo(170 + i * 200, 0); g.lineTo(120 + i * 200, H); g.lineTo(60 + i * 200, H); g.fill(); } // light rays
      if (Math.random() < 0.35) this.parts.push({ x: Math.random() * W, y: H + 5, vx: Math.sin(t) * 0.3, vy: -1 - Math.random(), life: 200, max: 200, color: 'rgba(220,250,255,0.7)', size: 1.5 + Math.random() * 2, type: 'dot' });
    } else if (key === 'frost') {
      const cave = s.stage === 1, lake = s.stage === 2;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const X = x * TS, Y = y * TS;
        if (cave) { g.fillStyle = (x + y) % 2 ? '#2a2440' : '#251f3a'; g.fillRect(X, Y, TS, TS); if ((x * 7 + y * 3) % 5 === 0) { g.fillStyle = 'rgba(150,120,255,0.15)'; g.beginPath(); g.arc(X + 20, Y + 30, 8, 0, 7); g.fill(); } continue; }
        if (lake && x > 1 && x < 12 && y > 0 && y < 8) { g.fillStyle = (x + y) % 2 ? '#a8d8f0' : '#9cd0ea'; g.fillRect(X, Y, TS, TS); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(X + 8 + (x * 13) % 30, Y + 10); g.lineTo(X + 30 + (y * 11) % 20, Y + 40); g.stroke(); continue; }
        g.fillStyle = (x + y) % 2 ? '#eef4fa' : '#e2ebf4'; g.fillRect(X, Y, TS, TS);
        if ((x * 5 + y * 7) % 6 === 0) { g.fillStyle = 'rgba(160,190,220,0.35)'; g.beginPath(); g.ellipse(X + 30, Y + 40, 18, 6, 0, 0, 7); g.fill(); } }
      if (!cave) { // ❄️ snowdrifts, old footprints, glints and snowbanks
        const rr = (n => () => { n = (n * 9301 + 49297) % 233280; return n / 233280; })(17 + s.stage * 5);
        for (let i = 0; i < 16; i++) { const dx = rr() * W, dy = rr() * H, dw = 30 + rr() * 50; if (lake && dx > 2 * TS && dx < 12 * TS && dy > TS && dy < 8 * TS) continue;
          g.fillStyle = 'rgba(140,170,210,0.35)'; g.beginPath(); g.ellipse(dx + 4, dy + 6, dw, dw * 0.32, 0, 0, 7); g.fill();
          g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(dx, dy, dw, dw * 0.3, 0, 0, 7); g.fill(); }
        let fx = rr() * W * 0.3, fy = H * 0.3 + rr() * H * 0.4; g.fillStyle = 'rgba(120,150,190,0.35)';
        for (let i = 0; i < 26; i++) { fx += 22 + rr() * 6; fy += (rr() - 0.5) * 14; const side = i % 2 ? 5 : -5; g.beginPath(); g.ellipse(fx, fy + side, 4, 2.6, 0.2, 0, 7); g.fill(); }
        for (let i = 0; i < 26; i++) { const gx = rr() * W, gy = rr() * H, a = Math.max(0, Math.sin(t * 3 + i * 1.7)); if (a < 0.6) continue;
          g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(gx - 4 * a, gy - 0.6, 8 * a, 1.2); g.fillRect(gx - 0.6, gy - 4 * a, 1.2, 8 * a); }
        const bank = g.createLinearGradient(0, 0, 0, 26); bank.addColorStop(0, 'rgba(255,255,255,0.95)'); bank.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = bank; g.fillRect(0, 0, W, 26);
        const bank2 = g.createLinearGradient(0, H - 26, 0, H); bank2.addColorStop(0, 'rgba(255,255,255,0)'); bank2.addColorStop(1, 'rgba(255,255,255,0.95)'); g.fillStyle = bank2; g.fillRect(0, H - 26, W, 26);
        for (let i = 0; i < 3; i++) { const wy = (i * 211 + t * 25) % H, wx = (t * (120 + i * 40) + i * 300) % (W + 400) - 200; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + 60, wy - 8, wx + 140, wy); g.stroke(); }
      }
      if (lake) { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3; g.strokeRect(2 * TS, TS, 10 * TS, 7 * TS);
        g.strokeStyle = 'rgba(90,140,190,0.5)'; g.lineWidth = 1.2; for (let i = 0; i < 6; i++) { const cx = (3 + i * 1.6) * TS, cy = (2 + (i * 3) % 5) * TS; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 26, cy + 14); g.lineTo(cx + 18, cy + 34); g.moveTo(cx + 26, cy + 14); g.lineTo(cx + 46, cy + 8); g.stroke(); } }
      if (lake) { const sh = (t * 40) % (W + 200) - 100; g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(sh, 0); g.lineTo(sh + 60, 0); g.lineTo(sh - 100, H); g.lineTo(sh - 160, H); g.fill(); }
    } else if (key === 'skytemple') {
      const sk = g.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, '#ffe8b0'); sk.addColorStop(1, '#ffb36b'); g.fillStyle = sk; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,0.75)'; const cx = ((i * 190 + t * 12) % (W + 240)) - 120; g.beginPath(); g.ellipse(cx, i % 2 ? 18 : H - 18, 90, 26, 0, 0, 7); g.fill(); }
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { if (s.tiles[y][x] === 3) continue; const X = x * TS, Y = y * TS; g.fillStyle = (x + y) % 2 ? '#f6ecd8' : '#ece0c6'; g.fillRect(X, Y, TS, TS);
        g.strokeStyle = 'rgba(212,172,13,0.45)'; g.lineWidth = 1.5; g.strokeRect(X + 2, Y + 2, TS - 4, TS - 4); }
      g.save(); g.translate(W / 2, H / 2); g.rotate(t * 0.15); g.strokeStyle = 'rgba(255,215,0,0.35)'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(40, 0); g.lineTo(150, 0); g.stroke(); } g.restore();
      g.strokeStyle = 'rgba(255,215,0,0.5)'; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, H / 2, 120, 0, 7); g.stroke();
    } else if (key === 'lab') {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const X = x * TS, Y = y * TS; g.fillStyle = (x + y) % 2 ? '#5d6670' : '#566069'; g.fillRect(X, Y, TS, TS);
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.strokeRect(X + 1, Y + 1, TS - 2, TS - 2); g.fillStyle = 'rgba(255,255,255,0.15)'; for (const [cx, cy] of [[6, 6], [58, 6], [6, 58], [58, 58]]) g.fillRect(X + cx - 1, Y + cy - 1, 3, 3); }
      g.fillStyle = 'rgba(255,220,80,0.25)'; for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 4.5 * TS - 6); g.lineTo(x + 20, 4.5 * TS - 6); g.lineTo(x + 30, 4.5 * TS + 6); g.lineTo(x + 10, 4.5 * TS + 6); g.fill(); }
      g.fillStyle = `rgba(255,40,40,${0.05 + 0.05 * Math.sin(t * 3)})`; g.fillRect(0, 0, W, H); // alarm lights
    } else if (key === 'battlefield') {
      g.fillStyle = '#3a2e26'; g.fillRect(0, 0, W, H);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { if ((x * 7 + y * 11) % 5 === 0) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x * TS + 30, y * TS + 34, 22, 10, 0.4, 0, 7); g.fill(); } }
      g.fillStyle = `rgba(255,80,0,${0.08 + 0.05 * Math.sin(t * 3)})`; g.fillRect(0, 0, W, H);
      if (Math.random() < 0.5) this.parts.push({ x: Math.random() * W, y: H + 5, vx: (Math.random() - .5), vy: -1.5 - Math.random() * 2, life: 120, max: 120, color: pick(['#ff7b00', '#ffcc00', '#ff3b00']), size: 2, type: 'spark' });
    } else if (typeof CW !== 'undefined' && CW[key]) { this.drawCrystalWorld(g, s, CW[key], t);
    } else if (key === 'arena') {
      g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, W, H);
      for (let ring = 3; ring >= 1; ring--) for (let i = 0; i < 70 + ring * 25; i++) { const a = i / (70 + ring * 25) * Math.PI * 2, rx = W / 2 + Math.cos(a) * (W / 2 - 4 - ring * 3), ry = H / 2 + Math.sin(a) * (H / 2 - 2 - ring * 3);
        g.fillStyle = ['#c9341c', '#ff6b2d', '#f2a33a', '#a52a1a', '#e05030'][(i + ring) % 5]; g.beginPath(); g.arc(rx, ry + Math.sin(t * 6 + i + ring) * 2, 4 + ring, 0, 7); g.fill(); }
      // crowd of tiny SkyWings in the stands
      for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2, rx = W / 2 + Math.cos(a) * (W / 2 - 14), ry = H / 2 + Math.sin(a) * (H / 2 - 12);
        g.fillStyle = ['#c9341c', '#ff6b2d', '#f2a33a', '#a52a1a'][i % 4]; g.beginPath(); g.arc(rx, ry + Math.sin(t * 6 + i) * 2, 6, 0, 7); g.fill(); }
      g.save(); g.beginPath(); g.ellipse(W / 2, H / 2, 7.2 * TS * 0.93, 4.6 * TS * 0.93, 0, 0, 7); g.clip();
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { g.fillStyle = (x + y) % 2 ? '#e7c98a' : '#e0c080'; g.fillRect(x * TS, y * TS, TS, TS); }
      g.strokeStyle = 'rgba(150,40,20,0.25)'; g.lineWidth = 3; g.beginPath(); g.arc(W / 2, H / 2, 90, 0, 7); g.stroke();
      g.restore();
      g.strokeStyle = '#5b4632'; g.lineWidth = 10; g.beginPath(); g.ellipse(W / 2, H / 2, 7.2 * TS * 0.93, 4.6 * TS * 0.93, 0, 0, 7); g.stroke();
    } else {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const X = x * TS, Y = y * TS;
        if (s.tiles[y][x] === 6) { // quicksand pit
          g.fillStyle = '#c9a25a'; g.fillRect(X, Y, TS, TS); g.save(); g.translate(X + 32, Y + 32); g.rotate(t * 1.2);
          for (let r = 26; r > 4; r -= 6) { g.strokeStyle = `rgba(120,80,30,${0.25 + r / 120})`; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, 4.5); g.stroke(); }
          g.restore(); continue; }
        g.fillStyle = s.stage === 1 ? ((x + y) % 2 ? '#c99d55' : '#c39650') : ((x + y) % 2 ? '#e2b866' : '#dcb260'); g.fillRect(X, Y, TS, TS);
        g.strokeStyle = 'rgba(160,110,40,0.35)'; g.lineWidth = 2; g.beginPath();
        for (let k = 0; k <= TS; k += 8) g.lineTo(X + k, Y + 40 + Math.sin((X + k) / 18 + y) * 4); g.stroke();
        if (s.stage === 1) { g.strokeStyle = 'rgba(90,60,20,0.3)'; g.strokeRect(X + 2, Y + 2, TS - 4, TS - 4); }
      }
    }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (s.tiles[y][x] === 7) { // 🌋 lava
      const X = x * TS, Y = y * TS; g.fillStyle = `rgb(${210 + 35 * Math.sin(t * 3 + x + y)},${80 + 40 * Math.sin(t * 2 + x * 2)},15)`; g.fillRect(X, Y, TS, TS);
      g.fillStyle = 'rgba(255,230,120,0.5)'; g.beginPath(); g.arc(X + 20 + Math.sin(t * 2 + y) * 8, Y + 30, 6, 0, 7); g.arc(X + 44, Y + 18 + Math.cos(t * 2 + x) * 6, 4, 0, 7); g.fill();
      if (Math.random() < 0.04) this.parts.push({ x: X + 32, y: Y + 32, vx: (Math.random() - .5), vy: -2, life: 40, max: 40, color: '#ffcc00', size: 2, type: 'spark' }); }
    const stD = MAPS[s.map].stages[s.stage] || {};
    if (stD.dance) { for (let i = 0; i < 6; i++) { const a = t * 0.8 + i; g.fillStyle = `hsla(${(t * 80 + i * 60) % 360},90%,60%,0.13)`; g.beginPath(); g.arc(W / 2 + Math.cos(a) * 300, H / 2 + Math.sin(a * 1.3) * 160, 110, 0, 7); g.fill(); }
      g.font = '30px sans-serif'; g.textAlign = 'center'; g.fillText('🪩', W / 2, 30 + Math.sin(t * 2) * 4); }
    // decorations / obstacles
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const d = s.deco[y][x]; if (d && d !== 'part') this.drawDeco(g, d, x * TS + 32, y * TS + 32, t); }
    // classroom doors: subject + passed check
    for (const dr of (s.doors || [])) {
      const X = dr.x * TS + 32, Y = dr.y * TS + (dr.y === 0 ? 58 : 6);
      this.label(g, (dr.passed ? '✅ ' : '📝 ') + dr.subject, X, Y, dr.passed ? '#9f9' : '#fff3a0');
    }
    // exit tile: locked until enough dragons are defeated, then it glows
    if (s.exit) {
      const X = s.exit.x * TS, Y = s.exit.y * TS;
      if (s.exitOpen) {
        const a = 0.55 + 0.45 * Math.sin(t * 4);
        g.fillStyle = `rgba(255,215,0,${a * 0.6})`; g.fillRect(X, Y, TS, TS);
        g.strokeStyle = '#fff3a0'; g.lineWidth = 3; g.strokeRect(X + 2, Y + 2, TS - 4, TS - 4);
        if (Math.random() < 0.3) this.parts.push({ x: X + Math.random() * TS, y: Y + TS, vx: 0, vy: -1.2, life: 40, max: 40, color: '#ffe680', size: 2, type: 'spark' });
      } else { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(X, Y, TS, TS); }
      g.font = '30px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff';
      g.fillText(s.exitOpen ? s.exit.icon : '🔒', X + 32, Y + 43);
    }
  }
  // 💎 Story 2: every world has its own look
  drawCrystalWorld(g, s, w, t) {
    const W = COLS * TS, H = ROWS * TS, L = w.look, hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, w.sky[0]); bg.addColorStop(1, w.sky[1]); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (['end', 'moon', 'core', 'mush', 'robot'].includes(L)) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(t + i))})`; g.fillRect((i * 137) % W, (i * 89) % H, 2, 2); }
    if (L === 'heaven' || L === 'storm') for (let i = 0; i < 7; i++) { g.fillStyle = L === 'heaven' ? 'rgba(255,255,255,0.9)' : 'rgba(40,50,90,0.9)'; const cx = ((i * 170 + t * 14) % (W + 240)) - 120, cy = i % 2 ? 22 : H - 22; g.beginPath(); g.ellipse(cx, cy, 80, 26, 0, 0, 7); g.ellipse(cx + 40, cy - 10, 50, 20, 0, 0, 7); g.fill(); }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const tt = s.tiles[y][x], X = x * TS, Y = y * TS, r = hash(x, y);
      if (tt === 3) { if (L === 'end') { g.fillStyle = 'rgba(10,0,25,0.6)'; g.fillRect(X, Y, TS, TS); } continue; }
      if (tt === 7) continue; // lava is drawn later
      if (L === 'end' || L === 'heaven' || L === 'moon') { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X + 4, Y + 8, TS, TS); }
      g.fillStyle = (x + y) % 2 ? w.floor[0] : w.floor[1]; g.fillRect(X, Y, TS, TS);
      g.strokeStyle = w.line; g.fillStyle = w.line;
      if (L === 'heaven') { g.globalAlpha = 0.5; g.lineWidth = 1.5; g.strokeRect(X + 3, Y + 3, TS - 6, TS - 6); g.globalAlpha = 1; }
      else if (L === 'candy') { for (let k = 0; k < 4; k++) { g.fillStyle = ['#ff4d8d', '#4dd2ff', '#ffe14d', '#7dff8a'][(r >> k) % 4]; g.fillRect(X + (r >> (k * 3)) % 54 + 4, Y + (r >> (k * 4 + 1)) % 54 + 4, 7, 3); } }
      else if (L === 'mush') { g.globalAlpha = 0.35 + 0.3 * Math.sin(t * 2 + x + y); g.beginPath(); g.arc(X + 10 + r % 44, Y + 10 + (r >> 6) % 44, 3, 0, 7); g.fill(); g.globalAlpha = 1; }
      else if (L === 'dino') { g.lineWidth = 2; g.globalAlpha = 0.6; g.beginPath(); for (let k = 0; k < 3; k++) { const gx = X + 8 + ((r >> (k * 4)) % 48), gy = Y + 50; g.moveTo(gx, gy); g.lineTo(gx - 4, gy - 10); g.moveTo(gx, gy); g.lineTo(gx + 4, gy - 11); } g.stroke(); g.globalAlpha = 1; }
      else if (L === 'block') { for (let py = 0; py < 8; py++) for (let px = 0; px < 8; px++) { const h = hash(x * 8 + px, y * 8 + py) % 5; if (h < 2) { g.fillStyle = h ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.12)'; g.fillRect(X + px * 8, Y + py * 8, 8, 8); } }
        g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.strokeRect(X + 1, Y + 1, TS - 2, TS - 2); }
      else if (L === 'mirror') { g.fillStyle = 'rgba(255,255,255,0.45)'; const k = ((t * 40 + x * 30 + y * 20) % 160) - 40; g.beginPath(); g.moveTo(X + k, Y); g.lineTo(X + k + 10, Y); g.lineTo(X + k - 20, Y + TS); g.lineTo(X + k - 30, Y + TS); g.fill(); g.strokeStyle = 'rgba(120,140,200,0.4)'; g.lineWidth = 1; g.strokeRect(X + 1, Y + 1, TS - 2, TS - 2); }
      else if (L === 'robot') { g.globalAlpha = 0.35 + 0.2 * Math.sin(t * 3 + x + y); g.lineWidth = 1.5; g.strokeRect(X + 2, Y + 2, TS - 4, TS - 4); g.globalAlpha = 1; if (r % 5 === 0) { g.fillStyle = '#ff2bd6'; g.fillRect(X + 28, Y + 28, 8, 8); } }
      else if (L === 'ghost') { g.fillStyle = 'rgba(0,0,0,0.12)'; if (r % 4 === 0) g.fillRect(X + 20, Y + 10, 24, 40); }
      else if (L === 'storm') { if (r % 3 === 0) { g.lineWidth = 2; g.globalAlpha = 0.4; g.beginPath(); g.moveTo(X + r % 50, Y + 6); g.lineTo(X + 30, Y + 30); g.lineTo(X + (r >> 5) % 50, Y + 58); g.stroke(); g.globalAlpha = 1; } }
      else if (L === 'caves' || L === 'core') { g.globalAlpha = 0.25 + 0.15 * Math.sin(t * 2 + r); g.beginPath(); g.moveTo(X + 32, Y + 6); g.lineTo(X + 58, Y + 32); g.lineTo(X + 32, Y + 58); g.lineTo(X + 6, Y + 32); g.closePath(); g.stroke(); g.globalAlpha = 1; }
      else if (L === 'clock') { g.globalAlpha = 0.4; g.lineWidth = 2; g.save(); g.translate(X + 32, Y + 32); g.rotate(t * ((x + y) % 2 ? 0.5 : -0.5)); g.beginPath(); g.arc(0, 0, 16, 0, 7); g.stroke(); for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.fillRect(14, -3, 7, 6); } g.restore(); g.globalAlpha = 1; }
      else if (L === 'dream') { g.fillStyle = `hsla(${(t * 30 + x * 25 + y * 15) % 360},90%,75%,0.35)`; g.fillRect(X, Y, TS, TS); }
      else if (L === 'moon') { if (r % 3 === 0) { g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(X + 16 + r % 32, Y + 16 + (r >> 6) % 32, 10, 6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.3)'; g.stroke(); } }
      else if (L === 'hell') { g.lineWidth = 2; g.globalAlpha = 0.5 + 0.3 * Math.sin(t * 3 + x); g.beginPath(); g.moveTo(X + r % 64, Y); g.lineTo(X + 32, Y + 32); g.lineTo(X + (r >> 7) % 64, Y + TS); g.stroke(); g.globalAlpha = 1; }
      else if (L === 'tiny') { if (r % 4 === 0) { g.fillStyle = 'rgba(200,240,255,0.7)'; g.beginPath(); g.arc(X + 14 + r % 36, Y + 14 + (r >> 6) % 36, 5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(X + 12 + r % 36, Y + 11 + (r >> 6) % 36, 2, 2); } else if (r % 4 === 1) { g.fillStyle = 'rgba(60,120,30,0.5)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(X + 26 + (k - 1) * 7, Y + 30 + (k % 2) * 6, 6, 0, 7); g.fill(); } } }
      else if (L === 'paint') { g.strokeStyle = '#333'; g.lineWidth = 2; g.beginPath(); g.moveTo(X + 1, Y + 1 + Math.sin(x) * 2); g.lineTo(X + TS - 1, Y + 2 + Math.cos(y) * 2); g.lineTo(X + TS - 2, Y + TS - 1); g.stroke();
        if (r % 3 === 0) { g.strokeStyle = ['#ff4757', '#1e90ff', '#2ed573', '#ffa502', '#a55eea'][r % 5]; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(X + 10 + k * 10, Y + 24 + ((r >> k) % 2 ? 10 : -6)); g.stroke(); g.lineCap = 'butt'; } }
      else if (L === 'circus') { if ((x + y) % 2 === 0) { g.fillStyle = 'rgba(231,76,60,0.18)'; for (let k = 0; k < 4; k++) g.fillRect(X + k * 16, Y, 8, TS); } for (let k = 0; k < 3; k++) { g.fillStyle = ['#ff4757', '#1e90ff', '#ffd32a', '#2ed573'][(r >> k) % 4]; g.beginPath(); g.arc(X + (r >> (k * 3)) % 56 + 4, Y + (r >> (k * 4 + 2)) % 56 + 4, 2.5, 0, 7); g.fill(); } }
      else if (L === 'slime') { const wb = Math.sin(t * 3 + x * 0.9 + y * 1.3); g.fillStyle = `rgba(255,255,255,${0.22 + 0.12 * wb})`; g.beginPath(); g.ellipse(X + 20 + wb * 3, Y + 18, 14, 7, -0.4, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,140,80,0.35)'; g.lineWidth = 2; this.rr(g, X + 3, Y + 3 + wb, TS - 6, TS - 6, 14); g.stroke();
        if (Math.random() < 0.004) this.parts.push({ x: X + 32, y: Y + 40, vx: 0, vy: -0.6, life: 50, max: 50, color: 'rgba(200,255,220,0.8)', size: 3, type: 'dot', grow: 0.05 }); }
      else if (L === 'tomb') { g.strokeStyle = 'rgba(90,60,25,0.45)'; g.lineWidth = 2; g.strokeRect(X + 1, Y + 1, TS - 2, 31); g.strokeRect(X + (y % 2 ? 1 : -31), Y + 32, TS, 31);
        if (r % 4 === 0) { g.strokeStyle = 'rgba(80,50,20,0.6)'; g.lineWidth = 2; const gx = X + 32, gy = Y + 32, k = r % 3; g.beginPath();
          if (k === 0) { g.ellipse(gx, gy, 9, 5, 0, 0, 7); g.moveTo(gx + 2, gy); g.arc(gx, gy, 2, 0, 7); g.moveTo(gx - 4, gy + 5); g.lineTo(gx - 6, gy + 11); } else if (k === 1) { g.arc(gx, gy - 6, 4, 0, 7); g.moveTo(gx, gy - 2); g.lineTo(gx, gy + 10); g.moveTo(gx - 6, gy + 2); g.lineTo(gx + 6, gy + 2); } else { g.moveTo(gx - 8, gy + 6); g.quadraticCurveTo(gx, gy - 10, gx + 8, gy + 6); g.moveTo(gx - 8, gy + 6); g.lineTo(gx + 8, gy + 6); } g.stroke(); } }
      else if (L === 'toy') { const c = ['#e84118', '#0097e6', '#fbc531', '#44bd32'][(x * 3 + y * 5) % 4]; if ((x + y * 2) % 5 === 0) { g.fillStyle = c; g.globalAlpha = 0.35; g.fillRect(X + 4, Y + 4, TS - 8, TS - 8); g.globalAlpha = 1; for (const [dx, dy] of [[18, 18], [46, 18], [18, 46], [46, 46]]) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(X + dx, Y + dy, 6, 0, 7); g.fill(); } } else if (r % 7 === 0) { g.fillStyle = c; g.beginPath(); g.arc(X + 32, Y + 32, 5, 0, 7); g.fill(); } }
      else if (L === 'pirate') { if (y === 0 || y === 8) { const wv = Math.sin(t * 2 + x * 0.8) * 3; g.fillStyle = 'rgba(30,144,255,0.55)'; g.fillRect(X, Y, TS, TS); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X, Y + 32 + wv); g.quadraticCurveTo(X + 32, Y + 24 + wv, X + TS, Y + 32 + wv); g.stroke(); }
        else if (r % 5 === 0) { g.fillStyle = 'rgba(160,120,70,0.35)'; for (let k = 0; k < 4; k++) g.fillRect(X + (r >> k) % 56 + 2, Y + (r >> (k + 3)) % 56 + 2, 2, 2); } if (x === 9 && y === 6) { g.strokeStyle = '#c0392b'; g.lineWidth = 5; g.beginPath(); g.moveTo(X + 18, Y + 18); g.lineTo(X + 46, Y + 46); g.moveTo(X + 46, Y + 18); g.lineTo(X + 18, Y + 46); g.stroke(); } }
      else if (L === 'music') { g.fillStyle = '#111'; g.fillRect(X + TS - 2, Y, 2, TS); if ((x % 7) !== 2 && (x % 7) !== 6) { g.fillStyle = '#1a1a1a'; g.fillRect(X + TS - 10, Y, 16, TS * 0.55); }
        const lit = (Math.floor(t * 4) + x * 3 + y * 5) % 23 === 0; if (lit) { g.fillStyle = 'rgba(253,121,168,0.35)'; g.fillRect(X, Y, TS, TS); } if (r % 9 === 0) { g.fillStyle = 'rgba(108,92,231,0.6)'; g.font = '20px sans-serif'; g.textAlign = 'center'; g.fillText(r % 2 ? '♪' : '♫', X + 32, Y + 40 + Math.sin(t * 3 + x) * 3); } }
      else if (L === 'library') { g.strokeStyle = 'rgba(40,20,5,0.35)'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(X, Y + k * 16); g.lineTo(X + TS, Y + k * 16); g.stroke(); }
        if (r % 6 === 0) { g.save(); g.translate(X + 32, Y + 32); g.rotate((r % 5 - 2) * 0.3); g.fillStyle = '#fdf6e3'; g.fillRect(-11, -8, 22, 16); g.strokeStyle = '#b08d57'; g.lineWidth = 1; g.strokeRect(-11, -8, 22, 16); g.beginPath(); g.moveTo(0, -8); g.lineTo(0, 8); for (let k = -4; k <= 4; k += 4) { g.moveTo(-8, k); g.lineTo(-2, k); g.moveTo(2, k); g.lineTo(8, k); } g.stroke(); g.restore(); } }
      else if (L === 'alien') { if (r % 5 === 0) { g.fillStyle = 'rgba(20,0,40,0.35)'; g.beginPath(); g.ellipse(X + 32, Y + 34, 18, 10, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,160,255,0.4)'; g.lineWidth = 2; g.stroke(); }
        if (r % 7 === 1) { const gl = 0.5 + 0.5 * Math.sin(t * 3 + x + y); g.fillStyle = `rgba(16,172,132,${0.4 + 0.4 * gl})`; g.beginPath(); g.arc(X + 18 + r % 28, Y + 18 + (r >> 4) % 28, 4, 0, 7); g.fill(); } }
      else if (L === 'fairy') { if ((x + y) % 4 === 0 || (y === 4 && x > 0)) { g.fillStyle = 'rgba(255,209,102,0.55)'; g.fillRect(X + 2, Y + 2, 28, 28); g.fillRect(X + 34, Y + 34, 28, 28); g.fillStyle = 'rgba(244,162,97,0.5)'; g.fillRect(X + 34, Y + 2, 28, 28); g.fillRect(X + 2, Y + 34, 28, 28); }
        else if (r % 6 === 0) { const c = ['#ff8fab', '#ffffff', '#ffd6a5'][r % 3]; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.fillStyle = c; g.beginPath(); g.arc(X + 32 + Math.cos(a) * 5, Y + 32 + Math.sin(a) * 5, 4, 0, 7); g.fill(); } g.fillStyle = '#ffd166'; g.beginPath(); g.arc(X + 32, Y + 32, 3, 0, 7); g.fill(); } }
      else if (L === 'west') { g.strokeStyle = 'rgba(120,80,40,0.35)'; g.lineWidth = 1.5; if (r % 3 === 0) { g.beginPath(); g.moveTo(X + 8, Y + 20 + r % 20); g.lineTo(X + 30, Y + 26 + r % 14); g.lineTo(X + 50, Y + 18 + r % 24); g.stroke(); }
        if (r % 11 === 0) { const rx = X + 32 + Math.sin(t * 1.5 + x) * 10; g.strokeStyle = '#8b5e34'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(rx, Y + 40, 6 + k * 2, t * 4 + k, t * 4 + k + 4); g.stroke(); } } }
      else if (L === 'atlantis') { const wv = Math.sin(t * 1.5 + x * 0.7 + y * 0.5); g.fillStyle = `rgba(255,255,255,${0.10 + 0.06 * wv})`; g.beginPath(); g.ellipse(X + 32 + wv * 6, Y + 20, 20, 5, 0.3, 0, 7); g.fill();
        if ((x * 7 + y * 3) % 9 === 0) { g.fillStyle = 'rgba(255,209,102,0.55)'; g.fillRect(X + 22, Y + 6, 20, 6); g.fillRect(X + 26, Y + 12, 12, 40); g.fillRect(X + 20, Y + 52, 24, 6); }
        if (Math.random() < 0.003) this.parts.push({ x: X + 32, y: Y + 50, vx: 0, vy: -0.8, life: 70, max: 70, color: 'rgba(220,250,255,0.8)', size: 3, type: 'dot', grow: 0.04 }); }
      else if (L === 'dojo') { g.strokeStyle = 'rgba(150,110,60,0.35)'; g.lineWidth = 2; g.strokeRect(X + 2, Y + 2, TS - 4, TS - 4); g.beginPath(); if ((x + y) % 2) { g.moveTo(X + 32, Y + 2); g.lineTo(X + 32, Y + TS - 2); } else { g.moveTo(X + 2, Y + 32); g.lineTo(X + TS - 2, Y + 32); } g.stroke();
        if (r % 5 === 0) { g.fillStyle = 'rgba(255,143,171,0.8)'; g.beginPath(); g.ellipse(X + 12 + r % 40, Y + 14 + (r >> 5) % 36, 4, 2.5, r % 3, 0, 7); g.fill(); } }
      else if (L === 'arcade') { g.strokeStyle = 'rgba(0,245,212,0.35)'; g.lineWidth = 1; g.strokeRect(X + 0.5, Y + 0.5, TS - 1, TS - 1);
        if (r % 4 === 0) { g.fillStyle = 'rgba(255,214,10,0.9)'; g.fillRect(X + 29, Y + 29, 6, 6); } else if (r % 13 === 1) { const b = Math.floor(t * 4 + x) % 2; g.fillStyle = '#ffd60a'; g.beginPath(); g.ellipse(X + 32, Y + 32, b ? 9 : 5, 9, 0, 0, 7); g.fill(); g.fillStyle = '#e09f3e'; g.fillRect(X + 31, Y + 26, 2, 12); } }
      else if (L === 'end') { g.lineWidth = 2; g.globalAlpha = 0.35 + 0.3 * Math.sin(t * 2 + x * 0.7 + y); g.beginPath(); g.moveTo(X + r % 64, Y); g.quadraticCurveTo(X + 32, Y + 32, X + (r >> 7) % 64, Y + TS); g.stroke(); g.globalAlpha = 1; }
    }
    if (L === 'storm' && Math.sin(t * 1.7) > 0.985) { g.fillStyle = 'rgba(255,255,230,0.35)'; g.fillRect(0, 0, W, H); this.shake = Math.max(this.shake, 4); } // ⚡ lightning flash
    if (L === 'ghost') for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(220,230,255,0.08)'; g.beginPath(); g.ellipse(((i * 230 + t * 20) % (W + 300)) - 150, 60 + i * 110, 180, 40, 0, 0, 7); g.fill(); }
    if (L === 'hell') { g.fillStyle = `rgba(255,60,0,${0.06 + 0.04 * Math.sin(t * 2)})`; g.fillRect(0, 0, W, H); if (Math.random() < 0.4) this.parts.push({ x: Math.random() * W, y: H + 5, vx: (Math.random() - .5), vy: -1.5 - Math.random() * 2, life: 100, max: 100, color: pick(['#ff7b00', '#ffcc00', '#ff3b00']), size: 2, type: 'spark' }); }
    if (L === 'tiny') for (const top of [true, false]) for (let i = 0; i * 26 < W + 26; i++) { const bx = i * 26 + (top ? 0 : 13), h = 40 + ((i * 37) % 5) * 9, sw = Math.sin(t * 1.5 + i) * 8;
      g.fillStyle = i % 2 ? 'rgba(70,150,40,0.85)' : 'rgba(95,180,55,0.85)'; g.beginPath(); if (top) { g.moveTo(bx - 7, 0); g.quadraticCurveTo(bx + sw, h * 0.6, bx + sw * 1.4, h); g.lineTo(bx + 7, 0); } else { g.moveTo(bx - 7, H); g.quadraticCurveTo(bx + sw, H - h * 0.6, bx + sw * 1.4, H - h); g.lineTo(bx + 7, H); } g.fill(); }
    if (L === 'paint') { const sx = W - 70, sy = 56; g.strokeStyle = '#ffa502'; g.lineWidth = 4; g.fillStyle = 'rgba(255,214,0,0.85)'; g.beginPath(); g.arc(sx, sy, 30 + Math.sin(t * 2) * 2, 0, 7); g.fill(); g.stroke();
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + t * 0.4; g.beginPath(); g.moveTo(sx + Math.cos(a) * 38, sy + Math.sin(a) * 38); g.lineTo(sx + Math.cos(a) * 52, sy + Math.sin(a) * 52); g.stroke(); }
      g.fillStyle = '#333'; g.beginPath(); g.arc(sx - 10, sy - 6, 3, 0, 7); g.arc(sx + 10, sy - 6, 3, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#333'; g.beginPath(); g.arc(sx, sy + 2, 14, 0.3, Math.PI - 0.3); g.stroke(); }
    if (L === 'circus') { g.strokeStyle = 'rgba(192,57,43,0.55)'; g.lineWidth = 8; g.beginPath(); g.ellipse(W / 2, H / 2, 190, 130, 0, 0, 7); g.stroke(); g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) { const a = Math.sin(t * 0.8 + i * 2) * 0.6, x0 = W * (0.2 + i * 0.3); g.fillStyle = ['rgba(255,80,80,0.10)', 'rgba(255,230,90,0.12)', 'rgba(90,160,255,0.10)'][i]; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + Math.tan(a) * H - 70, H); g.lineTo(x0 + Math.tan(a) * H + 70, H); g.closePath(); g.fill(); } g.restore(); }
    if (L === 'tomb') { g.save(); const fl = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3); for (const [cx, cy] of [[0, 0], [W, 0], [0, H], [W, H]]) { const gr = g.createRadialGradient(cx, cy, 10, cx, cy, 260 * fl); gr.addColorStop(0, 'rgba(255,170,60,0.28)'); gr.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      g.fillStyle = 'rgba(10,5,0,0.22)'; g.fillRect(0, 0, W, H); g.restore(); }
    if (L === 'pirate') { g.save(); g.globalAlpha = 0.85; const sx = 60 + ((t * 18) % (W + 200)) - 100; g.fillStyle = '#5d4037'; g.beginPath(); g.moveTo(sx - 40, 26); g.lineTo(sx + 40, 26); g.lineTo(sx + 28, 40); g.lineTo(sx - 28, 40); g.closePath(); g.fill(); g.fillRect(sx - 2, 2, 4, 26); g.fillStyle = '#222'; g.fillRect(sx + 2, 4, 20, 14); g.fillStyle = '#fff'; g.font = '11px sans-serif'; g.textAlign = 'center'; g.fillText('☠', sx + 12, 15); g.restore(); }
    if (L === 'music') { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const a = Math.sin(t * 1.3 + i * 1.7) * 0.7, x0 = W * (0.12 + i * 0.25); g.fillStyle = ['rgba(253,121,168,0.10)', 'rgba(0,206,201,0.10)', 'rgba(253,203,110,0.10)', 'rgba(108,92,231,0.12)'][i]; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + Math.tan(a) * H - 60, H); g.lineTo(x0 + Math.tan(a) * H + 60, H); g.closePath(); g.fill(); } g.restore(); }
    if (L === 'library') { g.save(); for (let i = 0; i < 5; i++) { const bx = ((t * (14 + i * 5) + i * 230) % (W + 80)) - 40, by = 40 + i * (H - 80) / 5 + Math.sin(t * 2 + i) * 12, fl = Math.sin(t * 8 + i) * 8; g.fillStyle = ['#8b0000', '#1e3a8a', '#14532d', '#78350f', '#4c1d95'][i]; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - 14, by - 6 + fl); g.lineTo(bx - 14, by + 6 + fl * 0.5); g.closePath(); g.fill(); g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + 14, by - 6 + fl); g.lineTo(bx + 14, by + 6 + fl * 0.5); g.closePath(); g.fill(); }
      const gr = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,8,0,0.35)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); }
    if (L === 'alien') { g.save(); g.fillStyle = 'rgba(255,200,80,0.8)'; g.beginPath(); g.arc(W - 80, 50, 22, 0, 7); g.fill(); g.fillStyle = 'rgba(255,120,200,0.7)'; g.beginPath(); g.arc(W - 140, 70, 13, 0, 7); g.fill();
      const ux = W / 2 + Math.sin(t * 0.7) * (W / 2 - 80), uy = 82 + Math.sin(t * 2.1) * 8; g.fillStyle = 'rgba(0,210,211,0.15)'; g.beginPath(); g.moveTo(ux - 10, uy + 8); g.lineTo(ux - 50, H * 0.45); g.lineTo(ux + 50, H * 0.45); g.lineTo(ux + 10, uy + 8); g.fill();
      g.fillStyle = '#9aa5b1'; g.beginPath(); g.ellipse(ux, uy, 36, 10, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(160,240,255,0.85)'; g.beginPath(); g.ellipse(ux, uy - 6, 16, 10, 0, Math.PI, 0); g.fill();
      for (let k = -2; k <= 2; k++) { g.fillStyle = (Math.floor(t * 6) + k) % 2 ? '#ffd32a' : '#ff4757'; g.beginPath(); g.arc(ux + k * 13, uy + 2, 2.5, 0, 7); g.fill(); } g.restore(); }
    if (L === 'fairy') { g.save(); for (let i = 0; i < 14; i++) { const px = (i * 97 + t * 25) % W, py = (i * 53 + Math.sin(t + i) * 30 + t * 12) % H, a = 0.4 + 0.4 * Math.sin(t * 4 + i); g.fillStyle = `rgba(255,240,180,${a})`; g.beginPath(); g.arc(px, py, 2.5, 0, 7); g.fill(); } g.restore(); }
    if (L === 'west') { g.save(); g.fillStyle = 'rgba(255,240,200,0.9)'; g.beginPath(); g.arc(W - 90, 60, 34, 0, 7); g.fill(); g.globalAlpha = 0.12; g.fillStyle = '#c08552'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      const tx = ((t * 60) % (W + 120)) - 60, ty = H - 70 + Math.abs(Math.sin(t * 5)) * -18; g.strokeStyle = '#8b5e34'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(tx, ty, 8 + k * 2.5, t * 6 + k, t * 6 + k + 4); g.stroke(); } g.restore(); }
    if (L === 'atlantis') { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x0 = W * (0.1 + i * 0.2) + Math.sin(t * 0.5 + i) * 30; g.fillStyle = 'rgba(180,240,255,0.06)'; g.beginPath(); g.moveTo(x0 - 20, 0); g.lineTo(x0 + 20, 0); g.lineTo(x0 + 90, H); g.lineTo(x0 + 10, H); g.closePath(); g.fill(); } g.restore();
      g.save(); g.fillStyle = 'rgba(0,40,90,0.18)'; g.fillRect(0, 0, W, H); for (let i = 0; i < 3; i++) { const fx = ((t * (30 + i * 15) + i * 300) % (W + 60)) - 30, fy = 70 + i * 140 + Math.sin(t * 2 + i) * 15; g.fillStyle = ['#ff9f1c', '#ffbf69', '#2ec4b6'][i]; g.beginPath(); g.ellipse(fx, fy, 10, 6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(fx - 9, fy); g.lineTo(fx - 17, fy - 6); g.lineTo(fx - 17, fy + 6); g.fill(); } g.restore(); }
    if (L === 'dojo') { g.save(); for (let i = 0; i < 18; i++) { const px = (i * 71 + t * 20 + Math.sin(t + i) * 20) % W, py = (i * 47 + t * 35) % H; g.fillStyle = 'rgba(255,143,171,0.85)'; g.beginPath(); g.ellipse(px, py, 5, 3, t * 2 + i, 0, 7); g.fill(); } g.restore(); }
    if (L === 'arcade') { g.save(); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1); g.font = 'bold 16px monospace'; g.textAlign = 'left'; g.fillStyle = '#00f5d4'; g.fillText('SCORE ' + String(Math.floor(t * 37) % 100000).padStart(6, '0'), 14, H - 14); g.textAlign = 'right'; g.fillStyle = '#f15bb5'; g.fillText('1UP', W - 14, H - 14); g.restore(); }
    if ((MAPS[s.map].stages[s.stage] || {}).riftBoss) { g.save(); g.translate(W / 2, H / 2); for (let i = 0; i < 5; i++) { g.rotate(t * (0.3 + i * 0.1)); g.strokeStyle = `hsla(${(270 + i * 25 + t * 40) % 360},90%,65%,${0.25 - i * 0.03})`; g.lineWidth = 6 - i;
      g.beginPath(); for (let a = 0; a < 12; a += 0.2) { const r = 20 + a * (18 + i * 6); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.6); } g.stroke(); } g.restore();
      if (Math.random() < 0.3) { const a = Math.random() * 7, r = 300 + Math.random() * 100; this.parts.push({ x: W / 2 + Math.cos(a) * r, y: H / 2 + Math.sin(a) * r * 0.6, vx: -Math.cos(a) * 3, vy: -Math.sin(a) * 1.8, life: 90, max: 90, color: Math.random() < 0.5 ? '#b388ff' : '#7df9ff', size: 2, type: 'spark' }); } }
    if (L === 'core') { g.save(); g.translate(W / 2, H / 2); g.rotate(t * 0.2); g.strokeStyle = 'rgba(125,249,255,0.35)'; g.lineWidth = 3; for (let i = 0; i < TOTAL_SHARDS; i++) { g.rotate(Math.PI * 2 / TOTAL_SHARDS); g.beginPath(); g.moveTo(60, 0); g.lineTo(200, 0); g.stroke(); } g.restore(); }
  }
  drawDeco(g, d, x, y, t) {
    g.save(); g.translate(x, y);
    if (d.startsWith('w:')) { // 💎 Story 2 world things
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(0, 22, 20, 6, 0, 0, 7); g.fill();
      g.fillStyle = '#000'; g.font = '40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.slice(2), 0, Math.sin(t * 2 + x * 0.05) * 2); g.textBaseline = 'alphabetic'; g.restore(); return; }
    if (d.startsWith('house:')) { // 2x2 village building
      const n = villageNpcsOf(this.s && MAPS[this.s.map])[+d.split(':')[1]], X = -30, Y = -24, W = 124, H = 112, cabin = this.s && MAPS[this.s.map].npcKey === 'frost';
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X + 6, Y + 12, W, H - 8);
      if (cabin) { g.fillStyle = '#7a4a2a'; g.fillRect(X, Y + 30, W, H - 34); g.strokeStyle = '#4a2a14'; g.lineWidth = 2; for (let ly = Y + 38; ly < Y + H - 4; ly += 9) { g.beginPath(); g.moveTo(X, ly); g.lineTo(X + W, ly); g.stroke(); }
        g.fillStyle = '#5a3418'; for (let ly = Y + 34; ly < Y + H - 4; ly += 9) { g.beginPath(); g.arc(X + 2, ly + 4, 4, 0, 7); g.arc(X + W - 2, ly + 4, 4, 0, 7); g.fill(); } }
      else { g.fillStyle = '#e8d3a8'; g.fillRect(X, Y + 30, W, H - 34); }
      g.fillStyle = n.house[2]; g.beginPath(); g.moveTo(X - 8, Y + 34); g.lineTo(X + W / 2, Y - 10); g.lineTo(X + W + 8, Y + 34); g.fill();
      g.fillStyle = '#5a3a1a'; g.fillRect(X + W / 2 - 12, Y + H - 40, 24, 36);
      g.fillStyle = `rgba(255,220,120,${0.7 + 0.3 * Math.sin(t * 2 + x)})`; g.fillRect(X + 14, Y + 50, 20, 18); g.fillRect(X + W - 34, Y + 50, 20, 18);
      if (Math.random() < 0.06) this.parts.push({ x: x + 70, y: y - 30, vx: 0.3, vy: -0.6, life: 70, max: 70, color: 'rgba(220,220,220,0.6)', size: 5, type: 'dot', grow: 0.08 });
      if (this.s && MAPS[this.s.map] && MAPS[this.s.map].snow) { // ❄️ snow on the roof + icicles + a warm chimney
        g.fillStyle = '#5a3a2a'; g.fillRect(X + W - 34, Y - 6, 14, 26); g.fillStyle = '#f4f8fc'; g.fillRect(X + W - 36, Y - 9, 18, 6);
        g.fillStyle = '#f6faff'; g.beginPath(); g.moveTo(X - 8, Y + 34); g.lineTo(X + W / 2, Y - 10); g.lineTo(X + W + 8, Y + 34);
        for (let i = 10; i >= 0; i--) { const px = X - 8 + (W + 16) * i / 10; g.lineTo(px, Y + 26 + Math.sin(i * 1.7) * 4); } g.closePath(); g.fill();
        g.fillStyle = 'rgba(160,190,220,0.5)'; g.fillRect(X - 8, Y + 30, W + 16, 3);
        g.fillStyle = '#dff1ff'; for (let i = 0; i < 9; i++) { const ix = X - 2 + i * 14, ih = 6 + (i * 7) % 9; g.beginPath(); g.moveTo(ix - 3, Y + 34); g.lineTo(ix, Y + 34 + ih); g.lineTo(ix + 3, Y + 34); g.fill(); }
        if (Math.random() < 0.12) this.parts.push({ x: x + X + W - 27, y: y + Y - 10, vx: 0.4 + Math.random() * 0.3, vy: -0.7, life: 80, max: 80, color: 'rgba(230,230,235,0.55)', size: 4, type: 'dot', grow: 0.1 });
      }
      g.restore(); this.label(g, n.icon + ' ' + n.sign, x + 32, y + 96, '#fff3c4'); return;
    }
    if (d === 'locker') {
      g.fillStyle = '#2e6da4'; g.fillRect(-30, -30, 60, 60); g.strokeStyle = '#1b4f72'; g.lineWidth = 2; g.strokeRect(-30, -30, 30, 60); g.strokeRect(0, -30, 30, 60);
      g.fillStyle = '#9cc3e6'; for (const ox of [-15, 15]) for (let k = 0; k < 3; k++) g.fillRect(ox - 8, -22 + k * 5, 16, 2);
      g.fillStyle = '#ddd'; g.fillRect(-6, 0, 3, 8); g.fillRect(24, 0, 3, 8); g.restore(); return;
    }
    if (d === 'door') {
      g.fillStyle = '#8b5a2b'; g.fillRect(-26, -30, 52, 60); g.strokeStyle = '#4a2f17'; g.lineWidth = 3; g.strokeRect(-26, -30, 52, 60);
      g.fillStyle = '#bde0fe'; g.fillRect(-12, -24, 24, 18); g.fillStyle = '#f1c40f'; g.beginPath(); g.arc(16, 4, 3.5, 0, 7); g.fill(); g.restore(); return;
    }
    if (d === 'arenawall') { g.restore(); return; }
    if (d.startsWith('stall:')) { const n = villageNpcsOf(this.s && MAPS[this.s.map])[+d.split(':')[1]];
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-26, 8, 56, 22); g.fillStyle = '#8b5a2b'; g.fillRect(-28, -2, 56, 26);
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fff' : n.stall[2]; g.fillRect(-30 + i * 15, -26, 15, 14); }
      g.fillStyle = '#5a3a1a'; g.fillRect(-28, -14, 4, 16); g.fillRect(24, -14, 4, 16);
      g.font = '18px sans-serif'; g.textAlign = 'center'; g.fillText(n.role === 'chef' ? '🍲' : '💰', 0, 16);
      if (n.role === 'chef' && Math.random() < 0.15) this.parts.push({ x: x, y: y - 8, vx: (Math.random() - .5) * .4, vy: -0.8, life: 50, max: 50, color: 'rgba(240,240,240,0.6)', size: 4, type: 'dot', grow: 0.06 });
      g.restore(); this.label(g, n.sign, x, y + 40, '#fff3c4'); return; }
    if (d === 'bush') { g.fillStyle = '#2e7d32'; g.beginPath(); g.arc(-12, 6, 16, 0, 7); g.arc(12, 6, 16, 0, 7); g.arc(0, -6, 18, 0, 7); g.fill(); g.fillStyle = '#e74c3c'; [[-8, 0], [10, 4], [2, -10]].forEach(([a, b]) => { g.beginPath(); g.arc(a, b, 3, 0, 7); g.fill(); }); g.restore(); return; }
    if (d === 'mushroom') { g.fillStyle = '#f5e6c8'; g.fillRect(-5, -2, 10, 22); g.fillStyle = '#c0392b'; g.beginPath(); g.ellipse(0, -4, 22, 14, 0, Math.PI, 0); g.fill(); g.fillStyle = '#fff'; [[-10, -8], [6, -12], [12, -6]].forEach(([a, b]) => { g.beginPath(); g.arc(a, b, 3, 0, 7); g.fill(); }); g.restore(); return; }
    if (d === 'log') { g.fillStyle = '#6d4c41'; g.fillRect(-28, -8, 56, 20); g.fillStyle = '#a1887f'; g.beginPath(); g.ellipse(28, 2, 6, 10, 0, 0, 7); g.fill(); g.strokeStyle = '#4e342e'; g.beginPath(); g.ellipse(28, 2, 3, 5, 0, 0, 7); g.stroke(); g.restore(); return; }
    if (d === 'ruin') { g.fillStyle = '#7f7f7f'; g.fillRect(-26, -20, 20, 44); g.fillRect(-4, -4, 26, 28); g.fillStyle = '#5f5f5f'; g.fillRect(-26, -20, 20, 6); g.restore(); return; }
    if (d === 'fire') { for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff3b00', '#ff9f00', '#ffe066'][i]; g.beginPath(); g.ellipse(0, 10 - i * 6, 20 - i * 6 + Math.sin(t * 9 + i) * 3, 22 - i * 5 + Math.sin(t * 11 + i) * 4, 0, 0, 7); g.fill(); }
      if (Math.random() < 0.3) this.parts.push({ x: x + (Math.random() - .5) * 20, y: y - 10, vx: (Math.random() - .5), vy: -2, life: 30, max: 30, color: '#ffcc00', size: 2, type: 'spark' }); g.restore(); return; }
    if (d === 'tower') { // rock spire with a chained prisoner on top
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(4, 26, 30, 9, 0, 0, 7); g.fill();
      g.fillStyle = '#6d6259'; g.beginPath(); g.moveTo(-26, 28); g.lineTo(-14, -26); g.lineTo(14, -26); g.lineTo(26, 28); g.fill();
      g.fillStyle = '#857a70'; g.fillRect(-16, -30, 32, 8);
      g.strokeStyle = '#bbb'; g.lineWidth = 2; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(-12, -24); g.lineTo(-4, -34); g.moveTo(12, -24); g.lineTo(4, -34); g.stroke(); g.setLineDash([]);
      g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText('⛓️', 0, -36 + Math.sin(t * 2 + x) * 1.5);
      g.restore(); return;
    }
    if (d === 'wall') { g.fillStyle = '#4a4757'; g.fillRect(-32, -32, 64, 64); g.strokeStyle = '#2b2933'; g.lineWidth = 2; for (let k = -32; k < 32; k += 16) { g.beginPath(); g.moveTo(-32, k); g.lineTo(32, k); g.stroke(); }
      if ((x + y) % 3 < 1) { g.font = '20px sans-serif'; g.textAlign = 'center'; g.fillText('🔥', 0, 8 + Math.sin(t * 8) * 1); } g.restore(); return; }
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(4, 22, 24, 8, 0, 0, 7); g.fill();
    switch (d) {
      case 'helm': g.strokeStyle = '#6b4423'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + t * 0.2; g.beginPath(); g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); g.lineTo(Math.cos(a) * 26, Math.sin(a) * 26); g.stroke(); } break;
      case 'hourglass': g.fillStyle = '#c9a227'; g.fillRect(-20, -28, 40, 6); g.fillRect(-20, 22, 40, 6); g.fillStyle = 'rgba(200,220,255,0.6)'; g.beginPath(); g.moveTo(-16, -22); g.lineTo(16, -22); g.lineTo(2, 0); g.lineTo(16, 22); g.lineTo(-16, 22); g.lineTo(-2, 0); g.fill();
        g.fillStyle = '#f5d76e'; g.beginPath(); g.moveTo(-10, 22); g.lineTo(10, 22); g.lineTo(0, 10 - (t * 3 % 8)); g.fill(); break;
      case 'plant': g.fillStyle = '#a0522d'; g.fillRect(-10, 4, 20, 16); g.fillStyle = '#27ae60'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.ellipse(i * 6, -6, 5, 14, i * 0.3 + Math.sin(t + i) * 0.05, 0, 7); g.fill(); } break;
      case 'trash': g.fillStyle = '#7f8c8d'; g.fillRect(-14, -16, 28, 36); g.fillStyle = '#566573'; g.fillRect(-16, -20, 32, 6); break;
      case 'fountain': g.fillStyle = '#95a5a6'; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill(); g.fillStyle = '#5dade2'; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill();
        if (Math.random() < 0.3) this.parts.push({ x: x + (Math.random() - .5) * 8, y: y - 6, vx: (Math.random() - .5) * 1.5, vy: -2, life: 20, max: 20, color: '#aee', size: 2, type: 'dot' }); break;
      case 'bench': g.fillStyle = '#8e6b3e'; g.fillRect(-28, -8, 56, 14); g.fillStyle = '#555'; g.fillRect(-24, 6, 4, 12); g.fillRect(20, 6, 4, 12); break;
      case 'tree': g.fillStyle = '#5a3a1a'; g.fillRect(-5, 0, 10, 22); g.fillStyle = '#2f7d32'; g.beginPath(); g.arc(0, -8, 24 + Math.sin(t + x) * 1.5, 0, 7); g.fill(); g.fillStyle = '#3c9a40'; g.beginPath(); g.arc(-6, -14, 12, 0, 7); g.fill(); break;
      case 'crate': g.fillStyle = '#a0723f'; g.fillRect(-22, -22, 44, 44); g.strokeStyle = '#5a3a1a'; g.lineWidth = 4; g.strokeRect(-22, -22, 44, 44); g.beginPath(); g.moveTo(-22, -22); g.lineTo(22, 22); g.moveTo(22, -22); g.lineTo(-22, 22); g.stroke(); break;
      case 'barrel': g.fillStyle = '#8a5a2b'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill(); g.strokeStyle = '#444'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 13, 0, 7); g.stroke(); break;
      case 'cannon': g.fillStyle = '#5a3a1a'; g.fillRect(-18, -14, 36, 28); g.fillStyle = '#222'; g.fillRect(-8, -26, 16, 34); g.beginPath(); g.arc(0, -26, 9, 0, 7); g.fill(); break;
      case 'mast': g.fillStyle = '#5a3a1a'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.strokeStyle = '#2b1a0e'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#eee8d0'; g.globalAlpha = 0.5; g.fillRect(-30, -4 + Math.sin(t) * 2, 60, 8); break;
      case 'rope': g.strokeStyle = '#c9a66b'; g.lineWidth = 4; for (let r = 6; r < 22; r += 5) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } break;
      case 'reed': for (let i = -2; i <= 2; i++) { g.strokeStyle = i % 2 ? '#6b8e23' : '#556b2f'; g.lineWidth = 3; g.beginPath(); g.moveTo(i * 7, 20); g.quadraticCurveTo(i * 7 + Math.sin(t * 2 + i) * 6, -5, i * 9 + Math.sin(t * 2 + i) * 10, -26); g.stroke();
          g.fillStyle = '#5a3a1a'; g.fillRect(i * 9 + Math.sin(t * 2 + i) * 10 - 2, -32, 5, 12); } break;
      case 'rock': g.fillStyle = '#8d7b68'; g.beginPath(); g.moveTo(-24, 16); g.lineTo(-18, -14); g.lineTo(4, -22); g.lineTo(24, -6); g.lineTo(20, 18); g.closePath(); g.fill(); g.fillStyle = '#a89580'; g.beginPath(); g.moveTo(-14, -10); g.lineTo(4, -18); g.lineTo(10, -4); g.closePath(); g.fill(); break;
      case 'bars': g.fillStyle = '#2b2b2b'; g.fillRect(-28, -30, 56, 6); g.fillRect(-28, 22, 56, 6); for (let i = -24; i <= 24; i += 12) { g.fillStyle = '#555'; g.fillRect(i - 2, -30, 5, 58); g.fillStyle = '#888'; g.fillRect(i - 1, -30, 1, 58); } break;
      case 'coral': g.fillStyle = '#ff6f91'; for (let i = -2; i <= 2; i++) { g.save(); g.rotate(i * 0.35); g.fillRect(-4, -30 + Math.abs(i) * 6, 8, 44 - Math.abs(i) * 6); g.beginPath(); g.arc(0, -30 + Math.abs(i) * 6, 6, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#ffc75f'; g.beginPath(); g.arc(-10, 4, 5, 0, 7); g.arc(12, -2, 4, 0, 7); g.fill(); break;
      case 'seaweed': g.strokeStyle = '#2e8b57'; g.lineWidth = 6; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 12, 20); for (let k = 0; k < 6; k++) g.lineTo(i * 12 + Math.sin(t * 2 + k + i) * 7, 20 - k * 9); g.stroke(); } break;
      case 'icepond': { g.fillStyle = '#9fd4f0'; g.fillRect(-32, -32, 64, 64); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(-28, -10); g.lineTo(-6, -30); g.lineTo(4, -30); g.lineTo(-18, -8); g.fill();
        g.strokeStyle = 'rgba(80,140,190,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-20, 12); g.lineTo(0, 2); g.lineTo(14, 20); g.stroke();
        if (Math.random() < 0.01) this.parts.push({ x: x + (Math.random() - .5) * 50, y: y + (Math.random() - .5) * 50, vx: 0, vy: 0, life: 20, max: 20, color: '#fff', size: 4, type: 'spark' }); break; }
      case 'lantern': { g.fillStyle = '#2a2a2a'; g.fillRect(-2, -26, 4, 46); g.fillRect(-8, -32, 16, 4);
        g.save(); g.globalCompositeOperation = 'lighter'; const lg = g.createRadialGradient(0, -20, 0, 0, -20, 38); lg.addColorStop(0, `rgba(255,200,100,${0.5 + 0.12 * Math.sin(t * 3 + x)})`); lg.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = lg; g.beginPath(); g.arc(0, -20, 38, 0, 7); g.fill(); g.restore();
        g.fillStyle = '#ffd27a'; g.fillRect(-6, -28, 12, 14); g.strokeStyle = '#2a2a2a'; g.lineWidth = 2; g.strokeRect(-6, -28, 12, 14); g.fillStyle = '#f4f8fc'; g.fillRect(-9, -33, 18, 3); break; }
      case 'snowman': g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(2, 22, 20, 6, 0, 0, 7); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 10, 16, 0, 7); g.arc(0, -10, 12, 0, 7); g.arc(0, -26, 9, 0, 7); g.fill();
        g.strokeStyle = 'rgba(150,180,210,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 10, 16, 0.2, 2.9); g.stroke();
        g.fillStyle = '#222'; g.beginPath(); g.arc(-3, -28, 1.6, 0, 7); g.arc(3, -28, 1.6, 0, 7); g.arc(0, -12, 1.5, 0, 7); g.arc(0, -6, 1.5, 0, 7); g.fill();
        g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(0, -25); g.lineTo(9, -24); g.lineTo(0, -23); g.fill();
        g.fillStyle = '#c0392b'; g.fillRect(-9, -20, 18, 4); g.fillRect(4, -20, 4, 10);
        g.strokeStyle = '#5a3a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-11, -10); g.lineTo(-22, -18); g.moveTo(11, -10); g.lineTo(22, -18); g.stroke();
        g.fillStyle = '#1b1b1b'; g.fillRect(-7, -40, 14, 8); g.fillRect(-10, -33, 20, 3); break;
      case 'icestatue': { g.fillStyle = '#9fb8cc'; g.fillRect(-20, 10, 40, 14); g.save(); g.globalAlpha = 0.85; g.scale(0.5, 0.5);
        this.drawDragon(g, { id: 'icestatue', tribe: 'snow', status: {}, alive: true, hp: 1, maxHp: 1, name: '', petMini: true }, 0, -20, 0); g.restore();
        g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(180,230,255,${0.12 + 0.1 * Math.sin(t * 2)})`; g.beginPath(); g.arc(0, -6, 30, 0, 7); g.fill(); g.restore();
        if (Math.random() < 0.05) this.parts.push({ x: x + (Math.random() - .5) * 30, y: y - 10 - Math.random() * 20, vx: 0, vy: -0.3, life: 30, max: 30, color: '#e8fbff', size: 2.5, type: 'spark' }); break; }
      case 'crystal': { g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(0, 0, 0, 0, 0, 34); gl.addColorStop(0, `rgba(180,140,255,${0.35 + 0.15 * Math.sin(t * 2 + x)})`); gl.addColorStop(1, 'rgba(180,140,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.restore();
        for (const [ox, h, c] of [[-10, 34, '#b38cff'], [6, 44, '#d8c8ff'], [16, 26, '#7dd3ff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(ox - 7, 18); g.lineTo(ox, 18 - h); g.lineTo(ox + 7, 18); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(ox - 2, 14); g.lineTo(ox, 18 - h + 6); g.lineTo(ox + 2, 14); g.fill(); } break; }
      case 'snowrock': g.fillStyle = '#7f8c9d'; g.beginPath(); g.moveTo(-24, 16); g.lineTo(-16, -10); g.lineTo(6, -18); g.lineTo(24, -2); g.lineTo(20, 18); g.closePath(); g.fill();
        g.fillStyle = '#f4f8fc'; g.beginPath(); g.moveTo(-18, -6); g.lineTo(-14, -12); g.lineTo(6, -18); g.lineTo(20, -6); g.lineTo(4, -4); g.closePath(); g.fill(); break;
      case 'pine': g.fillStyle = '#5a3a1a'; g.fillRect(-4, 6, 8, 16); for (let i = 0; i < 3; i++) { g.fillStyle = '#1f5f3a'; g.beginPath(); g.moveTo(-22 + i * 4, 10 - i * 12); g.lineTo(0, -16 - i * 12); g.lineTo(22 - i * 4, 10 - i * 12); g.fill();
        g.fillStyle = '#f4f8fc'; g.beginPath(); g.moveTo(-12 + i * 3, -2 - i * 12); g.lineTo(0, -16 - i * 12); g.lineTo(12 - i * 3, -2 - i * 12); g.fill(); } break;
      case 'cage': g.fillStyle = '#2a2a2a'; g.fillRect(-26, -26, 52, 5); g.fillRect(-26, 20, 52, 5);
        g.save(); g.scale(0.32, 0.32); this.drawDragon(g, { id: 'caged' + x, tribe: ['sky', 'sea', 'ice', 'mud', 'rain'][Math.abs(Math.round(x)) % 5], status: {}, alive: true, hp: 1, maxHp: 1, name: '', petMini: true }, 0, 0, t * 0.5); g.restore();
        g.fillStyle = '#4a4a4a'; for (let i = -22; i <= 22; i += 9) g.fillRect(i - 1.5, -24, 3, 46); break;
      case 'machine': g.fillStyle = '#34495e'; g.fillRect(-22, -26, 44, 48); g.fillStyle = '#1b2631'; g.fillRect(-16, -20, 32, 18);
        g.fillStyle = `rgba(80,255,140,${0.6 + 0.4 * Math.sin(t * 4 + x)})`; g.fillRect(-14, -18, 28 * ((t * 0.5 + x) % 1), 3); g.fillRect(-14, -12, 20, 2);
        for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff4d4d', '#ffd166', '#4dff88'][i]; g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 5 + i * 2); g.beginPath(); g.arc(-10 + i * 10, 10, 4, 0, 7); g.fill(); } g.globalAlpha = 1; break;
      case 'cactus': g.fillStyle = '#2e8b57'; g.fillRect(-7, -28, 14, 48); g.fillRect(-22, -10, 15, 8); g.fillRect(-22, -22, 8, 20); g.fillRect(7, -4, 15, 8); g.fillRect(14, -18, 8, 20); break;
      case 'pillar': g.fillStyle = '#b08850'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill(); g.fillStyle = '#d4ad6e'; g.beginPath(); g.arc(-3, -3, 15, 0, 7); g.fill(); g.strokeStyle = '#7a5a2a'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.stroke(); break;
    }
    g.restore();
  }
  // students, bullies and village people
  drawPerson(g, e, x, y, t, npc) {
    const P = npc ? { shirt: e.shirt, icon: e.icon } : PEOPLE[e.ptype], bully = e.kind === 'bully';
    const dyingT = this.dying[e.id] ? (this.now() - this.dying[e.id]) / 1400 : 0;
    const fl = this.flash[e.id] && this.now() - this.flash[e.id] < 200;
    g.save(); g.translate(x, y);
    if (dyingT) { g.globalAlpha = 1 - dyingT; g.rotate(dyingT * 1.2); }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(0, 22, 17, 6, 0, 0, 7); g.fill();
    if (bully) { g.fillStyle = `rgba(255,40,40,${0.18 + 0.1 * Math.sin(t * 5)})`; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); }
    if (e.kind === 'student' && e.hostile) { g.fillStyle = 'rgba(255,140,0,0.2)'; g.beginPath(); g.arc(0, 0, 28, 0, 7); g.fill(); }
    if (e.kind === 'student' && !e.hostile && e.foe) { g.fillStyle = 'rgba(80,180,255,0.25)'; g.beginPath(); g.arc(0, 0, 28, 0, 7); g.fill(); }
    const bob = Math.sin(t * (bully ? 5 : 3) + (e.id.charCodeAt(1) || 0)) * 2;
    g.translate(0, bob);
    if (e.boss && !npc) { g.fillStyle = `rgba(150,0,200,${0.25 + 0.15 * Math.sin(t * 4)})`; g.beginPath(); g.arc(0, 0, 42, 0, 7); g.fill(); }
    const big = e.boss ? 1.5 : bully ? 1.15 : 1; g.scale(big, big);
    if (e.boss && !npc) { g.font = '18px sans-serif'; g.textAlign = 'center'; g.fillText('👑', 0, -36 + Math.sin(t * 3) * 2); }
    g.fillStyle = '#2c3e50'; g.fillRect(-8, 10, 6, 12); g.fillRect(2, 10, 6, 12);
    if (!npc) { g.fillStyle = '#5d6d7e'; g.fillRect(-15, -8, 6, 16); } // backpack
    g.fillStyle = fl ? '#fff' : P.shirt; this.rr(g, -11, -10, 22, 22, 5); g.fill();
    g.fillStyle = fl ? '#fff' : ['#f1c27d', '#c68642', '#8d5524', '#e0ac69', '#ffdbac'][(e.id.charCodeAt(1) || 0) % 5]; g.beginPath(); g.arc(0, -19, 9, 0, 7); g.fill();
    g.fillStyle = ['#2c1b0e', '#6b3e26', '#d4a017', '#111', '#8b2500'][(e.id.length + (e.id.charCodeAt(2) || 0)) % 5];
    g.beginPath(); g.arc(0, -22, 9, Math.PI, 0); g.fill();
    if (bully) { g.fillStyle = '#c0392b'; g.fillRect(-10, -30, 20, 6); g.fillRect(0, -27, 14, 3); g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, -22); g.lineTo(-1, -20); g.moveTo(6, -22); g.lineTo(1, -20); g.stroke(); }
    g.fillStyle = '#222'; g.fillRect(-4, -19, 2, 2); g.fillRect(2, -19, 2, 2);
    g.font = '15px sans-serif'; g.textAlign = 'center'; g.fillText(P.icon, 15, 2);
    if (e.status && e.status.freeze) { g.fillStyle = 'rgba(170,220,255,0.55)'; g.fillRect(-16, -32, 32, 56); }
    g.restore();
    if (dyingT) return;
    if (npc) { this.label(g, e.name, x, y + 36, '#fff3c4'); g.font = '14px sans-serif'; g.textAlign = 'center'; g.fillText('💬', x, y - 34 + Math.sin(t * 3) * 2); return; }
    this.bars(g, e, x, y - 42, 38);
    this.label(g, `Lv${e.lvl} ${e.name}`, x, y + 36, bully ? '#ff8a80' : e.hostile ? '#ffb74d' : '#c8f7c5');
  }
  // pet dragon follows its hero
  drawPet(g, p, x, y, t) {
    if (!p.pet || !p.alive) return;
    let px = x - 24 + Math.sin(t * 1.3) * 4, py = y - 28 + Math.sin(t * 3) * 4, rot = 0;
    const tk = this.tricks && this.tricks[p.id], k = tk ? (this.now() - tk.t0) / 1600 : 2;
    if (k < 1) {
      if (tk.trick === 'spin') { rot = k * Math.PI * 4; py -= Math.sin(k * Math.PI) * 30; }
      if (tk.trick === 'fly') { const a = k * Math.PI * 2; px = x + Math.cos(a) * 46; py = y - 10 + Math.sin(a) * 26 - 20; }
      if (tk.trick === 'fire' && Math.random() < 0.7) this.parts.push({ x: px + 14, y: py - 6, vx: 1 + Math.random() * 2, vy: -3 - Math.random() * 2, life: 30, max: 30, color: pick(['#ff4500', '#ffae00', '#fff3a0']), size: 4, type: 'dot', grow: 0.15 });
      if (tk.trick === 'love' && Math.random() < 0.25) this.texts.push({ x: px + (Math.random() - .5) * 30, y: py - 10, text: '❤️', color: '#ff6b9d', t0: this.now(), small: true });
    }
    const evo = p.pet.evo, sc = evo ? 0.56 : 0.3 + p.pet.lvl * 0.035;
    if (evo) { py -= 8; g.fillStyle = `rgba(255,215,0,${0.18 + 0.1 * Math.sin(t * 4)})`; g.beginPath(); g.arc(px, py, 30, 0, 7); g.fill();
      if (Math.random() < 0.15) this.parts.push({ x: px + (Math.random() - .5) * 40, y: py, vx: 0, vy: -0.8, life: 30, max: 30, color: '#fff6a0', size: 2, type: 'spark' }); }
    g.save(); g.translate(px, py); g.rotate(rot); g.scale(sc, sc);
    this.drawDragonTex(g, { id: p.id + 'pet', tribe: p.pet.tribe, status: {}, alive: true, hp: 1, maxHp: 1, name: '', petMini: true }, t, p.look);
    g.restore();
    g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffd166'; g.fillText(`${evo ? '✨Elder ' : ''}${p.pet.name} Lv${p.pet.lvl}`, px, py - (evo ? 30 : 20));
  }
  drawHighlights(g, s, t) {
    const ui = this.ui || {};
    if (ui.reach) { g.fillStyle = 'rgba(80,180,255,0.28)'; g.strokeStyle = 'rgba(140,210,255,0.7)'; g.lineWidth = 1;
      for (const k of ui.reach) { const [x, y] = k.split(',').map(Number); g.fillRect(x * TS + 2, y * TS + 2, TS - 4, TS - 4); g.strokeRect(x * TS + 2, y * TS + 2, TS - 4, TS - 4); } }
    if (ui.range) { g.fillStyle = 'rgba(255,80,80,0.10)'; for (const k of ui.range) { const [x, y] = k.split(',').map(Number); g.fillRect(x * TS, y * TS, TS, TS); } }
    if (ui.targets) for (const id of ui.targets) { const c = this.center(id), r = 30 + Math.sin(t * 8) * 3; g.strokeStyle = ui.targetColor || '#ff4040'; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.arc(c.x, c.y, r, 0, 7); g.stroke(); g.setLineDash([]); }
    if (ui.hover) { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.strokeRect(ui.hover.x * TS + 1, ui.hover.y * TS + 1, TS - 2, TS - 2); }
  }
  bars(g, e, x, y, w) {
    const f = Math.max(0, e.hp / e.maxHp), tr = this.trail || (this.trail = {}); let lag = tr[e.id]; if (lag === undefined || lag < f) lag = f; else lag += (f - lag) * 0.04; tr[e.id] = lag;
    g.fillStyle = 'rgba(0,0,0,0.7)'; this.rr(g, x - w / 2 - 2, y - 2, w + 4, 9, 4); g.fill();
    if (lag > f + 0.005) { g.fillStyle = '#fff3c4'; this.rr(g, x - w / 2, y, Math.max(5, w * lag), 5, 2.5); g.fill(); } // 💥 the part you just lost fades away
    if (f > 0) { const gr = g.createLinearGradient(0, y, 0, y + 5); gr.addColorStop(0, f > 0.5 ? '#6dff95' : f > 0.25 ? '#ffe45c' : '#ff6a5c'); gr.addColorStop(1, f > 0.5 ? '#1f9e48' : f > 0.25 ? '#c99a0a' : '#b3261e');
      g.fillStyle = gr; this.rr(g, x - w / 2, y, Math.max(5, w * f), 5, 2.5); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x - w / 2 + 2, y + 0.6, Math.max(0, w * f - 4), 1.2); }
    if (e.shield > 0) { g.fillStyle = '#7fd3ff'; g.fillRect(x - w / 2, y - 3, Math.min(w, w * e.shield / e.maxHp), 2); }
    const icons = Object.keys(e.status).map(k => STATUS[k].icon).join('');
    if (icons) { g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillText(icons, x, y - 6); }
  }
  label(g, text, x, y, color) { g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.8)'; g.strokeText(text, x, y); g.fillStyle = color || '#fff'; g.fillText(text, x, y); }

  drawPlayer(g, p, x, y, t, preview) {
    const C = CLASSES[p.cls], L = p.look || defaultLook('boy');
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(0, 22, 18, 6, 0, 0, 7); g.fill();
    if (p.team && !preview) { g.strokeStyle = p.team === 'A' ? '#4aa3ff' : '#ff5252'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 22, 22, 8, 0, 0, 7); g.stroke(); }
    if (!p.alive) { g.font = '34px sans-serif'; g.textAlign = 'center'; g.fillText('🪦', 0, 16); g.restore(); this.label(g, p.name, x, y + 36, '#aaa'); return; }
    const fl = !preview && this.flash[p.id] && this.now() - this.flash[p.id] < 200;
    if (p.status && p.status.camo) g.globalAlpha = 0.45;
    const v = this.vis[p.id];
    const bob = Math.sin(t * 3 + p.id.length) * 2, walk = Math.sin(t * 10) * (v && Math.abs(v.x - (p.x * TS + 32)) > 2 ? 4 : 0);
    g.translate(0, bob);
    const pic = L.drawn && validDrawn(L.drawn) ? this.drawnImg(L.drawn) : null;
    if (pic && pic.complete && pic.naturalWidth) { // 🎨 the hero the player drew
      g.imageSmoothingEnabled = false; if (fl) g.globalAlpha = 0.5;
      g.save(); g.translate(0, 21); g.rotate(walk * 0.01); g.drawImage(pic, -21, -56, 42, 56); g.restore(); g.globalAlpha = p.status && p.status.camo ? 0.45 : 1;
    } else this.drawHeroBody(g, L, fl, walk, p.equip);
    const wp = p.equip ? gearOf(p, 'weapon') : null; // ⚔️ your weapon shows in your hand
    if (wp) { g.save(); g.translate(-19, 4); if (wp.price >= 340) { g.globalAlpha *= 0.55 + 0.25 * Math.sin(t * 4); g.fillStyle = { phoenix: '#ff7a1a', rift: '#b388ff', star: '#7df9ff' }[wp.set] || '#ffe066'; g.beginPath(); g.arc(0, -4, 11, 0, 7); g.fill(); g.globalAlpha = p.status && p.status.camo ? 0.45 : 1; }
      g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText(wp.icon, 0, 2); g.restore(); }
    if (C) { g.font = '18px sans-serif'; g.textAlign = 'center'; g.fillText(C.icon, 20, 2 + Math.sin(t * 4) * 2); }
    if (p.status && p.status.freeze) { g.fillStyle = 'rgba(170,220,255,0.55)'; this.rr(g, -18, -34, 36, 58, 6); g.fill(); g.strokeStyle = '#fff'; g.stroke(); }
    if (p.status && p.status.root) { g.strokeStyle = '#3c8d2f'; g.lineWidth = 3; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 10, 24); g.quadraticCurveTo(i * 16, 10, i * 6, 4); g.stroke(); } }
    g.restore();
    if (preview) return;
    this.bars(g, p, x, y - 44, 40);
    this.label(g, (p.team ? (p.team === 'A' ? '🔵 ' : '🔴 ') : '') + p.name, x, y + 36, p.team ? (p.team === 'A' ? '#9fd0ff' : '#ff9e9e') : '#ffe9a8');
  }
  drawnImg(src) { this.pics = this.pics || {}; let im = this.pics[src]; if (!im) { im = this.pics[src] = new Image(); im.src = src; } return im; }
  shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
  drawHeroBody(g, L, fl, walk, eq) {
    const pc = eq && eq.pants && ITEMS[iid(eq.pants)] ? ITEMS[iid(eq.pants)].color : null, bc = eq && eq.boots && ITEMS[iid(eq.boots)] ? ITEMS[iid(eq.boots)].color : null;
    const W = c => fl ? '#fff' : c, girl = L.gender === 'girl', hc = W(L.hairColor), oc = W(L.outfit), dark = W(this.shade(L.outfit, 0.6));
    const blob = (cx, cy, r) => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); };
    // hair behind the head
    g.fillStyle = hc;
    if (L.hair === 'long') { this.rr(g, -12, -27, 24, 30, 8); g.fill(); }
    if (L.hair === 'ponytail') { g.beginPath(); g.ellipse(13, -14, 5, 11, -0.4, 0, 7); g.fill(); }
    if (L.hair === 'pigtails') { blob(-13, -14, 6); blob(13, -14, 6); g.fillRect(-15, -14, 4, 10); g.fillRect(11, -14, 4, 10); }
    if (L.hair === 'bun') blob(0, -31, 6);
    // legs
    g.fillStyle = W(pc || '#2b2b2b');
    if (girl) { g.fillRect(-7 + walk, 13, 5, 9); g.fillRect(2 - walk, 13, 5, 9); }
    else { g.fillStyle = W(pc || dark); g.fillRect(-8 + walk, 10, 6, 12); g.fillRect(2 - walk, 10, 6, 12); }
    g.fillStyle = W(bc || '#3b2a20');
    if (bc) { g.fillRect(-9 + walk, 16, 8, 7); g.fillRect(1 - walk, 16, 8, 7); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-9 + walk, 16, 8, 2); g.fillRect(1 - walk, 16, 8, 2); }
    else { g.fillRect(-9 + walk, 20, 8, 3); g.fillRect(1 - walk, 20, 8, 3); }
    // body
    g.fillStyle = oc; g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 2;
    const bodyPath = () => { if (girl) { g.beginPath(); g.moveTo(-9, -10); g.lineTo(9, -10); g.lineTo(15, 15); g.lineTo(-15, 15); g.closePath(); } else this.rr(g, -12, -10, 24, 22, 6); };
    bodyPath(); g.fill();
    if (!fl && L.tex && L.tex !== 'none') { g.save(); bodyPath(); g.clip(); this.texPat(g, L, -16, -12, 32, 28, 1, performance.now() / 1000); g.restore(); } // 🎨 texture
    const am = eq && eq.armor && idur(eq.armor) > 0 ? ITEMS[iid(eq.armor)] : null;
    if (am && am.plate) { // 🛡️ your armor shows on your hero: chest plate + shoulders
      g.save(); bodyPath(); g.clip(); g.fillStyle = W(am.plate); g.fillRect(-16, -11, 32, 17); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-8, -8, 4, 11); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 6); g.stroke(); g.restore();
      g.fillStyle = W(am.plate); g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.5; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 12, -7, 6, 4.5, sx * 0.3, 0, 7); g.fill(); g.stroke();
        if (am.thorns) { g.beginPath(); g.moveTo(sx * 9, -10); g.lineTo(sx * 13, -18); g.lineTo(sx * 16, -9); g.closePath(); g.fill(); g.stroke(); } }
      if (am.set && !fl) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -7); g.lineTo(4, -2); g.lineTo(0, 3); g.lineTo(-4, -2); g.closePath(); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 2;
    }
    bodyPath(); g.stroke(); g.fillStyle = dark; if (girl) g.fillRect(-10, 1, 20, 3); else g.fillRect(-12, 6, 24, 3);
    // arms
    g.fillStyle = W(L.skin); blob(-13, 4, 3.5); blob(13, 4, 3.5);
    // head
    g.fillStyle = W(L.skin); blob(0, -20, 10);
    g.fillStyle = '#222'; g.fillRect(-5, -22, 3, 3); g.fillRect(2, -22, 3, 3);
    if (girl) { g.strokeStyle = '#222'; g.lineWidth = 1; g.beginPath(); g.moveTo(-5, -22); g.lineTo(-7, -24); g.moveTo(5, -22); g.lineTo(7, -24); g.stroke();
      g.fillStyle = 'rgba(255,120,140,0.45)'; blob(-6, -16, 2); blob(6, -16, 2); }
    g.strokeStyle = '#6b2a2a'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, -17, 3, 0.2, Math.PI - 0.2); g.stroke();
    // hair on top
    g.fillStyle = hc;
    const cap = () => { g.beginPath(); g.arc(0, -21, 10.5, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(10, -22); g.quadraticCurveTo(0, -27, -10, -22); g.fill(); };
    if (['short', 'long', 'ponytail', 'pigtails', 'bun'].includes(L.hair)) { cap(); if (L.hair === 'short' && !girl) g.fillRect(-9, -27, 6, 4);
      if (L.hair === 'long') { g.fillRect(-12, -24, 4, 16); g.fillRect(8, -24, 4, 16); } }
    if (L.hair === 'spiky') { cap(); g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(i * 4.5 - 4, -26); g.lineTo(i * 4.5, -37 + Math.abs(i) * 2); g.lineTo(i * 4.5 + 4, -26); } g.fill(); }
    if (L.hair === 'curly') for (let i = -4; i <= 4; i++) blob(i * 2.6, -29 + Math.abs(i) * 1.3 + (i % 2 ? 1 : 0), 4);
    if (L.hair === 'mohawk') { g.beginPath(); g.moveTo(-3, -27); g.lineTo(0, -40); g.lineTo(3, -27); g.lineTo(5, -25); g.lineTo(0, -38); g.lineTo(-5, -25); g.fill(); g.fillRect(-2.5, -38, 5, 12); }
    // hat
    const hat = L.hat;
    if (hat === 'wizard') { g.fillStyle = dark; g.beginPath(); g.moveTo(-14, -26); g.lineTo(14, -26); g.lineTo(3, -50); g.fill(); g.fillStyle = W('#ffd700'); g.fillRect(-11, -29, 22, 3); }
    if (hat === 'helmet') { g.fillStyle = W('#9aa5ad'); g.beginPath(); g.arc(0, -22, 11.5, Math.PI, 0); g.fill(); g.fillStyle = W('#6c7a83'); g.fillRect(-1.5, -33, 3, 11); }
    if (hat === 'hood') { g.fillStyle = dark; g.beginPath(); g.arc(0, -21, 12.5, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(9, -24); g.quadraticCurveTo(0, -31, -9, -24); g.closePath(); g.fill(); }
    if (hat === 'cap') { g.fillStyle = oc; g.beginPath(); g.arc(0, -24, 10, Math.PI, 0); g.fill(); g.fillStyle = dark; g.fillRect(0, -26, 16, 3); }
    if (hat === 'crown') { g.fillStyle = W('#ffd700'); g.beginPath(); g.moveTo(-9, -27); g.lineTo(-9, -36); g.lineTo(-4.5, -31); g.lineTo(0, -38); g.lineTo(4.5, -31); g.lineTo(9, -36); g.lineTo(9, -27); g.fill(); g.fillStyle = W('#e74c3c'); blob(0, -30, 1.8); }
    if (hat === 'bow') { g.fillStyle = W('#ff4d8d'); g.beginPath(); g.moveTo(6, -30); g.lineTo(0, -35); g.lineTo(0, -25); g.closePath(); g.moveTo(6, -30); g.lineTo(12, -35); g.lineTo(12, -25); g.closePath(); g.fill(); blob(6, -30, 2.2); }
    if (hat === 'horns') { g.fillStyle = W('#7a1f1f'); g.beginPath(); g.moveTo(-8, -27); g.lineTo(-12, -38); g.lineTo(-3, -29); g.moveTo(8, -27); g.lineTo(12, -38); g.lineTo(3, -29); g.fill(); }
    if (hat === 'cat') { g.fillStyle = hc; g.beginPath(); g.moveTo(-10, -25); g.lineTo(-8, -37); g.lineTo(-2, -29); g.moveTo(10, -25); g.lineTo(8, -37); g.lineTo(2, -29); g.fill(); g.fillStyle = W('#ffb3c6'); g.beginPath(); g.moveTo(-8, -27); g.lineTo(-7.5, -33); g.lineTo(-4, -28.5); g.moveTo(8, -27); g.lineTo(7.5, -33); g.lineTo(4, -28.5); g.fill(); }
  }
  // 🎨 custom textures (hero clothes, pet dragons): drawn inside the box X,Y,W,H; u = pattern size
  texPat(g, L, X, Y, W, H, u, t) {
    const c = L.texColor || '#ffd700', k = L.tex, dk = this.shade(c, 0.55);
    const star = (x, y, r) => { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.3, y - r * 0.3); g.lineTo(x + r, y); g.lineTo(x + r * 0.3, y + r * 0.3); g.lineTo(x, y + r); g.lineTo(x - r * 0.3, y + r * 0.3); g.lineTo(x - r, y); g.lineTo(x - r * 0.3, y - r * 0.3); g.closePath(); g.fill(); };
    const spots = n => { const out = []; for (let i = 0; i < n; i++) out.push([X + ((i * 37 + 11) % 100) / 100 * W, Y + ((i * 61 + 23) % 100) / 100 * H, i]); return out; };
    const many = Math.max(4, Math.round(W * H / (60 * u * u)));
    g.save(); g.lineCap = 'round';
    if (k === 'img') { const im = L.texImg && this.drawnImg(L.texImg);
      if (im && im.complete && im.naturalWidth) { g.imageSmoothingEnabled = false; const p = g.createPattern(im, 'repeat');
        if (p.setTransform) p.setTransform(new DOMMatrix().translate(X, Y).scale(u * 0.75, u * 0.75)); g.globalAlpha *= 0.95; g.fillStyle = p; g.fillRect(X, Y, W, H); } }
    if (k === 'stripes') { g.strokeStyle = c; g.lineWidth = 2.6 * u; g.beginPath(); for (let i = -H; i < W + H; i += 7 * u) { g.moveTo(X + i, Y); g.lineTo(X + i - H, Y + H); } g.stroke(); }
    if (k === 'spots') { g.fillStyle = c; for (const [x, y, i] of spots(many)) { g.beginPath(); g.arc(x, y, (1.8 + i % 3) * u, 0, 7); g.fill(); } }
    if (k === 'scales') { g.fillStyle = dk; g.globalAlpha *= 0.35; g.fillRect(X, Y, W, H); g.globalAlpha /= 0.35; g.strokeStyle = c; g.lineWidth = 1.3 * u;
      for (let r = 0, y = Y; y < Y + H + 6 * u; y += 5 * u, r++) for (let x = X - 8 * u + (r % 2) * 4 * u; x < X + W + 8 * u; x += 8 * u) { g.beginPath(); g.arc(x, y, 4 * u, 0.15, Math.PI - 0.15); g.stroke(); } }
    if (k === 'stars') { g.fillStyle = c; for (const [x, y, i] of spots(many)) { g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 3 + i); star(x, y, (2.2 + i % 2) * u); } }
    if (k === 'flames') { for (let x = X - 2 * u, i = 0; x < X + W + 4 * u; x += 6 * u, i++) { const h = (9 + 5 * Math.sin(t * 9 + i * 1.7)) * u;
        g.fillStyle = c; g.beginPath(); g.moveTo(x - 4 * u, Y + H); g.quadraticCurveTo(x - 3 * u, Y + H - h * 0.6, x, Y + H - h); g.quadraticCurveTo(x + 3 * u, Y + H - h * 0.6, x + 4 * u, Y + H); g.fill();
        g.fillStyle = '#fff3a0'; g.beginPath(); g.moveTo(x - 2 * u, Y + H); g.quadraticCurveTo(x, Y + H - h * 0.7, x + 2 * u, Y + H); g.fill(); } }
    if (k === 'checker') { g.fillStyle = c; g.globalAlpha *= 0.8; const q = 5 * u; for (let y = 0; y * q < H; y++) for (let x = 0; x * q < W; x++) if ((x + y) % 2) g.fillRect(X + x * q, Y + y * q, q, q); }
    if (k === 'zigzag') { g.strokeStyle = c; g.lineWidth = 2 * u; for (let y = Y + 3 * u; y < Y + H; y += 7 * u) { g.beginPath(); for (let x = X, i = 0; x <= X + W + 4 * u; x += 4 * u, i++) g.lineTo(x, y + (i % 2 ? 2.5 : -2.5) * u); g.stroke(); } }
    if (k === 'camo') { g.globalAlpha *= 0.85; for (const [x, y, i] of spots(many + 3)) { g.fillStyle = i % 2 ? c : dk; g.beginPath(); g.ellipse(x, y, (4 + i % 3) * u, (2.5 + i % 2) * u, i, 0, 7); g.fill(); } }
    if (k === 'metal') { const gr = g.createLinearGradient(X, Y, X + W, Y + H); gr.addColorStop(0, '#f4f6f8'); gr.addColorStop(0.35, '#8d99a6'); gr.addColorStop(0.6, '#e3e8ec'); gr.addColorStop(1, '#5c6a78');
      g.globalAlpha *= 0.85; g.fillStyle = gr; g.fillRect(X, Y, W, H); const sx = X + ((t * 40 * u) % (W * 2)) - W / 2; g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.moveTo(sx, Y); g.lineTo(sx + 5 * u, Y); g.lineTo(sx - H * 0.5 + 5 * u, Y + H); g.lineTo(sx - H * 0.5, Y + H); g.fill();
      g.fillStyle = c; for (const [x, y] of spots(Math.max(3, many / 3 | 0))) { g.beginPath(); g.arc(x, y, 1.3 * u, 0, 7); g.fill(); } }
    if (k === 'glow') { const p = 0.5 + 0.5 * Math.sin(t * 4), gr = g.createRadialGradient(X + W / 2, Y + H / 2, 1, X + W / 2, Y + H / 2, Math.max(W, H) * 0.7);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha *= 0.45 + 0.4 * p; g.fillStyle = gr; g.fillRect(X, Y, W, H);
      g.globalAlpha = 1; g.fillStyle = '#fff'; for (const [x, y, i] of spots(Math.max(3, many / 3 | 0))) if (Math.sin(t * 5 + i * 2) > 0.3) star(x, y, 1.6 * u); }
    if (k === 'rainbow') { const q = 5 * u; g.globalAlpha *= 0.8; for (let i = 0; i * q < W + H; i++) { g.fillStyle = `hsl(${(i * 40 + t * 90) % 360},85%,60%)`; g.beginPath(); g.moveTo(X + i * q, Y); g.lineTo(X + i * q + q, Y); g.lineTo(X + i * q + q - H, Y + H); g.lineTo(X + i * q - H, Y + H); g.fill(); } }
    if (k === 'galaxy') { g.globalAlpha *= 0.9; g.fillStyle = '#14062e'; g.fillRect(X, Y, W, H); const gr = g.createRadialGradient(X + W * 0.35, Y + H * 0.4, 1, X + W * 0.35, Y + H * 0.4, Math.max(W, H) * 0.6);
      gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(X, Y, W, H); g.fillStyle = '#fff';
      for (const [x, y, i] of spots(many * 2)) { g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)); g.fillRect(x, y, (i % 4 ? 0.9 : 1.8) * u, (i % 4 ? 0.9 : 1.8) * u); } }
    g.restore();
  }
  // a pet dragon wearing its hero's texture (painted on an off-screen canvas so it stays inside the dragon)
  drawDragonTex(g, fake, t, L) {
    if (!L || !L.tex || L.tex === 'none') return this.drawDragon(g, fake, 0, 0, t);
    const c = this.texCv || (this.texCv = document.createElement('canvas')); c.width = 280; c.height = 240; const o = c.getContext('2d');
    o.translate(140, 150); this.drawDragon(o, fake, 0, 0, t);
    o.globalCompositeOperation = 'source-atop'; o.globalAlpha = 0.6; this.texPat(o, L, -140, -150, 280, 175, 2.4, t);
    g.drawImage(c, -140, -150);
  }
  // 🎨 world texture (picked in 🎨 Textures) laid over the floor and walls
  worldTex(g, s, t) {
    const k = window.WORLD_TEX; if (!k || k === 'normal' || !s.tiles) return;
    g.save();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const tt = s.tiles[y][x], X = x * TS, Y = y * TS, r = ((x * 73856093) ^ (y * 19349663)) >>> 0, wall = tt === 1 || tt === 2 || tt === 4, liq = tt === 3, w = Math.sin(t * 2 + x * 0.7 + y * 1.3);
      const fill = c => { g.fillStyle = c; g.fillRect(X, Y, TS, TS); };
      if (k === 'lava') {
        if (liq) fill(`rgba(255,${90 + 40 * w | 0},0,${0.55 + 0.15 * w})`);
        else if (wall) { fill('rgba(110,15,0,0.5)'); g.fillStyle = `rgba(255,120,0,${0.4 + 0.25 * w})`; g.fillRect(X, Y + TS - 5, TS, 5); }
        else { fill('rgba(30,8,0,0.42)'); g.strokeStyle = `rgba(255,${110 + 60 * w | 0},0,${0.55 + 0.3 * w})`; g.lineWidth = 2; g.beginPath(); g.moveTo(X + r % 64, Y); g.lineTo(X + 32 + (r >> 5) % 20 - 10, Y + 32); g.lineTo(X + (r >> 9) % 64, Y + TS); g.stroke(); }
      } else if (k === 'crystal') {
        if (liq) fill('rgba(170,230,255,0.5)');
        else if (wall) { fill('rgba(120,70,230,0.45)'); g.fillStyle = 'rgba(220,190,255,0.55)'; g.beginPath(); g.moveTo(X + 18, Y + TS); g.lineTo(X + 32, Y + 8); g.lineTo(X + 46, Y + TS); g.fill(); }
        else { fill('rgba(120,200,255,0.22)'); if (r % 4 === 0) { g.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * w})`; const sx = X + 10 + r % 44, sy = Y + 10 + (r >> 6) % 44; g.beginPath(); g.moveTo(sx, sy - 5); g.lineTo(sx + 1.5, sy); g.lineTo(sx, sy + 5); g.lineTo(sx - 1.5, sy); g.fill(); g.fillRect(sx - 5, sy - 0.75, 10, 1.5); } }
      } else if (k === 'candy') {
        if (liq) fill('rgba(255,140,200,0.5)');
        else if (wall) { fill('rgba(255,80,140,0.5)'); g.save(); g.beginPath(); g.rect(X, Y, TS, TS); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 6; g.beginPath(); for (let i = -TS; i < TS * 2; i += 18) { g.moveTo(X + i, Y); g.lineTo(X + i + TS, Y + TS); } g.stroke(); g.restore(); }
        else { fill((x + y) % 2 ? 'rgba(255,182,213,0.4)' : 'rgba(255,255,255,0.3)'); for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff4d8d', '#4dd2ff', '#ffe14d', '#7dff8a'][(r >> (i * 3)) % 4]; g.fillRect(X + (r >> (i * 4)) % 56 + 4, Y + (r >> (i * 5 + 2)) % 56 + 4, 6, 2.5); } }
      } else if (k === 'night') {
        fill(wall ? 'rgba(0,0,20,0.6)' : liq ? 'rgba(20,40,120,0.45)' : 'rgba(10,15,55,0.5)');
        if (!wall && !liq && r % 5 === 0) { g.fillStyle = `rgba(255,255,220,${0.35 + 0.45 * Math.abs(w)})`; g.fillRect(X + r % 60, Y + (r >> 6) % 60, 2, 2); }
      } else if (k === 'neon') {
        if (liq) fill(`rgba(0,255,200,${0.3 + 0.1 * w})`);
        else if (wall) { fill('rgba(40,0,50,0.55)'); g.strokeStyle = `rgba(255,0,220,${0.6 + 0.3 * w})`; g.lineWidth = 2; g.strokeRect(X + 3, Y + 3, TS - 6, TS - 6); }
        else { fill('rgba(5,0,25,0.55)'); g.strokeStyle = `rgba(0,255,255,${0.35 + 0.2 * Math.sin(t * 3 + x + y)})`; g.lineWidth = 1.5; g.strokeRect(X + 1, Y + 1, TS - 2, TS - 2); }
      } else if (k === 'gold') {
        fill(wall ? 'rgba(170,120,0,0.45)' : liq ? 'rgba(255,215,0,0.45)' : 'rgba(255,200,40,0.26)');
        const band = (((x + y) - t * 3) % 16 + 16) % 16; if (band < 1.5) fill('rgba(255,250,200,0.3)');
        if (wall) { g.strokeStyle = 'rgba(255,240,150,0.6)'; g.lineWidth = 2; g.strokeRect(X + 2, Y + 2, TS - 4, TS - 4); }
      } else if (k === 'jungle') {
        if (liq) fill('rgba(30,120,90,0.45)');
        else if (wall) { fill('rgba(20,80,20,0.5)'); g.strokeStyle = 'rgba(90,200,70,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X + r % 50 + 7, Y); g.quadraticCurveTo(X + 32 + 12 * w, Y + 32, X + (r >> 6) % 50 + 7, Y + TS); g.stroke(); }
        else { fill('rgba(40,140,40,0.28)'); if (r % 3 === 0) { g.fillStyle = 'rgba(30,110,30,0.75)'; g.beginPath(); g.ellipse(X + 12 + r % 40, Y + 12 + (r >> 6) % 40, 7, 3, (r % 6) * 0.5, 0, 7); g.fill(); } }
      } else if (k === 'snow') {
        fill(wall ? 'rgba(200,225,255,0.5)' : liq ? 'rgba(160,210,255,0.5)' : 'rgba(255,255,255,0.4)');
        if (!wall && !liq && r % 3 === 0) { g.fillStyle = 'rgba(170,200,240,0.6)'; g.beginPath(); g.arc(X + r % 56 + 4, Y + (r >> 6) % 56 + 4, 3, 0, 7); g.fill(); }
      }
    }
    g.restore();
  }
  rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  drawDragon(g, e, x, y, t) {
    const T = TRIBES[e.tribe], st = T.style, seed = e.id.charCodeAt(1) || 1;
    let alpha = 1, rot = 0, sxs = 1, sys = 1, flapSpd = 5, flapAmp = 1;
    const dyingT = this.dying[e.id] ? (this.now() - this.dying[e.id]) / 1400 : 0;
    if (st === 'hover') { y += Math.sin(t * 2.5 + seed) * 7 - 6; flapSpd = 7; }
    if (st === 'shimmer') flapSpd = 3;
    if (st === 'sway') rot = Math.sin(t * 1.5 + seed) * 0.09;
    if (st === 'wobble') { sxs = 1 + Math.sin(t * 3) * 0.06; sys = 1 - Math.sin(t * 3) * 0.06; flapAmp = 0.5; flapSpd = 2; }
    if (st === 'fade') alpha = 0.78 + 0.22 * Math.sin(t * 2);
    if (st === 'flutter') flapSpd = 9;
    if (st === 'buzz') { x += (Math.random() - .5) * 2.5; y += (Math.random() - .5) * 2.5; flapSpd = 30; flapAmp = 0.6; }
    if (e.status.camo) alpha = e.tribe === 'rain' ? 0.22 : alpha * 0.7;
    if (dyingT) { alpha *= 1 - dyingT; rot += dyingT * 1.4; y += dyingT * 20; }
    const sc = e.boss ? 1.3 : 1;
    // face nearest player
    let face = -1; const ps = this.s && !e.petMini ? this.s.players.filter(p => p.alive) : [];
    if (ps.length) { const n = ps.reduce((a, b) => Math.abs(a.x - e.x) + Math.abs(a.y - e.y) <= Math.abs(b.x - e.x) + Math.abs(b.y - e.y) ? a : b); face = n.x > e.x ? 1 : -1; }
    const fl = this.flash[e.id] && this.now() - this.flash[e.id] < 220;
    const body = fl ? '#ffffff' : st === 'rainbow' ? `hsl(${(t * 50 + seed * 30) % 360},70%,50%)` : T.body;
    const belly = fl ? '#ffffff' : st === 'rainbow' ? `hsl(${(t * 50 + 180) % 360},80%,60%)` : T.belly;
    const wing = st === 'rainbow' ? `hsl(${(t * 50 + 90) % 360},75%,55%)` : T.wing;
    const flap = 0.55 + 0.45 * Math.sin(t * flapSpd + seed) * flapAmp;
    g.save(); g.translate(x, y + 4);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(0, 22, 30 * sc, 8, 0, 0, 7); g.fill();
    g.globalAlpha = Math.max(0, alpha);
    g.rotate(rot); g.scale(-face * sc * sxs, sc * sys); // drawn facing left by default
    if (st === 'fade' || e.tribe === 'night') { if (e.status.camo) { g.fillStyle = 'rgba(150,80,255,0.25)'; g.beginPath(); g.arc(0, -8, 44, 0, 7); g.fill(); } }
    if (e.boss) { g.fillStyle = `rgba(255,120,0,${0.15 + 0.1 * Math.sin(t * 3)})`; g.beginPath(); g.arc(0, -8, 48, 0, 7); g.fill(); }
    // tail
    const tw = Math.sin(t * (st === 'tail' ? 3 : 2) + seed) * (st === 'tail' ? 14 : 8);
    g.strokeStyle = body; g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(14, 4); g.quadraticCurveTo(32, 14, 46, 2 + tw); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(40, 6 + tw * 0.7); g.lineTo(54, -2 + tw); g.stroke();
    const tx = 54, ty = -2 + tw;
    g.fillStyle = T.belly;
    if (e.tribe === 'sand' || e.tribe === 'hive') { g.fillStyle = e.tribe === 'sand' ? '#333' : '#222'; g.beginPath(); g.moveTo(tx, ty - 6); g.lineTo(tx + 12, ty); g.lineTo(tx, ty + 6); g.fill(); }
    if (e.tribe === 'sea') { g.fillStyle = T.belly; g.beginPath(); g.moveTo(tx - 4, ty); g.lineTo(tx + 10, ty - 10); g.lineTo(tx + 10, ty + 10); g.fill(); }
    if (e.tribe === 'leaf') { g.fillStyle = '#7fd85b'; g.beginPath(); g.ellipse(tx + 6, ty, 10, 5, 0.3, 0, 7); g.fill(); }
    // back wing(s)
    const wingPoly = (ox, oy, k, col) => {
      g.fillStyle = col; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5; g.beginPath();
      if (e.tribe === 'silk' || e.tribe === 'leaf') { g.ellipse(ox + 6, oy - 26 * k, 14, 22 * k + 2, 0.3, 0, 7); }
      else { g.moveTo(ox, oy); g.lineTo(ox - 12, oy - 44 * k); g.lineTo(ox + 6, oy - 34 * k); g.lineTo(ox + 20, oy - 40 * k); g.lineTo(ox + 26, oy - 4); g.closePath(); }
      g.fill(); g.stroke();
      if (e.tribe === 'night') { g.fillStyle = '#e8e8ff'; for (let i = 0; i < 5; i++) g.fillRect(ox - 4 + i * 5, oy - 20 * k - (i * 7 % 13), 1.5, 1.5); }
    };
    const darker = 'rgba(0,0,0,0.25)';
    wingPoly(-2, -6, flap * 0.85, wing); g.fillStyle = darker;
    if (e.tribe === 'silk') wingPoly(8, -2, flap * 0.6, '#81ecec');
    // legs
    g.fillStyle = fl ? '#fff' : this.shade(T.body); [[-14, 12], [-4, 14], [8, 14], [16, 12]].forEach(([lx, ly]) => { g.beginPath(); g.ellipse(lx, ly, 4, 7, 0, 0, 7); g.fill(); });
    // body
    g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, 24, 15, 0, 0, 7); g.fill();
    g.fillStyle = belly; g.beginPath(); g.ellipse(-2, 6, 18, 7, 0, 0, 7); g.fill();
    if (e.tribe === 'hive') { g.fillStyle = '#222'; for (let i = -12; i <= 12; i += 8) g.fillRect(i, -14, 4, 22); }
    if (e.tribe === 'sea') { g.fillStyle = `rgba(120,255,240,${0.5 + 0.5 * Math.sin(t * 4)})`; for (let i = -14; i <= 14; i += 7) { g.beginPath(); g.arc(i, -6, 2, 0, 7); g.fill(); } }
    if (e.tribe === 'ice' || e.tribe === 'sky') { g.fillStyle = e.tribe === 'ice' ? '#fff' : '#a52a12'; for (let i = -16; i <= 16; i += 8) { g.beginPath(); g.moveTo(i - 3, -13); g.lineTo(i, -21); g.lineTo(i + 3, -13); g.fill(); } }
    if (e.tribe === 'mud') { g.fillStyle = 'rgba(60,35,15,0.6)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-14 + i * 7, -2 + (i % 2) * 6, 3, 0, 7); g.fill(); } }
    // neck + head
    g.strokeStyle = body; g.lineWidth = 11; g.beginPath(); g.moveTo(-16, -4); g.lineTo(-26, -18); g.stroke();
    g.fillStyle = body; g.beginPath(); g.ellipse(-31, -22, 12, 9, -0.2, 0, 7); g.fill();
    g.beginPath(); g.ellipse(-42, -19, 8, 5.5, -0.1, 0, 7); g.fill();
    // frills/horns per tribe
    g.fillStyle = T.belly; g.strokeStyle = this.shade(T.body); g.lineWidth = 3;
    if (e.tribe === 'sky' || e.tribe === 'mud' || e.tribe === 'night') { g.beginPath(); g.moveTo(-28, -29); g.quadraticCurveTo(-20, -40, -14, -38); g.stroke(); g.beginPath(); g.moveTo(-33, -30); g.quadraticCurveTo(-28, -42, -22, -42); g.stroke(); }
    if (e.tribe === 'ice') { g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-34 + i * 6, -29); g.lineTo(-30 + i * 6, -42); g.lineTo(-28 + i * 6, -29); g.fill(); } }
    if (e.tribe === 'rain' || e.tribe === 'sand') { g.fillStyle = e.tribe === 'rain' ? `hsl(${(t * 80) % 360},90%,60%)` : '#c9a050'; g.beginPath(); g.moveTo(-24, -30); g.lineTo(-18, -36); g.lineTo(-20, -24); g.lineTo(-14, -28); g.lineTo(-20, -16); g.fill(); }
    if (e.tribe === 'sea') { g.fillStyle = T.belly; g.beginPath(); g.moveTo(-34, -30); g.lineTo(-22, -38); g.lineTo(-22, -26); g.fill(); }
    if (e.tribe === 'silk' || e.tribe === 'hive') { g.strokeStyle = '#333'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-32, -30); g.quadraticCurveTo(-38, -44, -44, -46); g.moveTo(-28, -30); g.quadraticCurveTo(-30, -46, -34, -50); g.stroke(); g.fillStyle = '#333'; g.beginPath(); g.arc(-44, -46, 2.5, 0, 7); g.arc(-34, -50, 2.5, 0, 7); g.fill(); }
    if (e.tribe === 'leaf') { g.fillStyle = '#9be564'; g.beginPath(); g.ellipse(-26, -34, 8, 3.5, -0.8, 0, 7); g.fill(); }
    if (e.queen) { // golden crown
      g.fillStyle = '#ffd700'; g.strokeStyle = '#a67c00'; g.lineWidth = 1.5; g.beginPath();
      g.moveTo(-40, -29); g.lineTo(-38, -42); g.lineTo(-34, -34); g.lineTo(-31, -45); g.lineTo(-28, -34); g.lineTo(-24, -42); g.lineTo(-22, -29); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#e0115f'; g.beginPath(); g.arc(-31, -33, 2, 0, 7); g.fill();
    }
    // eye + nostril
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-34, -25, 3.5, 0, 7); g.fill();
    g.fillStyle = e.tribe === 'night' ? '#000' : e.tribe === 'ice' ? '#2a7fff' : '#b8860b'; g.beginPath(); g.arc(-35, -25, 2, 0, 7); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.arc(-47, -21, 1.3, 0, 7); g.fill();
    // breath glow at mouth
    const bg = this.breathGlow[e.id];
    if (bg) { const k = (this.now() - bg.t0) / 600; if (k > 1) delete this.breathGlow[e.id]; else { g.fillStyle = bg.color; g.globalAlpha = (1 - k) * alpha; g.beginPath(); g.arc(-50, -18, 8 + k * 6, 0, 7); g.fill(); g.globalAlpha = alpha; } }
    // front wing
    wingPoly(4, -8, flap, this.tint(wing));
    if (e.tribe === 'silk') wingPoly(12, -4, flap * 0.7, '#a29bfe');
    if (e.status.freeze) { g.globalAlpha = 0.5; g.fillStyle = '#bdf'; g.fillRect(-52, -50, 110, 72); }
    g.restore();
    if (st === 'leafy' && !dyingT) { for (let i = 0; i < 3; i++) { const a = t * 1.5 + i * 2.1; g.fillStyle = '#5fbf4a'; g.beginPath(); g.ellipse(x + Math.cos(a) * 40, y - 6 + Math.sin(a) * 18, 6, 3, a, 0, 7); g.fill(); } }
    if (dyingT || e.petMini) return;
    this.bars(g, e, x, y - 58 * sc, 56);
    this.label(g, e.name + (e.status.camo && e.tribe === 'rain' ? ' (hidden)' : ''), x, y + 40, e.boss ? '#ffb347' : '#ffd0d0');
  }
  shade(hex) { if (hex[0] !== '#') return '#333'; const n = parseInt(hex.slice(1), 16); const r = (n >> 16) * 0.6, gg = ((n >> 8) & 255) * 0.6, b = (n & 255) * 0.6; return `rgb(${r | 0},${gg | 0},${b | 0})`; }
  tint(c) { return c; }

  ambient(e, x, y) {
    if (!e.alive) return;
    const r = Math.random();
    for (const k in e.status) { const cols = STATUS_AMBIENT[k]; if (cols && r < 0.25) this.parts.push({ x: x + (Math.random() - .5) * 30, y: y + 10, vx: (Math.random() - .5) * .5, vy: -1 - Math.random(), life: 30, max: 30, color: cols[(Math.random() * cols.length) | 0], size: 2 + Math.random() * 3, type: k === 'freeze' ? 'spark' : 'dot' }); }
    if (e.tribe === 'ice' && r < 0.1) this.parts.push({ x: x + (Math.random() - .5) * 60, y: y - 20 + (Math.random() - .5) * 40, vx: 0, vy: 0.3, life: 30, max: 30, color: '#fff', size: 2, type: 'spark' });
    if (e.tribe === 'sky' && r < 0.15) this.parts.push({ x: x - 10, y: y - 20, vx: (Math.random() - .5), vy: -0.8, life: 20, max: 20, color: '#ff8c00', size: 2, type: 'dot' });
  }
  drawParticles(g, t) {
    const now = this.now();
    for (const p of this.proj) {
      const k = (now - p.t0) / p.dur;
      if (k >= 1) { p.done = true; this.burst(p.tx, p.ty, 18, [p.color, '#fff']); if (p.aoe) this.rings.push({ x: p.tx, y: p.ty, t0: now, r: TS * 1.5, color: p.color }); continue; }
      const x = p.sx + (p.tx - p.sx) * k, y = p.sy + (p.ty - p.sy) * k - Math.sin(k * Math.PI) * 30;
      g.fillStyle = p.color; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
      this.parts.push({ x, y, vx: 0, vy: 0, life: 12, max: 12, color: p.color, size: 4, type: 'dot' });
    }
    this.proj = this.proj.filter(p => !p.done);
    for (const p of this.parts) {
      if (p.delay > 0) { p.delay--; continue; }
      p.x += p.vx; p.y += p.vy; if (p.grav) p.vy += p.grav; p.life--; if (p.grow) p.size += p.grow;
      const a = Math.max(0, p.life / p.max); g.globalAlpha = a; g.fillStyle = p.color;
      if (p.type === 'leaf') { g.beginPath(); g.ellipse(p.x, p.y, p.size, p.size / 2, p.life / 5, 0, 7); g.fill(); }
      else if (p.type === 'silk') { g.strokeStyle = p.color; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 4, p.y - p.vy * 4); g.stroke(); }
      else if (p.type === 'spark') { g.fillRect(p.x - p.size / 2, p.y - 0.75, p.size, 1.5); g.fillRect(p.x - 0.75, p.y - p.size / 2, 1.5, p.size); }
      else { g.beginPath(); g.arc(p.x, p.y, p.size, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
    this.parts = this.parts.filter(p => p.life > 0);
    if (this.parts.length > 900) this.parts.splice(0, this.parts.length - 900);
    for (const m of this.marks) { const k = (now - m.t0) / 350; if (k > 1) { m.done = 1; continue; } g.strokeStyle = m.color; g.globalAlpha = 1 - k; g.lineWidth = 4;
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(m.x - 20 + i * 9, m.y - 22); g.lineTo(m.x + 14 + i * 9, m.y + 20); g.stroke(); } }
    this.marks = this.marks.filter(m => !m.done);
    for (const r of this.rings) { const k = (now - r.t0) / 600; if (k < 0) continue; if (k > 1) { r.done = 1; continue; } g.strokeStyle = r.color; g.globalAlpha = 1 - k; g.lineWidth = 4; g.beginPath(); g.arc(r.x, r.y, r.r * k, 0, 7); g.stroke(); }
    this.rings = this.rings.filter(r => !r.done); g.globalAlpha = 1;
    for (const an of this.anims) { const k = (now - an.t0) / an.dur; if (k < 0) continue; if (k >= 1) { an.done = 1; continue; }
      g.save(); try { an.draw(g, k); } catch (e) { an.done = 1; } g.restore(); }
    this.anims = this.anims.filter(a => !a.done); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (this.flashT && now - this.flashT < 160) { g.fillStyle = `rgba(255,250,220,${0.28 * (1 - (now - this.flashT) / 160)})`; g.fillRect(-100, -100, COLS * TS + 200, ROWS * TS + 200); }
    if (this.guideFor && this.vis[this.guideFor]) { // 🐉 Ember, the guide dragon, flies next to your hero
      const v = this.vis[this.guideFor], t2 = now / 1000, x = v.x + 30 + Math.sin(t2 * 1.6) * 8, y = v.y - 54 + Math.sin(t2 * 3) * 5;
      const gr = g.createRadialGradient(x, y, 0, x, y, 24); gr.addColorStop(0, 'rgba(255,215,120,0.55)'); gr.addColorStop(1, 'rgba(255,215,120,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill();
      g.save(); g.translate(x, y); g.scale(-0.28, 0.28); this.drawDragon(g, { id: 'emberGuide', tribe: 'sky', status: {}, alive: true, hp: 1, maxHp: 1, name: '', petMini: true }, 0, 0, t2); g.restore();
      if (Math.random() < 0.2) this.parts.push({ x, y: y + 6, vx: (Math.random() - .5) * 0.5, vy: 0.6, life: 24, max: 24, color: '#ffd27a', size: 2, type: 'spark' }); }
    for (const tx of this.texts) { const k = (now - tx.t0) / 1100; if (k > 1) { tx.done = 1; continue; }
      const pop = tx.small ? 1 : k < 0.1 ? 0.5 + k / 0.1 * 0.8 : k < 0.2 ? 1.3 - (k - 0.1) / 0.1 * 0.3 : 1, dx = tx.small ? 0 : (tx.dx === undefined ? (tx.dx = (Math.random() - .5) * 36) : tx.dx) * k;
      const X = tx.x + dx, Y = tx.y - k * 46 + (tx.small ? 0 : Math.sin(Math.min(1, k * 3) * Math.PI) * -8);
      g.globalAlpha = 1 - k * k * k; g.font = `900 ${Math.round((tx.big ? 30 : tx.small ? 14 : 22) * pop)}px ${tx.small ? 'sans-serif' : 'Georgia, serif'}`; g.textAlign = 'center'; g.lineJoin = 'round';
      g.lineWidth = tx.small ? 4 : 6; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(tx.text, X, Y);
      if (!tx.small) { g.save(); g.shadowColor = tx.color; g.shadowBlur = 14; g.fillStyle = tx.color; g.fillText(tx.text, X, Y); g.restore(); } else { g.fillStyle = tx.color; g.fillText(tx.text, X, Y); } }
    this.texts = this.texts.filter(t => !t.done); g.globalAlpha = 1;
  }
  drawOverlay(g, s, key, t) {
    const W = COLS * TS, H = ROWS * TS, now = this.now();
    for (const b of (this.says || [])) {
      const k = (now - b.t0) / 4500; if (k > 1 || !this.vis[b.id]) { b.done = 1; continue; }
      const c = this.center(b.id); g.font = 'bold 13px sans-serif';
      const words = b.text.split(' '), lines = []; let cur = '';
      for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (g.measureText(tst).width > 190 && cur) { lines.push(cur); cur = w; } else cur = tst; }
      lines.push(cur);
      const bw = Math.max(...lines.map(l => g.measureText(l).width)) + 18, bh = lines.length * 16 + 12;
      let bx = Math.max(4, Math.min(W - bw - 4, c.x - bw / 2)), by = Math.max(4, c.y - 62 - bh);
      g.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
      g.fillStyle = b.bully ? '#ffe3e3' : '#ffffff'; g.strokeStyle = b.bully ? '#c0392b' : '#333'; g.lineWidth = 2;
      this.rr(g, bx, by, bw, bh, 8); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(c.x - 6, by + bh); g.lineTo(c.x, by + bh + 10); g.lineTo(c.x + 6, by + bh); g.fill();
      g.fillStyle = '#111'; g.textAlign = 'left'; lines.forEach((l, i) => g.fillText(l, bx + 9, by + 20 + i * 16));
      g.globalAlpha = 1;
    }
    if (this.says) this.says = this.says.filter(b => !b.done);
    if (key === 'ship' && s.stage === 0) { // dark hold with lanterns
      const grd = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 520); grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,10,0.55)'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
      for (const [lx, ly] of [[3, 1], [8, 1], [6, 7], [11, 3]]) { const f = 0.25 + 0.08 * Math.sin(t * 9 + lx); g.fillStyle = `rgba(255,190,90,${f})`; g.beginPath(); g.arc(lx * TS + 32, ly * TS + 32, 60, 0, 7); g.fill(); g.font = '20px sans-serif'; g.textAlign = 'center'; g.fillText('🏮', lx * TS + 32, ly * TS + 40); }
    }
    if (key === 'ship' && s.stage === 2 && Math.random() < 0.3) this.parts.push({ x: Math.random() * W, y: -5, vx: -1, vy: 6, life: 90, max: 90, color: 'rgba(180,200,255,0.6)', size: 1, type: 'silk' });
    if (key === 'desert') {
      g.fillStyle = `rgba(255,170,60,${0.08 + 0.04 * Math.sin(t)})`; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 6;
      for (let i = 0; i < 6; i++) { g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, ((i * 90 + t * 30) % H) + Math.sin(x / 30 + t * 3) * 6); g.stroke(); }
      if (Math.random() < 0.6) this.parts.push({ x: -5, y: Math.random() * H, vx: 4 + Math.random() * 3, vy: (Math.random() - .5), life: 200, max: 200, color: 'rgba(230,190,120,0.7)', size: 1.5, type: 'dot' });
    }
    if (key === 'pond') { g.fillStyle = 'rgba(60,40,20,0.08)'; g.fillRect(0, 0, W, H); }
    if (this.warp && now - this.warp < 2500) { // time-travel swirl
      const k = (now - this.warp) / 2500; g.save(); g.translate(W / 2, H / 2); g.rotate(t * 3);
      for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.strokeStyle = `hsla(${(i * 36 + t * 200) % 360},90%,65%,${(1 - k) * 0.7})`; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, 60 + i * 40 * (1 + k), 0, 2); g.stroke(); }
      g.restore(); g.fillStyle = `rgba(255,255,255,${Math.max(0, (k - 0.6) * 2.5) * (1 - k) * 2})`; g.fillRect(0, 0, W, H);
    }
    if (this.godFlash && now - this.godFlash < 1500) {
      const k = (now - this.godFlash) / 1500; g.fillStyle = `rgba(255,240,180,${(1 - k) * 0.75})`; g.fillRect(0, 0, W, H);
      g.save(); g.translate(W / 2, H / 2); g.rotate(t); g.fillStyle = `rgba(255,215,0,${(1 - k) * 0.5})`;
      for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -800); g.lineTo(30, -800); g.fill(); } g.restore();
      g.font = 'bold 44px serif'; g.textAlign = 'center'; g.fillStyle = `rgba(255,255,255,${1 - k})`; g.fillText('✨ DIVINE BALANCE ✨', W / 2, H / 2);
    }
    if (key === 'school') { // paper airplanes zoom down the hall
      if (!this.planes) this.planes = [];
      if (Math.random() < 0.006) this.planes.push({ x: -20, y: 80 + Math.random() * (H - 160), vx: 4 + Math.random() * 3, t0: now });
      for (const pl of this.planes) { pl.x += pl.vx; const yy = pl.y + Math.sin(pl.x / 40) * 12; g.save(); g.translate(pl.x, yy); g.rotate(Math.cos(pl.x / 40) * 0.3);
        g.fillStyle = '#fff'; g.strokeStyle = '#aaa'; g.beginPath(); g.moveTo(14, 0); g.lineTo(-12, -8); g.lineTo(-6, 0); g.lineTo(-12, 8); g.closePath(); g.fill(); g.stroke(); g.restore(); }
      this.planes = this.planes.filter(pl => pl.x < W + 30);
      if (this.foodT && now - this.foodT < 4000 && Math.random() < 0.5) this.texts.push({ x: Math.random() * W, y: Math.random() * H, text: pick(['🍕', '🥪', '🍎', '🌭', '🥨', '🍩']), color: '#fff', t0: now, small: true });
    }
    g.setTransform(1, 0, 0, 1, 0, 0); // banners always fill the whole board, even when zoomed in
    if (this.wipeT && now - this.wipeT < 900) { // iris-open transition into every new area
      const k = (now - this.wipeT) / 900, r = Math.pow(k, 1.6) * Math.hypot(W, H) / 1.6;
      g.save(); g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, W, H); g.arc(W / 2, H / 2, Math.max(1, r), 0, Math.PI * 2, true); g.fill('evenodd');
      g.strokeStyle = `rgba(255,215,0,${1 - k})`; g.lineWidth = 6; g.beginPath(); g.arc(W / 2, H / 2, Math.max(1, r), 0, 7); g.stroke(); g.restore();
    }
    if (this.banner) {
      const k = (now - this.banner.t0) / 2600; if (k > 1) this.banner = null; else {
        const a = k < 0.15 ? k / 0.15 : k > 0.75 ? (1 - k) / 0.25 : 1;
        g.fillStyle = `rgba(0,0,0,${0.55 * a})`; g.fillRect(0, H / 2 - 60, W, 110);
        g.globalAlpha = a; g.textAlign = 'center'; g.fillStyle = '#ffd700'; g.font = 'bold 40px Georgia, serif'; g.fillText(this.banner.text, W / 2, H / 2);
        g.fillStyle = '#fff'; g.font = '20px Georgia, serif'; g.fillText(this.banner.sub || '', W / 2, H / 2 + 32); g.globalAlpha = 1;
      }
    }
  }
}
