// ============ ⚔️ ATTACK ANIMATIONS: every class has its own look for its attack, ability and magic ============
// style ids → drawing functions. [style, color] per class move. Unknown moves fall back to the old slash / bolt.
const ATTACK_STYLES = {
  barbarian:   { atk: ['axe', '#ff6b4a'], ability: ['axe', '#ff3b1a'] },
  bard:        { atk: ['dagger', '#ffd27a'], spell: ['music', '#ff8ad8'] },
  rockstar:    { atk: ['guitar', '#ff4fa3'], ability: ['solo', '#ffe066'] },
  drummer:     { atk: ['drums', '#ffb36b'], ability: ['quake', '#ff7a3a'] },
  dj:          { atk: ['record', '#7df9ff'], ability: ['bass', '#00e5ff'] },
  singer:      { atk: ['voice', '#e0a8ff'], ability: ['lullaby', '#a8b8ff'] },
  cleric:      { atk: ['hammer', '#ffe9a8'], spell: ['holy', '#ffe066'] },
  druid:       { atk: ['staff', '#9be37a'], spell: ['nature', '#5ed35e'] },
  fighter:     { atk: ['sword', '#e8eef5'], ability: ['sword2', '#ffffff'] },
  monk:        { atk: ['punch', '#ffb36b'], ability: ['flurry', '#ffcf8a'], spell: ['punch', '#fff27a'] },
  paladin:     { atk: ['hammer', '#fff3c4'], ability: ['holy', '#ffe066'] },
  ranger:      { atk: ['arrow', '#c8a46a'], ability: ['volley', '#c8a46a'], spell: ['arrow', '#ff5a5a'] },
  rogue:       { atk: ['dagger', '#d0d6e0'], ability: ['backstab', '#b06bff'] },
  sorcerer:    { atk: ['fire', '#ff7a1a'], ability: ['chaos', '#ff4df0'], spell: ['fire', '#ff5a00'] },
  warlock:     { atk: ['dark', '#b06bff'], ability: ['dark', '#8a4ae0'], spell: ['dark', '#5a1aa8'] },
  wizard:      { atk: ['ice', '#9fe2ff'], ability: ['missiles', '#c08bff'], spell: ['ice', '#c8f2ff'] },
  knight:      { atk: ['spear', '#dfe6ee'], ability: ['punch', '#9fb8d8'] },
  samurai:     { atk: ['sword', '#ffd7d7'], ability: ['iaido', '#ff4d4d'] },
  ninja:       { atk: ['shuriken', '#d0d6e0'], ability: ['backstab', '#7a7aff'] },
  pirate:      { atk: ['sword', '#e8d7b0'], ability: ['bullet', '#ffd27a'] },
  shaman:      { atk: ['arcane', '#7dffb0'], ability: ['lightning', '#9fe2ff'] },
  alchemist:   { atk: ['potion', '#7dff5a'], ability: ['potion', '#ff7a1a'] },
  gunslinger:  { atk: ['bullet', '#ffd27a'], ability: ['bullet3', '#ffd27a'], spell: ['bullet', '#ff8a4a'] },
  beastmaster: { atk: ['whip', '#c8946a'], ability: ['claw', '#ffcf8a'] },
  chronomancer:{ atk: ['arcane', '#a8b8ff'], ability: ['time', '#8ab4ff'] },
  artificer:   { atk: ['bullet', '#7dd3ff'], ability: ['fire', '#ff9a3a'] },
  vampire:     { atk: ['bite', '#ff3355'], ability: ['blood', '#ff2244'], spell: ['dark', '#5a0a1a'] },
  werewolf:    { atk: ['claw', '#ff6b6b'], ability: ['claw', '#ff3b3b'] },
  necromancer: { atk: ['bone', '#e8e8d0'], ability: ['blood', '#7dff9a'], spell: ['bone', '#ffffff'] },
  dragonslayer:{ atk: ['spear', '#ffd27a'], ability: ['iaido', '#ffb347'] },
  stormcaller: { atk: ['lightning', '#9fe2ff'], ability: ['lightning', '#ffffff'] },
  illusionist: { atk: ['arcane', '#ff8ad8'], spell: ['dark', '#c08bff'] },
  battlechef:  { atk: ['pan', '#c0c0c0'], ability: ['potion', '#ff3b1a'] },
  moonpriest:  { atk: ['moon', '#c8d8ff'], ability: ['moon', '#b08bff'] },
  flamedancer: { atk: ['fans', '#ff7a1a'], ability: ['spin', '#ff5a00'] },
  tidewarden:  { atk: ['spear', '#7dd3ff'], ability: ['water', '#4ab8ff'] },
  falconer:    { atk: ['falcon', '#c8946a'], ability: ['claw', '#ffcf8a'] },
  dragonknight:{ atk: ['spear', '#ff7a1a'], ability: ['meteor', '#ff7a1a'] },
  starcaller:  { atk: ['holy', '#fff3a0'], ability: ['missiles', '#ffd700'] },
  shadowlord:  { atk: ['claw', '#8a4ae0'], ability: ['dark', '#5a1aa8'] },
  champion:    { atk: ['sword', '#ffd700'], ability: ['sword2', '#ffffff'] },
  rushmaster:  { atk: ['flurry', '#7dd3ff'], ability: ['lightning', '#7dd3ff'] },
  phoenix:     { atk: ['claw', '#ff7a1a'], ability: ['fire', '#ff5a00'] },
  guardian:    { atk: ['punch', '#bdc3c7'] },
  viking:      { atk: ['axe', '#e8d7b0'], ability: ['axe', '#ff3b1a'] },
  witch:       { atk: ['dark', '#7dff5a'], ability: ['potion', '#7dff5a'], spell: ['dark', '#2ecc71'] },
  sniper:      { atk: ['bullet', '#ffffff'], ability: ['bullet', '#ff4d4d'] },
  fairy:       { atk: ['arcane', '#ff8ad8'] },
  jester:      { atk: ['shuriken', '#ffd27a'], ability: ['potion', '#ff4df0'] },
  forgemaster: { atk: ['hammer', '#ff9a3a'], ability: ['axe', '#ff5a00'] },
  summoner:    { atk: ['arcane', '#7dd3ff'], ability: ['punch', '#a8a8a8'], spell: ['dark', '#5ad1ff'] },
  frostknight: { atk: ['sword', '#c8f2ff'], ability: ['axe', '#9fe2ff'] },
};
const ANIM = {};
(() => {
  const A = ANIM, TAU = Math.PI * 2;
  // helpers: R = renderer, a/b = attacker/target centers, c = color
  const lunge = (R, ev, a, b, k = 1) => { R.lunge[ev.from] = { t0: R.now(), dx: (b.x - a.x) * k, dy: (b.y - a.y) * k }; };
  const later = (ms, f) => setTimeout(f, ms);
  const sparks = (R, x, y, n, cols, v = 5, grav = 0) => { for (let i = 0; i < n; i++) { const an = Math.random() * TAU, s = 1 + Math.random() * v; R.parts.push({ x, y, vx: Math.cos(an) * s, vy: Math.sin(an) * s, life: 20 + Math.random() * 18, max: 38, color: cols[i % cols.length], size: 2 + Math.random() * 3, type: 'dot', grav }); } };
  const proj = (R, a, b, dur, arc, head, hit, trail) => {
    R.addAnim(dur, 0, (g, k) => { const x = a.x + (b.x - a.x) * k, y = a.y - 12 + (b.y - a.y) * k - Math.sin(k * Math.PI) * arc, ang = Math.atan2(b.y - a.y - Math.cos(k * Math.PI) * arc * Math.PI / 2 * 0.02, b.x - a.x);
      head(g, x, y, ang, k); if (trail) trail(x, y); });
    later(dur, hit);
  };
  const glow = (g, x, y, r, c, a = 1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1; };
  const arcSwing = (R, b, ang, c, r, width, from, to, dur = 260, delay = 90) => R.addAnim(dur, delay, (g, k) => {
    g.save(); g.translate(b.x, b.y); g.rotate(ang); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k * 0.8;
    const e = from + (to - from) * Math.min(1, k * 1.6), s = Math.max(from, e - 1.8);
    g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = width * (1 - k * 0.5); g.beginPath(); g.arc(0, 0, r, s, e); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = width * 0.3; g.beginPath(); g.arc(0, 0, r, s + 0.4, e); g.stroke(); g.restore(); });
  // ---- melee ----
  A.sword = (R, a, b, ev, c) => { lunge(R, ev, a, b); arcSwing(R, b, Math.atan2(b.y - a.y, b.x - a.x), c, 30, 12, -2.2, 1.0); later(180, () => sparks(R, b.x, b.y, 12, [c, '#fff'])); };
  A.sword2 = (R, a, b, ev, c) => { A.sword(R, a, b, ev, c); later(220, () => arcSwing(R, b, Math.atan2(b.y - a.y, b.x - a.x) + Math.PI, c, 30, 12, -2.2, 1.0, 240, 0)); };
  A.iaido = (R, a, b, ev, c) => { lunge(R, ev, a, b, 1.3); R.addAnim(260, 120, (g, k) => { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k; g.strokeStyle = c; g.lineWidth = 7 * (1 - k) + 1;
      g.beginPath(); g.moveTo(b.x - 46, b.y - 30); g.lineTo(b.x + 46, b.y + 26); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.restore(); });
    later(140, () => { sparks(R, b.x, b.y, 22, [c, '#fff', '#ffd27a'], 7); R.shake = 7; }); };
  A.axe = (R, a, b, ev, c) => { lunge(R, ev, a, b); arcSwing(R, b, -Math.PI / 2, c, 36, 18, -2.6, 0.4, 300, 80);
    later(260, () => { R.shake = 9; sparks(R, b.x, b.y + 18, 18, ['#8a6a4a', '#c8a46a', c], 5, 0.2);
      R.addAnim(420, 0, (g, k) => { g.globalAlpha = 1 - k; g.strokeStyle = '#2a1a0c'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { const an = i / 5 * TAU + 0.3; g.beginPath(); g.moveTo(b.x, b.y + 22); g.lineTo(b.x + Math.cos(an) * 30 * k, b.y + 22 + Math.sin(an) * 12 * k); g.stroke(); } g.globalAlpha = 1; }); }); };
  A.hammer = (R, a, b, ev, c) => { lunge(R, ev, a, b); R.addAnim(300, 60, (g, k) => { const an = -1.8 + k * 2.2; g.save(); g.translate(b.x - 10, b.y + 10); g.rotate(an); g.fillStyle = '#6a4a2a'; g.fillRect(-3, -44, 6, 44);
      g.fillStyle = c; g.fillRect(-14, -54, 28, 16); g.restore(); });
    later(280, () => { R.shake = 8; R.rings.push({ x: b.x, y: b.y, t0: R.now(), r: 55, color: c }); sparks(R, b.x, b.y, 16, [c, '#fff']); }); };
  A.staff = (R, a, b, ev, c) => { lunge(R, ev, a, b); arcSwing(R, b, Math.atan2(b.y - a.y, b.x - a.x), '#8a6a3a', 26, 8, -1.8, 1.2, 240); later(200, () => sparks(R, b.x, b.y, 10, [c, '#fff'])); };
  A.dagger = (R, a, b, ev, c) => { lunge(R, ev, a, b);
    for (const [d, dir] of [[60, 1], [190, -1]]) R.addAnim(170, d, (g, k) => { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k; g.strokeStyle = c; g.lineWidth = 5; g.lineCap = 'round';
      const e = Math.min(1, k * 2); g.beginPath(); g.moveTo(b.x - 24 * dir, b.y - 24); g.lineTo(b.x - 24 * dir + 48 * dir * e, b.y - 24 + 48 * e); g.stroke(); g.restore(); });
    later(150, () => sparks(R, b.x, b.y, 8, [c, '#fff'])); later(280, () => sparks(R, b.x, b.y, 8, [c, '#fff'])); };
  A.backstab = (R, a, b, ev, c) => { R.addAnim(220, 0, (g, k) => { glow(g, a.x, a.y, 40, c, 1 - k); }); later(120, () => { lunge(R, ev, a, b, 1.2); A.dagger(R, a, b, { ...ev, from: 'none' }, c); }); later(330, () => { R.texts.push({ x: b.x, y: b.y - 54, text: '🗡️ SNEAK!', color: c, t0: R.now() }); R.shake = 6; }); };
  A.punch = (R, a, b, ev, c) => { lunge(R, ev, a, b); later(140, () => { R.addAnim(260, 0, (g, k) => { g.save(); g.translate(b.x, b.y); g.globalAlpha = 1 - k; g.fillStyle = c; g.beginPath();
      for (let i = 0; i < 16; i++) { const r = (i % 2 ? 10 : 30) * (0.5 + k); g.lineTo(Math.cos(i / 16 * TAU) * r, Math.sin(i / 16 * TAU) * r); } g.fill(); g.restore(); });
    R.rings.push({ x: b.x, y: b.y, t0: R.now(), r: 40, color: '#fff' }); R.shake = 5; }); };
  A.flurry = (R, a, b, ev, c) => { for (let i = 0; i < 3; i++) later(i * 140, () => { const o = { x: b.x + (Math.random() - .5) * 22, y: b.y + (Math.random() - .5) * 22 }; A.punch(R, a, o, ev, c); }); };
  A.claw = (R, a, b, ev, c) => { lunge(R, ev, a, b); R.addAnim(240, 100, (g, k) => { g.save(); g.globalAlpha = 1 - k * 0.7; g.strokeStyle = c; g.lineWidth = 4; g.lineCap = 'round'; const e = Math.min(1, k * 2.2);
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(b.x - 22 + i * 10, b.y - 26); g.quadraticCurveTo(b.x + i * 10, b.y, b.x - 22 + i * 10 + 40 * e, b.y - 26 + 50 * e); g.stroke(); } g.restore(); });
    later(180, () => sparks(R, b.x, b.y, 12, [c, '#8a0000'], 4, 0.15)); };
  A.bite = (R, a, b, ev, c) => { lunge(R, ev, a, b); R.addAnim(280, 60, (g, k) => { const o = 26 * (1 - Math.min(1, k * 1.8)); g.save(); g.globalAlpha = 1 - k * 0.6; g.fillStyle = '#fff'; g.strokeStyle = c; g.lineWidth = 3;
      for (const s of [-1, 1]) { g.beginPath(); g.arc(b.x, b.y + s * o, 22, s < 0 ? 0 : Math.PI, s < 0 ? Math.PI : TAU); g.stroke();
        for (let i = 0; i < 4; i++) { const x = b.x - 15 + i * 10; g.beginPath(); g.moveTo(x - 4, b.y + s * o); g.lineTo(x, b.y + s * (o - 9)); g.lineTo(x + 4, b.y + s * o); g.fill(); } } g.restore(); });
    later(200, () => sparks(R, b.x, b.y, 14, [c, '#8a0000'], 4, 0.2)); };
  A.whip = (R, a, b, ev, c) => { R.addAnim(300, 0, (g, k) => { g.save(); g.strokeStyle = c; g.lineWidth = 3; g.globalAlpha = 1 - Math.max(0, k - 0.6) * 2.5; g.beginPath(); g.moveTo(a.x, a.y - 10);
      const e = Math.min(1, k * 1.5); g.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 60 + k * 40, a.x + (b.x - a.x) * e, a.y - 10 + (b.y - a.y) * e); g.stroke(); g.restore(); });
    later(220, () => { R.texts.push({ x: b.x, y: b.y - 40, text: 'CRACK!', color: '#ffd27a', t0: R.now(), small: true }); sparks(R, b.x, b.y, 10, [c, '#fff']); }); };
  A.spear = (R, a, b, ev, c) => { lunge(R, ev, a, b, 0.6); const ang = Math.atan2(b.y - a.y, b.x - a.x);
    R.addAnim(240, 60, (g, k) => { g.save(); g.translate(a.x, a.y - 8); g.rotate(ang); const d = Math.hypot(b.x - a.x, b.y - a.y), x = (d + 10) * Math.min(1, k * 2);
      g.globalAlpha = 1 - Math.max(0, k - 0.5) * 2; g.strokeStyle = '#8a6a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 60, 0); g.lineTo(x, 0); g.stroke();
      g.fillStyle = c; g.beginPath(); g.moveTo(x + 14, 0); g.lineTo(x, -6); g.lineTo(x, 6); g.fill(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(x, 0); g.stroke(); g.restore(); });
    later(190, () => sparks(R, b.x, b.y, 12, [c, '#fff'], 6)); };
  A.pan = (R, a, b, ev, c) => { lunge(R, ev, a, b); R.addAnim(260, 40, (g, k) => { g.save(); g.translate(b.x + 18, b.y - 18); g.rotate(-1.6 + k * 1.9); g.fillStyle = '#3a3a3a'; g.beginPath(); g.ellipse(0, -30, 16, 13, 0, 0, TAU); g.fill();
      g.fillStyle = '#6a4a2a'; g.fillRect(-3, -18, 6, 22); g.restore(); });
    later(230, () => { R.texts.push({ x: b.x, y: b.y - 50, text: '🍳 BONK!', color: '#ffd27a', t0: R.now(), big: true }); R.shake = 6;
      R.addAnim(700, 0, (g, k) => { g.globalAlpha = 1 - k; g.font = '16px sans-serif'; g.textAlign = 'center'; for (let i = 0; i < 4; i++) { const an = k * 6 + i / 4 * TAU; g.fillText('⭐', b.x + Math.cos(an) * 24, b.y - 34 + Math.sin(an) * 8); } g.globalAlpha = 1; }); }); };
  A.fans = (R, a, b, ev, c) => { lunge(R, ev, a, b); const ang = Math.atan2(b.y - a.y, b.x - a.x);
    arcSwing(R, b, ang, c, 26, 10, -2.0, 1.0, 220, 60); later(150, () => arcSwing(R, b, ang + Math.PI, '#ffd27a', 26, 10, -2.0, 1.0, 220, 0));
    later(200, () => sparks(R, b.x, b.y, 14, ['#ff7a1a', '#ffd27a', '#ff3b00'], 4)); };
  A.spin = (R, a, b, ev, c) => { lunge(R, ev, a, b); R.addAnim(520, 80, (g, k) => { g.save(); g.translate(b.x, b.y); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k;
      for (let i = 0; i < 3; i++) { g.strokeStyle = ['#ff3b00', '#ff7a1a', '#ffd27a'][i]; g.lineWidth = 8 - i * 2; g.beginPath(); g.arc(0, 0, 30 + i * 12 + k * 30, k * 12 + i * 2, k * 12 + i * 2 + 3.6); g.stroke(); } g.restore(); });
    later(200, () => sparks(R, b.x, b.y, 26, ['#ff3b00', '#ff7a1a', '#ffd27a'], 6)); };
  // ---- ranged ----
  const arrowHead = c => (g, x, y, ang) => { g.save(); g.translate(x, y); g.rotate(ang); g.strokeStyle = '#7a5230'; g.lineWidth = 3; g.beginPath(); g.moveTo(-22, 0); g.lineTo(6, 0); g.stroke();
    g.fillStyle = '#d8dde4'; g.beginPath(); g.moveTo(12, 0); g.lineTo(4, -4); g.lineTo(4, 4); g.fill(); g.fillStyle = c; g.fillRect(-24, -4, 6, 3); g.fillRect(-24, 1, 6, 3); g.restore(); };
  A.arrow = (R, a, b, ev, c) => { lunge(R, ev, a, b, 0.1); proj(R, a, b, 260, 16, arrowHead(c), () => sparks(R, b.x, b.y, 8, ['#fff', c])); };
  A.volley = (R, a, b, ev, c) => { for (let i = 0; i < 5; i++) later(i * 70, () => { const t = { x: b.x + (Math.random() - .5) * 90, y: b.y + (Math.random() - .5) * 70 }; proj(R, a, t, 380, 70, arrowHead(c), () => sparks(R, t.x, t.y, 6, ['#fff', c])); }); };
  A.bullet = (R, a, b, ev, c) => { lunge(R, ev, a, b, -0.08);
    R.addAnim(160, 0, (g, k) => { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, a.x + (b.x - a.x) * 0.08, a.y - 10, 26 * (1 - k), '#fff3a0'); g.strokeStyle = c; g.globalAlpha = 1 - k; g.lineWidth = 3;
      g.beginPath(); g.moveTo(a.x, a.y - 10); g.lineTo(b.x, b.y - 6); g.stroke(); g.restore(); });
    later(60, () => sparks(R, b.x, b.y, 10, ['#fff3a0', c], 5)); };
  A.bullet3 = (R, a, b, ev, c) => { for (let i = 0; i < 3; i++) later(i * 110, () => A.bullet(R, a, { x: b.x + (Math.random() - .5) * 16, y: b.y + (Math.random() - .5) * 16 }, ev, c)); };
  A.shuriken = (R, a, b, ev, c) => { for (let n = 0; n < 2; n++) later(n * 110, () => proj(R, a, { x: b.x + n * 8 - 4, y: b.y }, 280, 6, (g, x, y, ang, k) => { g.save(); g.translate(x, y); g.rotate(k * 18); g.fillStyle = c;
      g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 3 : 10; g.lineTo(Math.cos(i / 8 * TAU) * r, Math.sin(i / 8 * TAU) * r); } g.fill(); g.restore(); }, () => sparks(R, b.x, b.y, 6, ['#fff', c]))); };
  A.potion = (R, a, b, ev, c) => { proj(R, a, b, 420, 70, (g, x, y, ang, k) => { g.save(); g.translate(x, y); g.rotate(k * 10); g.fillStyle = 'rgba(220,240,255,0.8)'; g.beginPath(); g.arc(0, 3, 7, 0, TAU); g.fill();
      g.fillStyle = c; g.beginPath(); g.arc(0, 4, 5, 0, TAU); g.fill(); g.fillStyle = '#8a6a3a'; g.fillRect(-2, -9, 4, 6); g.restore(); },
    () => { sparks(R, b.x, b.y, 26, [c, '#fff', c], 5, 0.25); R.rings.push({ x: b.x, y: b.y, t0: R.now(), r: 50, color: c }); R.texts.push({ x: b.x, y: b.y - 40, text: 'SPLASH!', color: c, t0: R.now(), small: true }); }); };
  // ---- magic ----
  A.fire = (R, a, b, ev, c) => { lunge(R, ev, a, b, 0.15); proj(R, a, b, 360, 22, (g, x, y) => { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, 22, c); glow(g, x, y, 9, '#fff3a0'); g.restore(); },
    () => { sparks(R, b.x, b.y, 30, ['#ff3b00', '#ff7a1a', '#ffd27a'], 6); R.rings.push({ x: b.x, y: b.y, t0: R.now(), r: 60, color: '#ff7a1a' }); R.shake = 6; },
    (x, y) => R.parts.push({ x: x + (Math.random() - .5) * 8, y: y + (Math.random() - .5) * 8, vx: 0, vy: -0.6, life: 16, max: 16, color: Math.random() < 0.5 ? '#ff7a1a' : '#ffd27a', size: 4 + Math.random() * 3, type: 'dot', grow: -0.15 })); };
  A.ice = (R, a, b, ev, c) => { lunge(R, ev, a, b, 0.12); proj(R, a, b, 300, 10, (g, x, y, ang) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(16, 0); g.lineTo(0, -6); g.lineTo(-14, 0); g.lineTo(0, 6); g.closePath(); g.fill(); g.stroke(); g.restore(); },
    () => { for (let i = 0; i < 18; i++) { const an = Math.random() * TAU, s = 2 + Math.random() * 4; R.parts.push({ x: b.x, y: b.y, vx: Math.cos(an) * s, vy: Math.sin(an) * s, life: 26, max: 26, color: i % 2 ? '#fff' : c, size: 5, type: 'spark' }); }
      R.rings.push({ x: b.x, y: b.y, t0: R.now(), r: 50, color: '#c8f2ff' }); },
    (x, y) => R.parts.push({ x, y, vx: 0, vy: 0.3, life: 14, max: 14, color: '#e8fbff', size: 3, type: 'spark' })); };
  A.bone = (R, a, b, ev, c) => A.ice(R, a, b, ev, c);
  A.lightning = (R, a, b, ev, c) => { const fromSky = !ev.from || Math.random() < 0.5;
    R.addAnim(380, 40, (g, k) => { if (Math.floor(k * 7) % 2) return; g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = c; g.lineWidth = 4; g.shadowColor = c; g.shadowBlur = 14;
      const sx = fromSky ? b.x + 30 : a.x, sy = fromSky ? b.y - 260 : a.y - 14; g.beginPath(); g.moveTo(sx, sy);
      for (let i = 1; i <= 8; i++) { const t = i / 8; g.lineTo(sx + (b.x - sx) * t + (i < 8 ? (Math.random() - .5) * 26 : 0), sy + (b.y - sy) * t); } g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); g.restore(); });
    later(80, () => { R.shake = 7; glowFlash(R, b, c); sparks(R, b.x, b.y, 16, ['#fff', c], 6); }); };
  const glowFlash = (R, b, c) => R.addAnim(260, 0, (g, k) => { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, b.x, b.y, 70, c, 1 - k); g.restore(); });
  A.arcane = (R, a, b, ev, c) => { lunge(R, ev, a, b, 0.12); proj(R, a, b, 330, 30, (g, x, y, ang, k) => { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, 16, c); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill();
      for (let i = 0; i < 3; i++) { const an = k * 20 + i / 3 * TAU; g.fillStyle = c; g.beginPath(); g.arc(x + Math.cos(an) * 10, y + Math.sin(an) * 10, 2, 0, TAU); g.fill(); } g.restore(); },
    () => { sparks(R, b.x, b.y, 16, [c, '#fff'], 4); glowFlash(R, b, c); }); };
  A.missiles = (R, a, b, ev, c) => { for (let i = 0; i < 3; i++) later(i * 100, () => { const side = (i - 1) * 60;
      R.addAnim(420, 0, (g, k) => { const mx = (a.x + b.x) / 2 - (b.y - a.y) * side / 200, my = (a.y + b.y) / 2 - 60 + (b.x - a.x) * side / 200, u = 1 - k;
        const x = u * u * a.x + 2 * u * k * mx + k * k * b.x, y = u * u * (a.y - 12) + 2 * u * k * my + k * k * b.y; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, 14, c); g.restore();
        R.parts.push({ x, y, vx: 0, vy: 0, life: 10, max: 10, color: c, size: 3, type: 'dot' }); });
      later(420, () => sparks(R, b.x, b.y, 8, [c, '#fff'])); }); };
  A.chaos = (R, a, b, ev) => { const cols = ['#ff4d4d', '#ffd700', '#4dff88', '#4db8ff', '#d24dff']; A.arcane(R, a, b, ev, cols[Math.floor(Math.random() * 5)]); later(330, () => sparks(R, b.x, b.y, 30, cols, 6)); };
  A.holy = (R, a, b, ev, c) => { R.addAnim(700, 0, (g, k) => { const w = 34 * (1 - Math.abs(k - 0.4)), al = k < 0.2 ? k * 5 : 1 - (k - 0.2) / 0.8; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = al;
      const gr = g.createLinearGradient(0, b.y - 300, 0, b.y + 20); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, c); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(b.x - w / 2, b.y - 300, w, 320); glow(g, b.x, b.y, 60, c, al); g.restore(); });
    later(150, () => { for (let i = 0; i < 20; i++) R.parts.push({ x: b.x + (Math.random() - .5) * 40, y: b.y - 120 - Math.random() * 80, vx: 0, vy: 2 + Math.random() * 2, life: 40, max: 40, color: i % 2 ? '#fff' : c, size: 4, type: 'spark' }); R.shake = 5; }); };
  A.moon = (R, a, b, ev, c) => { A.holy(R, a, b, ev, c); R.addAnim(800, 0, (g, k) => { g.save(); g.globalAlpha = Math.sin(k * Math.PI); g.fillStyle = c; g.beginPath(); g.arc(b.x, b.y - 90, 18, 0, TAU); g.fill();
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(b.x + 8, b.y - 94, 16, 0, TAU); g.fill(); g.restore(); }); };
  A.dark = (R, a, b, ev, c) => { lunge(R, ev, a, b, 0.1); R.addAnim(640, 60, (g, k) => { g.save(); g.translate(b.x, b.y); g.globalAlpha = Math.sin(k * Math.PI); for (let i = 0; i < 4; i++) { g.strokeStyle = i % 2 ? c : '#1a0a2a'; g.lineWidth = 5;
      g.beginPath(); g.arc(0, 0, 44 * (1 - k) + 6 + i * 4, k * 9 + i * 1.6, k * 9 + i * 1.6 + 2.4); g.stroke(); } g.restore(); });
    for (let i = 0; i < 16; i++) { const an = Math.random() * TAU, d = 60; R.parts.push({ x: b.x + Math.cos(an) * d, y: b.y + Math.sin(an) * d, vx: -Math.cos(an) * 2.2, vy: -Math.sin(an) * 2.2, life: 27, max: 27, delay: i, color: i % 2 ? c : '#2a0a3a', size: 3, type: 'dot' }); }
    later(480, () => { glowFlash(R, b, c); R.shake = 4; }); };
  A.nature = (R, a, b, ev, c) => { R.addAnim(700, 0, (g, k) => { g.save(); g.strokeStyle = c; g.lineWidth = 4; g.lineCap = 'round'; g.globalAlpha = 1 - Math.max(0, k - 0.7) * 3.3;
      for (let i = 0; i < 4; i++) { const sx = b.x + (i - 1.5) * 16, e = Math.min(1, k * 1.8); g.beginPath(); g.moveTo(sx, b.y + 26); for (let s = 1; s <= 10 * e; s++) g.lineTo(sx + Math.sin(s * 0.9 + i) * 8, b.y + 26 - s * 5); g.stroke(); } g.restore(); });
    for (let i = 0; i < 14; i++) R.parts.push({ x: b.x + (Math.random() - .5) * 50, y: b.y + 20, vx: (Math.random() - .5) * 2, vy: -1.5 - Math.random() * 2, life: 40, max: 40, delay: i * 2, color: i % 2 ? c : '#2e8b2e', size: 4, type: 'leaf' }); };
  A.music = (R, a, b, ev, c) => { for (let i = 0; i < 3; i++) later(i * 120, () => proj(R, a, b, 460, 40 + i * 12, (g, x, y, ang, k) => { g.font = 'bold 22px serif'; g.textAlign = 'center'; g.fillStyle = c; g.fillText(['♪', '♫', '♬'][i], x, y + Math.sin(k * 20) * 5); },
      () => sparks(R, b.x, b.y, 6, [c, '#fff']))); later(500, () => R.texts.push({ x: b.x, y: b.y - 48, text: '😝 HA!', color: c, t0: R.now(), small: true })); };
  // 🎵 the Musicians
  const wave = (R, a, b, c, n, gap, wide) => { const ang = Math.atan2(b.y - a.y, b.x - a.x); for (let i = 0; i < n; i++) R.addAnim(420, i * gap, (g, k) => { g.save(); g.translate(a.x + (b.x - a.x) * k, a.y - 8 + (b.y - a.y) * k); g.rotate(ang);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k * 0.6; g.strokeStyle = i % 2 ? '#fff' : c; g.lineWidth = 5 - k * 2; g.beginPath(); g.arc(-10, 0, 12 + k * wide, -0.9, 0.9); g.stroke(); g.restore(); }); };
  const floatNotes = (R, x, y, n, cols) => { for (let i = 0; i < n; i++) { const dx = (Math.random() - 0.5) * 90, ch = ['♪', '♫', '♬', '♩'][i % 4], c = cols[i % cols.length], s = 16 + Math.random() * 10;
    R.addAnim(1100, i * 45, (g, k) => { g.save(); g.globalAlpha = 1 - k; g.font = `bold ${s}px serif`; g.textAlign = 'center'; g.fillStyle = c; g.fillText(ch, x + dx * (0.4 + k) + Math.sin(k * 9 + i) * 7, y - k * 80); g.restore(); }); } };
  A.guitar = (R, a, b, ev, c) => { lunge(R, ev, a, b, 0.12); wave(R, a, b, c, 3, 70, 16); later(420, () => sparks(R, b.x, b.y, 14, [c, '#fff'])); };
  A.solo = (R, a, b, ev, c) => { floatNotes(R, a.x, a.y - 30, 8, [c, '#ff4fa3', '#7df9ff']); wave(R, a, b, c, 6, 60, 26); later(480, () => { sparks(R, b.x, b.y, 30, [c, '#ff4fa3', '#fff'], 7); R.shake = 6; }); };
  A.drums = (R, a, b, ev, c) => { lunge(R, ev, a, b); [120, 280].forEach(ms => later(ms, () => { R.rings.push({ x: b.x, y: b.y, t0: R.now(), r: 34, color: c }); sparks(R, b.x, b.y, 8, [c, '#fff']); })); };
  A.quake = (R, a, b, ev, c) => { lunge(R, ev, a, b, 0.5); [100, 230, 340, 430].forEach((ms, i) => later(ms, () => { R.rings.push({ x: b.x, y: b.y + 14, t0: R.now(), r: 40 + i * 16, color: i % 2 ? '#fff' : c }); R.shake = 4 + i * 2; sparks(R, b.x, b.y + 14, 8, [c, '#8d6e63'], 5, 0.25); })); };
  A.record = (R, a, b, ev, c) => { lunge(R, ev, a, b, 0.15); proj(R, a, b, 380, 14, (g, x, y, ang, k) => { g.save(); g.translate(x, y); g.rotate(k * 22); g.fillStyle = '#111'; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); g.strokeStyle = '#444'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 8.5, 0, TAU); g.stroke();
      g.fillStyle = c; g.beginPath(); g.arc(0, 0, 4.5, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(0, 0, 10, 0, 0.7); g.stroke(); g.restore(); }, () => sparks(R, b.x, b.y, 12, [c, '#fff'])); };
  A.bass = (R, a, b, ev, c) => { floatNotes(R, a.x, a.y - 30, 4, [c, '#fff']); later(350, () => { R.shake = 14; for (let i = 0; i < 4; i++) later(i * 80, () => R.rings.push({ x: b.x, y: b.y, t0: R.now(), r: 45 + i * 22, color: ['#00e5ff', '#ff4fa3', '#ffe066', '#fff'][i] })); sparks(R, b.x, b.y, 34, [c, '#ff4fa3', '#ffe066'], 8); }); };
  A.voice = (R, a, b, ev, c) => { floatNotes(R, a.x, a.y - 30, 3, [c, '#fff']); wave(R, a, b, c, 4, 60, 12); later(430, () => sparks(R, b.x, b.y, 12, [c, '#fff'])); };
  A.lullaby = (R, a, b, ev, c) => { floatNotes(R, a.x, a.y - 30, 5, [c, '#fff']); wave(R, a, b, c, 3, 130, 20); later(520, () => { for (let i = 0; i < 3; i++) R.addAnim(1200, i * 220, (g, k) => { g.save(); g.globalAlpha = 1 - k; g.font = `bold ${14 + i * 5}px sans-serif`; g.fillStyle = c; g.fillText('Z', b.x + 10 + k * 22, b.y - 28 - k * 40); g.restore(); }); }); };
  A.encore = (R, a) => { const cols = ['#ff4fa3', '#ffe066', '#7df9ff', '#b388ff', '#7dff9a']; floatNotes(R, a.x, a.y - 20, 22, cols); R.shake = 8;
    cols.forEach((c, i) => later(i * 90, () => R.rings.push({ x: a.x, y: a.y, t0: R.now(), r: 90 + i * 45, color: c })));
    R.addAnim(1300, 0, (g, k) => { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const an = Math.sin(k * 7 + i * 1.3) * 0.5; g.globalAlpha = 0.22 * (1 - k); g.fillStyle = cols[i]; g.beginPath(); g.moveTo(a.x + (i - 2) * 26, a.y - 330); g.lineTo(a.x + Math.sin(an) * 150 - 40, a.y + 30); g.lineTo(a.x + Math.sin(an) * 150 + 40, a.y + 30); g.closePath(); g.fill(); } g.restore(); }); };
  A.songbuff = (R, a) => floatNotes(R, a.x, a.y - 20, 9, ['#ff9ff3', '#ffe066', '#7df9ff']);
  A.water = (R, a, b, ev, c) => { lunge(R, ev, a, b, 0.2); proj(R, a, b, 380, 8, (g, x, y, ang) => { g.save(); g.translate(x, y); g.rotate(ang); g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.arc(-8, 0, 18, -1.2, 1.2); g.stroke();
      g.strokeStyle = '#e8fbff'; g.lineWidth = 2.5; g.beginPath(); g.arc(-8, 0, 21, -1.0, 1.0); g.stroke(); g.restore(); },
    () => { sparks(R, b.x, b.y, 26, [c, '#e8fbff', '#2a9df4'], 5, 0.25); R.rings.push({ x: b.x, y: b.y, t0: R.now(), r: 55, color: c }); }); };
  A.blood = (R, a, b, ev, c) => { for (let i = 0; i < 22; i++) R.parts.push({ x: b.x + (Math.random() - .5) * 20, y: b.y + (Math.random() - .5) * 20, vx: (a.x - b.x) / 34, vy: (a.y - b.y) / 34 - 0.5, life: 34, max: 34, delay: i * 1.5, color: i % 3 ? c : '#fff', size: 3.5, type: 'dot' });
    R.addAnim(500, 0, (g, k) => { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, b.x, b.y, 40, c, 1 - k); g.restore(); }); later(700, () => R.rings.push({ x: a.x, y: a.y, t0: R.now(), r: 40, color: c })); };
  A.time = (R, a, b, ev, c) => { R.addAnim(800, 0, (g, k) => { g.save(); g.translate(b.x, b.y - 4); g.globalAlpha = Math.sin(k * Math.PI); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.stroke();
      for (let i = 0; i < 12; i++) { const an = i / 12 * TAU; g.beginPath(); g.moveTo(Math.cos(an) * 28, Math.sin(an) * 28); g.lineTo(Math.cos(an) * 34, Math.sin(an) * 34); g.stroke(); }
      g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(k * 14 - 1.57) * 26, Math.sin(k * 14 - 1.57) * 26); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(k * 3 - 1.57) * 16, Math.sin(k * 3 - 1.57) * 16); g.stroke(); g.restore(); });
    later(600, () => { glowFlash(R, b, c); sparks(R, b.x, b.y, 12, [c, '#fff']); }); };
  A.falcon = (R, a, b, ev, c) => { proj(R, { x: a.x, y: a.y - 60 }, b, 360, 50, (g, x, y, ang, k) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = '#6a4a2a';
      g.beginPath(); g.ellipse(0, 0, 9, 4, 0, 0, TAU); g.fill(); const fl = Math.sin(k * 40) * 8; g.beginPath(); g.moveTo(-2, 0); g.lineTo(-8, -10 - fl); g.lineTo(4, -2); g.moveTo(-2, 0); g.lineTo(-8, 10 + fl); g.lineTo(4, 2); g.fill(); g.restore(); },
    () => A.claw(R, b, b, { from: 'none' }, c)); };
  A.meteor = (R, a, b, ev, c) => { const sx = b.x + 220, sy = b.y - 360;
    R.addAnim(520, 0, (g, k) => { const x = sx + (b.x - sx) * k, y = sy + (b.y - sy) * k; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, 34, '#ff7a1a'); glow(g, x, y, 14, '#fff3a0'); g.restore();
      for (let i = 0; i < 3; i++) R.parts.push({ x: x + (Math.random() - .5) * 14, y: y + (Math.random() - .5) * 14, vx: 1.5, vy: -2, life: 22, max: 22, color: ['#ff3b00', '#ff7a1a', '#ffd27a'][i], size: 6, type: 'dot', grow: -0.2 }); });
    later(520, () => { R.shake = 16; sparks(R, b.x, b.y, 50, ['#ff3b00', '#ff7a1a', '#ffd27a', '#fff'], 9, 0.1); R.rings.push({ x: b.x, y: b.y, t0: R.now(), r: 100, color: '#ff7a1a' }); R.rings.push({ x: b.x, y: b.y, t0: R.now() + 120, r: 70, color: '#ffd27a' });
      R.texts.push({ x: b.x, y: b.y - 70, text: '☄️ FINISHING BLOW!', color: '#ffd27a', t0: R.now(), big: true }); }); };
})();
