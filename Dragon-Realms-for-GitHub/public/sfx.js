// ============ SOUND EFFECTS: made live with Web Audio (no files). Uses the same audio as music.js ============
Object.assign(Music.prototype, {
  sfxReady() {
    if (!this.ctx) return false;
    if (!this.fxGain) { this.fxGain = this.ctx.createGain(); this.fxGain.gain.value = 0.32; this.fxGain.connect(this.ctx.destination); }
    if (this.sfxOn === undefined) { try { this.sfxOn = localStorage.getItem('dnd_sfx') !== 'off'; } catch (e) { this.sfxOn = true; } }
    return this.sfxOn;
  },
  setSfx(v) { this.sfxOn = v; try { localStorage.setItem('dnd_sfx', v ? 'on' : 'off'); } catch (e) {} },
  // a tone that can slide from one pitch to another
  ft(f1, f2, t, dur, wave, vol) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = wave; o.frequency.setValueAtTime(f1, t); if (f2 && f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.fxGain); o.start(t); o.stop(t + dur + 0.02);
  },
  // a burst of noise through a sweeping filter (whooshes, hits, fire, explosions)
  fn(t, dur, type, f1, f2, vol) {
    const c = this.ctx, n = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    n.buffer = this.noise; fl.type = type; fl.frequency.setValueAtTime(f1, t); if (f2 && f2 !== f1) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(fl); fl.connect(g); g.connect(this.fxGain); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.02);
  },
  notes(list, t, step, wave, vol, len) { list.forEach((f, i) => this.ft(f, f, t + i * step, len || step * 1.6, wave, vol)); },
  sfx(name, opt) {
    if (!this.sfxReady()) return;
    const t = this.ctx.currentTime + 0.01;
    switch (name) {
      case 'click': this.ft(900, 700, t, 0.04, 'square', 0.04); break;
      case 'step': this.fn(t, 0.07, 'lowpass', 500, 200, 0.35); this.ft(110, 70, t, 0.06, 'sine', 0.2); break;
      case 'swish': this.fn(t, 0.16, 'bandpass', 3000, 500, 0.5); break;
      case 'hit': this.ft(170, 55, t, 0.14, 'square', 0.22); this.fn(t, 0.1, 'lowpass', 1200, 300, 0.45); break;
      case 'bighit': this.ft(140, 40, t, 0.28, 'square', 0.3); this.fn(t, 0.25, 'lowpass', 1600, 150, 0.7); this.ft(60, 30, t, 0.3, 'sine', 0.4); break;
      case 'miss': this.ft(500, 250, t, 0.14, 'sine', 0.12); this.fn(t, 0.12, 'highpass', 2500, 5000, 0.12); break;
      case 'zap': this.ft(350, 1700, t, 0.22, 'sawtooth', 0.12); this.ft(700, 2600, t + 0.03, 0.18, 'square', 0.05); break;
      case 'fire': this.fn(t, 0.6, 'lowpass', 1400, 250, 0.6); this.ft(90, 60, t, 0.5, 'sawtooth', 0.08); break;
      case 'ice': this.fn(t, 0.45, 'highpass', 3000, 6000, 0.3); this.notes([1760, 2093, 2637], t, 0.06, 'sine', 0.08); break;
      case 'water': this.fn(t, 0.5, 'bandpass', 500, 1800, 0.5); this.ft(300, 600, t, 0.3, 'sine', 0.08); break;
      case 'goo': for (let i = 0; i < 4; i++) this.ft(300 + Math.random() * 300, 120, t + i * 0.07, 0.1, 'sine', 0.15); this.fn(t, 0.3, 'lowpass', 700, 200, 0.3); break;
      case 'heal': this.notes([1047, 1319, 1568, 2093], t, 0.07, 'sine', 0.12); break;
      case 'die': this.ft(320, 55, t, 0.7, 'triangle', 0.25); this.fn(t + 0.1, 0.5, 'lowpass', 600, 100, 0.25); break;
      case 'level': this.notes([392, 523, 659, 784], t, 0.09, 'square', 0.1); this.ft(1047, 1047, t + 0.36, 0.5, 'square', 0.1); break;
      case 'boom': this.fn(t, 0.8, 'lowpass', 1000, 60, 0.9); this.ft(90, 30, t, 0.6, 'sine', 0.5); break;
      case 'god': [523, 659, 784, 1047].forEach(f => this.ft(f, f, t, 1.4, 'sine', 0.09)); this.fn(t, 1.2, 'highpass', 4000, 8000, 0.15); break;
      case 'warp': this.ft(150, 2200, t, 1.0, 'sine', 0.15); this.ft(2200, 150, t + 0.2, 1.0, 'triangle', 0.08); break;
      case 'tick': this.ft(1400, 1100, t, 0.025, 'square', 0.06); break;
      case 'spin': for (let i = 0, tt = 0; i < 26; i++) { tt += 0.05 + i * i * 0.0012; this.ft(1400, 1100, t + tt, 0.025, 'square', 0.06); } break;
      case 'hatch': this.fn(t, 0.08, 'bandpass', 2500, 1500, 0.5); this.fn(t + 0.15, 0.08, 'bandpass', 2500, 1500, 0.5); this.notes([1500, 1900, 2300], t + 0.3, 0.08, 'sine', 0.1); break;
      case 'buff': this.notes([880, 1175, 1480], t, 0.05, 'triangle', 0.1); break;
      case 'coin': this.notes([988, 1319], t, 0.08, 'square', 0.1); this.notes([988, 1319, 1760], t + 0.2, 0.06, 'square', 0.08); break;
      case 'confetti': this.fn(t, 0.08, 'highpass', 1500, 3000, 0.5); this.notes([523, 659, 784, 1047, 1319], t + 0.05, 0.07, 'square', 0.08); break;
      case 'sink': this.ft(320, 70, t, 0.45, 'sine', 0.25); for (let i = 0; i < 3; i++) this.ft(500, 200, t + 0.15 + i * 0.1, 0.08, 'sine', 0.1); break;
      case 'roar': this.ft(140, 70, t, 0.7, 'sawtooth', 0.18); this.fn(t, 0.7, 'bandpass', 500, 200, 0.4); break;
      case 'appear': this.fn(t, 0.2, 'bandpass', 800, 2000, 0.25); break;
      case 'dice': for (let i = 0; i < 4; i++) this.fn(t + i * 0.05 + Math.random() * 0.02, 0.03, 'bandpass', 3000 + Math.random() * 2000, 2000, 0.3); break;
      case 'say': this.ft(700, 700, t, 0.05, 'square', 0.05); this.ft(900, 900, t + 0.08, 0.05, 'square', 0.05); this.ft(800, 800, t + 0.16, 0.05, 'square', 0.04); break;
      case 'dodge': this.fn(t, 0.22, 'highpass', 1500, 5000, 0.35); break;
      case 'counter': this.ft(1200, 1150, t, 0.3, 'triangle', 0.14); this.ft(1800, 1750, t, 0.25, 'triangle', 0.1); break;
      case 'correct': this.notes([1319, 1760], t, 0.1, 'sine', 0.14); break;
      case 'wrong': this.ft(160, 150, t, 0.35, 'square', 0.12); break;
      case 'gong': this.ft(220, 210, t, 1.2, 'triangle', 0.1); this.ft(330, 320, t, 0.9, 'sine', 0.05); break;
      case 'whoosh': this.fn(t, 0.4, 'bandpass', 300, 2500, 0.2); break;
      case 'chirp': this.notes([1600, 2000, 1800], t, 0.06, 'sine', 0.1); break;
      case 'buy': this.notes([660, 880], t, 0.07, 'square', 0.08); break;
      // 🔊 more sounds
      case 'arrow': this.fn(t, 0.12, 'bandpass', 4000, 1500, 0.35); this.ft(900, 600, t + 0.02, 0.08, 'triangle', 0.08); break;
      case 'gun': this.fn(t, 0.12, 'lowpass', 3000, 400, 0.9); this.ft(220, 60, t, 0.12, 'square', 0.25); break;
      case 'thunder': this.fn(t, 0.08, 'highpass', 3000, 6000, 0.5); this.fn(t + 0.05, 0.9, 'lowpass', 900, 80, 0.8); this.ft(70, 35, t + 0.05, 0.8, 'sine', 0.4); break;
      case 'magic': this.notes([1319, 1568, 1976, 2637], t, 0.04, 'sine', 0.09); this.fn(t, 0.3, 'highpass', 5000, 9000, 0.12); break;
      case 'dark': this.ft(220, 110, t, 0.6, 'sawtooth', 0.1); this.ft(233, 116, t, 0.6, 'sawtooth', 0.08); this.fn(t, 0.5, 'lowpass', 500, 120, 0.3); break;
      case 'bonk': this.ft(800, 400, t, 0.12, 'square', 0.18); this.ft(1600, 1200, t + 0.02, 0.3, 'triangle', 0.08); break;
      case 'punch': this.fn(t, 0.09, 'lowpass', 900, 200, 0.8); this.ft(130, 60, t, 0.1, 'sine', 0.35); break;
      case 'bite': this.fn(t, 0.06, 'bandpass', 2000, 800, 0.6); this.fn(t + 0.08, 0.06, 'bandpass', 1800, 700, 0.5); break;
      case 'gift': this.fn(t, 0.15, 'highpass', 2000, 4000, 0.3); this.notes([784, 988, 1175, 1568, 1976], t + 0.08, 0.07, 'triangle', 0.1); break;
      case 'teleport': this.ft(200, 2400, t, 0.6, 'sine', 0.15); this.notes([1568, 2093, 2637], t + 0.4, 0.06, 'sine', 0.08); break;
      case 'free': this.notes([523, 659, 784, 1047, 1319], t, 0.12, 'sine', 0.1); this.notes([1568, 1319], t + 0.65, 0.15, 'triangle', 0.06); break;
      case 'break': this.fn(t, 0.25, 'highpass', 2000, 800, 0.6); this.ft(600, 150, t, 0.3, 'square', 0.12); break;
      // 🎵 instruments for the Musicians
      case 'guitar': [110, 165, 220].forEach(f => { this.ft(f, f, t, 0.45, 'sawtooth', 0.09); this.ft(f * 1.008, f, t, 0.45, 'square', 0.05); }); break;
      case 'solo': this.notes([440, 523, 587, 659, 784, 880, 784, 1047], t, 0.075, 'sawtooth', 0.09, 0.14); [110, 165].forEach(f => this.ft(f, f, t, 0.7, 'sawtooth', 0.06)); break;
      case 'drums': [0, 0.16].forEach(d => { this.ft(170, 60, t + d, 0.18, 'sine', 0.45); this.fn(t + d, 0.06, 'lowpass', 1500, 300, 0.35); }); break;
      case 'drumroll': for (let i = 0; i < 8; i++) this.ft(130 + i * 5, 55, t + i * 0.055, 0.14, 'sine', 0.2 + i * 0.03); this.fn(t + 0.44, 0.5, 'lowpass', 700, 80, 0.7); break;
      case 'scratch': this.fn(t, 0.09, 'bandpass', 900, 3500, 0.6); this.fn(t + 0.1, 0.1, 'bandpass', 3500, 700, 0.6); break;
      case 'bassdrop': this.ft(300, 900, t, 0.32, 'sawtooth', 0.06); this.ft(160, 32, t + 0.34, 0.8, 'sine', 0.55); this.ft(80, 40, t + 0.34, 0.6, 'square', 0.08); break;
      case 'highnote': this.ft(880, 1175, t, 0.12, 'triangle', 0.12); this.ft(1175, 1175, t + 0.1, 0.5, 'triangle', 0.13); this.ft(1181, 1168, t + 0.1, 0.5, 'sine', 0.08); break;
      case 'lullaby': this.notes([659, 587, 523, 440, 392], t, 0.17, 'sine', 0.13, 0.4); break;
      case 'encore': [262, 330, 392, 523].forEach(f => this.ft(f, f, t, 0.35, 'sawtooth', 0.05)); [349, 440, 523, 698].forEach(f => this.ft(f, f, t + 0.3, 0.35, 'sawtooth', 0.05)); [392, 494, 587, 784, 1047].forEach(f => this.ft(f, f, t + 0.6, 0.9, 'sawtooth', 0.05));
        [0, 0.3, 0.6].forEach(x => this.ft(150, 50, t + x, 0.2, 'sine', 0.4)); this.fn(t + 0.6, 0.9, 'highpass', 5000, 8000, 0.2); break;
      case 'snow': this.fn(t, 0.3, 'highpass', 4000, 7000, 0.15); break;
    }
  },
  // turn every game event into a sound
  ev(e) {
    const breath = { fire: 'fire', dark: 'fire', ice: 'ice', water: 'water', mud: 'goo', acid: 'goo', venom: 'goo', sting: 'zap', silk: 'whoosh', leaf: 'whoosh' };
    switch (e.kind) {
      case 'slash': case 'pslash': this.sfx('swish'); break;
      case 'bolt': this.sfx('zap'); break;
      case 'breath': this.sfx(breath[e.style] || 'fire'); break;
      case 'dmg': if (e.amount > 0) setTimeout(() => this.sfx(e.amount >= 12 ? 'bighit' : 'hit'), 360); break;
      case 'heal': if (e.amount) setTimeout(() => this.sfx('heal'), 300); break;
      case 'die': setTimeout(() => this.sfx('die'), 380); break;
      case 'level': this.sfx('level'); break;
      case 'trap': this.sfx('appear'); break;
      case 'boom': this.sfx('boom'); break;
      case 'god': this.sfx('god'); break;
      case 'warp': this.sfx('teleport'); break;
      case 'wheel': this.sfx('spin'); break;
      case 'hatch': this.sfx('hatch'); break;
      case 'buff': this.sfx({ rockstar: 'solo', drummer: 'drumroll', dj: 'scratch', singer: 'lullaby' }[e.song] || 'buff'); break;
      case 'encore': setTimeout(() => this.sfx('encore'), 350); break;
      case 'chest': this.sfx('coin'); break;
      case 'confetti': this.sfx('confetti'); break;
      case 'sink': this.sfx('sink'); break;
      case 'spawn': this.sfx(e.person ? 'appear' : 'roar'); break;
      case 'say': this.sfx('say'); break;
      case 'trick': this.sfx(e.trick === 'fire' ? 'fire' : 'chirp'); break;
      case 'banner': this.sfx('gong'); break;
      case 'wipe': this.sfx('whoosh'); break;
      case 'dice': this.sfx('dice'); if (/miss|dodge/i.test(e.result || '')) setTimeout(() => this.sfx('miss'), 250); break;
      case 'text': {
        const x = e.text || '';
        if (/DODGE/.test(x)) this.sfx('dodge'); else if (/COUNTER/.test(x)) this.sfx('counter');
        else if (/Correct/.test(x)) this.sfx('correct'); else if (/Wrong/.test(x)) this.sfx('wrong');
        else if (/BLOCK/.test(x)) this.sfx('counter'); else if (/Yum|🍕/.test(x)) this.sfx('heal');
        else if (/broke/.test(x)) this.sfx('break'); else if (/Bye,/.test(x)) this.sfx('free'); else if (/FREE!/.test(x)) this.sfx('free');
        break;
      }
    }
  },
});
// every button click makes a soft tick
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) music.sfx('click'); }, true);
