// ============ 🏰 THE DRAGON KINGDOM: animated painted background for every menu screen ============
// Mountains, a castle on a cliff, a smoking volcano, a dark forest, magic auroras, two moons, drifting clouds,
// fireflies, embers and a huge dragon. Static layers are painted once to offscreen canvases (fast!).
class WorldBg {
  constructor() {
    this.cv = document.createElement('canvas'); this.cv.id = 'worldBg';
    document.body.insertBefore(this.cv, document.body.firstChild);
    this.g = this.cv.getContext('2d'); this.on = false; this.screen = 'title';
    this.mx = 0; this.my = 0; this.tmx = 0; this.tmy = 0; this.layers = null; this.W = 0; this.H = 0;
    this.embers = []; this.flies = []; this.smoke = []; this.clouds = []; this.fire = [];
    this.breathAt = 3; this.flyer = { x: -400, y: 120, v: 0.7, s: 0.35 };
    addEventListener('resize', () => { this.layers = null; });
    addEventListener('pointermove', e => { this.tmx = e.clientX / innerWidth - 0.5; this.tmy = e.clientY / innerHeight - 0.5; }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.on) this.kick(); });
  }
  show(screen) {
    this.screen = screen;
    const want = screen !== 'game';
    this.cv.style.display = want ? 'block' : 'none';
    this.cv.classList.toggle('dim', screen !== 'title');
    if (want && !this.on) { this.on = true; this.kick(); } else if (!want) this.on = false;
  }
  kick() { if (this.raf) return; const loop = now => { this.raf = null; if (!this.on || document.hidden) return;
      if (innerWidth > 10 && innerHeight > 10) { try { this.frame(now / 1000); } catch (e) { this.layers = null; if (!this.warned) { this.warned = true; console.warn('worldBg', e); } } }
      this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
  rand(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // ---------- paint the still layers once ----------
  build() {
    const dpr = Math.min(1.5, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    this.W = W; this.H = H; this.dpr = dpr;
    this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr);
    const mk = (pad = 60) => { const c = document.createElement('canvas'); c.width = Math.round((W + pad * 2) * dpr); c.height = Math.round((H + pad) * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); g.translate(pad, 0); return { c, g, pad }; };
    // sky
    const sky = mk(0), sg = sky.g;
    let gr = sg.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#070512'); gr.addColorStop(0.35, '#1b1035'); gr.addColorStop(0.62, '#4a1f3c'); gr.addColorStop(0.8, '#a8452a'); gr.addColorStop(1, '#2a120c');
    sg.fillStyle = gr; sg.fillRect(0, 0, W, H);
    const glow = sg.createRadialGradient(W * 0.78, H * 0.72, 10, W * 0.78, H * 0.72, H * 0.6); glow.addColorStop(0, 'rgba(255,120,40,0.45)'); glow.addColorStop(1, 'rgba(255,120,40,0)');
    sg.fillStyle = glow; sg.fillRect(0, 0, W, H);
    // far mountains (blue, snowy)
    const far = mk(), fg = far.g, r1 = this.rand(7);
    const ridge = (g, base, amp, step, col, seed, snow) => {
      const r = this.rand(seed), pts = []; for (let x = -60; x <= W + 60; x += step) pts.push([x, base - r() * amp - (Math.sin(x / 300 + seed) * amp * 0.4)]);
      g.fillStyle = col; g.beginPath(); g.moveTo(-60, H); pts.forEach(([x, y], i) => { if (!i) g.lineTo(x, y); else { const [px, py] = pts[i - 1]; g.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); } }); g.lineTo(W + 60, H); g.fill();
      if (snow) { g.fillStyle = 'rgba(220,230,255,0.55)'; pts.forEach(([x, y], i) => { if (i && y < base - amp * 0.75) { g.beginPath(); g.moveTo(x - 22, y + 18); g.lineTo(x, y); g.lineTo(x + 20, y + 16); g.lineTo(x + 6, y + 12); g.lineTo(x - 6, y + 15); g.fill(); } }); }
      return pts;
    };
    ridge(fg, H * 0.62, H * 0.28, 70, '#2a2350', 3, true);
    const haze = fg.createLinearGradient(0, H * 0.3, 0, H * 0.7); haze.addColorStop(0, 'rgba(120,80,160,0)'); haze.addColorStop(1, 'rgba(160,90,120,0.35)'); fg.fillStyle = haze; fg.fillRect(-60, 0, W + 120, H);
    // middle: volcano + castle cliff
    const mid = mk(), mg = mid.g;
    ridge(mg, H * 0.72, H * 0.16, 90, '#1f1430', 11, false);
    const vx = W * 0.8, vy = H * 0.44; this.volcano = { x: vx, y: vy };
    let vg = mg.createLinearGradient(0, vy, 0, H); vg.addColorStop(0, '#2b1416'); vg.addColorStop(1, '#160b14'); mg.fillStyle = vg;
    mg.beginPath(); mg.moveTo(vx - W * 0.28, H); mg.lineTo(vx - 46, vy); mg.lineTo(vx + 46, vy); mg.lineTo(vx + W * 0.28, H); mg.fill();
    for (let i = 0; i < 5; i++) { const lx = vx - 30 + i * 15 + r1() * 10; mg.strokeStyle = `rgba(255,${90 + i * 20},20,0.75)`; mg.lineWidth = 3 + r1() * 3; mg.beginPath(); mg.moveTo(lx, vy + 2); mg.bezierCurveTo(lx + (r1() - 0.5) * 30, vy + 30, lx + (r1() - 0.5) * 50, vy + 70, lx + (r1() - 0.5) * 70, vy + 90 + r1() * 60); mg.stroke(); }
    // the castle on a cliff
    const cx = W * 0.27, cy = H * 0.5; this.castle = { x: cx, y: cy, windows: [] };
    mg.fillStyle = '#140d1e'; mg.beginPath(); mg.moveTo(cx - 170, H); mg.lineTo(cx - 120, cy + 60); mg.lineTo(cx - 60, cy + 40); mg.lineTo(cx + 90, cy + 46); mg.lineTo(cx + 150, cy + 90); mg.lineTo(cx + 210, H); mg.fill();
    const tower = (x, w, h, roof) => { mg.fillStyle = '#1b1226'; mg.fillRect(x - w / 2, cy + 44 - h, w, h);
      for (let k = 0; k < 4; k++) mg.fillRect(x - w / 2 + k * (w / 4), cy + 44 - h - 6, w / 8, 6);
      if (roof) { mg.fillStyle = '#2a1430'; mg.beginPath(); mg.moveTo(x - w / 2 - 5, cy + 44 - h); mg.lineTo(x, cy + 44 - h - w * 1.3); mg.lineTo(x + w / 2 + 5, cy + 44 - h); mg.fill();
        mg.strokeStyle = '#c98a3a'; mg.lineWidth = 1.5; mg.beginPath(); mg.moveTo(x, cy + 44 - h - w * 1.3); mg.lineTo(x, cy + 44 - h - w * 1.3 - 14); mg.stroke();
        this.castle.flags = (this.castle.flags || []).concat([[x, cy + 44 - h - w * 1.3 - 14]]); }
      for (let wy = cy + 44 - h + 14; wy < cy + 30; wy += 22) this.castle.windows.push([x - 3 + (r1() < 0.5 ? -w / 5 : w / 5), wy, r1()]);
    };
    tower(cx - 70, 26, 110, true); tower(cx + 70, 26, 96, true); tower(cx, 40, 150, true); tower(cx - 30, 22, 70, false); tower(cx + 32, 22, 80, false);
    mg.fillStyle = '#1b1226'; mg.fillRect(cx - 80, cy - 10, 160, 56);
    // near: dark forest + ground
    const near = mk(), ng = near.g, r2 = this.rand(21);
    ridge(ng, H * 0.86, H * 0.07, 60, '#120a14', 31, false);
    for (let x = -60; x < W + 60; x += 14 + r2() * 16) { const h = 40 + r2() * 90, y = H * 0.86 + r2() * H * 0.08, w = h * 0.36;
      ng.fillStyle = r2() < 0.5 ? '#0c0710' : '#110a16'; ng.beginPath(); ng.moveTo(x, y - h);
      for (let k = 1; k <= 4; k++) { ng.lineTo(x - w * k / 4, y - h + h * k / 4.2); ng.lineTo(x - w * k / 8, y - h + h * k / 4.2); }
      ng.lineTo(x - w, y); ng.lineTo(x + w, y);
      for (let k = 4; k >= 1; k--) { ng.lineTo(x + w * k / 8, y - h + h * k / 4.2); ng.lineTo(x + w * k / 4, y - h + h * k / 4.2); }
      ng.closePath(); ng.fill(); }
    ng.fillStyle = '#08050a'; ng.fillRect(-60, H * 0.94, W + 120, H * 0.1);
    this.layers = { sky, far, mid, near };
    // living things
    const r3 = this.rand(99);
    this.clouds = Array.from({ length: 7 }, (_, i) => ({ x: r3() * W, y: H * (0.08 + r3() * 0.32), w: 160 + r3() * 260, v: 0.08 + r3() * 0.18, a: 0.05 + r3() * 0.08 }));
    this.flies = Array.from({ length: Math.round(Math.min(40, W / 30)) }, () => ({ x: r3() * W, y: H * (0.7 + r3() * 0.28), p: r3() * 6.28, s: 0.3 + r3() * 0.6 }));
    this.stars = Array.from({ length: Math.round(W / 9) }, () => ({ x: r3() * W, y: r3() * H * 0.5, r: 0.4 + r3() * 1.3, p: r3() * 6.28 }));
    this.embers = []; this.smoke = []; this.fire = [];
  }

  // ---------- the big dragon (painted with paths) ----------
  dragon(g, x, y, s, t, face = -1, glowEye = true) {
    const flap = Math.sin(t * 2.2), up = flap * 0.5;
    g.save(); g.translate(x, y); g.scale(s * face, s);
    const body = g.createLinearGradient(-120, -60, 120, 80); body.addColorStop(0, '#3a1220'); body.addColorStop(0.5, '#1c0c18'); body.addColorStop(1, '#0d0710');
    const rim = 'rgba(255,140,60,0.55)';
    const wing = side => { // side: 1 = far wing, -1 = near wing
      g.save(); g.translate(side > 0 ? 30 : 10, -30); g.rotate((side > 0 ? -0.25 : -0.05) - up * (side > 0 ? 0.7 : 1));
      g.fillStyle = side > 0 ? '#120810' : body; g.strokeStyle = rim; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(60, -150); g.lineTo(210, -190);
      g.quadraticCurveTo(190, -120, 230, -60); g.quadraticCurveTo(170, -80, 160, -20); g.quadraticCurveTo(120, -50, 95, 15); g.quadraticCurveTo(60, -10, 40, 40); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,170,90,0.25)'; g.lineWidth = 1.5; for (const [ex, ey] of [[230, -60], [160, -20], [95, 15]]) { g.beginPath(); g.moveTo(60, -150); g.lineTo(ex, ey); g.stroke(); }
      g.restore();
    };
    wing(1);
    // tail
    g.strokeStyle = body; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, 20);
    g.bezierCurveTo(140, 40 + Math.sin(t * 1.5) * 10, 190, -10, 260, 20 + Math.sin(t * 1.5 + 1) * 14); g.stroke();
    g.lineWidth = 2; g.strokeStyle = rim; g.stroke();
    g.fillStyle = '#1c0c18'; g.beginPath(); const tx = 260, ty = 20 + Math.sin(t * 1.5 + 1) * 14; g.moveTo(tx, ty - 16); g.lineTo(tx + 34, ty); g.lineTo(tx, ty + 16); g.closePath(); g.fill();
    // body + legs
    g.fillStyle = body; g.beginPath(); g.ellipse(20, 10, 85, 42, -0.08, 0, 7); g.fill(); g.strokeStyle = rim; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,150,80,0.18)'; g.beginPath(); g.ellipse(10, 30, 60, 14, -0.08, 0, 7); g.fill(); // belly glow
    g.fillStyle = '#150a12'; for (const lx of [-20, 50]) { g.beginPath(); g.moveTo(lx, 30); g.quadraticCurveTo(lx - 10, 70, lx - 24, 78); g.lineTo(lx - 8, 80); g.quadraticCurveTo(lx + 8, 64, lx + 18, 34); g.fill(); }
    // spikes along the back
    g.fillStyle = '#2a0f1c'; for (let i = 0; i < 7; i++) { const sx = -50 + i * 22, sy = -28 - Math.sin(i / 6 * Math.PI) * 6; g.beginPath(); g.moveTo(sx - 7, sy + 6); g.lineTo(sx, sy - 14); g.lineTo(sx + 7, sy + 6); g.fill(); }
    // neck + head
    g.strokeStyle = body; g.lineWidth = 34; g.beginPath(); g.moveTo(-40, -5); g.quadraticCurveTo(-90, -40, -110, -90 + Math.sin(t * 1.3) * 4); g.stroke();
    g.lineWidth = 2; g.strokeStyle = rim; g.stroke();
    g.save(); g.translate(-118, -96 + Math.sin(t * 1.3) * 4); g.rotate(-0.15);
    g.fillStyle = '#1c0c18'; g.beginPath(); g.moveTo(26, -14); g.quadraticCurveTo(-10, -26, -46, -6); g.lineTo(-64, 2); g.lineTo(-44, 10); g.quadraticCurveTo(-10, 16, 22, 16); g.closePath(); g.fill(); g.strokeStyle = rim; g.stroke();
    g.fillStyle = '#2a0f1c'; g.beginPath(); g.moveTo(12, -12); g.quadraticCurveTo(40, -40, 58, -38); g.quadraticCurveTo(36, -26, 22, -6); g.fill(); // horn
    g.beginPath(); g.moveTo(2, -14); g.quadraticCurveTo(22, -44, 34, -46); g.quadraticCurveTo(20, -30, 12, -10); g.fill();
    if (glowEye) { g.shadowColor = '#ffcc33'; g.shadowBlur = 16; g.fillStyle = '#ffe066'; g.beginPath(); g.ellipse(-18, -6, 6, 3.4, -0.2, 0, 7); g.fill(); g.shadowBlur = 0; }
    g.restore();
    wing(-1);
    g.restore();
    return { mouthX: x + face * -182 * s, mouthY: y + (-98 + Math.sin(t * 1.3) * 4) * s };
  }

  frame(t) {
    if (!this.layers || this.W !== innerWidth || this.H !== innerHeight) this.build();
    const g = this.g, W = this.W, H = this.H, L = this.layers, dpr = this.dpr;
    this.mx += (this.tmx - this.mx) * 0.04; this.my += (this.tmy - this.my) * 0.04;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(L.sky.c, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // stars + aurora + moons
    for (const s of this.stars) { g.globalAlpha = 0.35 + 0.45 * Math.sin(t * 1.7 + s.p); g.fillStyle = '#fff'; g.fillRect(s.x, s.y, s.r, s.r); }
    g.globalAlpha = 1;
    for (let k = 0; k < 3; k++) { // magical aurora ribbons
      g.beginPath(); const base = H * (0.12 + k * 0.07);
      for (let x = 0; x <= W; x += 24) g.lineTo(x, base + Math.sin(x / 210 + t * 0.35 + k * 2) * 28 + Math.sin(x / 90 + t * 0.6) * 8);
      g.strokeStyle = ['rgba(90,209,255,0.16)', 'rgba(140,110,255,0.13)', 'rgba(90,255,200,0.10)'][k]; g.lineWidth = 26 - k * 6; g.stroke();
    }
    const moon = (x, y, r, c) => { const mg = g.createRadialGradient(x, y, r * 0.2, x, y, r * 3.2); mg.addColorStop(0, c); mg.addColorStop(1, 'rgba(255,230,200,0)'); g.fillStyle = mg; g.beginPath(); g.arc(x, y, r * 3.2, 0, 7); g.fill();
      g.fillStyle = '#fff0d6'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(200,170,140,0.35)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.2, r * 0.22, 0, 7); g.arc(x + r * 0.25, y + r * 0.3, r * 0.15, 0, 7); g.fill(); };
    moon(W * 0.62 - this.mx * 10, H * 0.16 - this.my * 6, Math.min(46, W * 0.04), 'rgba(255,220,170,0.35)');
    moon(W * 0.7 - this.mx * 10, H * 0.09 - this.my * 6, Math.min(16, W * 0.014), 'rgba(170,200,255,0.3)');
    // distant flying dragon
    const f = this.flyer; f.x += f.v; if (f.x > W + 300) { f.x = -300; f.y = H * (0.12 + Math.random() * 0.2); f.s = 0.18 + Math.random() * 0.2; }
    g.globalAlpha = 0.75; this.dragon(g, f.x, f.y + Math.sin(t) * 12, f.s, t * 1.4, -1, false); g.globalAlpha = 1;
    // clouds
    for (const c of this.clouds) { c.x += c.v; if (c.x - c.w > W) c.x = -c.w; g.fillStyle = `rgba(255,210,200,${c.a})`; g.beginPath(); g.ellipse(c.x, c.y, c.w, c.w * 0.16, 0, 0, 7); g.ellipse(c.x + c.w * 0.3, c.y - c.w * 0.06, c.w * 0.5, c.w * 0.14, 0, 0, 7); g.fill(); }
    // parallax layers
    const layer = (Lr, k) => g.drawImage(Lr.c, -Lr.pad - this.mx * k, -this.my * k * 0.4, Lr.c.width / dpr, Lr.c.height / dpr);
    layer(L.far, 12);
    // volcano smoke + lava glow (behind the middle layer's cone top)
    const vx = this.volcano.x - this.mx * 24, vy = this.volcano.y - this.my * 9.6;
    if (Math.random() < 0.35) this.smoke.push({ x: vx + (Math.random() - 0.5) * 30, y: vy, r: 10 + Math.random() * 10, life: 1 });
    for (const p of this.smoke) { p.y -= 0.45; p.x += 0.25 + Math.sin(t + p.r) * 0.2; p.r += 0.22; p.life -= 0.0035; g.fillStyle = `rgba(60,40,50,${0.32 * p.life})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
    this.smoke = this.smoke.filter(p => p.life > 0).slice(-70);
    layer(L.mid, 24);
    const lg = g.createRadialGradient(vx, vy, 4, vx, vy, 70); lg.addColorStop(0, `rgba(255,170,60,${0.75 + 0.2 * Math.sin(t * 3)})`); lg.addColorStop(1, 'rgba(255,80,0,0)'); g.fillStyle = lg; g.beginPath(); g.arc(vx, vy, 70, 0, 7); g.fill();
    // castle windows + flags
    const cdx = -this.mx * 24, cdy = -this.my * 9.6;
    for (const [x, y, p] of this.castle.windows) { g.fillStyle = `rgba(255,${190 + Math.sin(t * 3 + p * 9) * 30},90,${0.75 + 0.25 * Math.sin(t * 2.3 + p * 20)})`; g.fillRect(x + cdx, y + cdy, 6, 9); }
    for (const [x, y] of this.castle.flags || []) { g.fillStyle = '#b0262b'; g.beginPath(); g.moveTo(x + cdx, y + cdy); for (let k = 0; k <= 4; k++) g.lineTo(x + cdx + k * 5, y + cdy + 2 + Math.sin(t * 5 + k) * 1.5); g.lineTo(x + cdx, y + cdy + 8); g.fill(); }
    // THE DRAGON (big on the title screen, perched on the mountains elsewhere)
    const title = this.screen === 'title';
    const ds = title ? Math.min(W / 1100, H / 850) : Math.min(W / 1500, H / 1100);
    const dx = title ? W * 0.5 + Math.sin(t * 0.35) * W * 0.12 : W * 0.86 - this.mx * 30, dy = title ? Math.max(H * 0.22, 215 * ds) + Math.sin(t * 0.9) * 12 : H * 0.36 + Math.sin(t * 0.9) * 8;
    if (title) { const halo = g.createRadialGradient(dx, dy, 10, dx, dy, 320 * ds); halo.addColorStop(0, 'rgba(255,120,40,0.18)'); halo.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = halo; g.beginPath(); g.arc(dx, dy, 320 * ds, 0, 7); g.fill(); }
    g.globalAlpha = title ? 0.92 : 0.8;
    const m = this.dragon(g, dx, dy, ds, t, Math.cos(t * 0.35) > 0 ? -1 : 1);
    g.globalAlpha = 1;
    // fire breath every few seconds
    if (t > this.breathAt && t < this.breathAt + 1.6) { const dir = Math.cos(t * 0.35) > 0 ? -1 : 1;
      for (let i = 0; i < 6; i++) this.fire.push({ x: m.mouthX, y: m.mouthY, vx: dir * (5 + Math.random() * 5) * ds * 1.4, vy: (Math.random() - 0.3) * 2.2, life: 1, r: (6 + Math.random() * 8) * ds }); }
    else if (t > this.breathAt + 1.6) this.breathAt = t + 6 + Math.random() * 5;
    g.globalCompositeOperation = 'lighter';
    for (const p of this.fire) { p.x += p.vx; p.y += p.vy; p.vy -= 0.04; p.life -= 0.025; p.r *= 1.025;
      g.fillStyle = `rgba(255,${120 + 100 * p.life},${30 * p.life},${0.55 * p.life})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
    this.fire = this.fire.filter(p => p.life > 0).slice(-160);
    // embers + fireflies
    if (this.embers.length < 70 && Math.random() < 0.6) this.embers.push({ x: Math.random() * W, y: H + 5, vx: (Math.random() - 0.5) * 0.5, vy: -0.6 - Math.random() * 1.2, life: 1, r: 1 + Math.random() * 2 });
    for (const e of this.embers) { e.x += e.vx + Math.sin(t * 2 + e.y / 50) * 0.3; e.y += e.vy; e.life -= 0.004; g.fillStyle = `rgba(255,${150 + Math.random() * 80},60,${e.life})`; g.beginPath(); g.arc(e.x, e.y, e.r, 0, 7); g.fill(); }
    this.embers = this.embers.filter(e => e.life > 0 && e.y > -10);
    g.globalCompositeOperation = 'source-over';
    layer(L.near, 40);
    g.globalCompositeOperation = 'lighter';
    for (const f2 of this.flies) { f2.p += 0.02; const x = f2.x + Math.sin(f2.p * 1.3) * 30 - this.mx * 40, y = f2.y + Math.cos(f2.p) * 18; const a = 0.4 + 0.6 * Math.abs(Math.sin(f2.p * 2.5));
      const fg = g.createRadialGradient(x, y, 0, x, y, 9 * f2.s + 3); fg.addColorStop(0, `rgba(210,255,140,${a})`); fg.addColorStop(1, 'rgba(210,255,140,0)'); g.fillStyle = fg; g.beginPath(); g.arc(x, y, 9 * f2.s + 3, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    // mist + vignette
    const mist = g.createLinearGradient(0, H * 0.75, 0, H); mist.addColorStop(0, 'rgba(120,70,110,0)'); mist.addColorStop(1, 'rgba(60,30,50,0.45)'); g.fillStyle = mist; g.fillRect(0, H * 0.75, W, H * 0.25);
    const vig = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = vig; g.fillRect(0, 0, W, H);
  }
}
const worldBg = new WorldBg();
