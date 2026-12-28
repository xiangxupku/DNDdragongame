// ===== UI, input and networking =====
const $ = id => document.getElementById(id);
let mode = null;          // 'single' | 'online' | 'arena'
let arenaCfg = { map: 0, dragons: [] };
let heroes = [];          // local heroes made on this device (single / arena hot-seat)
let draft = null;         // hero being created
let ws = null, myOwner = 'local', isHost = true, engine = null, S = null, roomCode = null;
let ui = { mode: null, slot: null, sel: null, talkTo: null, talkOpen: null };
let allocDraft = {};
const renderer = new Renderer($('cv'));
const helper = new Engine(null);

function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('show', s.id === id)); if (typeof worldBg !== 'undefined') worldBg.show(id); if (id !== 'game') document.body.classList.remove('inBattle'); }
function hint(t) { $('hint').textContent = t || ''; }
function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function itemOf(e) { return e ? ITEMS[iid(e)] : null; }
// in-game message box (works everywhere, even where browser pop-ups are blocked). Resolves true for OK.
function popup(msg, ask) {
  return new Promise(res => {
    const box = $('popup');
    box.innerHTML = `<div class="card"><p style="white-space:pre-line;font-size:16px">${esc(msg)}</p>
      <button class="gold" id="popOk">${ask ? 'Yes' : 'OK'}</button> ${ask ? '<button id="popNo">No</button>' : ''}</div>`;
    box.style.display = 'flex';
    const done = v => { box.style.display = 'none'; res(v); };
    $('popOk').onclick = () => done(true);
    if (ask) $('popNo').onclick = () => done(false);
  });
}

// ---------------- MENU ----------------
function showMenu() {
  if (!heroes.length) { startPick(true); return; }
  $('partySummary').innerHTML = `<b>🛡️ Your hero${heroes.length > 1 ? 'es' : ''}</b>` + heroes.map(h => {
    const C = CLASSES[h.cls];
    return `<div class="hs"><canvas class="heroCv" width="70" height="80"></canvas><div><b style="font-size:18px">${esc(h.name)}</b><br><span class="muted">${C.name} — ${C.desc}</span><br>
      <span class="muted">SPD ${h.stats.spd} · STR ${h.stats.str} · ENG ${h.stats.eng} · LCK ${h.stats.lck} · RES ${h.stats.res}</span></div></div>`;
  }).join('') + (heroes.length > 1 ? '<div class="muted">Online play uses only your first hero.</div>' : '');
  $('journey').innerHTML = MAPS.filter(m => !m.story2).map(m => `<div class="stop"><b>${m.icon}</b>${m.name.replace('The ', '')}${m.type === 'school' ? ` (${SCHOOL_DAYS} days)` : m.stages.some(s => s.queen) ? ' 👑' : m.stages.some(s => s.boss) ? ' ⏳' : ''}</div>`).join('<span>➜</span>');
  document.querySelectorAll('.heroCv').forEach((cv, i) => { const g = cv.getContext('2d'), h = heroes[i]; g.scale(1.25, 1.25);
    renderer.drawPlayer(g, { id: 'menu' + i, name: '', cls: h.cls, look: cleanLook(h.look), alive: true, status: {}, x: 0, y: 0 }, 26, 38, 0, true); });
  renderDiff(); renderSaves(); music.play('menu');
  $('btnAddHero').disabled = heroes.length >= 4;
  show('menu');
}
let wantStory2 = false;
$('btnSingle').onclick = () => { mode = 'single'; wantStory2 = false; startLocal(); };
if ($('btnStory2')) $('btnStory2').onclick = () => { mode = 'single'; wantStory2 = true; startLocal(); }; // 💎 Story 2

// ---------------- 🏠 TITLE SCREEN ----------------
function showTitle() { show('title'); renderMusicBtns && renderMusicBtns(); try { music.play('menu'); } catch (e) {} }
function playNow() { music.unlock && music.unlock(); if (heroes.length) showMenu(); else startPick(true); }
$('tPlay').onclick = playNow;
let howFrom = 'title';
$('tHow').onclick = () => { music.unlock && music.unlock(); howFrom = 'title'; openHow(); };
$('btnHowMenu').onclick = () => { howFrom = 'menu'; openHow(); };
$('tFeedback').onclick = () => openFeedback();
$('tMusic').onclick = () => toggleMusic();
$('pickHome').onclick = showTitle;
$('menuHome').onclick = showTitle;

// ---------------- 📖 HOW TO PLAY ----------------
const HOW = [
  ['start', '🚀 Getting started', () => `
    <h3>What is this game?</h3>
    <p>You are a <b>scavenger</b> (a human) blessed by the gods. Dragons rule the world, and you have to travel across it, beat the dragon queens and keep the world in balance. It's like the board game <b>D&amp;D</b>: you take turns and roll dice.</p>
    <h3>Make your hero</h3>
    <ul><li><b>1. Pick a class</b>: Wizard, Knight, Ninja, Vampire… there are ${Object.keys(CLASSES).length}! Each one has its own attack, ability and magic.</li>
    <li><b>2. Name your hero</b> and change your look, or press <b>🖌️ Draw yourself!</b> to draw your own hero.</li>
    <li><b>3. Spend 20 stat points</b> (see the 📊 Stats tab).</li>
    <li><b>4. Pick a game mode</b> from the menu.</li></ul>
    <h3>Game modes</h3>
    <table><tr><td>🗺️ <b>Story Mode</b></td><td>The big adventure: maps, queens, bosses, school, choices and 3 endings.</td></tr>
    <tr><td>🌐 <b>Online</b></td><td>Make a room and play the story with friends, or watch a game.</td></tr>
    <tr><td>🤺 <b>PvP</b></td><td>Heroes fight each other. Online there's a lobby with trophies and ranks.</td></tr>
    <tr><td>🐲 <b>Dragon Arena</b></td><td>A quick fight against the dragons you pick.</td></tr>
    <tr><td>⏱️ <b>Boss Rush</b></td><td>Fight all ${BOSS_RUSH.length} bosses in a row for a high score.</td></tr>
    <tr><td>🎬 <b>Watch Mode</b></td><td>Watch a computer hero beat the game, a great way to learn!</td></tr></table>
    <p><button class="gold" id="howWatch">🎬 Watch a hero play now</button></p>`],
  ['turn', '🎲 Your turn', () => `
    <h3>Every turn you can do 3 things</h3>
    <ul><li><b>🚶 Walk</b>: click Walk, then a blue tile. Speed lets you walk farther.</li>
    <li><b>⚔️ One action</b>: attack, use an ability, cast magic, heal…</li>
    <li><b>🎒 One item</b>: drink a potion, throw a bomb…</li></ul>
    <p>Then click <b>⏭️ End Turn</b>. After all heroes have gone, the enemies take their turn.</p>
    <div class="tip">💡 The gold ring under a hero shows whose turn it is. The top bar tells you the goal, like "Defeat 3 dragons to open the exit".</div>
    <h3>Winning a map</h3>
    <ul><li>Beat enough enemies and the <b>exit</b> 🚪 opens. Walk onto it to go to the next area.</li>
    <li>Boss areas end when the boss is beaten.</li>
    <li>If everyone falls, you can try again. After the village, the <b>💎 Village Crystal</b> can teleport you there fully healed.</li></ul>`],
  ['fight', '⚔️ Fighting', () => `
    <h3>How attacks work</h3>
    <ul><li>You roll a <b>20-sided die (d20)</b> and add your <b>Hit</b> bonus. If it beats the enemy's <b>Armor</b>, you hit!</li>
    <li>Rolling a <b>20</b> always hits. A <b>CRITICAL</b> hit rolls double damage dice! 💥</li>
    <li>Damage = the dice in the attack + your stat bonus + your weapon.</li>
    <li>Magic that says "never misses" always hits.</li></ul>
    <h3>Dodging and fighting back</h3>
    <p>Fast heroes can <b>💨 DODGE</b> attacks and might <b>⚡ COUNTER</b> (hit back). Fast enemies can dodge you too!</p>
    <h3>Effects</h3>
    <table>${Object.values(STATUS).map(x => `<tr><td>${x.icon}</td><td><b>${x.name}</b>${x.dot ? ` (−${x.dot} HP every turn)` : ''}${x.skip ? ' (lose your turn)' : ''}</td></tr>`).join('')}</table>
    <h3>🌟 God Power</h3><p>It charges 1 pip every turn. When all 6 are full: <b>Divine Balance</b> heals and revives your whole team and smites every enemy!</p>
    <h3>🎵 Musicians and the Encore</h3><p>When a <b>Musician</b> (Rockstar, War Drummer, DJ, Opera Singer or Bard) attacks, uses a move or heals, they play a note. ${ENCORE_AT} notes start an <b>ENCORE</b>: the team heals and gets Inspired, and enemies near the Musician get blasted. Two or more Musicians make a <b>band</b> and only need ${ENCORE_AT - 1} notes!</p>`],
  ['stats', '📊 Stats & levels', () => `
    <table>${Object.keys(STAT_NAMES).map(k => `<tr><td><b>${STAT_NAMES[k]}</b></td><td>${STAT_HELP[k]}</td></tr>`).join('')}</table>
    <h3>Leveling up</h3>
    <ul><li>Beating enemies gives everyone <b>XP</b>. A level up gives <b>+1 to all stats</b> and <b>${LEVEL_POINTS} points</b> to spend.</li>
    <li>You learn new moves at higher levels: ${ALL_ABILITIES.filter(a => a.lvl > 1).map(a => `${a.icon} Lv ${a.lvl}`).join(' · ')}.</li>
    <li>Dragons get stronger as you level up too (look for "Lv" next to their name).</li></ul>
    <div class="tip">💡 Not sure? Put points into your class's main stat (look at the class info) and some into Resistance for more HP.</div>`],
  ['items', '🎒 Items & gear', () => `
    <h3>Gear slots</h3><p>🗡️ Weapon · 🛡️ Armor · ✋ Off-hand · 👖 Pants · 👢 Boots. Click an item in your bag and press <b>Equip</b>. Armor wears out when you're hit, so fix it at the Blacksmith or with a 🔧 Repair Kit.</p>
    <h3>📦 Your backpack</h3><p>You start with <b>${START_SLOTS} slots</b>. The same items <b>stack up to ${STACK_MAX}</b> in one slot (the little number shows how many), but gear never stacks. Your bag grows by <b>+1 slot every ${SLOT_EVERY} levels</b>, and every queen you beat gives a <b>Queen's Pouch (+${QUEEN_POUCH})</b>. Backpacks from Bag Maker Wren add more, up to ${MAX_SLOTS} slots.</p>
    <h3>Useful items</h3>
    <table>${['potion', 'mana', 'herb', 'bomb', 'scale', 'elixir', 'pot_speed', 'pot_str', 'pot_res', 'ticket'].map(k => `<tr><td>${ITEMS[k].icon}</td><td><b>${ITEMS[k].name}</b>: ${ITEMS[k].desc}</td></tr>`).join('')}</table>
    <h3>🧰 Tools in your bag</h3><table>${Object.values(ITEMS).filter(I => I.tool).map(I => `<tr><td>${I.icon}</td><td><b>${I.name}</b>: ${I.desc}</td></tr>`).join('')}</table>
    <h3>🗝️ Story tools</h3><p>Some areas have a glowing <b>story tool</b>. Walk onto it, because the exit stays locked until you find it! The whole team keeps it, its power always works, and it gives you a shortcut in some later areas.</p>
    <table>${Object.values(STORY_TOOLS).map(T => `<tr><td>${T.icon}</td><td><b>${T.name}</b>: ${T.power}<br><span class="muted">${MAPS.find(m => m.key === T.at[0]).name}. ${T.why}.</span></td></tr>`).join('')}</table>
    <h3>⚔️ Special weapons and armor</h3><p>These have their own powers. Wear the weapon <b>and</b> the armor of the same set (🔥 Phoenix, 🌀 Rift or 💎 Star) for +${SET_BONUS.dmg} damage and +${SET_BONUS.ac} armor!</p>
    <table>${Object.values(ITEMS).filter(I => I.from).map(I => `<tr><td>${I.icon}</td><td><b>${I.name}</b>: ${I.desc}<br><span class="muted">Get it from: ${I.from}</span></td></tr>`).join('')}</table>
    <h3>🧰 Chests and 🛠️ Crafting</h3><p>Treasure chests hide on most maps, so walk onto them! Collect ⛏️ Iron Ore and 💎 Magic Gems, then use <b>🛠️ Crafting</b> (when you're not fighting) to make potions and powerful gear like the Dragonfire Blade.</p>`],
  ['dragons', '🐲 Pet dragons', () => `
    <ul><li>Buy an <b>egg</b> from Dragon Keeper Ash in the village (or win one from a queen), then use it to <b>hatch</b> it.</li>
    <li>${Object.values(PETS).map(p => `<b>${p.name}</b>: ${p.desc}`).join('<br>')}</li>
    <li>Level them up with 🍖 Dragon Treats or training. You can keep up to 6 dragons and switch, rename and do tricks in "My Dragons".</li>
    <li><b>🐉 Ride</b> your dragon at level ${RIDE_LVL}: +2 walk, +2 armor, and it breathes fire every turn!</li>
    <li><b>✨ Evolution</b>: at level ${PET_MAX} your dragon becomes a glowing <b>Elder Dragon</b> that fights every turn with a big breath attack.</li></ul>`],
  ['village', '🏘️ Village & friends', () => `
    <ul><li><b>Shops</b>: Inn (free healing), General Store, Bag Maker, Blacksmith, Dragon Nest, Wheel of Fortune, Sell Stall and Chef Gus's Kitchen.</li>
    <li><b>📜 Side quests</b>: talk to villagers to get quests like finding the lost baby dragon Squeaky or delivering a pie.</li>
    <li><b>🏠 Your Base</b>: boss trophies go on your shelf (+3 max HP each), and furniture gives more HP/MP.</li>
    <li><b>🤝 Companions</b>: Chef Gus, Kestrel and Nova can join your team. The computer plays them.</li>
    <li>After most fights, press <b>🏘️ Visit the village first</b> to go shopping, then come right back.</li></ul>`],
  ['story', '🗺️ The journey', () => `
    <p>The story goes through ${MAPS.length} places, and each one has its own cutscene and music:</p>
    <ol>${MAPS.map(m => `<li>${m.icon} <b>${m.name}</b></li>`).join('')}</ol>
    <h3>🏫 School</h3><p>At Yorkson Creek Middle you go through classroom doors 🚪 and answer test questions. Talk to friendly students for hints. Bullies 😈 chase you!</p>
    <h3>🔀 Choices and endings</h3><p>After some big bosses you make a choice. Your 3 choices decide your ending: 🕊️ <b>Peace</b>, ⚔️ <b>Hero</b> or 🌑 <b>Shadow</b>. Can you find all 3?</p>
    <h3>Special places</h3><ul><li>🌋 Lava moves every 2 rounds, so don't stand in it!</li><li>🌊 Underwater you lose air every turn. Grab bubbles 🫧!</li><li>🏜️ Quicksand traps you, and SkyWings hide fire traps.</li></ul>`],
  ['online', '🌐 Online & more', () => `
    <h3>Playing with friends</h3>
    <ul><li>Click <b>🌐 Online Multiplayer</b> and pick a server (🐉 Dragon, 🔥 Fire or ❄️ Ice).</li>
    <li><b>Create Room</b> and tell friends the 4-letter code, or type a code to join. You can also 👀 spectate.</li>
    <li><b>🏟️ PvP Lobby</b>: click a player to challenge them to a duel or team up for 2v2. Win trophies and rank up: ${RANKS.map(r => r[1]).join(' → ')}.</li>
    <li>Use the chat and 😀 emotes to talk. Never share your real name, school or address!</li></ul>
    <h3>🎯 Daily quests</h3><p>3 new quests every day. Finish them in any game for gold and XP.</p>
    <h3>💾 Saving</h3><p>After you beat the first queen, your game saves by itself. Load it from the menu.</p>
    <h3>⌨️ Keys</h3><table><tr><td><b>M</b></td><td>music on/off</td></tr><tr><td><b>N</b></td><td>sound effects on/off</td></tr><tr><td><b>F</b></td><td>full screen</td></tr></table>`],
];
let howTab = 'start';
function openHow(tab) { if (tab) howTab = tab; show('howto'); renderHow(); }
function renderHow() {
  $('howTabs').innerHTML = HOW.map(([k, n]) => `<button data-t="${k}" class="${howTab === k ? 'on' : ''}">${n}</button>`).join('');
  $('howTabs').querySelectorAll('button').forEach(b => b.onclick = () => { howTab = b.dataset.t; renderHow(); });
  const T = HOW.find(h => h[0] === howTab) || HOW[0];
  $('howBody').innerHTML = `<h2 style="margin-top:0">${T[1]}</h2>` + T[2]() +
    `<p style="text-align:right;margin-top:14px">${HOW.indexOf(T) < HOW.length - 1 ? `<button class="gold" id="howNext">Next: ${HOW[HOW.indexOf(T) + 1][1]} ➡</button>` : '<button class="gold" id="howNext">▶️ Let\'s play!</button>'}</p>`;
  $('howNext').onclick = () => { const i = HOW.indexOf(T); if (i < HOW.length - 1) { howTab = HOW[i + 1][0]; renderHow(); window.scrollTo(0, 0); } else playNow(); };
  const w = $('howWatch'); if (w) w.onclick = () => startWatch();
}
$('howBack').onclick = () => howFrom === 'menu' ? showMenu() : showTitle();
$('howPlay').onclick = () => howFrom === 'menu' ? showMenu() : playNow();
$('btnFeedback').onclick = () => openFeedback();
$('btnRush').onclick = () => { if (!heroes.length) return popup('Make a hero first, then come back for the Boss Rush!'); mode = 'rush'; startLocal(); };
$('btnOnline').onclick = () => { mode = 'online'; showOnline(); };
$('btnArena').onclick = () => { mode = 'arena'; arenaCfg = { map: 0, dragons: [] }; setupArena(); show('arena'); };
$('btnAddHero').onclick = () => startPick(false);
$('btnNewHero').onclick = () => { heroes = []; startPick(true); };

// animated menu background: stars + flying dragons
const menuBgOn = {};
function startMenuBg(scr = 'menu') {
  if (menuBgOn[scr]) return; menuBgOn[scr] = true;
  const cv = $(scr === 'title' ? 'titleBg' : 'menuBg'), g = cv.getContext('2d'), tribes = ARENA_TRIBES;
  const flyers = Array.from({ length: 7 }, (_, i) => ({ x: Math.random() * 1600, y: 60 + Math.random() * 600, v: 0.4 + Math.random() * 0.8, s: 0.5 + Math.random() * 0.7, tribe: tribes[i % tribes.length] }));
  const stars = Array.from({ length: 120 }, () => ({ x: Math.random(), y: Math.random() * 0.7, r: Math.random() * 1.6 }));
  const loop = () => {
    if (!$(scr).classList.contains('show')) { menuBgOn[scr] = false; return; }
    const W = cv.width = innerWidth, H = cv.height = innerHeight, t = performance.now() / 1000;
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0d0820'); gr.addColorStop(0.6, '#3a1d2c'); gr.addColorStop(1, '#7a3b1c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (const s of stars) { g.fillStyle = `rgba(255,255,255,${0.4 + 0.4 * Math.sin(t * 2 + s.x * 50)})`; g.fillRect(s.x * W, s.y * H, s.r, s.r); }
    g.fillStyle = '#ffdd88'; g.beginPath(); g.arc(W * 0.82, H * 0.18, 40, 0, 7); g.fill();
    g.fillStyle = '#1a0f12'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 40) g.lineTo(x, H - 90 - Math.sin(x / 130) * 40 - Math.sin(x / 47) * 15); g.lineTo(W, H); g.fill();
    for (const f of flyers) {
      f.x += f.v; if (f.x > W + 100) { f.x = -100; f.y = 60 + Math.random() * (H * 0.6); }
      g.save(); g.translate(f.x, f.y + Math.sin(t + f.y) * 10); g.scale(-f.s, f.s);
      renderer.drawDragon.call(renderer, g, { id: 'm' + f.tribe, tribe: f.tribe, status: {}, alive: true, hp: 1, maxHp: 1, name: '', petMini: true }, 0, 0, t);
      g.restore();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function setupArena() {
  const opts = MAPS.map((m, i) => [m, i]).filter(([m]) => m.type === 'dragon');
  $('arenaMap').innerHTML = opts.map(([m, i]) => `<option value="${i}">${m.icon} ${m.name}</option>`).join('');
  $('arenaTribes').innerHTML = Object.entries(TRIBES).filter(([k]) => !TRIBES[k].special).map(([k, T]) => `<button class="tribe" data-t="${k}" title="${esc(T.desc)}"><span style="width:14px;height:14px;border-radius:50%;background:${T.body};display:inline-block;border:1px solid #000"></span>${T.name} <span class="muted">(${T.el})</span></button>`).join('');
  $('arenaTribes').querySelectorAll('button').forEach(b => b.onclick = () => { if (arenaCfg.dragons.length < 3) arenaCfg.dragons.push(b.dataset.t); arenaChosen(); });
  arenaChosen();
}
function arenaChosen() { $('arenaChosen').textContent = arenaCfg.dragons.map(t => TRIBES[t].name).join(', ') || 'none'; }
$('arenaClear').onclick = () => { arenaCfg.dragons = []; arenaChosen(); };
$('arenaBack').onclick = () => showMenu();
$('arenaNext').onclick = () => { if (!arenaCfg.dragons.length) return popup('Pick at least one dragon!'); arenaCfg.map = +$('arenaMap').value; startLocal(); };

// ---------------- STEP 1: CHOOSE CLASS ----------------
function startPick(useLast) {
  const last = useLast ? load('dnd_last_hero') : null;
  draft = { name: last?.name || '', cls: last?.cls && CLASSES[last.cls] ? last.cls : 'fighter', stats: null, look: cleanLook(last?.look) };
  draft.stats = { ...CLASSES[draft.cls].base };
  if (last?.stats && last.cls === draft.cls) { let spent = 0; for (const k in STAT_NAMES) spent += Math.max(0, (last.stats[k] || 0) - draft.stats[k]); if (spent <= START_POINTS) for (const k in STAT_NAMES) draft.stats[k] = Math.max(draft.stats[k], last.stats[k] || 0); }
  $('heroName').value = draft.name;
  $('pickBack').style.display = heroes.length ? 'inline-block' : 'none';
  renderPick(); show('pickClass');
}
function classInfoHtml(cls) {
  const C = CLASSES[cls], a = C.atk;
  const extra = PHB_CLASSES.includes(cls) ? ' <span class="muted">(Player\'s Handbook)</span>' : ' <span class="muted">(extra class)</span>';
  return `<h3>${C.icon} ${C.name}${extra}</h3><div>${C.desc}</div>
    <div class="muted">Base HP ${C.hp} · Armor +${C.ac} · Heal ${C.heal[0]}d${C.heal[1]}${C.healer ? ' (also cures 1 effect)' : ''}</div>
    <div>⚔️ <b>${a.name}</b>: ${a.dice[0]}d${a.dice[1]}${a.hits ? ' ×' + a.hits : ''}, range ${a.range}${a.lifesteal ? ', lifesteal' : ''}</div>
    <div>💥 <b>${C.ability.name}</b> (${C.ability.mp} MP): ${C.ability.desc}</div>
    <div>🔮 <b>${C.spell.name}</b> (${C.spell.mp} MP): ${C.spell.desc}</div>`;
}
const STAT_COLORS = { spd: '#5dade2', str: '#e74c3c', eng: '#9b59b6', lck: '#2ecc71', res: '#f39c12' };
let pickRole = 'all';
function unlocks() { return load('dnd_unlocks') || {}; }
function classLocked(k) { const L = CLASSES[k] && CLASSES[k].legend; return !!L && !unlocks()[L]; }
function pickClassNow(k) {
  if (classLocked(k)) { const C = CLASSES[k]; return popup(`🔒 ${C.icon} ${C.name} is a LEGENDARY class!\n\nTo unlock it: ${LEGEND_HOW[C.legend]}.\n\n${C.desc}`); }
  if (draft.cls !== k) { draft.cls = k; draft.stats = { ...CLASSES[k].base }; } renderPick();
}
// 👑 unlock Legendary classes when you finish the game
let unlockSeen = '';
function checkUnlocks() {
  if (!S || watch.on || S.phase !== 'victory' || S.arena || S.pvp) return;
  const key = S.seq + ':' + S.phase; if (key === unlockSeen) return; unlockSeen = key;
  const got = []; if (S.ending) { got.push('story', 'end_' + S.ending); if (S.ngp) got.push('ngplus'); } if (S.rush && S.rush.done) got.push('rush');
  const u = unlocks(), fresh = got.filter(k => !u[k]); if (!fresh.length) return;
  fresh.forEach(k => u[k] = Date.now()); store('dnd_unlocks', u);
  const cls = Object.entries(CLASSES).filter(([, C]) => fresh.includes(C.legend)).map(([, C]) => `${C.icon} ${C.name}`);
  if (cls.length) setTimeout(() => popup(`👑 LEGENDARY CLASS UNLOCKED!\n\n${cls.join('\n')}\n\nMake a new hero to play it — look for the 👑 Legendary group!`), 1500);
}
function renderPick() {
  const n = Object.keys(CLASSES).length;
  $('roleChips').innerHTML = `<button data-r="all" class="${pickRole === 'all' ? 'on' : ''}">🌟 All (${n})</button>` +
    Object.entries(CLASS_ROLES).map(([k, R]) => `<button data-r="${k}" class="${pickRole === k ? 'on' : ''}">${R.icon} ${R.name}</button>`).join('') +
    `<button data-r="new" class="${pickRole === 'new' ? 'on' : ''}">🆕 New</button>`;
  $('roleChips').querySelectorAll('button').forEach(b => b.onclick = () => { pickRole = b.dataset.r; renderPick(); });
  const list = Object.entries(CLASSES).filter(([k, C]) => pickRole === 'all' || (pickRole === 'new' ? C.isNew : roleOf(k) === pickRole));
  $('classGrid').innerHTML = list.map(([k, C]) => { const R = CLASS_ROLES[roleOf(k)];
    return `<button class="ccard ${k === draft.cls ? 'on' : ''} ${classLocked(k) ? 'locked' : ''}" data-c="${k}" style="--cc:${C.color}" title="${esc(C.desc)}">
      ${classLocked(k) ? '<span class="lockTag">🔒</span>' : C.legend ? '<span class="newTag" style="background:#d4ac0d">👑</span>' : C.isNew ? '<span class="newTag">NEW</span>' : ''}${PHB_CLASSES.includes(k) ? '<span class="phbTag" title="Player\'s Handbook class">📖</span>' : ''}
      <span class="cic">${C.icon}</span><b>${C.name}</b><span class="crole">${R.icon} ${R.name}</span>
      <span class="cbars">${Object.keys(STAT_NAMES).map(s => `<i title="${STAT_NAMES[s]} ${C.base[s]}" style="height:${Math.max(3, C.base[s] * 2.6)}px;background:${STAT_COLORS[s]}"></i>`).join('')}</span></button>`; }).join('');
  $('classGrid').querySelectorAll('.ccard').forEach(b => b.onclick = () => pickClassNow(b.dataset.c));
  const C = CLASSES[draft.cls], R = CLASS_ROLES[roleOf(draft.cls)], mv = (ic, A, extra) => `<div class="cdMove">${ic} <b>${A.name}</b>${A.mp ? ` <span class="muted">(${A.mp} MP)</span>` : ''} — ${extra || A.desc}</div>`;
  $('classInfo').innerHTML = `<div class="cdTop"><canvas id="pickCv" width="100" height="120"></canvas><div><h2>${C.icon} ${C.name}</h2>
      <div class="tags"><span>${R.icon} ${R.name}</span>${C.healer ? '<span>💚 Great healer</span>' : ''}${PHB_CLASSES.includes(draft.cls) ? '<span>📖 Handbook</span>' : '<span>✨ Extra</span>'}${C.isNew ? '<span style="background:#ff3b6b">🆕 New</span>' : ''}</div>
      <div style="margin-top:4px">${esc(C.desc)}</div></div></div>
    ${Object.keys(STAT_NAMES).map(s => `<div class="cdStat"><span>${STAT_NAMES[s]}</span><span class="sb"><i style="width:${Math.min(100, C.base[s] * 12.5)}%;background:${STAT_COLORS[s]}"></i></span><b>${C.base[s]}</b></div>`).join('')}
    <div class="muted" style="margin:4px 0">❤️ HP ${C.hp} · 🛡️ Armor +${C.ac} · 💚 Heal ${C.heal[0]}d${C.heal[1]}${C.healer ? ' (+cures)' : ''}</div>
    ${mv('⚔️', C.atk, `${C.atk.dice[0]}d${C.atk.dice[1]}${C.atk.hits ? ' ×' + C.atk.hits : ''}, range ${C.atk.range}${C.atk.lifesteal ? ', drinks HP' : ''}${C.atk.effect ? ', may cause ' + STATUS[C.atk.effect.type].icon : ''}`)}
    ${mv('💥', C.ability)}${mv('🔮', C.spell)}${roleOf(draft.cls) === 'music' ? `<div class="cdMove">🎶 <b>Encore</b> — every move plays a note. ${ENCORE_AT} notes = your team heals and is Inspired, and enemies near you get blasted! With 2 or more Musicians you only need ${ENCORE_AT - 1}.</div>` : ''}`;
  drawPickPreview();
}
function drawPickPreview() {
  const cv = $('pickCv'); if (!cv) return; const g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(1.6, 1.6);
  renderer.drawPlayer(g, { id: 'pickPrev', name: '', cls: draft.cls, look: draft.look, alive: true, status: {}, x: 0, y: 0 }, 31, 42, performance.now() / 1000, true);
}
setInterval(() => { if ($('pickClass').classList.contains('show')) drawPickPreview(); }, 60);

// ---------------- 🧭 PERSONALITY QUIZ (which class fits you?) ----------------
function openQuiz(i = 0, ans = []) {
  const box = $('popup');
  if (i < QUIZ.length) {
    const Q = QUIZ[i];
    box.innerHTML = `<div class="card wide"><h2>🧭 Which class are you?</h2><p class="muted">Question ${i + 1} of ${QUIZ.length}</p>
      <div class="qBar"><i style="width:${i / QUIZ.length * 100}%"></i></div><h3 style="color:#fff">${esc(Q.q)}</h3>
      ${Q.a.map((o, j) => `<button class="quizOpt" data-j="${j}"><b>${'ABCDE'[j]}</b>${esc(o[0])}</button>`).join('')}
      <p>${i ? '<button id="qBack">⬅ Back</button> ' : ''}<button id="popOk">Close</button></p></div>`;
    box.style.display = 'flex';
    box.querySelectorAll('.quizOpt').forEach(b => b.onclick = () => openQuiz(i + 1, ans.concat([+b.dataset.j])));
    $('popOk').onclick = () => { box.style.display = 'none'; };
    if (i) $('qBack').onclick = () => openQuiz(i - 1, ans.slice(0, -1));
    return;
  }
  const score = {}, L = {};
  ans.forEach((j, k) => { const o = QUIZ[k].a[j]; score[o[1]] = (score[o[1]] || 0) + 1; for (const c of o[2]) L[c] = (L[c] || 0) + 1; });
  const order = Object.keys(CLASS_ROLES).sort((a, b) => (score[b] || 0) - (score[a] || 0));
  const top = order[0], second = order.find(r => r !== top && score[r]) || order[1];
  const code = [['E', 'I'], ['S', 'N'], ['T', 'F'], ['J', 'P']].map(([x, y]) => (L[x] || 0) > (L[y] || 0) ? x : (L[y] || 0) > (L[x] || 0) ? y : [x, y][ans.reduce((a, b) => a + b, 0) % 2]).join('');
  const seed = ans.reduce((a, b) => a * 5 + b, 0), R = CLASS_ROLES[top], cl = R.classes;
  const picks = [0, 1, 2].map(n => cl[(seed + n) % cl.length]).filter((v, x, a) => a.indexOf(v) === x);
  const also = CLASS_ROLES[second].classes[seed % CLASS_ROLES[second].classes.length];
  const card = k => { const C = CLASSES[k]; return `<button class="ccard" style="--cc:${C.color};min-width:120px" data-pick="${k}"><span class="cic">${C.icon}</span><b>${C.name}</b><span class="crole">${esc(C.desc)}</span></button>`; };
  box.innerHTML = `<div class="card wide"><h2>🧭 Your result!</h2><div class="quizRes">${R.icon} ${code} — ${R.type}</div>
    <p>You are most like the <b>${R.name}</b>${score[second] ? `, with a bit of <b>${CLASS_ROLES[second].icon} ${CLASS_ROLES[second].name}</b>` : ''}! Classes that fit you:</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">${picks.map(card).join('')}</div>
    <p class="muted">Also try: ${CLASSES[also].icon} <b>${CLASSES[also].name}</b> · Click a class to pick it!</p>
    <p class="muted" style="font-size:12px">This is a fun personality quiz like MBTI, not a real test. Any class can be fun to play!</p>
    <p><button id="qAgain">🔁 Take it again</button> <button id="popOk">Close</button></p></div>`;
  box.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { box.style.display = 'none'; pickRole = 'all'; pickClassNow(b.dataset.pick); const el = document.querySelector(`.ccard[data-c="${b.dataset.pick}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
  $('qAgain').onclick = () => openQuiz(0, []);
  $('popOk').onclick = () => { box.style.display = 'none'; };
}
$('btnQuiz').onclick = () => openQuiz();
$('pickNext').onclick = () => { renderCreate(); show('create'); };
$('pickBack').onclick = () => showMenu();

// ---------------- STEP 2: NAME & STATS ----------------
function spentPoints() { const b = CLASSES[draft.cls].base; let s = 0; for (const k in STAT_NAMES) s += draft.stats[k] - b[k]; return s; }
function renderCreate() {
  const C = CLASSES[draft.cls];
  $('chosenClass').innerHTML = classInfoHtml(draft.cls);
  const left = START_POINTS - spentPoints();
  $('ptsLeft').textContent = left;
  $('statRows').innerHTML = Object.keys(STAT_NAMES).map(k => `<div class="statrow"><span>${STAT_NAMES[k]}</span><b>${draft.stats[k]}</b>
    <button data-k="${k}" data-d="-1" ${draft.stats[k] <= C.base[k] ? 'disabled' : ''}>−</button><button data-k="${k}" data-d="1" ${left <= 0 ? 'disabled' : ''}>+</button><span class="muted">${STAT_HELP[k]}</span></div>`).join('');
  $('statRows').querySelectorAll('button').forEach(b => b.onclick = () => { draft.stats[b.dataset.k] += +b.dataset.d; renderCreate(); });
  renderLook();
}
function renderLook() {
  const L = draft.look;
  const opt = (k, list) => `<div class="lookRow"><span>${{ gender: 'I am a', hair: 'Hair', hat: 'Hat', tex: '🎨 Texture' }[k]}</span>` +
    list.map(([v, n]) => `<button data-k="${k}" data-v="${v}" class="${L[k] === v ? 'on' : ''}">${n}</button>`).join('') + '</div>';
  const sw = (k, label) => `<div class="lookRow"><span>${label}</span>` +
    LOOK_OPTS[k].map(c => `<button data-k="${k}" data-v="${c}" class="sw ${L[k] === c ? 'on' : ''}" style="background:${c}"></button>`).join('') + '</div>';
  $('lookRows').innerHTML = opt('gender', LOOK_OPTS.gender) + sw('skin', 'Skin') + opt('hair', LOOK_OPTS.hair) + sw('hairColor', 'Hair color') +
    sw('outfit', 'Outfit') + opt('hat', LOOK_OPTS.hat) + opt('tex', LOOK_OPTS.tex.concat(L.texImg ? [['img', '📷 My picture']] : [])) + sw('texColor', 'Texture color') +
    `<div class="lookRow"><span>📷 Texture</span><button id="lookTexUp" title="Use a picture as a pattern on your clothes and pet dragon">📷 Upload a texture</button>${L.texImg ? ' <button id="lookTexDel">❌ Remove picture</button>' : ''}</div>` +
    `<div class="lookRow"><button id="lookRandom">🎲 Random look</button> <button class="gold" id="lookDraw">🖌️ ${L.drawn ? 'Edit my drawing' : 'Draw yourself!'}</button> <button id="lookUpload" title="Use a picture from your computer as your hero">📷 Upload a skin</button></div>` +
    (L.drawn ? '<div class="lookRow muted">🎨 You are using YOUR OWN DRAWING. (Hair, hat and colors are only used if you go back to the normal look.)</div>' : '');
  $('lookRows').querySelectorAll('button[data-k]').forEach(b => b.onclick = () => {
    if (b.dataset.k === 'gender' && L.gender !== b.dataset.v) { const d = defaultLook(b.dataset.v); L.hair = d.hair; }
    L[b.dataset.k] = b.dataset.v; renderLook();
  });
  $('lookDraw').onclick = () => openDraw();
  $('lookUpload').onclick = () => uploadSkin();
  $('lookTexUp').onclick = () => uploadTex();
  if ($('lookTexDel')) $('lookTexDel').onclick = () => { delete L.texImg; if (L.tex === 'img') L.tex = 'none'; renderLook(); };
  $('lookRandom').onclick = () => { const r = a => { const o = a[Math.floor(Math.random() * a.length)]; return Array.isArray(o) ? o[0] : o; };
    for (const k in LOOK_OPTS) L[k] = r(LOOK_OPTS[k]); if (Math.random() < 0.5) L.hat = 'none'; if (Math.random() < 0.5) L.tex = 'none'; renderLook(); };
  drawLookPreview();
}
// ---------------- 🖌️ DRAW YOURSELF (24x32 pixel art) ----------------
const DRAW_COLORS = ['#000000', '#ffffff', '#7f8c8d', '#5a3825', '#a0522d', '#f1c27d', '#e0ac69', '#8d5524',
  '#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#16a085', '#3498db', '#1b3a8a', '#9b59b6', '#e84393', '#ff9ff3', '#ffd700', '#c0c0c0', '#2c3e50', '#6ab04c', '#7df9ff', '#ff6b6b'];
const drawSt = { pix: null, color: '#000000', tool: 'pen', mirror: false, undo: [], down: false };
function openDraw() {
  $('drawBox').style.display = 'block'; drawSt.undo = [];
  drawSt.pix = Array(DRAW_W * DRAW_H).fill(null);
  if (draft.look.drawn) pixFromImage(draft.look.drawn); else drawRender();
  renderPal(); $('drawBox').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function pixFromImage(src) {
  const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = DRAW_W; c.height = DRAW_H; const g = c.getContext('2d'); g.drawImage(im, 0, 0, DRAW_W, DRAW_H); pixFromCanvas(g); drawRender(); }; im.src = src;
}
function pixFromCanvas(g) {
  const d = g.getImageData(0, 0, DRAW_W, DRAW_H).data, hx = v => v.toString(16).padStart(2, '0');
  for (let i = 0; i < DRAW_W * DRAW_H; i++) drawSt.pix[i] = d[i * 4 + 3] > 110 ? '#' + hx(d[i * 4]) + hx(d[i * 4 + 1]) + hx(d[i * 4 + 2]) : null;
}
function renderPal() {
  $('drawPal').innerHTML = DRAW_COLORS.map(c => `<button data-c="${c}" style="background:${c}" class="${drawSt.color === c && drawSt.tool !== 'erase' ? 'on' : ''}" title="${c}"></button>`).join('');
  $('drawPal').querySelectorAll('button').forEach(b => b.onclick = () => { drawSt.color = b.dataset.c; if (drawSt.tool === 'erase') drawSt.tool = 'pen'; renderPal(); });
  ['dPen', 'dFill', 'dErase'].forEach(id => $(id).classList.toggle('on', drawSt.tool === { dPen: 'pen', dFill: 'fill', dErase: 'erase' }[id]));
  $('dMirror').textContent = '🪞 Mirror: ' + (drawSt.mirror ? 'ON' : 'off'); $('dMirror').classList.toggle('on', drawSt.mirror);
}
function drawRender() {
  const cv = $('drawCv'), g = cv.getContext('2d'), S2 = 10;
  g.clearRect(0, 0, cv.width, cv.height);
  for (let y = 0; y < DRAW_H; y++) for (let x = 0; x < DRAW_W; x++) {
    const c = drawSt.pix[y * DRAW_W + x];
    g.fillStyle = c || ((x + y) % 2 ? '#f3f3f3' : '#e6e6e6'); g.fillRect(x * S2, y * S2, S2, S2);
  }
  g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 1;
  for (let x = 0; x <= DRAW_W; x++) { g.beginPath(); g.moveTo(x * S2 + .5, 0); g.lineTo(x * S2 + .5, cv.height); g.stroke(); }
  for (let y = 0; y <= DRAW_H; y++) { g.beginPath(); g.moveTo(0, y * S2 + .5); g.lineTo(cv.width, y * S2 + .5); g.stroke(); }
  if (drawSt.mirror) { g.strokeStyle = 'rgba(255,0,150,0.5)'; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(cv.width / 2, 0); g.lineTo(cv.width / 2, cv.height); g.stroke(); g.setLineDash([]); }
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.font = '10px sans-serif'; g.fillText('feet go at the bottom ⬇', 4, cv.height - 4);
}
function drawCell(ev) {
  const cv = $('drawCv'), r = cv.getBoundingClientRect(), pt = ev.touches ? ev.touches[0] : ev;
  const x = Math.floor((pt.clientX - r.left) / r.width * DRAW_W), y = Math.floor((pt.clientY - r.top) / r.height * DRAW_H);
  return x >= 0 && y >= 0 && x < DRAW_W && y < DRAW_H ? { x, y } : null;
}
function paintAt(x, y) {
  const v = drawSt.tool === 'erase' ? null : drawSt.color;
  const set = (px) => { drawSt.pix[y * DRAW_W + px] = v; };
  set(x); if (drawSt.mirror) set(DRAW_W - 1 - x);
}
function fillAt(x, y) {
  const P = drawSt.pix, from = P[y * DRAW_W + x], to = drawSt.tool === 'erase' ? null : drawSt.color; if (from === to) return;
  const st = [[x, y]];
  while (st.length) { const [cx, cy] = st.pop(); if (cx < 0 || cy < 0 || cx >= DRAW_W || cy >= DRAW_H || P[cy * DRAW_W + cx] !== from) continue; P[cy * DRAW_W + cx] = to; st.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]); }
}
function drawStart(ev) {
  const c = drawCell(ev); if (!c) return; ev.preventDefault();
  drawSt.undo.push(drawSt.pix.slice()); if (drawSt.undo.length > 40) drawSt.undo.shift();
  if (drawSt.tool === 'fill') { fillAt(c.x, c.y); if (drawSt.mirror) fillAt(DRAW_W - 1 - c.x, c.y); drawRender(); return; }
  drawSt.down = true; paintAt(c.x, c.y); drawRender();
}
function drawMove(ev) { if (!drawSt.down) return; const c = drawCell(ev); if (!c) return; ev.preventDefault(); paintAt(c.x, c.y); drawRender(); }
$('drawCv').addEventListener('mousedown', drawStart); $('drawCv').addEventListener('touchstart', drawStart, { passive: false });
$('drawCv').addEventListener('mousemove', drawMove); $('drawCv').addEventListener('touchmove', drawMove, { passive: false });
window.addEventListener('mouseup', () => drawSt.down = false); window.addEventListener('touchend', () => drawSt.down = false);
$('dPen').onclick = () => { drawSt.tool = 'pen'; renderPal(); };
$('dFill').onclick = () => { drawSt.tool = 'fill'; renderPal(); };
$('dErase').onclick = () => { drawSt.tool = 'erase'; renderPal(); };
$('dMirror').onclick = () => { drawSt.mirror = !drawSt.mirror; renderPal(); drawRender(); };
$('dUndo').onclick = () => { const u = drawSt.undo.pop(); if (u) { drawSt.pix = u; drawRender(); } };
$('dClear').onclick = () => { drawSt.undo.push(drawSt.pix.slice()); drawSt.pix = Array(DRAW_W * DRAW_H).fill(null); drawRender(); };
$('dTrace').onclick = () => { // copy the normal look into the pixel grid as a starting point
  const c = document.createElement('canvas'); c.width = DRAW_W; c.height = DRAW_H; const g = c.getContext('2d');
  g.translate(DRAW_W / 2, 18); g.scale(0.5, 0.5);
  const L = { ...draft.look }; delete L.drawn; renderer.drawHeroBody(g, L, false, 0, null);
  drawSt.undo.push(drawSt.pix.slice()); pixFromCanvas(g); drawRender();
};
$('dUse').onclick = () => {
  if (!drawSt.pix.some(Boolean)) return popup('Draw something first! 🖌️');
  const c = document.createElement('canvas'); c.width = DRAW_W; c.height = DRAW_H; const g = c.getContext('2d');
  drawSt.pix.forEach((col, i) => { if (col) { g.fillStyle = col; g.fillRect(i % DRAW_W, Math.floor(i / DRAW_W), 1, 1); } });
  draft.look.drawn = c.toDataURL('image/png'); $('drawBox').style.display = 'none'; renderLook();
  hint('🎨 Your drawing is now your hero!');
};
$('dStop').onclick = () => { delete draft.look.drawn; $('drawBox').style.display = 'none'; renderLook(); };
function drawLookPreview() {
  const cv = $('lookCv'); if (!cv) return; const g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  g.scale(2, 2);
  renderer.drawPlayer(g, { id: 'preview', name: '', cls: draft.cls, look: draft.look, alive: true, status: {}, x: 0, y: 0 }, 35, 48, performance.now() / 1000, true);
}
setInterval(() => { if ($('create').classList.contains('active') || $('create').offsetParent) drawLookPreview(); }, 50);
$('heroName').oninput = e => draft.name = e.target.value;
$('createBack').onclick = () => { renderPick(); show('pickClass'); };
function takeDraft() {
  const name = $('heroName').value.trim();
  if (!name) return null;
  const h = { name, cls: draft.cls, stats: { ...draft.stats }, look: cleanLook(draft.look) };
  store('dnd_last_hero', h);
  return h;
}
$('createDone').onclick = () => {
  const h = takeDraft();
  if (!h) return popup('Give your hero a name!');
  heroes.push(h);
  showMenu();
};

function pvpCfg() { return { pvp: true, map: MAPS.findIndex(m => m.key === 'arena'), dragons: [] }; }
function startLocal() {
  closeNet(); myOwner = 'local'; isHost = true;
  engine = new Engine(onEngineChange); engine.hostOwner = 'local';
  renderer.lastSeq = -1;
  engine.init(mode, mode === 'arena' ? arenaCfg : mode === 'pvp' ? pvpCfg() : null); engine.s.diff = curDiff();
  if (mode === 'pvp') engine.s.pvp = true;
  if (mode === 'rush') engine.s.rush = {};
  if (mode === 'single' && wantStory2) engine.s.story2 = true;
  heroes.forEach(h => engine.addPlayer('local', h));
  show('game'); engine.start();
}

// ---------------- ONLINE ----------------
function showOnline() {
  show('online'); $('connectBox').style.display = 'block'; $('lobbyBox').style.display = 'none'; $('arenaBox').style.display = 'none'; inArena = false;
  $('serverAddr').value = location.protocol.startsWith('http') ? location.host : (load('dnd_server') || '');
  $('netStatus').textContent = location.protocol.startsWith('http') ? '' : 'You opened the game as a file. Type the server address shown by start-server.bat.';
  renderSrv(); if (location.protocol.startsWith('http') && !(ws && ws.readyState === 1)) connect(() => {}); // see how many people are on each server
}
// ---------------- 3 SERVERS ----------------
const SRV_NAMES = ['🐉 Server 1: Dragon', '🔥 Server 2: Fire', '❄️ Server 3: Ice'];
let srvCounts = [0, 0, 0];
function curSrv() { const n = +load('dnd_srv'); return n >= 1 && n <= 3 ? n : 1; }
function renderSrv() {
  document.querySelectorAll('.srvPick').forEach(box => {
    box.innerHTML = '<span class="muted">🌍 Server:</span> ' + SRV_NAMES.map((n, i) => `<button data-srv="${i + 1}" class="${curSrv() === i + 1 ? 'on' : ''}">${n} <span class="muted">(${srvCounts[i] || 0} online)</span></button>`).join(' ');
    box.querySelectorAll('[data-srv]').forEach(b => b.onclick = () => pickSrv(+b.dataset.srv));
  });
  if ($('arenaSrv')) $('arenaSrv').textContent = '· ' + SRV_NAMES[curSrv() - 1];
}
function pickSrv(n) {
  if (n === curSrv()) return; store('dnd_srv', n); renderSrv();
  if (ws && ws.readyState === 1) { wsSend({ t: 'hello', srv: n }); if (inArena) { lchatLines = []; renderLchat(); wsSend({ t: 'arenaJoin', char: arenaChar() }); } }
  $('netStatus').textContent = `Switched to ${SRV_NAMES[n - 1]}.`;
}
function closeNet() { if (ws) { ws.onclose = null; try { ws.close(); } catch (e) {} ws = null; } }
function connect(then) {
  const addr = $('serverAddr').value.trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (!addr) return popup('Enter the server address, e.g. 192.168.1.5:8080');
  store('dnd_server', addr);
  closeNet();
  $('netStatus').textContent = 'Connecting…';
  try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + addr); } catch (e) { $('netStatus').textContent = 'Bad address.'; return; }
  ws.onopen = () => { $('netStatus').textContent = `Connected to ${SRV_NAMES[curSrv() - 1]}!`; wsSend({ t: 'hello', srv: curSrv() }); then(); };
  ws.onerror = () => { $('netStatus').textContent = '❌ Could not connect. Is the server running? No Wi-Fi? Play Story Mode instead!'; };
  ws.onclose = () => {
    ws = null;
    if (S && S.phase !== 'lobby') { popup('Disconnected from the server. Returning to menu.'); goMenu(); return; }
    S = null; engine = null; inArena = false; $('challengeBox').innerHTML = '';
    $('connectBox').style.display = 'block'; $('lobbyBox').style.display = 'none'; $('arenaBox').style.display = 'none';
    if (!/Could not/.test($('netStatus').textContent)) $('netStatus').textContent = '📴 Disconnected.';
  };
  ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } onNet(m); };
}
function wsSend(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
let spectating = false, specN = 0;
$('btnCreateRoom').onclick = () => { spectating = false; connect(() => wsSend({ t: 'create' })); };
$('btnJoinRoom').onclick = () => { const c = $('roomCode').value.trim().toUpperCase(); if (c.length !== 4) return popup('Room codes have 4 letters'); spectating = false; connect(() => wsSend({ t: 'join', room: c, char: heroes[0] })); };
$('btnSpectate').onclick = () => { const c = $('roomCode').value.trim().toUpperCase(); if (c.length !== 4) return popup('Type the 4-letter room code you want to watch'); spectating = true; connect(() => wsSend({ t: 'join', room: c, spectate: true })); };
$('onlineBack').onclick = () => goMenu();

// ---------------- ONLINE PVP LOBBY: click a player to challenge them ----------------
let inArena = false, arenaPlayers = [], duel = null, myAsk = null;
function arenaChar() { return heroes[+$('arenaHero').value || 0] || heroes[0]; }
function enterArenaLobby() {
  mode = 'online'; duel = null; myAsk = null; S = null; engine = null; isHost = false;
  const join = () => { inArena = true; wsSend({ t: 'arenaJoin', char: arenaChar() }); };
  if (ws && ws.readyState === 1) join(); else connect(join);
}
$('btnArenaLobby').onclick = () => {
  $('arenaHero').innerHTML = heroes.map((h, i) => `<option value="${i}">${esc(h.name)} the ${CLASSES[h.cls].name} (Lv ${h.lvl || 1})</option>`).join('');
  enterArenaLobby();
};
$('arenaHero').onchange = () => { if (inArena) wsSend({ t: 'arenaJoin', char: arenaChar() }); };
$('btnPvpOnline').onclick = () => { mode = 'online'; showOnline(); if (location.protocol.startsWith('http')) $('btnArenaLobby').onclick(); };
function showArena() {
  show('online'); $('connectBox').style.display = 'none'; $('lobbyBox').style.display = 'none'; $('arenaBox').style.display = 'block';
  renderArena();
}
function renderArena() {
  const others = arenaPlayers.filter(p => p.cid !== myOwner);
  $('arenaList').innerHTML = arenaPlayers.map(p => {
    const me = p.cid === myOwner, C = CLASSES[p.cls] || { icon: '❔', name: '?' }, mine = arenaPlayers.find(x => x.cid === myOwner);
    const isMate = mine && mine.mate === p.cid, mate = p.mate && arenaPlayers.find(x => x.cid === p.mate);
    return `<div class="arenaP${me ? ' me' : ''}${p.busy ? ' busy' : ''}${isMate ? ' mate' : ''}" data-cid="${p.cid}">
      <canvas width="70" height="80" data-cls="${esc(p.cls)}" data-look="${esc(JSON.stringify(p.look || {}))}"></canvas>
      <b>${esc(p.name)}</b>${me ? ' (you)' : ''}<br><small>${C.icon} ${C.name} · Lv ${p.lvl}</small><br>
      <small title="${p.trophies} trophies">${rankOf(p.trophies)} · 🏆 ${p.trophies}</small><br>
      ${mate ? `<small style="color:#9fd0ff">🤝 team with ${esc(mate.name)}</small><br>` : ''}
      <small>${me ? (p.mate ? '🛡️ ready (team)' : '🛡️ ready') : p.busy ? '⚔️ in a duel' : myAsk === p.cid ? '⏳ waiting…' : '👆 click to challenge'}</small>
      ${me && p.mate ? '<div class="mini2"><button data-leave="1">💔 Leave team</button></div>' : ''}
      ${!me && !p.busy && !isMate ? `<div class="mini2"><button data-duel="${p.cid}">⚔️ ${mine && mine.mate && p.mate ? '2v2' : 'Duel'}</button><button data-team="${p.cid}">🤝 Team up</button></div>` : ''}</div>`;
  }).join('');
  $('arenaList').querySelectorAll('canvas').forEach(cv => { try { drawLookOn(cv, JSON.parse(cv.dataset.look)); } catch (e) {} });
  const ask = (cid, kind) => {
    const p = arenaPlayers.find(x => x.cid === cid);
    if (!p || p.cid === myOwner) return;
    if (p.busy) return arenaMsg(`⚔️ ${p.name} is already in a duel. Try again soon!`);
    if (myAsk === p.cid) { wsSend({ t: 'cancelAsk' }); myAsk = null; arenaMsg('Request cancelled.'); renderArena(); return; }
    wsSend({ t: 'challenge', to: p.cid, kind });
  };
  $('arenaList').querySelectorAll('.arenaP').forEach(d => d.onclick = () => ask(d.dataset.cid, 'duel'));
  $('arenaList').querySelectorAll('[data-duel]').forEach(b => b.onclick = e => { e.stopPropagation(); ask(b.dataset.duel, 'duel'); });
  $('arenaList').querySelectorAll('[data-team]').forEach(b => b.onclick = e => { e.stopPropagation(); ask(b.dataset.team, 'team'); });
  $('arenaList').querySelectorAll('[data-leave]').forEach(b => b.onclick = e => { e.stopPropagation(); wsSend({ t: 'leaveTeam' }); });
  if (!others.length) $('arenaStatus').textContent = '😴 Nobody else is here yet. Tell a friend to open the game and press 🏟️ Online PvP Lobby!';
  else if (!myAsk && !/said no|did not|gone|left|cancel|already/.test($('arenaStatus').textContent)) $('arenaStatus').textContent = `${others.length} other player${others.length > 1 ? 's' : ''} online.`;
}
function arenaMsg(t) { $('arenaStatus').textContent = t; }
const RANKS = [[0, '🥉 Bronze'], [100, '🥈 Silver'], [250, '🥇 Gold'], [500, '💎 Diamond'], [1000, '🐉 Dragon Lord']];
function rankOf(tr) { let r = RANKS[0][1]; for (const [n, name] of RANKS) if ((tr || 0) >= n) r = name; return r; }
let lchatLines = [], arenaTop = [];
function renderLchat() { const box = $('lchatLog'); box.innerHTML = lchatLines.map(l => l.sys ? `<div class="sys">${esc(l.text)}</div>` : `<div>${chatNameHtml(l.name, l.st)}${chatTextHtml(l.text, l.st)}</div>`).join(''); box.scrollTop = box.scrollHeight; }
function renderBoard() { $('arenaBoard').innerHTML = arenaTop.length ? arenaTop.map((b, i) => `<div><span>${['🥇', '🥈', '🥉'][i] || (i + 1) + '.'} ${esc(b.name)}</span><span>${rankOf(b.trophies).split(' ')[0]} ${b.trophies} 🏆 <span class="muted">${b.wins}W/${b.losses}L</span></span></div>`).join('') : '<span class="muted">No duels yet — be the first champion!</span>'; }
$('lchatSend').onclick = () => { const t = $('lchatIn').value.trim(); if (!t) return; wsSend({ t: 'lchat', text: t, st: chatStyle }); $('lchatIn').value = ''; };
$('lchatIn').onkeydown = e => { if (e.key === 'Enter') $('lchatSend').onclick(); };
function drawLookOn(cv, look) {
  const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
  g.setTransform(1.4, 0, 0, 1.4, 0, 0);
  renderer.drawPlayer(g, { id: 'preview', name: '', cls: cv.dataset.cls, look: cleanLook(look), alive: true, status: {}, x: 0, y: 0 }, 25, 33, performance.now() / 1000, true);
}
function showChallenge(m) {
  const C = CLASSES[m.hero.cls] || { icon: '❔', name: '?' };
  const d = document.createElement('div'); d.className = 'card'; d.dataset.from = m.from;
  d.innerHTML = m.kind === 'team' ? `<h3>🤝 TEAM UP?</h3><p><b>${esc(m.hero.name)}</b> the ${C.icon} ${C.name} (Lv ${m.hero.lvl}) wants to be on YOUR team for 2v2 battles!</p>`
    : m.v2 ? `<h3>⚔️ 2v2 CHALLENGE!</h3><p><b>${esc(m.hero.name)} &amp; ${esc(m.mate || '?')}</b> want to fight you and your teammate!</p>`
    : `<h3>⚔️ CHALLENGE!</h3><p><b>${esc(m.hero.name)}</b> the ${C.icon} ${C.name} (Lv ${m.hero.lvl}) wants to fight you!</p>`;
  d.innerHTML += `
    <button class="gold" data-ok="1">✅ Accept</button> <button data-ok="0">❌ No thanks</button>`;
  d.querySelectorAll('button').forEach(b => b.onclick = () => { wsSend({ t: 'answer', from: m.from, ok: b.dataset.ok === '1' }); d.remove(); });
  $('challengeBox').appendChild(d); music.sfx('gong');
}
function onArenaNet(m) {
  switch (m.t) {
    case 'arenaHi': myOwner = m.cid; showArena(); renderSrv(); renderLchat(); renderBoard(); return true;
    case 'servers': srvCounts = m.counts; renderSrv(); return true;
    case 'srv': return true;
    case 'lchat': lchatLines.push(m); if (lchatLines.length > 60) lchatLines.shift(); if (inArena) renderLchat(); if (!m.sys && inArena && !S) music.sfx('say'); return true;
    case 'trophies': if (duel) { duel.result = m; renderModal(); } return true;
    case 'arenaList': arenaPlayers = m.list; arenaTop = m.board || arenaTop; if (inArena && !S) renderBoard(); if (myAsk && !m.list.some(p => p.cid === myAsk && !p.busy)) myAsk = null; if (inArena && !S) renderArena(); return true;
    case 'challenged': if (inArena && !S) showChallenge(m); else wsSend({ t: 'answer', from: m.from, ok: false }); return true;
    case 'askGone': { const d = $('challengeBox').querySelector(`[data-from="${m.from}"]`); if (d) d.remove(); return true; }
    case 'askSent': myAsk = m.to; arenaMsg(m.kind === 'team' ? `⏳ Asked ${m.name} to team up… (click them again to cancel)` : `⏳ ${m.v2 ? '2v2 challenge' : 'Challenge'} sent to ${m.name}! Waiting for them to accept… (click them again to cancel)`); renderArena(); return true;
    case 'declined': myAsk = null; arenaMsg('❌ ' + (m.why || 'They said no.')); renderArena(); music.sfx('wrong'); return true;
  }
  return false;
}
function startDuel(m) { // the challenger hosts the duel
  duel = { foe: m.foe, size: m.size || 2 }; $('challengeBox').innerHTML = ''; myAsk = null;
  if (!isHost) return;
  engine.s.pvp = true; engine.s.arena = pvpCfg();
  if (m.team && engine.s.players[0]) engine.s.players[0].team = m.team;
}
function backToArena() {
  if (engine) clearTimeout(engine.timer); engine = null; S = null; renderer.s = null; isHost = false;
  $('modal').style.display = 'none'; $('modal').dataset.h = ''; $('dice').style.display = 'none';
  arenaMsg(''); duel = null; enterArenaLobby();
}
$('btnStartOnline').onclick = () => {
  if (isHost && engine && $('pvpCheck').checked) {
    if (engine.s.players.filter(p => !p.away).length < 2) return popup('PvP needs at least 2 players in the room!');
    engine.s.pvp = true; engine.s.arena = pvpCfg();
  }
  sendAction({ type: 'start' });
};
$('btnPvp').onclick = () => {
  if (heroes.length < 2) return popup('🤺 PvP on one device needs at least 2 heroes.\n\nClick ➕ Add hero to make another one, then press PvP Battle again.\n\nOr play PvP online: Online Co-op → Create Room → tick "PvP mode".');
  mode = 'pvp'; startLocal();
};

function onNet(m) {
  if (onArenaNet(m)) return;
  switch (m.t) {
    case 'welcome':
      myOwner = m.cid; isHost = m.host; roomCode = m.room; renderer.lastSeq = -1; spectating = !!m.spectator;
      if (isHost) { engine = new Engine(onEngineChange); engine.hostOwner = myOwner; engine.init('online'); engine.s.diff = curDiff(); engine.addPlayer(myOwner, m.duel ? arenaChar() : heroes[0]); }
      if (m.duel) { startDuel(m); break; }
      $('connectBox').style.display = 'none'; $('lobbyBox').style.display = 'block'; $('lobbyCode').textContent = roomCode;
      renderLobby();
      break;
    case 'peerJoin': if (engine) {
      engine.addPlayer(m.cid, m.char);
      const np = engine.s.players[engine.s.players.length - 1]; if (m.team && np && np.owner === m.cid) np.team = m.team;
      if (duel && isHost && engine.s.players.length >= duel.size) { engine.log(`🤺 DUEL: ${duel.size > 2 ? '2v2 team battle' : engine.s.players.map(p => p.name).join(' vs ')}!`); sendAction({ type: 'start' }); }
    } break;
    case 'specs': specN = m.n; if (S && S.phase === 'lobby') renderLobby(); else if (S) renderSide(); break;
    case 'peerLeave': if (engine) engine.markAway(m.cid); break;
    case 'act': if (engine) engine.apply(m.from, m.action); break;
    case 'state': S = m.state; onState(); break;
    case 'promote':
      isHost = true; engine = new Engine(onEngineChange); engine.hostOwner = myOwner;
      engine.load(m.state || S); engine.log('👑 The host left — you are the new host.'); engine.resume(); engine.changed();
      break;
    case 'error': $('netStatus').textContent = '❌ ' + m.msg; closeNet(); break;
    case 'chat': chatLine(`💬 ${chatNameHtml(m.name, m.st)}${chatTextHtml(m.text, m.st)}`); break;
  }
}
function onEngineChange(s) { S = s; if (mode === 'online') wsSend({ t: 'state', state: s }); onState(); }
function sendAction(a) {
  if (engine && isHost) { const err = engine.apply(myOwner, a); if (err) { hint('⚠️ ' + err); $('dice').style.display = 'none'; } return err; }
  wsSend({ t: 'act', action: a });
}
function renderLobby() {
  if (!S) { $('lobbyList').innerHTML = '<span class="muted">…</span>'; }
  else $('lobbyList').innerHTML = S.players.map(p => `<div class="mini">${CLASSES[p.cls].icon} <b>${esc(p.name)}</b> the ${CLASSES[p.cls].name}${p.owner === myOwner ? ' (you)' : ''}</div>`).join('');
  if (specN) $('lobbyList').innerHTML += `<div class="mini muted">👀 ${specN} spectator${specN > 1 ? 's' : ''} watching</div>`;
  $('btnStartOnline').style.display = isHost ? 'inline-block' : 'none';
  $('pvpRow').style.display = isHost ? 'block' : (S && S.pvp ? 'block' : 'none'); $('pvpCheck').disabled = !isHost;
  $('lobbyWait').style.display = isHost ? 'none' : 'block';
  $('lobbyWait').textContent = spectating ? '👀 You are a spectator. Waiting for the host to start — then sit back and watch!' : 'Waiting for the host to start…';
}
let chatLines = [];
function chatLine(h) { chatLines.push(h); if (chatLines.length > 20) chatLines.shift(); renderLog(); }
$('chatSend').onclick = () => { const t = $('chatIn').value.trim(); if (!t) return; wsSend({ t: 'chat', name: spectating ? '👀 Spectator' : (myHero()?.name || '?'), text: t, st: chatStyle }); $('chatIn').value = ''; };
$('chatIn').onkeydown = e => { if (e.key === 'Enter') $('chatSend').onclick(); };

function goMenu() {
  duel = null; inArena = false; myAsk = null; $('challengeBox').innerHTML = '';
  saveNow(true); stopWatch(); spectating = false; specN = 0; specView.was = false; renderer.cam = null;
  closeNet(); if (engine) clearTimeout(engine.timer); engine = null; S = null; ui = { mode: null, slot: null, sel: null, talkTo: null, talkOpen: null };
  renderer.s = null; $('dice').style.display = 'none'; closeTalk(); showMenu();
}
$('btnQuit').onclick = () => { popup('Leave this game and go back to the main menu?', true).then(ok => { if (ok) goMenu(); }); };

// ---------------- GAME STATE → UI ----------------
function curPlayer() { return S && S.phase === 'battle' && S.side === 'players' ? S.players.find(p => p.id === S.order[S.cur]) : null; }
function myTurn() { const p = curPlayer(); return p && p.owner === myOwner ? p : null; }
function myHero() {
  if (!S) return null;
  const t = myTurn(); if (t) return t;
  const mineList = S.players.filter(p => p.owner === myOwner);
  return mineList.find(p => p.id === ui.sel) || mineList[0];
}
function exploring() { return S && S.phase === 'explore'; }
function canFreeUse() { return S && ['explore', 'clear', 'levelup'].includes(S.phase); }

function onState() {
  if (!S) return;
  if (duel && isHost && S.pvp && S.phase === 'victory' && S.duelNo && duel.reported !== S.duelNo) { duel.reported = S.duelNo; duel.result = null; wsSend({ t: 'duelEnd', no: S.duelNo, winners: S.winners || [] }); }
  trackDaily(S); checkUnlocks();
  helper.s = S;
  renderTrade(); renderTradeBtns();
  if (S.phase === 'lobby') { if (renderer.lastSeq < 0) renderer.lastSeq = 0; if (mode === 'online') renderLobby(); return; }
  if (!$('game').classList.contains('show')) show('game');
  fitBoard();
  renderer.setState(S);
  if (!myTurn()) ui.mode = null;
  refreshHighlights();
  renderSide(); renderModal(); phoneDock(); emberTick();
  if (ui.talkOpen) { if (!exploring()) closeTalk(); else renderTalk(); }
  if (ui.talkTo && exploring()) { const me = myHero(), n = S.npcs.find(x => x.id === ui.talkTo); if (me && n && cheb(me, n) <= 1) { ui.talkTo = null; openTalk(n.id); } }
  const me = myHero();
  const blur = S.phase !== 'battle' ? 0 : (me && me.status.blur ? 3 : 0) + (isDesert(S) ? 1.2 : 0);
  updateSpec(); checkSave(); if (!cut.on) music.play(themeFor(S));
  const ghost = specActive() && !spectating;
  $('cv').style.filter = (blur ? `blur(${blur}px) ` : '') + (ghost ? 'grayscale(0.55) brightness(0.9)' : '') || 'none';
  $('chatBox').style.display = mode === 'online' ? 'flex' : 'none';
  if (!exploring() && $('hint').textContent.startsWith('🚶 Click anywhere')) hint('');
  if (spectating && !$('hint').textContent) hint('👀 Spectator mode — you are watching this game. Click anything to see info, and cheer in the chat!');
  if (exploring() && !spectating && !$('hint').textContent) hint('🚶 Click anywhere to walk · click people 💬 to talk & shop · walk to 🏜️ to leave');
}

function bar(v, max, color, label) { const f = max ? Math.max(0, Math.min(1, v / max)) : 0; return `<div class="bar"><div style="width:${f * 100}%;background:${color}"></div><span>${label}</span></div>`; }
function statusList(e) { return Object.entries(e.status).map(([k, n]) => `<span title="${STATUS[k].name}">${STATUS[k].icon}${n}</span>`).join(' ') || '<span class="muted">none</span>'; }
function enemyLabel(e) { return e.kind === 'dragon' ? `🐉 ${e.name}${e.lvl ? ` <span class="muted">Lv ${e.lvl}</span>` : ''}` : e.kind === 'bully' ? `😈 ${e.name} <span class="muted">${e.title}</span>` : `🧑‍🎓 ${e.name} <span class="muted">${e.title}</span>`; }

function goalText(s) {
  if (s.arena) return '🎯 Defeat every dragon!';
  const M = MAPS[s.map], st = M.stages[s.stage];
  if (s.phase === 'explore') return '🎯 Talk to people · walk to 🏜️ to leave';
  if (s.phase !== 'battle') return '';
  if (st.mecha) return '🎯 Defeat MECHA-BRUTUS!';
  if (st.warden) return '🎯 Defeat WARDEN MAGMAW (and stay out of the lava)!';
  if (st.seaBoss) return '🎯 Defeat THE LEVIATHAN — grab bubbles 🫧 for air!';
  if (M.type === 'school') {
    const passed = s.doors.filter(d => d.passed).length;
    return s.exitOpen ? `🎯 Walk to the ${st.bed ? 'bed 🛏️' : 'stairs 🪜'}!` : `🎯 Pass the tests 🚪 (${passed}/${s.doors.length})`;
  }
  if (st.allQueens) return '🎯 Defeat ALL the queens!';
  if (st.allGenerals) return '🎯 Defeat ALL 5 Crystal Generals!';
  if (st.prisoner) return `🎯 Defeat the prisoner ${TRIBES[st.prisoner].name} (fight ${s.stage + 1} of 4)`;
  if (st.final) return '🎯 Defeat PEARL, the arena champion!';
  if (st.queen) return '🎯 Defeat the Queen!';
  if (st.boss) return `🎯 Defeat the ${st.boss}!`;
  if (s.exitOpen) return `🎯 Exit open! Walk to ${s.exit.icon}`;
  if (s.needTool && !(s.tools || []).includes(s.needTool)) { const T = STORY_TOOLS[s.needTool], left = Math.max(0, s.need - s.kills); return `🎯 Find the ${T.icon} ${T.name}${left ? ` and beat ${left} more` : ''}`; }
  if (st.humans) return `🎯 Beat ${Math.max(0, s.need - s.kills)} more dragon hunters to open the exit`;
  const left = Math.max(0, s.need - s.kills);
  return `🎯 Defeat ${left} more ${st.tribes ? (left === 1 ? 'dragon' : 'dragons') : TRIBES[M.tribe].name + (left === 1 ? '' : 's')} to open the exit`;
}

function questLine(s) {
  const q = Object.entries(s.quests || {}).filter(([k, v]) => v.st !== 'done' && QUESTS[k]);
  if (!q.length) return '';
  return `<div class="scrollLine" title="Side quests from the village">📜 ${q.map(([k, v]) => `${QUESTS[k].icon} ${QUESTS[k].name}${v.st === 'ready' ? ' ✅ (go to the village!)' : QUESTS[k].count ? ` ${v.n}/${QUESTS[k].count}` : ''}`).join(' · ')}</div>`;
}
function renderSide() {
  const s = S, map = MAPS[s.map];
  $('stageTitle').textContent = s.arena ? '🏟️ Dragon Arena' : `${map.icon} ${map.name} — ${s.stageName}`;
  const goal = goalText(s);
  $('roundInfo').textContent = (s.phase === 'battle' ? `· Round ${s.round} ` : '') + (s.ngp ? `· 🔥 NG+${s.ngp} ` : '') + (s.rush && s.rush.t0 ? `· ⏱️ Boss ${s.rush.i + 1}/${BOSS_RUSH.length} · ${s.rush.rounds + (s.phase === 'battle' ? s.round : 0)} rounds ` : s.arena ? '' : s.story2 ? `· 💎 ${s.shards || 0}/${TOTAL_SHARDS} ` : `· 👑 ${(s.queens || []).length}/${TOTAL_QUEENS} `) + (s.day ? `· 📅 Day ${Math.min(s.day, SCHOOL_DAYS)}/${SCHOOL_DAYS} ` : '') + (goal ? '· ' + goal : '');
  const D = DIFFICULTY[s.diff] || DIFFICULTY.normal;
  $('roomInfo').textContent = `${D.icon} ${D.name} · ` + (watch.on ? '🎬 Watching' : s.pvp ? '🤺 PvP · ' + (mode === 'online' ? `Room ${roomCode}` : 'one device') : mode === 'online' ? `Room ${roomCode}${isHost ? ' (host)' : ''}${spectating ? ' · 👀 SPECTATING' : ''}${specN ? ` · 👀 ${specN} watching` : ''}` : (mode === 'arena' ? 'Arena' : 'Offline'));
  const cp = curPlayer();
  let ti = '';
  if (s.phase === 'battle') {
    if (s.side === 'enemies') ti = map.type === 'school' ? '😈 The hallway is moving…' : '🐉 Dragons are attacking…';
    else if (s.test) ti = `📝 ${S.players.find(p => p.id === s.test.pid)?.name} is taking a ${s.test.subject} test…`;
    else if (cp && cp.owner === myOwner) ti = `⭐ ${cp.name}'s turn! Walk ${cp.moved ? '✔' : '○'} · Action ${cp.acted ? '✔' : '○'} · Item ${cp.itemUsed ? '✔' : '○'}`;
    else if (cp) ti = `⏳ Waiting for ${cp.name}…`;
  } else if (s.phase === 'explore') ti = '🏘️ Free time — explore the village!';
  $('turnInfo').textContent = ti;

  const me = myHero();
  if (me) {
    const C = CLASSES[me.cls];
    const pet = '';
    renderDragons(me);
    $('heroCard').innerHTML = `<div class="row" style="justify-content:space-between"><b style="font-size:16px">${C.icon} ${esc(me.name)}</b><span>Lv ${me.lvl} ${C.name}</span></div>
      ${bar(me.hp, me.maxHp, '#3fd16b', `HP ${me.hp}/${me.maxHp}${me.shield ? ' +🛡️' + me.shield : ''}`)}
      ${bar(me.mp, me.maxMp, '#4aa3ff', `MP ${me.mp}/${me.maxMp}`)}
      ${bar(me.xp, xpNeed(me.lvl), '#c08bff', `XP ${me.xp}/${xpNeed(me.lvl)}`)}
      <div class="muted">SPD ${me.stats.spd} · STR ${me.stats.str} · ENG ${me.stats.eng} · LCK ${me.stats.lck} · RES ${me.stats.res}</div>
      <div class="muted">Walk ${moveRange(me, s)} · Armor ${acOf(me)} · Hit +${hitBonus(me, s)} · Crit ${critAt(me)}+ · Block ${damageReduce(me)} · <span title="Speed lets you dodge attacks — and then you might fight back!">💨 Dodge ${Math.round(heroDodge(me) * 100)}%</span></div>
      <div>Effects: ${statusList(me)} · 💰 <b style="color:var(--gold)">${me.gold || 0}</b>${me.hint ? ` · 💡 ${me.hint} hint${me.hint > 1 ? 's' : ''}` : ''}</div>
      ${pet}
      ${(MAPS[s.map].stages[s.stage] || {}).underwater && s.phase === 'battle' ? bar(me.air ?? AIR_MAX, AIR_MAX, '#7df9ff', `🫧 Air ${me.air ?? AIR_MAX}/${AIR_MAX}${(me.air ?? AIR_MAX) <= 1 ? ' — GET A BUBBLE!' : ''}`) : ''}
      ${questLine(s)}
      ${(s.tools || []).length ? `<div>🧰 Story tools: ${s.tools.map(k => STORY_TOOLS[k]).filter(Boolean).map(T => `<span style="font-size:18px;cursor:help" title="${esc(T.name + ': ' + T.power)}">${T.icon}</span>`).join(' ')}</div>` : ''}
      ${isMusician(me) ? `<div title="Attack, use a move or heal to play a note. When it is full: ENCORE!">🎵 Encore <b style="color:#ff9ff3;letter-spacing:3px">${'♪'.repeat(me.notes || 0)}</b><span class="muted" style="letter-spacing:3px">${'♪'.repeat(Math.max(0, ENCORE_AT - (s.players.filter(q => q.alive && isMusician(q) && (q === me || !s.pvp || (me.team && q.team === me.team))).length > 1 ? 1 : 0) - (me.notes || 0)))}</span></div>` : ''}
      <div title="Charges 1 per turn. When full: Divine Balance">🌟 God Power <span class="pips">${[0, 1, 2, 3, 4, 5].map(i => `<span class="${i < me.god ? 'f' : ''}"></span>`).join('')}</span></div>`;
    // equipment slots
    const slots = [['weapon', '🗡️ Weapon'], ['armor', '🛡️ Armor'], ['offhand', '✋ Off-hand'], ['pants', '👖 Pants'], ['boots', '👢 Boots']];
    $('equip').innerHTML = slots.map(([k, lab]) => {
      const e = me.equip[k], I = itemOf(e);
      let extra = '';
      if (I && I.dur) { const d = idur(e); extra = bar(d, I.dur, d > I.dur * 0.3 ? '#3fd16b' : '#e74c3c', `${d}/${I.dur}`) + (d <= 0 ? '<span style="color:#f88">BROKEN</span>' : ''); }
      return `<div class="eqs" data-w="${k}" title="${I ? esc(I.name + ': ' + I.desc) : 'empty'}"><span class="lab">${lab}</span><span class="ic">${I ? I.icon : '·'}</span>${I ? esc(I.name) : '<span class="muted">empty</span>'}${extra}</div>`;
    }).join('');
    const gset = gearSet(me); if (gset) $('equip').insertAdjacentHTML('beforeend', `<div style="grid-column:1/-1;flex-basis:100%;text-align:center;color:#ffe066;font-weight:700">✨ ${gset.icon} ${gset.name}: +${SET_BONUS.dmg} damage, +${SET_BONUS.ac} armor</div>`);
    $('equip').querySelectorAll('.eqs').forEach(b => b.onclick = () => { if (me.equip[b.dataset.w]) sendAction({ type: 'unequip', pid: me.id, which: b.dataset.w }); });
    const mt = myTurn() === me, can = mt && me.alive && !s.test;
    const btns = { move: 'aMove', heal: 'aHeal', dash: 'aDash', groupheal: 'aGroup', atk: 'aAtk', ability: 'aAbility', spell: 'aSpell', finisher: 'aFinish', bolt: 'aBolt', bandage: 'aBandage' };
    let learned = 0;
    for (const a of ALL_ABILITIES) {
      const b = $(btns[a.k]), ok = knows(me, a.k, s), sp = abilitySpec(me, a.k), mp = a.k === 'heal' ? 3 : a.k === 'dash' ? 2 : (sp && sp.mp) || 0, nm = abilityName(me, a);
      if (ok) learned++;
      b.classList.toggle('locked', !ok);
      const lbl = ok ? `<span class="sk">${a.icon}</span><span>${esc(nm)}${mp ? ` <small>(${mp})</small>` : ''}</span>` : `<span class="sk">🔒</span><span>Lv ${a.lvl}: ${esc(nm)}</span>`;
      if (b.dataset.lbl !== lbl) { b.innerHTML = lbl; b.dataset.lbl = lbl; } b.dataset.g = abilitySlot(me, a.k);
      b.title = ok ? (a.desc || (sp && sp.desc) || '') : `Learn ${nm} at level ${a.lvl}`;
      b.disabled = !can || !ok || (a.k === 'move' ? me.moved || moveRange(me, s) === 0 : me.acted || me.mp < mp || (a.k === 'dash' && !me.moved));
      b.classList.toggle('on', ui.mode === a.k);
    }
    $('abilCount').textContent = `· ${learned}/${ALL_ABILITIES.length} learned`;
    // sort every move into ATTACK or SUPPORT, then into No magic or Magic
    const groups = { atkPhys: [], atkMagic: [], supPhys: [], supMagic: [] };
    for (const a of ALL_ABILITIES) groups[abilitySlot(me, a.k)].push($(btns[a.k]));
    for (const g in groups) $(g).classList.toggle('empty', !groups[g].length);
    $('actions').append($('hdrAtk'), $('atkPhys'), ...groups.atkPhys, $('atkMagic'), ...groups.atkMagic,
      $('hdrSup'), $('supPhys'), ...groups.supPhys, $('supMagic'), ...groups.supMagic, $('aRide'), $('aGod'), $('aEnd'));
    const rideOk = me.pet && petLvl(me) >= RIDE_LVL;
    $('aRide').textContent = me.riding ? '🚶 Get off your dragon' : rideOk ? `🐉 Ride ${me.pet.name}` : `🔒 Ride dragon (pet Lv ${RIDE_LVL})`;
    $('aRide').title = 'Riding: +2 walk, +2 armor, and your dragon breathes fire on a nearby enemy every turn';
    $('aRide').classList.toggle('locked', !rideOk && !me.riding);
    $('aRide').disabled = (!rideOk && !me.riding) || (s.phase === 'battle' && !can);
    $('aGod').disabled = !can || me.acted || me.god < 6;
    $('aEnd').disabled = !can;
    $('aGod').classList.toggle('gold', me.god >= 6);
    // inventory
    $('invTitle').textContent = `🎒 Inventory (${me.inv.length}/${MAX_SLOTS} slots · same items stack up to ${STACK_MAX})`;
    $('inv').innerHTML = me.inv.map((it, i) => { const I = itemOf(it), n = icount(it); return `<button class="slot ${ui.slot === i ? 'sel' : ''}" data-i="${i}" title="${I ? esc(I.name + (n > 1 ? ' ×' + n : '') + ': ' + I.desc) : 'empty'}">${I ? I.icon : ''}${n > 1 ? `<span class="cnt">${n}</span>` : ''}</button>`; }).join('');
    $('inv').querySelectorAll('.slot').forEach(b => b.onclick = () => selectSlot(+b.dataset.i));
    if (ui.slot != null && me.inv[ui.slot]) {
      const e = me.inv[ui.slot], I = itemOf(e), gear = !!I.slot;
      const usable = gear ? (mt || canFreeUse()) : (mt ? !me.itemUsed : canFreeUse() && I.target !== 'enemy');
      const dur = I.slot && I.dur ? ` (durability ${idur(e)}/${I.dur}${idur(e) <= 0 ? ' — BROKEN' : ''})` : '';
      $('itemInfo').innerHTML = `<b>${I.icon} ${I.name}${icount(e) > 1 ? ` ×${icount(e)}` : ''}</b>${dur} — ${I.desc}<br><button id="useItem" ${usable ? '' : 'disabled'}>${gear ? '🧰 Equip' : 'Use'}</button> <button id="dropItem">🗑️ Drop</button>`;
      $('useItem').onclick = () => useItem(me, ui.slot);
      $('dropItem').onclick = () => { sendAction({ type: 'drop', pid: me.id, slot: ui.slot }); ui.slot = null; };
    } else $('itemInfo').textContent = `${me.inv.filter(Boolean).length}/${me.inv.length} slots used. Click an item to use or equip it.`;
  }
  $('party').innerHTML = s.players.map(p => `<div class="mini ${cp && cp.id === p.id ? 'cur' : ''}">${p.companion ? '🤝 ' : ''}${CLASSES[p.cls].icon} <b>${esc(p.name)}</b> Lv${p.lvl} ${p.pet ? (p.pet.evo ? '✨🐉' : '🐲') : ''} ${p.away ? '📴' : ''}${!p.alive ? '💀' : ''} ${p.owner === myOwner && mode === 'online' ? '(you)' : ''}
     ${bar(p.hp, p.maxHp, '#3fd16b', `${p.hp}/${p.maxHp}`)} ${statusList(p)}</div>`).join('');
  const foes = s.enemies.filter(e => e.alive && e.hostile), calm = s.enemies.filter(e => e.alive && !e.hostile).length;
  $('foes').innerHTML = foes.map(e => `<div class="mini ${s.active === e.id && s.side === 'enemies' ? 'cur' : ''}"><b>${enemyLabel(e)}</b>${e.lvl ? ` <span class="muted">Lv${e.lvl}</span>` : ''}
     ${bar(e.hp, e.maxHp, '#e74c3c', `${e.hp}/${e.maxHp}`)} ${statusList(e)}</div>`).join('') + (calm ? `<div class="muted">🧑‍🎓 ${calm} friendly student${calm > 1 ? 's' : ''} nearby — walk next to one and click to talk</div>` : '') || '<span class="muted">none</span>';
  renderLog();
}
function renderLog() {
  if (!S) return;
  $('log').innerHTML = [...S.log.slice(-40).map(esc), ...chatLines].reverse().map(l => `<div>${l}</div>`).join('');
}

function nextText(s) {
  if (s.arena) return 'Arena complete!';
  if (s.rush) return s.rush.i + 1 >= BOSS_RUSH.length ? '🏆 Boss Rush complete!' : `⏱️ Boss ${s.rush.i + 2} of ${BOSS_RUSH.length}`;
  const M = MAPS[s.map], st = M.stages[s.stage];
  if (M.type === 'school') return st.bed ? (s.day >= SCHOOL_DAYS ? '🌙 Sleep… if you can. Something is at the front door…' : `☀️ Day ${s.day + 1} — Floor 1`) : `🪜 Floor ${st.floor + 1}`;
  if (st.final) return '🏁 ???';
  if (M.type === 'village' && s.back) return '⚔️ Back to the fight!';
  let i = s.stage + 1, m = s.map; if (i >= M.stages.length) { m++; i = 0; }
  if (m >= MAPS.length) return 'The final victory!';
  return `${MAPS[m].icon} ${MAPS[m].name}: ${MAPS[m].stages[i].name}`;
}
function renderModal() {
  const m = $('modal'), s = S;
  let h = '';
  if (s.test && s.phase === 'battle') {
    const T = s.test, who = s.players.find(p => p.id === T.pid), q = T.qs[T.i];
    if (who && who.owner === myOwner && q) {
      h = `<div class="quiz"><h2>📝 ${esc(T.subject)} Test</h2><p class="muted">${esc(who.name)} · Question ${T.i + 1} of ${T.qs.length} · Correct so far: ${T.right} (need ${T.need || 2})</p>
        ${T.last ? `<p>${T.last.ok ? '✔️ Correct!' : `❌ Wrong — the answer was <b>${esc(T.last.correct)}</b>`}</p>` : ''}
        <h3 style="color:#fff">${esc(q.q)}</h3>
        ${q.a.map((a, i) => `<button class="ans ${q.hide === i ? 'hid' : ''}" data-ans="${i}" ${q.hide === i ? 'disabled' : ''}>${'ABCD'[i]}. ${esc(a)}</button>`).join('')}
        ${q.hide != null ? '<p class="muted">💡 A smart student crossed out one wrong answer for you!</p>' : ''}</div>`;
    } else h = `<h2>📝 ${esc(who ? who.name : '')} is taking a ${esc(T.subject)} test…</h2><p class="muted">Question ${T.i + 1} of ${T.qs.length}</p>`;
  } else if (s.phase === 'choice' && s.choice && CHOICES[s.choice]) {
    const C = CHOICES[s.choice];
    h = `<h2>${C.title}</h2><p>${esc(C.text)}</p><p class="muted">🔀 Your choice changes the story — and which ENDING you get!</p>` +
      (isHost ? C.opts.map(o => `<div class="choiceOpt"><button class="big ${o.good ? 'gold' : ''}" data-choose="${o.k}">${o.label}</button><div class="muted">${esc(o.desc)}</div></div>`).join('') : '<p class="muted">Waiting for the host to choose…</p>');
  } else if (s.phase === 'clear') {
    const q = s.enemies.find(e => e.chief), st = s.arena ? {} : MAPS[s.map].stages[s.stage];
    const title = s.rush ? `⏱️ ${q ? esc(q.name) : 'Boss'} defeated!` : st.warden ? '🌋 The Warden is defeated!' : st.seaBoss ? '🐍 The Leviathan is defeated!' : st.mecha ? '🤖 Mecha-Brutus is defeated!' : st.darkBoss ? '🌑 Darkstalker is defeated!' : st.final ? '🐚 Pearl is defeated!' : st.prisoner ? '⛓️ The prisoner is defeated!' : q ? (q.queen ? '🕊️ The Queen is defeated!' : '⏳ The time portal opens!') : st.bed ? `😴 Day ${s.day} survived!` : MAPS[s.map].type === 'school' ? '🎓 Floor complete!' : '🚶 You made it through!';
    const btn = s.rush ? (s.rush.i + 1 >= BOSS_RUSH.length ? '🏆 Finish the Boss Rush!' : '⏱️ Next boss!') : st.warden || st.seaBoss || st.darkBoss ? '🔀 Decide what to do…' : st.mecha ? '🎉 Finish the story!' : st.final ? '🏃 Escape through the rip!' : st.prisoner ? '⚔️ Next fight' : MAPS[s.map].key === 'ship' && s.stage < 2 && !s.arena ? '🪜 Climb to the next deck' : st.bed ? '😴 Sleep' : q && !q.queen ? '🌀 Jump into the portal' : MAPS[s.map].type === 'school' ? '🪜 Go upstairs' : '➡️ Travel on';
    h = `<h2>${title}</h2><p>${esc(s.stageName)} is behind you.</p><p class="muted">Next: ${esc(nextText(s))}</p>
      ${s.players.some(p => p.points > 0) ? '<p>⭐ Someone leveled up! Spend your points next.</p>' : ''}
      ${isHost ? `<button class="gold big" id="mNext">${btn}</button>` : '<p class="muted">Waiting for the host…</p>'}
      ${isHost && (helper.s = s, helper.canVisitVillage()) ? '<br><button id="mVillage" title="Shop, rest, side quests and your base — then come right back here">🏘️ Visit the village first</button>' : ''}`;
  } else if (s.phase === 'levelup') {
    const mine = s.players.filter(p => p.owner === myOwner && p.points > 0);
    h = `<h2>⭐ Level Up!</h2><p class="muted">All stats got +1. Spend your ${LEVEL_POINTS} bonus points:</p>`;
    for (const p of mine) {
      const d = allocDraft[p.id] || (allocDraft[p.id] = { ...p.stats });
      let spent = 0; for (const k in STAT_NAMES) spent += d[k] - p.stats[k];
      h += `<div class="card" style="text-align:left"><b>${CLASSES[p.cls].icon} ${esc(p.name)} — Lv ${p.lvl}</b> · points left: <b>${p.points - spent}</b>
        ${Object.keys(STAT_NAMES).map(k => `<div class="statrow"><span>${STAT_NAMES[k]}</span><b>${d[k]}</b><button data-p="${p.id}" data-k="${k}" data-d="-1" ${d[k] <= p.stats[k] ? 'disabled' : ''}>−</button><button data-p="${p.id}" data-k="${k}" data-d="1" ${spent >= p.points ? 'disabled' : ''}>+</button><span class="muted">${STAT_HELP[k]}</span></div>`).join('')}
        <button class="gold" data-auto="${p.id}">⚡ Auto (recommended)</button> <button data-ok="${p.id}">✔ Confirm</button></div>`;
    }
    const waiting = s.players.filter(p => p.points > 0 && p.owner !== myOwner && !p.away);
    if (waiting.length) h += `<p class="muted">Waiting for: ${waiting.map(p => esc(p.name)).join(', ')}</p>`;
    if (isHost) h += `<button id="mForce">Skip (keep leftover points)</button>`;
  } else if (s.phase === 'over') {
    const canTp = helper.canRespawn ? (helper.s = s, helper.canRespawn()) : false;
    h = `<h2>💀 Your party has fallen</h2><p>${MAPS[s.map].type === 'school' ? 'The bullies win this time…' : 'The enemies win this time…'}</p>
      ${canTp ? '<p>💎 Your <b>Village Crystal</b> is glowing…</p>' : ''}
      ${isHost ? (canTp ? '<button class="gold big" id="mRespawn">💎 Teleport to the village (full heal)</button><br>' : '') + '<button class="' + (canTp ? '' : 'gold big') + '" id="mRetry">🔁 Try this fight again</button><br>' : '<p class="muted">Waiting for the host…</p>'}<button id="mMenu">Main menu</button>`;
  } else if (s.phase === 'theend') {
    h = `<div class="theEnd">THE END</div><p>You beat Pearl, escaped through the rip, and saved the future.<br>The gods smile on you, scavenger… <i>or is the story really over?</i></p>
      <p class="muted">🎬 <b>End</b> = watch the credits of your adventure.<br>⚔️ <b>Keep playing</b> = watch the fighting credits — the last humans battle the dragons and summon YOU to fight all the queens.</p>
      ${isHost ? '<button class="big" id="mEnd">🎬 End — play the credits</button> <button class="gold big" id="mKeep">⚔️ Keep playing</button>' : '<p class="muted">Waiting for the host to choose…</p>'}`;
  } else if (s.phase === 'victory' && s.pvp) {
    h = `<h2>${s.winner ? '🏆 ' + esc(s.winner) + (s.winner.includes(' & ') ? ' WIN!' : ' WINS!') : '🤝 It\'s a draw!'}</h2><p>The PvP battle is over.</p>${duel && duel.result ? `<p style="font-size:18px">${duel.result.won ? '🏆' : '💔'} <b style="color:${duel.result.delta >= 0 ? '#7dffa0' : '#ff8a80'}">${duel.result.delta > 0 ? '+' : ''}${duel.result.delta} trophies</b> — you have ${duel.result.total} 🏆 · ${rankOf(duel.result.total)}</p>` : ''}
      ${isHost ? '<button class="gold big" id="mAgain">🔁 Rematch</button><br>' : ''}${duel ? '<button class="gold" id="mArena">🏟️ Back to the PvP lobby</button><br>' : ''}<button id="mMenu">Main menu</button>`;
  } else if (s.phase === 'victory' && s.rush && s.rush.done) {
    saveRush(s);
    const R = s.rush, row = (b, i) => `<div class="rushRow"><span>${['🥇', '🥈', '🥉'][i] || (i + 1) + '.'} ${esc(b.name)}</span><span>${b.rounds} rounds · ${fmtTime(b.ms)}${b.retries ? ` · ${b.retries}🔁` : ''}</span></div>`;
    h = `<h2>⏱️ BOSS RUSH COMPLETE!</h2><p>You beat all ${BOSS_RUSH.length} bosses in a row!</p>
      <p style="font-size:20px"><b>${R.rounds}</b> rounds · <b>${fmtTime(R.ms)}</b>${R.retries ? ` · ${R.retries} retries` : ''}</p><p class="muted">Fewer rounds = better score (retries count as +5 rounds)</p>
      <div class="rushBoards"><div><h3>📱 Best on this device</h3>${(load('dnd_rush') || []).map(row).join('') || '<span class="muted">none yet</span>'}</div>
      <div><h3>🌍 Online leaderboard</h3>${rushOnline ? rushOnline.map(row).join('') || '<span class="muted">none yet</span>' : `<span class="muted">${location.protocol.startsWith('http') ? 'Loading…' : 'Start the server (start-server.bat) to see the online board'}</span>`}</div></div>
      ${isHost ? '<button class="gold big" id="mAgain">🔁 Try again</button><br>' : ''}<button id="mMenu">Main menu</button>`;
  } else if (s.phase === 'victory' && s.ending && ENDINGS[s.ending]) {
    const E = ENDINGS[s.ending];
    h = `<h2>🏆 YOU BEAT THE WHOLE GAME!</h2><div class="theEnd" style="font-size:34px">${E.icon} ${E.name}</div><p>${esc(E.text)}</p>
      <p class="muted">Your choices: ${['dark', 'prisoners', 'crown'].map(k => { const o = CHOICES[k].opts.find(x => x.k === (s.choices || {})[k]); return o ? o.label : '—'; }).join(' · ')}</p>
      <p class="muted">There are 3 endings: 🕊️ Peace, ⚔️ Hero and 🌑 Shadow. Play again and choose differently to see them all!</p>
      ${isHost ? '<button class="gold big" id="mAgain">⚔️ Play again (keep levels)</button><br><button class="big shine" id="mHarder" title="Keep your levels, gear and dragons — but everything is harder">🔥 New Game+ (harder!)</button><br>' : ''}<button id="mMenu">Main menu</button>`;
  } else if (s.phase === 'victory') {
    const school = !s.arena && MAPS[s.map].type === 'school';
    h = `<h2>${s.arena ? '👑 Arena Champion!' : '🏆 YOU WIN!'}</h2><p>${s.arena ? 'You defeated every dragon in the arena.' : s.story2 ? `You found all ${TOTAL_SHARDS} shards, closed every rift, beat the 5 Crystal Generals and stopped CRYSTAL VEX!<br>The Star Crystal is whole again, and all ${TOTAL_SHARDS} worlds are saved!` : `You made peace with ${s.queens.length} dragon queens, beat the Timekeeper, survived ${SCHOOL_DAYS} days at Yorkson Creek Middle School, beat PEARL in the SkyWing Arena${MAPS[s.map].epilogue ? ', and won the LAST STAND against ALL the queens at once' : ''}!<br>The gods smile on you, scavenger — the world is balanced!`}</p>
      ${isHost ? '<button class="gold big" id="mAgain">⚔️ Play again (keep levels)</button><br><button class="big shine" id="mHarder" title="Keep your levels, gear and dragons — but everything is harder">🔥 New Game+ (harder!)</button><br>' : ''}<button id="mMenu">Main menu</button>`;
    if (!school && !s.arena) h = h.replace('YOU WIN', 'VICTORY');
  }
  if (!h) { m.style.display = 'none'; m.dataset.h = ''; return; }
  m.style.display = 'flex';
  if (m.dataset.h === h) return; // avoid re-render flicker
  m.dataset.h = h;
  m.innerHTML = `<div class="card">${h}</div>`;
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  on('mNext', () => sendAction({ type: 'next' }));
  on('mForce', () => sendAction({ type: 'force' }));
  on('mRetry', () => sendAction({ type: 'retry' }));
  on('mRespawn', () => sendAction({ type: 'respawn' }));
  on('mKeep', () => sendAction({ type: 'keepgoing' }));
  on('mEnd', () => sendAction({ type: 'endgame' }));
  on('mAgain', () => sendAction({ type: 'again' }));
  on('mMenu', () => goMenu());
  on('mArena', () => backToArena());
  on('mHarder', () => sendAction({ type: 'again', harder: true }));
  on('mVillage', () => sendAction({ type: 'tovillage' }));
  m.querySelectorAll('button[data-choose]').forEach(b => b.onclick = () => sendAction({ type: 'choose', k: b.dataset.choose }));
  m.querySelectorAll('button[data-ans]').forEach(b => b.onclick = () => { const p = myTurn(); if (p) sendAction({ type: 'answer', pid: p.id, choice: +b.dataset.ans }); });
  m.querySelectorAll('button[data-k]').forEach(b => b.onclick = () => { allocDraft[b.dataset.p][b.dataset.k] += +b.dataset.d; renderModal(); });
  m.querySelectorAll('button[data-auto]').forEach(b => b.onclick = () => { const p = S.players.find(q => q.id === b.dataset.auto); if (!p) return; const d = autoSpend(p.cls, { ...p.stats }, p.points); delete allocDraft[p.id]; sendAction({ type: 'alloc', pid: p.id, stats: d }); });
  m.querySelectorAll('button[data-ok]').forEach(b => b.onclick = () => { const id = b.dataset.ok; sendAction({ type: 'alloc', pid: id, stats: allocDraft[id] }); delete allocDraft[id]; });
}

// ---------------- VILLAGE: talking to people ----------------
function openTalk(npcId) { ui.talkOpen = npcId; renderTalk(); }
function closeTalk() { ui.talkOpen = null; $('talk').style.display = 'none'; $('talk').dataset.h = ''; }
function renderTalk() {
  const n = S.npcs.find(x => x.id === ui.talkOpen), me = myHero(); if (!n || !me) return closeTalk();
  const N = villageNpcsOf(MAPS[S.map])[n.idx];
  let body = '';
  const goods = (N.goods || []).map(id => {
    const B = BAGS[id], I = B || ITEMS[id], price = I.price;
    const full = B ? me.inv.length >= MAX_SLOTS : !canGive(me.inv, id);
    return `<button data-buy="${id}" ${me.gold < price || full ? 'disabled' : ''} title="${esc(I.desc)}"><span class="ic">${I.icon}</span><b>${I.name}</b><br>💰 ${price} · <span class="muted">${esc(I.desc)}</span></button>`;
  }).join('');
  if (goods) body += `<div class="shop">${goods}</div>`;
  if (N.role === 'inn') body += `<button class="gold big" id="tRest">🛏️ Rest (free) — heal everyone</button>`;
  if (N.repair) { const c = helper.repairCost(me); body += `<p>⚒️ Gear repair: ${c ? `<button id="tRepair" ${me.gold < c ? 'disabled' : ''}>Fix ALL my weapons & armor — 💰 ${c}</button>` : 'all your gear is perfect!'}</p>`; }
  if (N.train) {
    body += me.pet ? `<p>🐲 ${esc(me.pet.name)} (${PETS[me.pet.type].name}) is level ${me.pet.lvl}/${PET_MAX}. ${me.pet.lvl < PET_MAX ? `<button id="tTrain" ${me.gold < helper.trainCost(me) ? 'disabled' : ''}>🏋️ Train — 💰 ${helper.trainCost(me)}</button>` : '⭐ Max level!'}</p>`
      : '<p class="muted">Buy an egg, then use it from your inventory to hatch your own dragon! Guardian = +HP, Fury = +damage, Battle = fights with you.</p>';
  }
  if (N.wheel) body += `<p><button class="gold big" id="tSpin" ${me.gold < WHEEL_COST ? 'disabled' : ''}>🎡 Spin the wheel — 💰 ${WHEEL_COST}</button></p><p class="muted">Prizes: ${WHEEL.map(w => w.label).join(' · ')}</p>`;
  if (N.sellAll || N.role === 'store' || N.role === 'smith') {
    const sell = me.inv.map((e, i) => e ? `<button data-sell="${i}" style="padding:2px 6px" title="${itemOf(e).name}">${itemOf(e).icon} +${Math.floor((itemOf(e).price || 20) / 2)}</button>` : '').join(' ');
    if (sell.trim()) body += `<div class="muted">Sell (half price): ${sell}</div>`;
  }
  body += questHtml(N);
  if (N.hire) { const C = COMPANIONS[N.hire], has = S.players.some(p => p.cmp === N.hire);
    body += `<p>${has ? `🤝 ${esc(C.name)} is on your team!` : `<button class="gold" id="tHire" ${me.gold < C.price ? 'disabled' : ''}>🤝 Ask ${esc(C.name)} to join your team — 💰 ${C.price}</button> <span class="muted">(a ${CLASSES[C.cls].name} companion who heals and fights with you — the computer plays them)</span>`}</p>`; }
  if (N.role === 'base') body += baseHtml(me);
  const h = `<div class="who"><span class="face">${N.icon}</span><div><b style="font-size:17px">${esc(N.name)}</b><div class="bubble">${esc(N.greet)}</div></div></div>
    <p class="muted">${CLASSES[me.cls].icon} ${esc(me.name)} · 💰 <b style="color:var(--gold)">${me.gold}</b> gold · 🎒 ${me.inv.filter(Boolean).length}/${me.inv.length}</p>${body}
    <p style="text-align:right"><button id="tBye">👋 Bye</button></p>`;
  const box = $('talk');
  box.style.display = 'flex';
  if (box.dataset.h === h) return;
  box.dataset.h = h; box.innerHTML = `<div class="card">${h}</div>`;
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  on('tBye', closeTalk);
  on('tRest', () => sendAction({ type: 'rest', pid: me.id }));
  on('tRepair', () => sendAction({ type: 'repair', pid: me.id }));
  on('tTrain', () => sendAction({ type: 'train', pid: me.id }));
  on('tSpin', () => sendAction({ type: 'spin', pid: me.id }));
  on('tHire', () => sendAction({ type: 'hire', pid: me.id, who: N.hire }));
  box.querySelectorAll('button[data-quest]').forEach(b => b.onclick = () => { const [q, op] = b.dataset.quest.split(':'); const err = sendAction({ type: 'quest', pid: me.id, q, op }); if (err) hint('⚠️ ' + err); });
  box.querySelectorAll('button[data-decor]').forEach(b => b.onclick = () => { const err = sendAction({ type: 'decor', pid: me.id, item: b.dataset.decor }); if (err) hint('⚠️ ' + err); });
  box.querySelectorAll('button[data-buy]').forEach(b => b.onclick = () => sendAction({ type: 'buy', pid: me.id, item: b.dataset.buy }));
  box.querySelectorAll('button[data-sell]').forEach(b => b.onclick = () => sendAction({ type: 'sell', pid: me.id, slot: +b.dataset.sell }));
}

function questHtml(N) {
  const qs = S.quests || {}; let out = '';
  for (const [k, Q] of Object.entries(QUESTS)) {
    const q = qs[k];
    if (Q.giver === N.role) {
      if (!q) out += `<div class="qRow">📜 <b>${Q.icon} ${Q.name}</b> — <i>"${esc(Q.text)}"</i><br><button class="gold" data-quest="${k}:take">📜 Take the quest</button></div>`;
      else if (q.st === 'done') out += `<div class="qRow muted">✔ ${Q.icon} ${Q.name} — finished. Thank you!</div>`;
      else if (Q.to) out += `<div class="qRow">📜 ${Q.icon} ${Q.name}: bring it to ${esc(villageNpcsOf(MAPS[S.map]).find(n => n.role === Q.to).name)}!</div>`;
      else if (Q.need || q.st === 'ready') out += `<div class="qRow">📜 ${Q.icon} <b>${Q.name}</b>${Q.need ? ' — ' + Object.entries(Q.need).map(([i, n]) => `${n}× ${ITEMS[i].icon} ${ITEMS[i].name}`).join(', ') : ' ✅ done!'}<br><button class="gold" data-quest="${k}:turnin">🎁 Turn in — 💰 ${Q.gold}</button></div>`;
      else out += `<div class="qRow">📜 ${Q.icon} ${Q.name}: ${Q.count ? `${q.n}/${Q.count}` : 'still looking…'} <span class="muted">— ${esc(Q.text)}</span></div>`;
    } else if (Q.to === N.role && q && q.st === 'ready') out += `<div class="qRow">📜 ${Q.icon} You have a delivery for ${esc(N.name)}!<br><button class="gold" data-quest="${k}:turnin">🎁 Give it — 💰 ${Q.gold}</button></div>`;
  }
  return out;
}
function baseHtml(me) {
  const tr = S.trophies || [], dec = S.decor || [], B = (helper.s = S, helper.partyBonus());
  const room = Array.from({ length: 12 }, (_, i) => dec[i] ? DECOR[dec[i]].icon : '·');
  return `<div class="baseRoom"><div class="shelf">${Object.entries(TROPHIES).map(([k, t]) => `<span title="${esc(t[1])}${tr.includes(k) ? '' : ' (not won yet)'}" class="${tr.includes(k) ? '' : 'dim'}">${tr.includes(k) ? t[0] : '❔'}</span>`).join('')}</div>
    <div class="floorGrid">${room.map(x => `<span>${x}</span>`).join('')}</div></div>
    <p>🏆 Trophies: <b>${tr.length}/${Object.keys(TROPHIES).length}</b> · Base bonus for everyone: <b style="color:#7dffa0">+${B.hp} max HP, +${B.mp} max MP</b> <span class="muted">(each trophy +3 HP)</span></p>
    <div class="shop">${Object.entries(DECOR).map(([k, D]) => `<button data-decor="${k}" ${dec.includes(k) || me.gold < D.price ? 'disabled' : ''}><span class="ic">${D.icon}</span><b>${D.name}</b><br>${dec.includes(k) ? '✔ in your base' : `💰 ${D.price}`} · <span class="muted">+${D.hp || D.mp} max ${D.hp ? 'HP' : 'MP'}</span></button>`).join('')}</div>`;
}

// ---------------- WHEEL OF FORTUNE ----------------
function drawWheel(rot) {
  const cv = $('wheelCv'), g = cv.getContext('2d'), n = WHEEL.length, R = 150, c = 160;
  g.clearRect(0, 0, 320, 320);
  for (let i = 0; i < n; i++) {
    const a0 = rot + i * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n;
    g.fillStyle = WHEEL[i].color; g.beginPath(); g.moveTo(c, c); g.arc(c, c, R, a0, a1); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    g.save(); g.translate(c, c); g.rotate(a0 + Math.PI / n); g.fillStyle = '#111'; g.font = 'bold 12px sans-serif'; g.textAlign = 'right'; g.fillText(WHEEL[i].label, R - 8, 4); g.restore();
  }
  g.fillStyle = '#3a2408'; g.beginPath(); g.arc(c, c, 18, 0, 7); g.fill();
  g.fillStyle = '#ffd166'; g.beginPath(); g.moveTo(c + R - 10, c); g.lineTo(c + R + 14, c - 10); g.lineTo(c + R + 14, c + 10); g.fill(); // pointer on the right
}
renderer.onWheel = ev => {
  const p = S && S.players.find(q => q.id === ev.pid);
  $('wheelTitle').textContent = `🎡 ${p ? p.name : ''} spins the wheel!`;
  $('wheelRes').textContent = ''; $('wheelOk').style.visibility = 'hidden';
  $('wheelBox').style.display = 'flex';
  const n = WHEEL.length, seg = 2 * Math.PI / n;
  const target = -(ev.idx * seg + seg / 2) + Math.PI * 2 * 6; // land the prize under the pointer
  const t0 = performance.now(), dur = 3200;
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
    drawWheel(target * ease);
    if (k < 1) requestAnimationFrame(step);
    else { $('wheelRes').textContent = '🎉 ' + ev.label + '!'; $('wheelOk').style.visibility = 'visible'; }
  };
  step();
};
$('wheelOk').onclick = () => { $('wheelBox').style.display = 'none'; };

// ---------------- ACTIONS ----------------
function specOf(p, kind) { return abilitySpec(p, kind); }
function setMode(m) {
  const p = myTurn(); if (!p) return;
  if (ui.mode === m) { ui.mode = null; refreshHighlights(); renderSide(); hint(''); return; }
  ui.mode = m; ui.slot = m === 'item' ? ui.slot : null;
  if (['atk', 'ability', 'spell', 'finisher', 'groupheal', 'bolt', 'bandage'].includes(m)) {
    const sp = specOf(p, m);
    if ((sp.target || 'enemy') !== 'enemy') { ui.mode = null; askRoll({ type: 'act', pid: p.id, kind: m }, `${sp.name}: ${sp.desc}`, sp); return; }
    hint(`🎯 Click a target within range ${sp.range} for ${sp.name}.`);
  }
  if (m === 'move') hint(`🚶 Click a blue tile to walk (up to ${moveRange(p, S)} tiles; mud costs 2).`);
  if (m === 'heal') hint('💚 Click yourself or an ally within 4 tiles.');
  refreshHighlights(); renderSide();
}
$('aMove').onclick = () => setMode('move');
$('aAtk').onclick = () => setMode('atk');
$('aAbility').onclick = () => setMode('ability');
$('aSpell').onclick = () => setMode('spell');
$('aFinish').onclick = () => setMode('finisher');
$('aBolt').onclick = () => setMode('bolt');
$('aBandage').onclick = () => setMode('bandage');
$('aGroup').onclick = () => setMode('groupheal');
$('aDash').onclick = () => { const p = myTurn(); if (p) { ui.mode = null; sendAction({ type: 'dash', pid: p.id }); } };
$('aHeal').onclick = () => setMode('heal');
$('aRide').onclick = () => { const p = myHero(); if (p) sendAction({ type: 'ride', pid: p.id }); };
$('aGod').onclick = () => { const p = myTurn(); if (p) askRoll({ type: 'god', pid: p.id }, '🌟 Divine Balance: heal & revive all allies, cure effects, and smite every enemy (2d10 + level×2).', { dice: [2, 10], word: `+ ${p.lvl * 2} holy damage to every enemy` }); };
$('aEnd').onclick = () => { const p = myTurn(); if (!p) return; ui.mode = null; hint(''); sendAction({ type: 'end', pid: p.id }); };

function selectSlot(i) { ui.slot = ui.slot === i ? null : i; if (ui.mode === 'item') ui.mode = null; refreshHighlights(); renderSide(); }
function useItem(p, slot) {
  const I = itemOf(p.inv[slot]); if (!I) return;
  if (I.slot) { sendAction({ type: 'equip', pid: p.id, slot }); ui.slot = null; return; }
  if (I.target === 'self' || canFreeUse()) { sendAction({ type: 'item', pid: p.id, slot, target: p.id }); ui.slot = null; return; }
  ui.mode = 'item'; hint(I.target === 'enemy' ? `💣 Click an enemy within 5 tiles.` : `${I.icon} Click yourself or an ally standing next to you.`);
  refreshHighlights(); renderSide();
}

function refreshHighlights() {
  const hover = renderer.ui && renderer.ui.hover;
  const r = renderer.ui = { hover }; const p = myTurn();
  if (!p || !ui.mode) return;
  if (ui.mode === 'move') { const reach = helper.reach(p, moveRange(p, S)); r.reach = [...reach.keys()].filter(k => k !== p.x + ',' + p.y); return; }
  if (['atk', 'ability', 'spell', 'finisher', 'bolt'].includes(ui.mode)) {
    const sp = specOf(p, ui.mode);
    r.targets = S.enemies.filter(e => e.alive && cheb(p, e) <= sp.range).map(e => e.id)
      .concat(S.pvp ? S.players.filter(q => q !== p && q.alive && !q.away && cheb(p, q) <= sp.range).map(q => q.id) : []);
    r.range = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (cheb(p, { x, y }) <= sp.range) r.range.push(x + ',' + y);
  }
  if (ui.mode === 'heal') { r.targets = S.players.filter(q => q.alive && !q.away && cheb(p, q) <= 4).map(q => q.id); r.targetColor = '#3fd16b'; }
  if (ui.mode === 'item' && ui.slot != null) {
    const I = itemOf(p.inv[ui.slot]);
    if (I && I.target === 'enemy') r.targets = S.enemies.filter(e => e.alive && cheb(p, e) <= 5).map(e => e.id);
    else if (I) { r.targets = S.players.filter(q => !q.away && (q.alive || I.dead) && cheb(p, q) <= 1).map(q => q.id); r.targetColor = '#3fd16b'; }
  }
}

function tileFromEvent(ev) {
  const rc = $('cv').getBoundingClientRect();
  const v = renderer.view || { z: 1, ox: 0, oy: 0 };
  const cx = v.ox / TS + (ev.clientX - rc.left) / rc.width * COLS / v.z, cy = v.oy / TS + (ev.clientY - rc.top) / rc.height * ROWS / v.z;
  return { x: Math.floor(cx), y: Math.floor(cy), fx: cx, fy: cy };
}
function entityAt(t, ids) {
  if (!S) return null;
  const all = [...S.players.filter(p => !p.away), ...S.enemies.filter(e => e.alive), ...(S.npcs || [])];
  const list = ids ? all.filter(e => ids.includes(e.id)) : all;
  let best = null, bd = matchMedia('(pointer:coarse)').matches ? 1.2 : 0.9; // fingers are bigger than mouse pointers
  for (const e of list) { const d = Math.hypot(e.x + 0.5 - t.fx, e.y + 0.5 - t.fy); if (d < bd) { bd = d; best = e; } }
  return best;
}
function exploreClick(t) {
  const me = myHero(); if (!me) return;
  const e = entityAt(t);
  if (e && e.owner === myOwner) { ui.sel = e.id; renderSide(); hint(`🧍 Now controlling ${e.name}`); return; }
  if (e && e.role) { // a village person
    if (cheb(me, e) <= 1) { openTalk(e.id); return; }
    const r = helper.reach(me, 80); let best = null;
    for (const v of r.values()) if (cheb(v, e) <= 1 && (!best || v.c < best.c)) best = v;
    if (!best) { hint('⚠️ Can\'t reach them'); return; }
    ui.talkTo = e.id; sendAction({ type: 'walk', pid: me.id, x: best.x, y: best.y }); return;
  }
  const r = helper.reach(me, 80);
  if (!r.get(t.x + ',' + t.y)) { hint('⚠️ Can\'t walk there'); return; }
  if (S.exit && t.x === S.exit.x && t.y === S.exit.y) {
    popup(`Leave the village? Next: ${nextText(S)}\n(Make sure everyone finished shopping!)`, true).then(ok => { if (ok) sendAction({ type: 'walk', pid: me.id, x: t.x, y: t.y }); });
    return;
  }
  sendAction({ type: 'walk', pid: me.id, x: t.x, y: t.y });
}
$('cv').addEventListener('click', ev => {
  if (!S) return;
  const t = tileFromEvent(ev);
  if (exploring()) return exploreClick(t);
  if (S.phase !== 'battle') return;
  const p = myTurn();
  if (p && ui.mode === 'move') {
    if ((renderer.ui.reach || []).includes(t.x + ',' + t.y)) { sendAction({ type: 'move', pid: p.id, x: t.x, y: t.y }); ui.mode = null; hint(''); }
    else hint('⚠️ You can only walk to the blue tiles.');
    return;
  }
  if (p && ui.mode && renderer.ui.targets) {
    const e = entityAt(t, renderer.ui.targets);
    if (!e) { hint('⚠️ Click one of the circled targets.'); return; }
    if (ui.mode === 'item') { sendAction({ type: 'item', pid: p.id, slot: ui.slot, target: e.id }); ui.mode = null; ui.slot = null; hint(''); return; }
    if (ui.mode === 'heal') { const C = CLASSES[p.cls]; askRoll({ type: 'heal', pid: p.id, target: e.id }, `💚 Heal ${e.name}`, { dice: C.heal, word: `+ ${Math.floor(p.stats.eng / 2)} healing` }); return; }
    const sp = specOf(p, ui.mode);
    const go = () => askRoll({ type: 'act', pid: p.id, kind: ui.mode, target: e.id }, `${sp.name} → ${e.name}`, sp, p);
    if (e.kind === 'student' && !e.hostile) popup(`${e.name} is a friendly student. They will NOT fight you — they only fight bullies. Hit them anyway?`, true).then(ok => { if (ok) go(); });
    else go();
    return;
  }
  const e = entityAt(t);
  if (p && e && ((e.kind === 'student' && !e.hostile) || e.kind === 'bully') && !S.test) {
    if (cheb(p, e) > 1) { if (e.kind === 'student') hint(`💬 Walk next to ${e.name} to talk to them.`); showInfo(e); return; }
    if ((e.chats || 0) >= 3) { hint(`💬 ${e.name} has nothing more to say.`); return; }
    const msg = e.kind === 'bully' ? `Talk to ${e.name} the bully? (Talking is free — it doesn't use your turn.)`
      : `Talk to ${e.name} the ${e.title}?${e.talked ? '' : ' They\'ll give you a test hint too!'}`;
    popup(msg, true).then(ok => { if (ok) sendAction({ type: 'talk', pid: p.id, target: e.id }); });
    return;
  }
  if (e) showInfo(e);
});
// clicking the trader on any map opens the shop (in battle too — it doesn't use your turn)
$('cv').addEventListener('click', ev => { if (!S || exploring()) return; const e = entityAt(tileFromEvent(ev)); if (e && e.merchant) openMerchant(); }, true);
$('cv').addEventListener('mousemove', ev => {
  if (!S || !S.tiles) return;
  const t = tileFromEvent(ev); renderer.ui.hover = t;
  const e = entityAt(t); if (e) showInfo(e); else $('infoBox').innerHTML = '';
});

// keep the whole map visible: biggest board with the map's shape that fits the free space
function fitBoard() {
  if (!$('game').classList.contains('show')) return;
  const bc = document.body.classList, lc = $('leftCol'), mobile = !bc.contains('forcePC') && (innerWidth <= 900 || bc.contains('forcePhone')), ratio = COLS / ROWS;
  const sideways = innerWidth > innerHeight && innerHeight <= 520; // phone turned sideways: use the whole height
  const w = lc.clientWidth, h = mobile && !sideways ? innerHeight * 0.5 : lc.clientHeight;
  if (!w || !h) return;
  const bw = Math.floor(Math.min(w, h * ratio));
  $('board').style.width = bw + 'px'; $('board').style.height = Math.floor(bw / ratio) + 'px';
}
addEventListener('resize', fitBoard);

// ---------------- FULL SCREEN ----------------
function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
function toggleFull() {
  const el = document.documentElement;
  try {
    if (isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (el.requestFullscreen) { el.requestFullscreen({ navigationUI: 'hide' }).catch(() => fsFail()); setTimeout(() => { if (!isFull()) fsFail(); }, 900); }
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    else fsFail();
  } catch (e) { fsFail(); }
}
function fsFail() { if ($('popup').style.display === 'flex') return; popup('This browser blocked full screen.\nOpen the game in Chrome, Edge or Firefox and press F (or F11).\nOn iPhone/iPad: tap Share → "Add to Home Screen", then open the game from your home screen for full screen.'); }
function fsLabel() { document.querySelectorAll('.fsBtn').forEach(b => b.textContent = isFull() ? '🗗 Exit full screen' : '⛶ Full screen'); setTimeout(fitBoard, 120); }
document.querySelectorAll('.fsBtn').forEach(b => b.onclick = toggleFull);
document.addEventListener('fullscreenchange', fsLabel);
document.addEventListener('webkitfullscreenchange', fsLabel);
document.addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) toggleFull(); });
document.addEventListener('keydown', e => { if ((e.key === 'm' || e.key === 'M') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) toggleMusic(); });
document.addEventListener('keydown', e => { if ((e.key === 'n' || e.key === 'N') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) toggleSfx(); });
let infoTimer = null;
$('cv').addEventListener('mouseleave', () => { $('infoBox').innerHTML = ''; renderer.ui.hover = null; });
function showInfo(e) {
  clearTimeout(infoTimer); infoTimer = setTimeout(() => { $('infoBox').innerHTML = ''; }, 5000);
  if (e.merchant) { $('infoBox').innerHTML = `<b style="font-size:15px">🧳 ${esc(MERCHANT.name)}</b> — traveling trader<br><span class="muted">Click him to sell loot and buy potions (it doesn't use your turn).</span>`; return; }
  if (e.role) { const N = villageNpcsOf(MAPS[S.map])[e.idx]; $('infoBox').innerHTML = `<b style="font-size:15px">${N.icon} ${esc(N.name)}</b> — ${N.sign}<br><span class="muted">Click to walk over and talk.</span>`; return; }
  if (e.kind === 'dragon') {
    const T = TRIBES[e.tribe];
    $('infoBox').innerHTML = `<b style="font-size:15px">🐉 ${e.name}</b> — ${T.el} type · HP ${e.hp}/${e.maxHp} · Armor ${e.ac}<br>
      <b>${T.a1.name}</b>: 3d6+2 (5–20)${T.a1.status ? ', may ' + STATUS[T.a1.status].name.toLowerCase() : ''} · range ${T.a1.range}<br>
      <b>${T.a2.name}</b>: 2d6−2 (0–10) + ${STATUS[T.a2.status].icon} ${STATUS[T.a2.status].name} for 2–5 turns · range ${T.a2.range}${T.a2.aoe ? ' (area)' : ''}<br>
      <span class="muted">Style: ${T.desc}</span>`;
  } else if (e.kind) {
    const P = PEOPLE[e.ptype], d = A => `${A.dice[0]}d${A.dice[1]}${A.dice[2] ? '+' + A.dice[2] : ''}`;
    $('infoBox').innerHTML = `<b style="font-size:15px">${e.kind === 'bully' ? '😈' : '🧑‍🎓'} ${esc(e.name)} the ${P.title}</b> — Lv ${e.lvl} · HP ${e.hp}/${e.maxHp} · Armor ${e.ac}${e.kind === 'student' ? (e.hostile ? ' · 😠 ANGRY' : ' · 🙂 friendly') : ''}<br>
      <b>${P.a1.name}</b>: ${d(P.a1)} · range ${P.a1.range}<br><b>⚡ Power — ${P.a2.name}</b>: ${d(P.a2)}${P.a2.status ? ' + ' + STATUS[P.a2.status].icon + ' ' + STATUS[P.a2.status].name : ''} · range ${P.a2.range}${P.a2.aoe ? ' (area)' : ''}<br>
      <span class="muted">${P.desc}${e.kind === 'student' && !e.hostile ? ' · Walk next to them and click to get a test hint!' : ''}</span>`;
  } else {
    const C = CLASSES[e.cls];
    $('infoBox').innerHTML = `<b style="font-size:15px">${C.icon} ${esc(e.name)}</b> — Lv ${e.lvl} ${C.name} · HP ${e.hp}/${e.maxHp} · MP ${e.mp}/${e.maxMp}<br>
      🗡️ ${itemOf(e.equip.weapon)?.name || '—'} · 🛡️ ${itemOf(e.equip.armor)?.name || '—'} · ✋ ${itemOf(e.equip.offhand)?.name || '—'}${e.pet ? ` · 🐲 ${esc(e.pet.name)} Lv${e.pet.lvl}` : ''}<br>Effects: ${statusList(e)}`;
  }
}

// ---------------- DICE TRAY ----------------
let diceTimer = null, pendingRoll = null;
function diceText(sp, p) {
  if (!sp.dice) return '';
  const bonus = p ? dmgBonus(p, sp.stat) : 0;
  if (sp.word) return `🎲 ${sp.dice[0]}d${sp.dice[1]} ${sp.word}`;
  return `${sp.auto ? '' : '🎲 d20 to hit, then '}${sp.dice[0]}d${sp.dice[1]}${sp.flat ? '+' + sp.flat : ''}${bonus ? ' +' + bonus : ''} damage${sp.hits ? ' ×' + sp.hits + ' hits' : ''}`;
}
function askRoll(action, title, sp, p) {
  pendingRoll = action; clearTimeout(diceTimer);
  const d = $('dice'); d.style.display = 'block';
  d.innerHTML = `<b>${esc(title)}</b><div class="muted">${diceText(sp, p || myTurn())}</div>
    <div style="margin-top:8px"><button class="gold big" id="rollBtn" style="min-width:160px">🎲 ROLL!</button> <button id="rollCancel">Cancel</button></div>`;
  $('rollBtn').onclick = () => { const a = pendingRoll; pendingRoll = null; ui.mode = null; hint(''); refreshHighlights();
    d.innerHTML = `<div class="dies"><div class="die d20 rolling">?</div><div class="die rolling">?</div></div>`;
    diceTimer = setTimeout(() => { d.style.display = 'none'; }, 4000);
    sendAction(a); renderSide(); };
  $('rollCancel').onclick = () => { pendingRoll = null; d.style.display = 'none'; };
}
renderer.onDice = ev => {
  if (pendingRoll) return; // don't cover the player's own roll prompt
  clearTimeout(diceTimer);
  const d = $('dice'); d.style.display = 'block';
  const cls = r => `die ${r.s === 20 ? 'd20' : ''} ${ev.enemy ? 'enemy' : ''}`;
  d.innerHTML = `<b>${ev.enemy ? '⚔️' : '🧍'} ${esc(ev.who)} — ${esc(ev.label)}</b>
    <div class="dies">${ev.rolls.map(r => `<div class="${cls(r)} rolling">?<small>d${r.s}</small></div>`).join('') || '<span class="muted">no dice</span>'}</div><div id="diceRes" class="muted">rolling…</div>`;
  const els = d.querySelectorAll('.die');
  let n = 0;
  const spin = setInterval(() => { els.forEach((el, i) => el.firstChild.textContent = 1 + Math.floor(Math.random() * ev.rolls[i].s)); if (++n > 8) { clearInterval(spin); done(); } }, 65);
  function done() {
    els.forEach((el, i) => { const r = ev.rolls[i]; el.classList.remove('rolling'); el.firstChild.textContent = r.v; if (r.s === 20 && (r.crit || r.v === 20)) el.classList.add('crit'); if (r.s === 20 && r.v === 1) el.classList.add('nat1'); });
    const res = $('diceRes'); if (res) { res.textContent = ev.result; res.className = ''; }
    diceTimer = setTimeout(() => { if (!pendingRoll) d.style.display = 'none'; }, 2600);
  }
};

if (!location.protocol.startsWith('http')) $('btnOnline').title = 'Run start-server.bat on one computer to play online.';
showTitle(); // the very first screen: the title screen


// ---------------- CUTSCENES (cinematic: camera zoom, letterbox, typewriter captions, fire, lightning, shockwaves) ----------------
const cut = { on: false, scenes: [], i: 0, el: 0, last: 0, parts: [], flash: 0, shake: 0, flags: {} };
function csHero() { const me = (S && (S.players.find(p => p.owner === myOwner) || S.players[0])) || heroes[0] || {}; return { id: 'csHero', name: '', cls: null, look: cleanLook(me.look), alive: true, status: {}, x: 0, y: 0 }; }
function csDragon(g, tribe, x, y, sc, t, o = {}) {
  g.save(); g.translate(x, y); g.scale(o.flip ? -sc : sc, sc); if (o.rot) g.rotate(o.rot); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = 30; }
  renderer.drawDragon.call(renderer, g, { id: 'cs' + tribe + (o.n || 0), tribe, status: {}, alive: true, hp: 1, maxHp: 1, name: '', petMini: true, queen: !!o.queen, boss: !!o.boss }, 0, 0, t);
  g.restore();
}
function csPerson(g, look, x, y, sc, t, rot) { g.save(); g.translate(x, y); g.scale(sc, sc); if (rot) g.rotate(rot); renderer.drawPlayer(g, { id: 'csk' + Math.round(x), name: '', cls: null, look, alive: true, status: {}, x: 0, y: 0 }, 0, 0, t, true); g.restore(); }
// particles
function csPart(p) { cut.parts.push(Object.assign({ vx: 0, vy: 0, life: 40, max: p.life || 40, r: 4, c: '#fff' }, p)); }
function csFire(x, y, cols, dir = -1, n = 3) { for (let i = 0; i < n; i++) csPart({ x, y, vx: dir * (4 + Math.random() * 6), vy: (Math.random() - .5) * 3, life: 26, c: cols[i % cols.length], r: 5 + Math.random() * 8, glow: 1, grow: 0.25 }); }
function csEmbers(W, H, cols, n = 1) { for (let i = 0; i < n; i++) csPart({ x: Math.random() * W, y: H + 10, vx: (Math.random() - .5) * 1.2, vy: -1.5 - Math.random() * 2.5, life: 120, c: cols[i % cols.length], r: 1.5 + Math.random() * 2.5, glow: 1 }); }
function csBoom(x, y, cols, power = 1) {
  music.sfx('boom');
  cut.shake = Math.max(cut.shake, 14 * power); cut.flash = Math.max(cut.flash, 0.5 * power);
  csPart({ x, y, ring: 1, life: 30, r: 10, c: cols[0], grow: 9 * power });
  for (let i = 0; i < 40 * power; i++) { const a = Math.random() * 7, v = 2 + Math.random() * 8 * power; csPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 30 + Math.random() * 20, c: cols[i % cols.length], r: 2 + Math.random() * 5, glow: 1 }); }
  for (let i = 0; i < 10; i++) csPart({ x: x + (Math.random() - .5) * 60, y: y + (Math.random() - .5) * 30, vx: (Math.random() - .5), vy: -0.6, life: 80, c: 'rgba(90,90,90,0.5)', r: 14, smoke: 1, grow: 0.4 });
}
function csBeam(g, x1, y1, x2, y2, cols, t, width = 26) { // breath stream
  const a = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
  g.save(); g.translate(x1, y1); g.rotate(a); g.globalCompositeOperation = 'lighter';
  const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, cols[2] || '#fff'); gr.addColorStop(0.4, cols[1]); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, -4);
  for (let x = 0; x <= len; x += 20) g.lineTo(x, -4 - (x / len) * width - Math.sin(t * 30 + x / 15) * 5);
  for (let x = len; x >= 0; x -= 20) g.lineTo(x, 4 + (x / len) * width + Math.sin(t * 27 + x / 13) * 5);
  g.fill(); g.restore();
  if (Math.random() < 0.6) csPart({ x: x2 + (Math.random() - .5) * 30, y: y2 + (Math.random() - .5) * 30, vx: (Math.random() - .5) * 4, vy: -2 - Math.random() * 2, life: 25, c: cols[0], r: 4 + Math.random() * 5, glow: 1 });
}
function csLightning(g, x, y1, y2) {
  g.save(); g.strokeStyle = '#e8e6ff'; g.shadowColor = '#a9a4ff'; g.shadowBlur = 25; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y1);
  let cx = x; for (let y = y1; y < y2; y += 30) { cx += (Math.random() - .5) * 60; g.lineTo(cx, y); } g.stroke(); g.restore();
}
function csSky(g, W, H, top, bot) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function csStars(g, W, H, t) { for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(255,255,255,${0.35 + 0.45 * Math.sin(t * 2 + i)})`; g.fillRect((i * 157) % W, (i * 89) % (H * 0.6), 2, 2); } }
function csClouds(g, W, t, y, col) { g.fillStyle = col; for (let i = 0; i < 6; i++) { const x = ((i * 230 + t * 18) % (W + 300)) - 150; g.beginPath(); g.ellipse(x, y + (i % 3) * 30, 120, 26, 0, 0, 7); g.fill(); } }
function csArena(g, W, H, t, cheer = 1) {
  csSky(g, W, H, '#ff9a4a', '#5b2a1a');
  g.fillStyle = '#4a3726'; g.beginPath(); g.ellipse(W / 2, H / 2 + 30, 480, 270, 0, 0, 7); g.fill();
  for (let i = 0; i < 140; i++) { const a = i / 140 * Math.PI * 2, j = Math.sin(t * 8 * cheer + i) * 3 * cheer;
    g.fillStyle = ['#c9341c', '#ff6b2d', '#f2a33a', '#a52a1a'][i % 4]; g.beginPath(); g.arc(W / 2 + Math.cos(a) * 445, H / 2 + 30 + Math.sin(a) * 245 + j, 9, 0, 7); g.fill(); }
  const gr = g.createRadialGradient(W / 2, H / 2 + 30, 40, W / 2, H / 2 + 30, 400); gr.addColorStop(0, '#f2d79c'); gr.addColorStop(1, '#c9a265');
  g.fillStyle = gr; g.beginPath(); g.ellipse(W / 2, H / 2 + 40, 385, 195, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(120,40,20,0.35)'; g.lineWidth = 4; g.beginPath(); g.ellipse(W / 2, H / 2 + 40, 120, 60, 0, 0, 7); g.stroke();
}
function csTower(g, x, y) { const gr = g.createLinearGradient(x - 40, 0, x + 40, 0); gr.addColorStop(0, '#5a5048'); gr.addColorStop(1, '#8a7e72'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 42, y + 130); g.lineTo(x - 20, y); g.lineTo(x + 20, y); g.lineTo(x + 42, y + 130); g.fill(); }
function csRip(g, x, y, s, t) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (let i = 0; i < 3; i++) { g.save(); g.rotate(t * (0.6 + i * 0.4) * (i % 2 ? -1 : 1)); g.strokeStyle = `rgba(190,130,255,${0.35 - i * 0.08})`; g.lineWidth = 10 - i * 2; g.beginPath(); g.arc(0, 0, 130 + i * 30, 0, 4); g.stroke(); g.restore(); }
  g.fillStyle = '#d9b8ff'; g.shadowColor = '#b46bff'; g.shadowBlur = 50; g.beginPath();
  const pts = [[-170, 0], [-95, -34], [-60, 8], [0, -46], [52, 4], [104, -28], [170, 0], [104, 28], [52, -4], [0, 46], [-60, -8], [-95, 34]];
  pts.forEach(([px, py], i) => i ? g.lineTo(px + Math.sin(t * 9 + i) * 5, py + Math.cos(t * 8 + i) * 5) : g.moveTo(px, py)); g.closePath(); g.fill();
  g.shadowBlur = 0; const gr = g.createRadialGradient(0, 0, 5, 0, 0, 115); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#2a0057');
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 115, 18, 0, 0, 7); g.fill(); g.restore();
}
const KID_LOOKS = [defaultLook('boy'), defaultLook('girl'), { ...defaultLook('girl'), hair: 'pigtails', outfit: '#27ae60', skin: '#8d5524' }, { ...defaultLook('boy'), hair: 'curly', outfit: '#e67e22', skin: '#c68642' }, { ...defaultLook('girl'), hair: 'long', hairColor: '#e8c45c', outfit: '#3b7dd8' }, { ...defaultLook('boy'), hair: 'spiky', hairColor: '#d9433b', outfit: '#8e44ad' }];
const FIRE = ['#ff4500', '#ffae00', '#fff3a0'], ICE = ['#8fd3ff', '#dff4ff', '#ffffff'], MUD = ['#7a5230', '#a77a4b', '#d9c19a'], WATER = ['#2a9df4', '#35d0c0', '#e0ffff'], PURPLE = ['#b46bff', '#e3c9ff', '#ffffff'];
const once = (key, f) => { if (!cut.flags[key]) { cut.flags[key] = 1; f(); } };

const CUTSCENES = {
  invasion: [
    { d: 5, title: 'DAY 5 — NIGHT', cap: 'Day 5 is over. You climb into bed… finally, some sleep.', zoom: 0.08, draw(g, W, H, k, t) {
      g.fillStyle = '#161c36'; g.fillRect(0, 0, W, H);
      g.save(); g.beginPath(); g.rect(620, 70, 220, 170); g.clip(); csSky(g, W, H, '#05081a', '#1b2350'); csStars(g, W, H, t);
      g.fillStyle = '#ffe9a8'; g.shadowColor = '#ffe9a8'; g.shadowBlur = 30; g.beginPath(); g.arc(780, 120, 30, 0, 7); g.fill(); g.shadowBlur = 0;
      if (k > 0.7) { const x = 880 - (k - 0.7) * 1400; csDragon(g, 'sky', x, 170, 0.5, t, { alpha: 0.9 }); } // a shadow crosses the moon…
      g.restore();
      g.strokeStyle = '#4a3a2a'; g.lineWidth = 10; g.strokeRect(620, 70, 220, 170); g.beginPath(); g.moveTo(730, 70); g.lineTo(730, 240); g.stroke();
      const mg = g.createRadialGradient(730, 160, 10, 730, 300, 420); mg.addColorStop(0, 'rgba(160,180,255,0.25)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = mg; g.fillRect(0, 0, W, H);
      g.fillStyle = '#6b4a2a'; g.fillRect(180, 330, 380, 110); g.fillStyle = '#e8e0f0'; g.fillRect(200, 300, 340, 50); g.fillStyle = '#4a6fb0'; g.fillRect(300, 290, 240, 60);
      csPerson(g, csHero().look, 250, 300, 2, 0, -Math.PI / 2);
      g.fillStyle = '#fff'; g.font = 'bold 36px sans-serif'; for (let i = 0; i < 3; i++) { const z = (t * 0.6 + i / 3) % 1; g.globalAlpha = 1 - z; g.fillText('Z', 270 + z * 80 + i * 6, 250 - z * 120); } g.globalAlpha = 1;
      if (k > 0.9) { cut.shake = 6; g.fillStyle = '#ff5050'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.fillText('ROOOAAARR!', W / 2, 140); }
    } },
    { d: 6.5, title: 'THE INVASION', cap: 'CRASH! All the dragon queens and their armies smash through the FRONT DOORS of Yorkson Creek Middle!', zoom: 0.1, draw(g, W, H, k, t) {
      csSky(g, W, H, '#07091f', '#4a2050'); csStars(g, W, H, t); csClouds(g, W, t, 60, 'rgba(40,30,70,0.8)');
      if (Math.random() < 0.025) { cut.flash = 0.6; cut.bolt = { x: Math.random() * W, t: 6 }; }
      if (cut.bolt && cut.bolt.t-- > 0) csLightning(g, cut.bolt.x, 0, 200);
      g.fillStyle = '#7a3b2e'; g.fillRect(140, 200, 680, 300); g.fillStyle = '#5e2c22'; g.fillRect(120, 180, 720, 30);
      for (let y = 220; y < 500; y += 22) for (let x = 140 + (y % 44 ? 0 : 20); x < 820; x += 40) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, y, 38, 2); }
      g.fillStyle = '#fff'; g.font = 'bold 28px sans-serif'; g.textAlign = 'center'; g.fillText('YORKSON CREEK MIDDLE', W / 2, 240);
      for (let i = 0; i < 6; i++) { g.fillStyle = k > 0.35 ? (Math.sin(t * 20 + i) > 0 ? '#ff5a3a' : '#ffd27a') : '#ffe9a8'; g.fillRect(170 + i * 110 + (i > 2 ? 60 : 0), 270, 60, 50); }
      const open = Math.min(1, Math.max(0, (k - 0.32) * 7));
      g.fillStyle = '#ff8a3a'; g.fillRect(420, 360, 120, 140); // fire glow behind the doors
      g.fillStyle = '#8b5a2b'; if (open < 1) { g.fillRect(420, 360, 60 * (1 - open), 140); g.fillRect(540 - 60 * (1 - open), 360, 60 * (1 - open), 140); }
      if (open > 0) { [[-1, 400], [1, 560]].forEach(([d, x0]) => { g.save(); g.translate(x0 + d * open * 160, 430 + open * 50); g.rotate(d * open * 3); g.fillStyle = '#8b5a2b'; g.fillRect(-30, -70, 60, 140); g.restore(); }); }
      if (k > 0.32) once('doors', () => csBoom(480, 430, FIRE, 1.4));
      if (k > 0.32) csEmbers(W, H, FIRE, 2);
      const qs = [['sea', 0, WATER], ['mud', 1, MUD], ['sky', 2, FIRE]];
      qs.forEach(([tr, i, cols]) => { const x = Math.max(560 + i * 130, W + 150 - k * 1200 + i * 170), y = 110 + i * 60 + Math.sin(t * 3 + i) * 10;
        csDragon(g, tr, x, y, 1.5, t, { queen: true, n: i, glow: cols[0] });
        if (k > 0.2 && k < 0.36) csBeam(g, x - 70, y + 10, 480, 420, cols, t, 18); });
      ['night', 'ice', 'sand', 'rain', 'hive', 'silk', 'leaf'].forEach((tr, i) => { const x = -100 + ((k * 900 + i * 140) % (W + 200)), y = 50 + (i % 3) * 45 + Math.sin(t * 4 + i) * 8; csDragon(g, tr, x, y, 0.75, t, { flip: true, n: i + 5 }); });
    } },
    { d: 6.5, title: 'CHAOS IN THE HALLS', cap: 'The dragons attack the students! Kids run screaming down the halls!', zoom: -0.06, draw(g, W, H, k, t) {
      g.fillStyle = '#c9d1d8'; g.fillRect(0, 0, W, H);
      for (let x = -((t * 40) % 50); x < W; x += 50) { g.fillStyle = '#2f6fa8'; g.fillRect(x + 3, 60, 44, 180); g.fillStyle = '#245a88'; g.fillRect(x + 36, 140, 6, 14); g.fillRect(x + 10, 75, 30, 3); g.fillRect(x + 10, 82, 30, 3); }
      g.fillStyle = '#9aa5ad'; g.fillRect(0, 240, W, 10);
      g.fillStyle = `rgba(255,0,0,${0.12 + 0.12 * Math.sin(t * 10)})`; g.fillRect(0, 0, W, H); // alarm lights
      g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; if (Math.sin(t * 10) > 0) g.fillText('🚨 ALARM 🚨', W / 2, 40);
      KID_LOOKS.forEach((L, i) => { const x = W - ((k * 1400 + i * 140) % (W + 200)), y = 380 + (i % 2) * 70 + Math.abs(Math.sin(t * 12 + i)) * -8; csPerson(g, L, x, y, 1.6, t * 3);
        if (Math.random() < 0.015) csPart({ x, y: y - 80, vy: -1, life: 45, txt: pick(['AAAH!', 'RUN!', 'HELP!', 'DRAGONS!']) }); });
      const dx = W + 160 - k * (W + 200);
      csDragon(g, 'sky', dx + 120, 330, 1.6, t, { queen: true, glow: '#ff6b2d' }); csDragon(g, 'mud', dx + 330, 430, 1.3, t, { queen: true, n: 2 }); csDragon(g, 'sea', dx + 520, 300, 1.3, t, { queen: true, n: 3 });
      csBeam(g, dx + 40, 335, dx - 220, 400, FIRE, t, 30);
      if (Math.random() < 0.08) csBoom(dx - 200 + Math.random() * 80, 120 + Math.random() * 100, FIRE, 0.5);
    } },
    { d: 6, title: 'THE RIP', cap: 'Then the sky RIPS open… a hole to another timeline pulls you in!', zoom: 0.15, draw(g, W, H, k, t) {
      csSky(g, W, H, '#100626', '#3e1a6a'); csStars(g, W, H, t);
      const s = 0.3 + Math.min(1, k * 1.4) * 1.0; csRip(g, W / 2, 170, s, t);
      if (Math.random() < 0.08) { cut.flash = 0.3; csLightning(g, W / 2 + (Math.random() - .5) * 400, 0, 170); }
      for (let i = 0; i < 4; i++) { const a = Math.random() * 7, r = 300 + Math.random() * 200; csPart({ x: W / 2 + Math.cos(a) * r, y: 170 + Math.sin(a) * r * 0.6, vx: -Math.cos(a) * 6, vy: -Math.sin(a) * 3.6, life: 45, c: PURPLE[i % 3], r: 2 + Math.random() * 3, glow: 1 }); }
      csPerson(g, csHero().look, W / 2 + Math.sin(t * 3) * 30, 480 - k * 300, 2 - k * 1.3, t, t * 5);
      if (k > 0.92) cut.flash = 1;
    } },
    { d: 6, title: 'ANOTHER TIMELINE', cap: 'You land in the SkyWing Arena… in another timeline. Your weapons, armor, items and dragon are all GONE!', zoom: 0.1, draw(g, W, H, k, t) {
      csArena(g, W, H, t, 1.5); [[200, 110], [760, 110]].forEach(([x, y]) => csTower(g, x, y));
      csDragon(g, 'ice', 200, 100, 0.8, t); csDragon(g, 'rain', 760, 100, 0.8, t, { flip: true });
      const y = Math.min(340, -60 + k * 1000); csPerson(g, csHero().look, W / 2, y, 2, t);
      if (y >= 340) once('land', () => csBoom(W / 2, 370, ['#e8c98a', '#c9a265', '#fff'], 0.9));
      if (k > 0.5) { const a = Math.min(1, (k - 0.5) * 4); g.globalAlpha = a; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(W / 2 - 230, 430, 460, 56); g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('🎒❌  🗡️❌  🛡️❌  🐲❌', W / 2, 470); g.globalAlpha = 1; }
    } },
  ],
  chains: [
    { d: 5, title: 'THE CHAMPION FALLS', cap: 'Pearl crashes onto the sand. The whole arena goes silent…', zoom: 0.12, draw(g, W, H, k, t) {
      csArena(g, W, H, t, 0.1);
      const fallY = 260 + Math.min(1, k * 1.6) * 70; csDragon(g, 'pearl', W / 2 + 60, fallY, 2.2, t, { boss: true, rot: Math.min(1, k * 1.6) * 1.3, glow: '#ffd6ea' });
      if (k > 0.62) once('thud', () => csBoom(W / 2 + 60, 360, ['#f4eefa', '#ffd6ea', '#a8e4f0'], 1.3));
      csPerson(g, csHero().look, 230, 340, 2, t);
      for (let i = 0; i < 2; i++) csPart({ x: W / 2 + 60 + (Math.random() - .5) * 200, y: 300 + Math.random() * 60, vy: -0.5, life: 50, c: ['#ffd6ea', '#a8e4f0'][i], r: 2, glow: 1 });
    } },
    { d: 6, title: 'BREAK THE CHAINS', cap: 'CLANG! The chains holding the prisoners SNAP and fall to the ground!', zoom: 0.08, draw(g, W, H, k, t) {
      csArena(g, W, H, t, 0.3);
      const towers = [[170, 120, 'ice', ICE], [360, 90, 'sand', ['#e5c07b', '#fff1c1']], [600, 90, 'rain', ['#2ecc71', '#f1c40f']], [790, 120, 'hive', ['#f1c40f', '#d35400']]];
      const br = k > 0.3;
      towers.forEach(([x, y, tr, cols], i) => { csTower(g, x, y);
        csDragon(g, tr, x, y - 10 - (br ? Math.min(40, (k - 0.3) * 200) : 0), 0.85, t, { flip: x < W / 2, n: i, glow: br ? cols[0] : null });
        const fall = Math.max(0, k - 0.3) * 700; g.font = '28px sans-serif'; g.textAlign = 'center';
        g.save(); g.translate(x - 22, y + 10 + fall); g.rotate(fall / 60); g.fillText('⛓️', 0, 0); g.restore();
        g.save(); g.translate(x + 22, y + 10 + fall * 1.2); g.rotate(-fall / 50); g.fillText('⛓️', 0, 0); g.restore();
        if (br) once('snap' + i, () => { for (let j = 0; j < 25; j++) { const a = Math.random() * 7; csPart({ x, y, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, life: 25, c: j % 2 ? '#fff' : '#ffd700', r: 2, glow: 1 }); } }); });
      if (br) once('clang', () => { cut.flash = 0.9; cut.shake = 18; });
      if (k > 0.3 && k < 0.45) { g.fillStyle = '#fff'; g.font = 'bold 80px sans-serif'; g.textAlign = 'center'; g.strokeStyle = '#000'; g.lineWidth = 6; g.strokeText('CLANG!', W / 2, 300); g.fillText('CLANG!', W / 2, 300); }
    } },
    { d: 7, title: 'TOTAL CHAOS', cap: 'All the dragons swoop down and fight each other — total CHAOS!', zoom: 0.18, draw(g, W, H, k, t) {
      csArena(g, W, H, t, 2); cut.shake = Math.max(cut.shake, 4);
      const ds = ['ice', 'sand', 'rain', 'hive', 'sky', 'sky', 'night', 'mud', 'sea', 'silk'].map((tr, i) => {
        const a = t * (0.8 + (i % 3) * 0.3) + i * 0.63, r = 140 + (i % 4) * 45; return { tr, x: W / 2 + Math.cos(a) * r * 1.6, y: H / 2 + Math.sin(a) * r * 0.8, f: Math.sin(a) > 0, i }; });
      ds.forEach(d => csDragon(g, d.tr, d.x, d.y, 0.9, t, { flip: d.f, n: d.i }));
      for (let i = 0; i < 3; i++) { const a = ds[(Math.floor(t * 1.5) + i * 3) % ds.length], b = ds[(Math.floor(t * 1.5) + i * 3 + 4) % ds.length];
        const cols = a.tr === 'ice' ? ICE : a.tr === 'sea' ? WATER : a.tr === 'rain' ? ['#9bff5a', '#e9ff7a', '#fff'] : FIRE; csBeam(g, a.x, a.y, b.x, b.y, cols, t, 16); }
      if (Math.random() < 0.06) { const d = pick(ds); csBoom(d.x, d.y, pick([FIRE, ICE, PURPLE]), 0.6); }
      csEmbers(W, H, FIRE, 2);
    } },
    { d: 6, title: 'FREEDOM', cap: 'In the chaos you grab your gear and dive back through the rip. You are FREE!', zoom: 0.12, draw(g, W, H, k, t) {
      csArena(g, W, H, t, 1);
      g.save(); g.translate(820, 280); g.rotate(Math.PI / 2); g.translate(-820, -280); csRip(g, 820, 280, 0.75, t); g.restore();
      for (let i = 0; i < 2; i++) { const a = Math.random() * 7; csPart({ x: 820 + Math.cos(a) * 200, y: 280 + Math.sin(a) * 200, vx: -Math.cos(a) * 5, vy: -Math.sin(a) * 5, life: 40, c: PURPLE[i], r: 2.5, glow: 1 }); }
      const hx = 160 + Math.min(1, k * 1.2) * 660; csPerson(g, csHero().look, hx, 330, 2 * (k > 0.8 ? Math.max(0, (1 - k) / 0.2) : 1), t * 3, k > 0.8 ? t * 6 : 0);
      if (k < 0.8 && Math.random() < 0.5) csPart({ x: hx - 20, y: 370, vx: -1, vy: -0.5, life: 25, c: 'rgba(200,170,110,0.6)', r: 6, smoke: 1, grow: 0.3 });
      csDragon(g, 'sky', 400, 140, 0.8, t); csDragon(g, 'ice', 520, 180, 0.8, t, { flip: true }); csBeam(g, 440, 145, 500, 180, FIRE, t, 10);
      if (k > 0.95) cut.flash = 1;
    } },
  ],
};
// 📱 phones: battle buttons live in a dock at the bottom of the screen
let rotTipShown = false;
function phoneDock() {
  const inB = !!(S && S.phase === 'battle' && $('game').classList.contains('show'));
  document.body.classList.toggle('inBattle', inB);
  const dock = $('actions') && $('actions').closest('.card');
  if (inB && dock && getComputedStyle(dock).position === 'fixed') document.documentElement.style.setProperty('--dockH', (dock.offsetHeight + 6) + 'px');
  if (inB && !rotTipShown && matchMedia('(orientation:portrait) and (max-width:700px)').matches) { rotTipShown = true; if (!load('dnd_rotTip')) { store('dnd_rotTip', 1); hint('📱 Tip: turn your phone sideways for a BIGGER map! Your moves are at the bottom.'); } }
}
addEventListener('resize', () => { if (S) phoneDock(); });
function playCutscene(id, ev) {
  const sc = id === 'talk' ? talkScenes(ev || {}) : CUTSCENES[id]; if (!sc || !sc.length) return;
  if (cut.on) { (cut.queue || (cut.queue = [])).push([id, ev]); return; }
  cut.ev = ev || {};
  const song = id === 'talk' ? talkMusic(ev) : (CS_MUSIC[id] || 'epic'); music.play(song); $('csSong').textContent = '🎵 ' + THEMES[song].name + ' ·';
  Object.assign(cut, { on: true, scenes: sc, i: 0, el: 0, last: performance.now(), parts: [], flash: 0, shake: 0, flags: {}, bolt: null });
  $('cutscene').style.display = 'flex'; $('csCap').textContent = '';
  requestAnimationFrame(cutFrame);
}
function endCutscene() { cut.on = false; $('cutscene').style.display = 'none'; const nx = cut.queue && cut.queue.shift(); if (nx) playCutscene(...(Array.isArray(nx) ? nx : [nx])); else music.play(S ? themeFor(S) : 'menu'); }
function nextScene() { cut.i++; cut.el = 0; cut.parts = []; cut.flags = {}; cut.bolt = null; if (cut.i >= cut.scenes.length) return endCutscene(); }
function cutFrame(now) {
  if (!cut.on) return;
  cut.el += Math.min(0.1, Math.max(0, (now - cut.last) / 1000)); cut.last = now; // paused tabs don't skip scenes
  const sc = cut.scenes[cut.i], el = cut.el, k = Math.min(1, el / sc.d), t = now / 1000;
  const cv = $('csCv'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.textAlign = 'left'; g.clearRect(0, 0, W, H);
  // camera: slow zoom + screen shake
  const z = 1 + (sc.zoom || 0) * (sc.zoom > 0 ? k : k - 1), sx = (Math.random() - .5) * cut.shake, sy = (Math.random() - .5) * cut.shake;
  cut.shake *= 0.88;
  g.translate(W / 2 + sx, H / 2 + sy); g.scale(z, z); g.translate(-W / 2, -H / 2);
  sc.draw(g, W, H, k, t);
  // particles
  for (const p of cut.parts) {
    p.x += p.vx; p.y += p.vy; if (!p.ring && !p.smoke && !p.txt) p.vy += 0.05; p.life--; if (p.grow) p.r += p.grow;
    const a = Math.max(0, p.life / p.max); g.globalAlpha = a;
    if (p.txt) { g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeText(p.txt, p.x, p.y); g.fillText(p.txt, p.x, p.y); }
    else if (p.ring) { g.strokeStyle = p.c; g.lineWidth = 6 * a; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.stroke(); }
    else { if (p.glow) g.globalCompositeOperation = 'lighter'; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }
  }
  g.globalAlpha = 1; cut.parts = cut.parts.filter(p => p.life > 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // white flash
  if (cut.flash > 0.01) { g.fillStyle = `rgba(255,255,255,${cut.flash})`; g.fillRect(0, 0, W, H); cut.flash *= 0.85; }
  // vignette + letterbox bars
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.65); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // drifting magic dust + warm light leak
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) { const px = (i * 97.3 + t * (8 + i % 5 * 3)) % W, py = (i * 53.7 + Math.sin(t * 0.7 + i) * 30 + H) % H, a = 0.25 + 0.25 * Math.sin(t * 2 + i);
    g.fillStyle = `rgba(255,220,160,${a})`; g.beginPath(); g.arc(px, py, 1.2 + (i % 3) * 0.6, 0, 7); g.fill(); }
  const leak = g.createRadialGradient(0, 0, 0, 0, 0, W * 0.5); leak.addColorStop(0, 'rgba(255,150,60,0.10)'); leak.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = leak; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  const bar = 46 * Math.min(1, (cut.i ? 1 : el / 0.6)); g.fillStyle = '#000'; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
  g.fillStyle = 'rgba(245,197,107,0.35)'; g.fillRect(0, bar - 1, W, 1); g.fillRect(0, H - bar, W, 1);
  // rolling credits
  if (sc.roll) {
    const lines = typeof sc.roll === 'function' ? sc.roll() : sc.roll, gap = 38, total = lines.length * gap + H * 0.75;
    const y0 = H - 50 - (el / sc.d) * total;
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(W / 2 - 300, 46, 600, H - 92);
    g.save(); g.beginPath(); g.rect(0, 46, W, H - 92); g.clip(); g.textAlign = 'center';
    lines.forEach((ln, i) => { const y = y0 + i * gap; if (y < 20 || y > H + 20) return;
      const big = ln.startsWith('#'), txt = big ? ln.slice(1) : ln;
      g.font = big ? 'bold 34px Georgia, serif' : '22px Georgia, serif'; g.lineWidth = 5; g.strokeStyle = '#000';
      g.strokeText(txt, W / 2, y); g.fillStyle = big ? '#ffd700' : '#fff'; g.fillText(txt, W / 2, y); });
    g.restore();
  }
  // scene title card
  if (sc.title && el >= 1.7) { const a = Math.min(1, (el - 1.7) / 0.4); g.globalAlpha = a; g.fillStyle = '#ffd700'; g.font = 'bold 22px Georgia, serif'; g.textAlign = 'center'; g.fillText('— ' + sc.title + ' —', W / 2, 31); g.globalAlpha = 1; }
  // big golden title card at the start of a scene
  if (sc.title && el < 1.9) { const a = Math.min(1, el / 0.35, (1.9 - el) / 0.5), y = H / 2 - 10; g.save(); g.globalAlpha = Math.max(0, a); g.textAlign = 'center';
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, y - 46, W, 74);
    g.font = (sc.title.length > 22 ? '900 30px' : '900 42px') + ' Cinzel, Georgia, serif'; const tg = g.createLinearGradient(0, y - 30, 0, y + 10); tg.addColorStop(0, '#fff6d8'); tg.addColorStop(0.5, '#ffd77a'); tg.addColorStop(1, '#d6801e');
    g.shadowColor = 'rgba(255,120,30,0.8)'; g.shadowBlur = 18; g.fillStyle = tg; g.fillText(sc.title, W / 2, y + 4); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(245,197,107,0.7)'; g.lineWidth = 1.5; const tw = Math.min(W * 0.45, g.measureText(sc.title).width / 2 + 40);
    g.beginPath(); g.moveTo(W / 2 - tw - 80, y + 18); g.lineTo(W / 2 - tw, y + 18); g.moveTo(W / 2 + tw, y + 18); g.lineTo(W / 2 + tw + 80, y + 18); g.stroke(); g.restore(); }
  // progress dots
  for (let i = 0; i < cut.scenes.length; i++) { g.fillStyle = i === cut.i ? '#ffd77a' : i < cut.i ? 'rgba(255,215,120,0.5)' : 'rgba(255,255,255,0.25)'; g.beginPath(); g.arc(W - 20 - (cut.scenes.length - 1 - i) * 16, H - 23, i === cut.i ? 5 : 3.5, 0, 7); g.fill(); }
  // fade in / out
  const fade = Math.min(1, el / 0.45, (sc.d - el) / 0.45); if (fade < 1) { g.fillStyle = `rgba(0,0,0,${1 - Math.max(0, fade)})`; g.fillRect(0, 0, W, H); }
  // typewriter caption
  const n = Math.min(sc.cap.length, Math.floor(Math.max(0, el - 0.3) * 40)), txt = sc.cap.slice(0, n);
  if ($('csCap').textContent !== txt) $('csCap').textContent = txt;
  const who = sc.who || ''; if ($('csWho').textContent !== who) $('csWho').textContent = who;
  $('csMore').classList.toggle('on', n >= sc.cap.length);
  if (el >= sc.d) nextScene();
  requestAnimationFrame(cutFrame);
}
renderer.onCutscene = playCutscene;
$('csSkip').onclick = () => endCutscene();
function cutTap() { // tap once: show all the words · tap again: next scene
  if (!cut.on) return; const sc = cut.scenes[cut.i], full = 0.3 + sc.cap.length / 40;
  if (cut.el < full) cut.el = Math.min(sc.d - 0.5, full + 0.05); else nextScene();
}
$('csCv').onclick = cutTap;
document.querySelector('.csBox').onclick = cutTap;


// ---------------- DIFFICULTY PICKER ----------------
function curDiff() { const d = load('dnd_diff'); return DIFFICULTY[d] ? d : 'normal'; }
function renderDiff() {
  const cur = curDiff();
  $('diffPick').innerHTML = '<b>Difficulty:</b> ' + Object.entries(DIFFICULTY).map(([k, D]) =>
    `<button class="diffBtn ${k === cur ? 'on' : ''} d_${k}" data-d="${k}" title="${esc(D.desc)}">${D.icon} ${D.name}</button>`).join('') +
    `<div class="muted" style="width:100%">${esc(DIFFICULTY[cur].desc)}</div>`;
  $('diffPick').querySelectorAll('button').forEach(b => b.onclick = () => { store('dnd_diff', b.dataset.d); renderDiff(); });
}


// ---------------- WATCH MODE: a bot hero plays the whole game ----------------
const watch = { on: false, speed: 4, timer: null, stuck: 0, key: '', village: 0 };
function makeBotHero() {
  const cls = 'paladin', st = { ...CLASSES[cls].base };
  st.str += 7; st.res += 7; st.spd += 4; st.eng += 2;
  return { name: 'Hero Bot', cls, stats: st, look: { gender: 'girl', skin: '#e0ac69', hairColor: '#e8c45c', hair: 'ponytail', outfit: '#2980b9', hat: 'helmet' } };
}
function startWatch() {
  stopWatch();
  const saved = heroes; heroes = [makeBotHero()];
  mode = 'single'; watch.on = true; startLocal(); heroes = saved;
  watch.stuck = 0; watch.village = 0;
  maxOutBot(engine.s.players[0]); engine.changed();
  $('watchBar').style.display = 'flex'; setWatchSpeed(watch.speed);
  hint('🎬 Sit back and watch! The bot plays every turn. Use the speed buttons or ⏹ Stop to go back.');
  watch.timer = setTimeout(watchTick, 1200);
}
function stopWatch() { watch.on = false; clearTimeout(watch.timer); if (engine) engine.speed = 1; const b = $('watchBar'); if (b) b.style.display = 'none'; }
function maxOutBot(p) { // the Watch Mode hero has the max of EVERYTHING and can hit anywhere on the map
  for (const k in p.stats) p.stats[k] = 40;
  p.lvl = 20; p.points = 0; p.unlimited = true; p.gold = 9999;
  p.equip = { weapon: 'w_laser', armor: 'a_scale:' + ITEMS.a_scale.dur, offhand: 'o_tower', pants: 'p_dragon', boots: 'b_swift' };
  p.pet = { type: 'battle', name: 'Titan', tribe: 'night', lvl: PET_MAX };
  p.inv = p.inv.map((x, i) => i < 6 ? 'elixir' : x);
  engine.recalc(p); p.hp = p.maxHp; p.mp = p.maxMp; p.god = 6;
}
function setWatchSpeed(sp) { watch.speed = sp; if (engine) engine.speed = watch.on ? sp * 3 : 1; document.querySelectorAll('#watchBar button[data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp === sp)); }
document.querySelectorAll('#watchBar button[data-sp]').forEach(b => b.onclick = () => setWatchSpeed(+b.dataset.sp));
$('watchStop').onclick = () => { stopWatch(); goMenu(); };
$('btnWatch').onclick = () => startWatch();

function botGoalTile(p, s) {
  const M = MAPS[s.map];
  if (s.exit && s.exitOpen) return { goal: s.exit, want: 0 };
  { const T = (s.pickups || []).find(q => q.kind === 'tool'); if (T) return { goal: T, want: 0 }; } // 🧰 story tool first
  if (M && M.type === 'school') {
    const doors = s.doors.filter(d => !d.passed);
    if (doors.length) return { goal: doors.reduce((a, b) => cheb(p, a) <= cheb(p, b) ? a : b), want: 0, door: true };
  }
  const hs = s.enemies.filter(e => e.alive && e.hostile);
  if (!hs.length) return s.exit ? { goal: s.exit, want: 0 } : null;
  const t = hs.reduce((a, b) => cheb(p, a) <= cheb(p, b) ? a : b), r = CLASSES[p.cls].atk.range;
  return { goal: t, want: r > 1 ? Math.min(r, 3) : 1 };
}
function botMove(p, s) {
  const g = botGoalTile(p, s); if (!g) return null;
  const r = engine.reach(p, moveRange(p, s)); let best = null, bs = 1e9;
  for (const v of r.values()) {
    if (v.c === 0 && g.door && cheb(v, g.goal) === 0) continue; // step off a door to retry the test next turn
    const d = cheb(v, g.goal); let sc = Math.abs(d - g.want) * 10 + v.c * 0.1;
    if (s.exit && !s.exitOpen && v.x === s.exit.x && v.y === s.exit.y) sc += 50;
    if (sc < bs) { bs = sc; best = v; }
  }
  if (!best || (best.x === p.x && best.y === p.y)) return null;
  return { type: 'move', pid: p.id, x: best.x, y: best.y };
}
function botAct(p, s) {
  const hs = s.enemies.filter(e => e.alive && e.hostile), school = MAPS[s.map] && MAPS[s.map].type === 'school';
  // drink a potion when low
  if (!p.itemUsed && p.hp < p.maxHp * 0.35) { const i = p.inv.findIndex(x => iid(x) === 'potion' || iid(x) === 'elixir'); if (i >= 0) return { type: 'item', pid: p.id, slot: i, target: p.id }; }
  if (p.acted) return null;
  if (p.hp < p.maxHp * 0.45 && p.mp >= 3) return { type: 'heal', pid: p.id, target: p.id };
  if (p.god >= 6 && (hs.length >= 2 || hs.some(e => e.chief))) return { type: 'god', pid: p.id };
  if (knows(p, 'groupheal', s) && p.mp >= 6 && s.players.filter(q => q.alive && q.hp < q.maxHp * 0.5).length >= 2) return { type: 'act', pid: p.id, kind: 'groupheal' };
  const opts = ['finisher', 'spell', 'ability', 'bolt', 'atk'].map(k => [k, abilitySpec(p, k)])
    .filter(([k, sp]) => sp && knows(p, k, s) && (!sp.target || sp.target === 'enemy') && p.mp >= (sp.mp || 0) && !(school && sp.aoe));
  const usable = opts.map(([k, sp]) => [k, sp, hs.filter(e => p.unlimited || cheb(p, e) <= sp.range)]).filter(o => o[2].length);
  if (!usable.length) return null;
  const pickO = usable.find(o => o[0] === 'finisher') || usable.find(o => o[0] !== 'atk' && Math.random() < 0.5) || usable[usable.length - 1];
  const t = pickO[2].reduce((a, b) => (a.chief ? a : b.chief ? b : a.hp <= b.hp ? a : b));
  return { type: 'act', pid: p.id, kind: pickO[0], target: t.id };
}
function botAction() {
  const s = S; if (!s) return null;
  const mine = s.players.filter(p => p.owner === 'local');
  if (s.phase === 'levelup') {
    const p = mine.find(q => q.points > 0); if (!p) return { type: 'force' };
    const d = { ...p.stats }, order = ['str', 'res', 'str', 'spd', 'res', 'eng', 'str', 'res', 'lck', 'spd'];
    for (let i = 0; i < p.points; i++) d[order[i % order.length]]++;
    return { type: 'alloc', pid: p.id, stats: d };
  }
  if (s.phase === 'clear') return { type: 'next' };
  if (s.phase === 'over') return { type: 'retry' };
  if (s.phase === 'theend') return { type: 'keepgoing' };
  if (s.phase === 'choice' && s.choice) return { type: 'choose', k: CHOICES[s.choice].opts[0].k };
  if (s.phase === 'explore') {
    const p = mine[0]; if (!p) return null;
    if (watch.village === 0) { watch.village = 1; return { type: 'rest', pid: p.id }; }
    return { type: 'walk', pid: p.id, x: s.exit.x, y: s.exit.y };
  }
  if (s.phase !== 'battle') return null;
  watch.village = 0;
  if (s.test) { const p = mine.find(q => q.id === s.test.pid); const q = s.test.qs[s.test.i]; if (!p || !q) return null;
    const right = Math.random() < 0.85; let c = q.c; if (!right) c = [0, 1, 2, 3].filter(i => i !== q.c && i !== q.hide)[0];
    return { type: 'answer', pid: p.id, choice: c }; }
  if (s.side !== 'players') return null;
  const p = s.players.find(q => q.id === s.order[s.cur]); if (!p || p.owner !== 'local') return null;
  if (!p.moved) { const m = botMove(p, s); if (m) return m; }
  const a = botAct(p, s); if (a) return a;
  return { type: 'end', pid: p.id };
}
function watchTick() {
  if (!watch.on) return;
  if (!engine || !S) { stopWatch(); return; }
  const delay = 260 / watch.speed;
  if (engine) engine.speed = watch.speed * 3;
  if (S.phase === 'victory') { hint('🏆 The bot beat the game! Now it\'s YOUR turn — press ⏹ Stop and play Story Mode.'); watch.timer = setTimeout(watchTick, 3000); return; }
  if (cut.on) { cut.queue = []; endCutscene(); } // Watch Mode skips cutscenes to stay fast
  if ($('popup').style.display === 'flex') $('popup').style.display = 'none';
  const a = botAction();
  if (a) {
    const p = S.players[0];
    const k = [S.phase, S.round, S.cur, S.side, p && p.x, p && p.y, p && p.moved, p && p.acted, S.test && S.test.i].join('|');
    watch.stuck = k === watch.key ? watch.stuck + 1 : 0; watch.key = k;
    const err = watch.stuck > 6 && S.phase === 'battle' && S.side === 'players' ? sendAction({ type: 'end', pid: S.order[S.cur] }) : sendAction(a);
    if (err && a.type !== 'end' && S && S.phase === 'battle' && S.side === 'players' && a.type !== 'answer') watch.stuck += 2;
  }
  watch.timer = setTimeout(watchTick, delay);
}


// ---------------- SPECTATE WHEN YOU DIE: watch the world and follow your friends ----------------
const specView = { follow: null, auto: true, zoom: true, cur: null, was: false };
function specActive() {
  if (!S || S.phase !== 'battle') return false;
  if (spectating) return true;
  const mine = S.players.filter(p => p.owner === myOwner && !p.away);
  return mine.length > 0 && mine.every(p => !p.alive) && S.players.some(p => p.alive && !p.away);
}
function specTargets() { return S.players.filter(p => p.alive && !p.away); }
function updateSpec() {
  const on = specActive(), bar = $('specBar');
  if (on && !specView.was && !spectating) hint('💀 You fell! You are now spectating your friends. You come back in the next area — or when a friend uses God Power.');
  if (!on && specView.was && $('hint').textContent.startsWith('💀 You fell')) hint('');
  specView.was = on;
  bar.style.display = on ? 'flex' : 'none';
  if (!on) { renderer.cam = null; return; }
  const ts = specTargets(), aliveId = id => ts.some(p => p.id === id) || S.enemies.some(e => e.id === id && e.alive);
  let id = specView.follow;
  if (specView.auto) { const act = S.side === 'players' ? S.order[S.cur] : S.active; if (act && aliveId(act)) id = act; }
  if (!id || !aliveId(id)) id = ts[0] ? ts[0].id : null;
  specView.cur = id;
  renderer.cam = id ? { id, zoom: specView.zoom ? 1.7 : 1 } : null;
  const t = S.players.find(p => p.id === id) || S.enemies.find(e => e.id === id);
  $('specTitle').textContent = spectating ? '👀 SPECTATING' : '💀 You fell — 👀 spectating';
  $('specWho').innerHTML = !t ? '' : t.owner !== undefined ? `${CLASSES[t.cls].icon} <b>${esc(t.name)}</b> ❤️${t.hp}/${t.maxHp}` : `${enemyLabel(t)} ❤️${t.hp}/${t.maxHp}`;
  $('specAuto').classList.toggle('on', specView.auto); $('specZoom').classList.toggle('on', specView.zoom);
}
function specCycle(d) {
  const ts = specTargets(); if (!ts.length) return;
  const i = ts.findIndex(p => p.id === specView.cur);
  specView.follow = ts[(i + d + ts.length) % ts.length].id; specView.auto = false; updateSpec();
}
$('specPrev').onclick = () => specCycle(-1);
$('specNext').onclick = () => specCycle(1);
$('specAuto').onclick = () => { specView.auto = !specView.auto; if (!specView.auto) specView.follow = specView.cur; updateSpec(); };
$('specZoom').onclick = () => { specView.zoom = !specView.zoom; updateSpec(); };


// ---------- opening + mud-fall cutscenes ----------
function csShip(g, x, y, sc, t, tilt = 0) {
  g.save(); g.translate(x, y); g.scale(sc, sc); g.rotate(tilt + Math.sin(t * 1.5) * 0.03);
  g.fillStyle = '#5a3418'; g.beginPath(); g.moveTo(-120, 0); g.lineTo(130, 0); g.lineTo(95, 45); g.lineTo(-95, 45); g.closePath(); g.fill();
  g.fillStyle = '#7a4a24'; g.fillRect(-120, -8, 250, 10);
  g.fillStyle = '#3a220e'; g.fillRect(-6, -150, 8, 150); g.fillRect(-70, -100, 6, 100);
  g.fillStyle = '#efe6d0'; g.beginPath(); g.moveTo(2, -145); g.quadraticCurveTo(60, -95, 2, -40); g.fill();
  g.beginPath(); g.moveTo(-64, -95); g.quadraticCurveTo(-25, -65, -64, -30); g.fill();
  g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(2, -150); g.lineTo(30, -142); g.lineTo(2, -134); g.fill();
  g.restore();
}
function csSea(g, W, H, y0, col, t) {
  g.fillStyle = col; g.fillRect(0, y0, W, H - y0);
  g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2;
  for (let i = 0; i < 7; i++) { g.beginPath(); for (let x = 0; x <= W; x += 16) g.lineTo(x, y0 + 10 + i * 30 + Math.sin(x / 40 + t * 2 + i) * 6); g.stroke(); }
}
function csRain(W, H, n = 4) { for (let i = 0; i < n; i++) csPart({ x: Math.random() * W, y: -10, vx: -3, vy: 14, life: 50, c: 'rgba(180,200,255,0.55)', r: 1.3 }); }
const MUDS = ['#5b3a1e', '#7a5230', '#a77a4b'];
CUTSCENES.intro = [
  { d: 5.5, title: 'WAKE UP', cap: 'Ugh… you wake up on the wet deck of a ship, in the middle of a storm. How did you get here?', zoom: 0.06, draw(g, W, H, k, t) {
    csSky(g, W, H, '#0a0f24', '#24324f'); csClouds(g, W, t, 50, 'rgba(60,60,90,0.9)');
    if (Math.random() < 0.02) cut.flash = 0.5;
    csSea(g, W, H, 250, '#0b3d62', t);
    g.fillStyle = '#6b4626'; g.beginPath(); g.moveTo(0, 330); g.lineTo(W, 300); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    for (let i = 0; i < 12; i++) { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(i * 90, 330 - i * 2.5); g.lineTo(i * 90 - 120, H); g.stroke(); }
    g.fillStyle = '#4a2e14'; g.fillRect(0, 300, W, 14); for (let x = 20; x < W; x += 70) g.fillRect(x, 260, 10, 50);
    csRain(W, H, 5);
    const open = Math.min(1, Math.max(0, k < 0.3 ? k / 0.3 * 0.5 : k < 0.4 ? 0.5 - (k - 0.3) * 5 : (k - 0.4) / 0.35)); // blink… blink… open
    const lid = (1 - open) * H / 2; g.fillStyle = '#000'; g.fillRect(0, 0, W, lid); g.fillRect(0, H - lid, W, lid);
    if (open < 1) { g.filter = 'none'; }
  } },
  { d: 5.5, title: 'SOMETHING IN THE WATER', cap: 'Something HUGE rises out of the waves next to the ship…', zoom: 0.1, draw(g, W, H, k, t) {
    csSky(g, W, H, '#070b1c', '#1f2c48'); csClouds(g, W, t, 40, 'rgba(50,50,80,0.9)');
    if (Math.random() < 0.04) { cut.flash = 0.4; cut.bolt = { x: 200 + Math.random() * 600, t: 5 }; }
    if (cut.bolt && cut.bolt.t-- > 0) csLightning(g, cut.bolt.x, 0, 250);
    csSea(g, W, H, 300, '#08304d', t); csShip(g, 260, 330, 1.1, t);
    const rise = Math.min(1, k * 1.3); csDragon(g, 'sea', 700, 470 - rise * 260, 2.4, t, { glow: '#35d0c0' });
    for (let i = 0; i < 3; i++) csPart({ x: 620 + Math.random() * 160, y: 330, vx: (Math.random() - .5) * 3, vy: -3 - Math.random() * 3, life: 30, c: '#bfefff', r: 3 });
    csSea(g, W, H, 380, 'rgba(8,48,77,0.85)', t + 1); csRain(W, H, 4);
  } },
  { d: 4.5, title: 'CHOMP?!', cap: 'The SeaWing opens its jaws… it\'s going to EAT you!', zoom: 0.2, draw(g, W, H, k, t) {
    csSky(g, W, H, '#1a0610', '#3d1020');
    const s = 2 + k * 3.2; csDragon(g, 'sea', W / 2 + 40, H / 2 - 30 + k * 40, s, t, { glow: '#ff3030' });
    cut.shake = Math.max(cut.shake, 3 + k * 10);
    g.fillStyle = `rgba(255,0,0,${0.15 + 0.15 * Math.sin(t * 12)})`; g.fillRect(0, 0, W, H);
    csPerson(g, csHero().look, W / 2 - 220, 440, 2.2, t, -0.2);
    if (k > 0.55) { g.font = 'bold 90px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 8; g.strokeText('CHOMP?!', W / 2, 150); g.fillText('CHOMP?!', W / 2, 150); }
  } },
  { d: 6, title: 'THE SCAVENGER', cap: 'A golden light bursts out of you! The gods chose YOU — the Scavenger — to balance the world. Now FIGHT!', zoom: 0.08, draw(g, W, H, k, t) {
    once('gold', () => { cut.flash = 1; cut.shake = 20; csBoom(W / 2, 330, ['#ffd700', '#fff3a0', '#ffffff'], 1.6); });
    csSky(g, W, H, '#2a1a05', '#6a4a10');
    g.save(); g.translate(W / 2, 330); g.rotate(t * 0.4); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = `rgba(255,215,0,${0.12 + 0.06 * Math.sin(t * 3 + i)})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(-40, -700); g.lineTo(40, -700); g.fill(); } g.restore();
    csDragon(g, 'sea', W / 2 + 200 + k * 500, 220 - k * 120, 1.8 - k * 0.8, t, { rot: k * 4, alpha: 1 - k * 0.6 });
    g.save(); g.shadowColor = '#ffd700'; g.shadowBlur = 40; csPerson(g, csHero().look, W / 2, 340, 2.6, t); g.restore();
    csEmbers(W, H, ['#ffd700', '#fff3a0'], 2);
    if (k > 0.6) { g.font = 'bold 54px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#ffd700'; g.strokeStyle = '#3a2408'; g.lineWidth = 6; g.strokeText('⚔️ FIGHT! ⚔️', W / 2, 140); g.fillText('⚔️ FIGHT! ⚔️', W / 2, 140); }
  } },
];
CUTSCENES.mudfall = [
  { d: 5, title: 'LAND HO!', cap: 'The SeaWing Queen is beaten! The storm calms, and the ship drifts toward land…', zoom: 0.08, draw(g, W, H, k, t) {
    csSky(g, W, H, '#ff9a6b', '#ffd9a0'); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(480, 300, 60, 0, 7); g.fill();
    csSea(g, W, H, 300, '#2a6f97', t);
    g.fillStyle = '#4e5d2a'; g.beginPath(); g.moveTo(700, 300); g.quadraticCurveTo(780, 240, W, 230); g.lineTo(W, H); g.lineTo(650, H); g.fill();
    g.fillStyle = '#5b3a1e'; g.beginPath(); g.ellipse(820, 360, 120, 25, 0, 0, 7); g.fill();
    csShip(g, 160 + k * 420, 330, 1, t);
  } },
  { d: 4.5, title: 'CRASH!', cap: 'CRUNCH! The ship slams into the muddy shore!', zoom: 0.14, draw(g, W, H, k, t) {
    csSky(g, W, H, '#ff9a6b', '#ffd9a0'); csSea(g, W, H, 300, '#2a6f97', t);
    g.fillStyle = '#4e5d2a'; g.beginPath(); g.moveTo(700, 300); g.quadraticCurveTo(780, 240, W, 230); g.lineTo(W, H); g.lineTo(650, H); g.fill();
    const x = 580 + Math.min(1, k * 3) * 90; csShip(g, x, 330, 1, t, k > 0.33 ? -0.18 : 0);
    if (k > 0.33) once('crash', () => { csBoom(720, 320, ['#7a4a24', '#5a3418', '#c9a265'], 1.5); for (let i = 0; i < 20; i++) csPart({ x: 720, y: 320, vx: (Math.random() - .3) * 12, vy: -5 - Math.random() * 8, life: 60, c: '#7a4a24', r: 4 }); });
    if (k > 0.33 && k < 0.5) { g.font = 'bold 84px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 7; g.strokeText('CRUNCH!', W / 2, 140); g.fillText('CRUNCH!', W / 2, 140); }
  } },
  { d: 5, title: 'SPLAT', cap: 'You go flying off the deck… and land SPLAT, face-first in the mud!', zoom: 0.1, draw(g, W, H, k, t) {
    csSky(g, W, H, '#a7c5d8', '#d9e8c0');
    g.fillStyle = '#56632f'; g.fillRect(0, 380, W, H);
    g.fillStyle = '#5b3a1e'; g.beginPath(); g.ellipse(720, 430, 200, 45, 0, 0, 7); g.fill(); g.fillStyle = '#6e4826'; g.beginPath(); g.ellipse(700, 420, 120, 22, 0, 0, 7); g.fill();
    csShip(g, 150, 340, 0.9, t, -0.18);
    const a = Math.min(1, k * 1.5), hx = 200 + a * 520, hy = 260 - Math.sin(a * Math.PI) * 220 + a * 160;
    if (a < 1) csPerson(g, csHero().look, hx, hy, 1.8, t, a * 9);
    else { once('splat', () => { cut.shake = 16; for (let i = 0; i < 50; i++) { const an = -Math.random() * Math.PI; csPart({ x: 720, y: 420, vx: Math.cos(an) * (3 + Math.random() * 8), vy: Math.sin(an) * (4 + Math.random() * 9), life: 50, c: pick(MUDS), r: 3 + Math.random() * 6 }); } });
      g.save(); g.beginPath(); g.rect(0, 0, W, 420); g.clip(); csPerson(g, csHero().look, 720, 440, 1.8, t); g.restore();
      g.font = 'bold 84px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#d9b48a'; g.strokeStyle = '#3a220e'; g.lineWidth = 7; if (k < 0.85) { g.strokeText('SPLAT!', W / 2, 140); g.fillText('SPLAT!', W / 2, 140); } }
  } },
  { d: 6, title: 'LOOK UP…', cap: 'You wipe the mud out of your eyes and look up… MudWings. LOTS of MudWings.', zoom: -0.12, draw(g, W, H, k, t) {
    csSky(g, W, H, '#5d6b3a', '#2f3a1c');
    [[200, 150, 1.9, 0], [480, 110, 2.3, 1], [760, 150, 1.9, 2], [340, 260, 1.5, 3], [640, 260, 1.5, 4]].forEach(([x, y, s, i]) =>
      csDragon(g, 'mud', x, y + Math.sin(t * 2 + i) * 6 - Math.min(1, k * 2) * 20, s, t, { flip: x < W / 2, n: i, alpha: Math.min(1, k * 3 - i * 0.25) }));
    g.fillStyle = '#5b3a1e'; g.fillRect(0, 420, W, H);
    g.save(); g.beginPath(); g.rect(0, 0, W, 450); g.clip(); csPerson(g, { ...csHero().look, outfit: '#6b4a2a' }, W / 2, 470, 2.4, t); g.restore();
    g.fillStyle = 'rgba(91,58,30,0.65)'; g.beginPath(); g.ellipse(W / 2, 450, 70, 16, 0, 0, 7); g.fill();
    if (k > 0.55) { g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 6; g.strokeText('…uh oh.', W / 2, 400); g.fillText('…uh oh.', W / 2, 400); }
  } },
];


// ---------------- DRAGON AREA: all your dragons — switch, rename, tricks ----------------
function renderDragons(me) {
  const box = $('dragonArea'); if (!box) return;
  const all = me.pet ? [{ d: me.pet, idx: 'active' }] : [];
  (me.pets || []).forEach((d, i) => all.push({ d, idx: i }));
  if (!all.length) { box.innerHTML = '<b>🐉 My Dragons</b><div class="muted">No dragons yet — buy an egg from Dragon Keeper Ash in the village and hatch it!</div>'; return; }
  const sig = JSON.stringify([me.id, me.pet, me.pets]);
  if (box.dataset.sig === sig) return; box.dataset.sig = sig;
  box.innerHTML = `<b>🐉 My Dragons</b> <span class="muted">(${all.length}/6)</span>` + all.map(({ d, idx }) => `
    <div class="dr ${idx === 'active' ? 'act' : ''}"><canvas width="44" height="36" data-tribe="${d.tribe}"></canvas>
      <div style="flex:1;min-width:90px"><b>${esc(d.name)}</b> ${idx === 'active' ? '⭐' : ''}<br><span class="muted">${PETS[d.type].name} · ${TRIBES[d.tribe] ? TRIBES[d.tribe].name : ''} · Lv ${d.lvl}${d.evo ? ' ✨Elder' : ''}${d.lvl < PET_MAX ? ` · XP ${d.xp || 0}/${60 * d.lvl}` : ''}${d.lvl >= RIDE_LVL ? ' · 🐉 rideable' : ''}</span></div>
      <button data-rn="${idx}" title="Rename">✏️</button><button data-free="${idx}" title="Set this dragon free">🕊️</button>
      ${idx === 'active' ? '<button data-tr="fire" title="Breathe fire">🔥</button><button data-tr="spin" title="Loop-de-loop">🌀</button><button data-tr="love" title="Snuggle">❤️</button><button data-tr="fly" title="Fly around you">🕊️</button>'
        : `<button data-sw="${idx}" title="Make this your active dragon">⭐ Use</button>`}</div>`).join('');
  box.querySelectorAll('canvas').forEach(cv => { const g = cv.getContext('2d'); g.translate(22, 20); g.scale(0.32, 0.32);
    renderer.drawDragon.call(renderer, g, { id: 'da' + cv.dataset.tribe, tribe: cv.dataset.tribe, status: {}, alive: true, hp: 1, maxHp: 1, name: '', petMini: true }, 0, 0, 0); });
  box.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => sendAction({ type: 'pettrick', pid: me.id, trick: b.dataset.tr }));
  box.querySelectorAll('[data-free]').forEach(b => b.onclick = () => { const idx = b.dataset.free, d = idx === 'active' ? me.pet : me.pets[+idx];
    popup(`🕊️ Set ${d.name} free?\n${d.name} will fly back to the wild forever (and leave you a goodbye gift). You can't undo this!`, true).then(ok => { if (ok) { const err = sendAction({ type: 'petfree', pid: me.id, idx }); if (err) hint('⚠️ ' + err); } }); });
  box.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => sendAction({ type: 'petswitch', pid: me.id, idx: +b.dataset.sw }));
  box.querySelectorAll('[data-rn]').forEach(b => b.onclick = () => { const idx = b.dataset.rn, d = idx === 'active' ? me.pet : me.pets[+idx];
    askText(`✏️ New name for ${d.name}:`, d.name).then(nm => { if (nm) sendAction({ type: 'petname', pid: me.id, idx, name: nm }); }); });
}
function askText(msg, def) {
  return new Promise(res => {
    const box = $('popup');
    box.innerHTML = `<div class="card"><p style="font-size:16px">${esc(msg)}</p><input id="popIn" maxlength="14" value="${esc(def || '')}" style="font-size:18px;width:220px"><br><br>
      <button class="gold" id="popOk">OK</button> <button id="popNo">Cancel</button></div>`;
    box.style.display = 'flex'; const inp = $('popIn'); inp.focus(); inp.select();
    const done = v => { box.style.display = 'none'; res(v); };
    $('popOk').onclick = () => done(inp.value.trim()); $('popNo').onclick = () => done(null);
    inp.onkeydown = e => { if (e.key === 'Enter') done(inp.value.trim()); if (e.key === 'Escape') done(null); };
  });
}

// ---------------- SAVE YOUR ACCOUNT (unlocked after the first storyline: the SeaWing Queen) ----------------
function saveUnlocked() { return S && mode === 'single' && !watch.on && !S.arena && (S.queens || []).length >= 1; }
function allSaves() { return load('dnd_saves') || {}; }
function saveNow(quiet) {
  if (!saveUnlocked() || !engine || !['battle', 'explore', 'clear', 'levelup', 'theend'].includes(S.phase)) return false;
  const st = JSON.parse(JSON.stringify(engine.s)); st.fx = []; st.log = st.log.slice(-30);
  if (st.phase === 'battle' && st.snapshot) { /* save a clean start of this area so loading is fair */ st.players = JSON.parse(st.snapshot); st.restart = true; }
  const name = (S.players[0] && S.players[0].name) || 'Hero', saves = allSaves();
  saves[name] = { state: st, at: Date.now(), where: `${MAPS[S.map].icon} ${MAPS[S.map].name} — ${S.stageName}`, lvl: S.players[0] ? S.players[0].lvl : 1 };
  store('dnd_saves', saves);
  if (!quiet) hint(`💾 Saved! Your account "${name}" is safe. Load it from the main menu any time.`);
  return true;
}
let lastSaveKey = '';
function checkSave() {
  const b = $('btnSave'); if (!b) return;
  const ok = saveUnlocked(); b.style.display = ok ? 'inline-block' : 'none';
  if (!ok) return;
  if (!S.saveTold) { S.saveTold = true; if (engine) engine.s.saveTold = true; popup('💾 You finished the first storyline!\n\nYou can now SAVE your account. The game also saves by itself every time you reach a new area.'); }
  const key = S.map + '|' + S.stage + '|' + S.day + '|' + S.phase;
  if (key !== lastSaveKey) { lastSaveKey = key; saveNow(true); }
}
$('btnSave').onclick = () => saveNow(false);
function renderSaves() {
  const box = $('saveList'), saves = allSaves(), names = Object.keys(saves);
  box.style.display = names.length ? 'block' : 'none'; if (!names.length) return;
  box.innerHTML = '<b>💾 Saved accounts</b>' + names.sort((a, b) => saves[b].at - saves[a].at).map(n => `<div class="sv"><div><b>${esc(n)}</b> · Lv ${saves[n].lvl}<br><span class="muted">${esc(saves[n].where)} · ${new Date(saves[n].at).toLocaleString()}</span></div>
    <div><button class="gold" data-load="${esc(n)}">▶ Continue</button> <button data-del="${esc(n)}" title="Delete this save">🗑️</button></div></div>`).join('');
  box.querySelectorAll('[data-load]').forEach(b => b.onclick = () => loadSave(b.dataset.load));
  box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => popup(`Delete the saved account "${b.dataset.del}"? This can't be undone.`, true).then(ok => { if (ok) { const sv = allSaves(); delete sv[b.dataset.del]; store('dnd_saves', sv); renderSaves(); } }));
}
function loadSave(name) {
  const sv = allSaves()[name]; if (!sv) return;
  closeNet(); stopWatch(); mode = 'single'; myOwner = 'local'; isHost = true;
  engine = new Engine(onEngineChange); engine.hostOwner = 'local'; renderer.lastSeq = -1;
  const st = JSON.parse(JSON.stringify(sv.state)); st.players.forEach(p => { p.owner = 'local'; p.away = false; });
  engine.s = st; lastSaveKey = '';
  show('game');
  if (st.phase === 'battle' && st.restart) { delete st.restart; engine.buildStage(); }
  else { engine.changed(); engine.resume(); }
  hint(`💾 Welcome back, ${name}!`);
}


// ---------- travel cutscenes for every new place ----------
const VLOOKS = [{ ...defaultLook('boy'), outfit: '#8e44ad', hat: 'cap' }, { ...defaultLook('girl'), hair: 'bun', outfit: '#16a085' }, { ...defaultLook('boy'), hair: 'curly', skin: '#8d5524', outfit: '#d35400' }, { ...defaultLook('girl'), hair: 'long', hairColor: '#a0522d', outfit: '#f1c40f' }];
function csHouse(g, x, y, col) { g.fillStyle = '#e8d3a8'; g.fillRect(x - 50, y - 50, 100, 70); g.fillStyle = col; g.beginPath(); g.moveTo(x - 62, y - 46); g.lineTo(x, y - 100); g.lineTo(x + 62, y - 46); g.fill();
  g.fillStyle = '#5a3a1a'; g.fillRect(x - 10, y - 20, 20, 40); g.fillStyle = '#ffd27a'; g.fillRect(x - 40, y - 34, 18, 16); g.fillRect(x + 22, y - 34, 18, 16); }
function csGate(g, x, y, open) { g.fillStyle = '#7a4a24'; for (let i = -6; i <= 6; i++) if (Math.abs(i) > 1) g.fillRect(x + i * 40 - 14, y - 110 + Math.abs(i) * 2, 28, 130);
  g.fillStyle = '#5a3418'; g.fillRect(x - 70, y - 140, 140, 22); g.fillStyle = '#fff'; g.font = 'bold 16px Georgia'; g.textAlign = 'center'; g.fillText('VILLAGE', x, y - 124);
  g.fillStyle = '#8b5a2b'; g.save(); g.translate(x - 60, y - 90); g.scale(1 - open, 1); g.fillRect(0, 0, 60, 110); g.restore(); g.save(); g.translate(x + 60, y - 90); g.scale(-(1 - open), 1); g.fillRect(0, 0, 60, 110); g.restore(); }
function csChef(g, x, y, t, sc = 2) { csPerson(g, { ...defaultLook('boy'), outfit: '#ecf0f1', hair: 'short', hairColor: '#5a3825', skin: '#e0ac69' }, x, y, sc, t);
  g.fillStyle = '#fff'; g.strokeStyle = '#ccc'; g.lineWidth = 1; g.beginPath(); g.arc(x - 6 * sc, y - 34 * sc, 6 * sc, 0, 7); g.arc(x + 6 * sc, y - 34 * sc, 6 * sc, 0, 7); g.arc(x, y - 38 * sc, 7 * sc, 0, 7); g.fill(); g.fillRect(x - 9 * sc, y - 32 * sc, 18 * sc, 6 * sc); }
function csCrystal(g, x, y, s, t) { g.save(); g.translate(x, y); g.scale(s, s); g.shadowColor = '#7df9ff'; g.shadowBlur = 30 + Math.sin(t * 4) * 10;
  g.fillStyle = '#9ff3ff'; g.beginPath(); g.moveTo(0, -30); g.lineTo(16, -6); g.lineTo(0, 30); g.lineTo(-16, -6); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.moveTo(0, -30); g.lineTo(6, -6); g.lineTo(0, 10); g.lineTo(-6, -6); g.closePath(); g.fill(); g.restore(); }
function csDunes(g, W, H, t, col1, col2) { g.fillStyle = col1; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, 330 + Math.sin(x / 120 + 1) * 30); g.lineTo(W, H); g.fill();
  g.fillStyle = col2; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, 400 + Math.sin(x / 90) * 25); g.lineTo(W, H); g.fill(); }
function csTrees(g, W, y0, t, n = 9, sc = 1) { for (let i = 0; i < n; i++) { const x = (i + 0.5) * W / n; g.fillStyle = '#4e342e'; g.fillRect(x - 8 * sc, y0 - 20 * sc, 16 * sc, 60 * sc);
  g.fillStyle = ['#1e5e20', '#2e7d32', '#276b2b'][i % 3]; g.beginPath(); g.arc(x, y0 - 50 * sc + Math.sin(t + i) * 2, 46 * sc, 0, 7); g.arc(x - 30 * sc, y0 - 26 * sc, 30 * sc, 0, 7); g.arc(x + 30 * sc, y0 - 26 * sc, 30 * sc, 0, 7); g.fill(); } }
const HUMAN_LOOKS = [{ ...defaultLook('boy'), outfit: '#7f8c8d', hat: 'helmet' }, { ...defaultLook('girl'), outfit: '#6d4c41', hat: 'hood', hair: 'long' }, { ...defaultLook('boy'), outfit: '#34495e', hat: 'helmet', skin: '#8d5524' }, { ...defaultLook('girl'), outfit: '#7f8c8d', hat: 'helmet', skin: '#c68642' }, { ...defaultLook('boy'), outfit: '#5a3418', hat: 'hood', skin: '#e0ac69' }];

Object.assign(CUTSCENES, {
  village_in: [
    { d: 4.5, title: 'A LITTLE VILLAGE', cap: 'Tired and muddy, you follow a dirt road… and find a little village!', zoom: 0.1, draw(g, W, H, k, t) {
      csSky(g, W, H, '#8fd3ff', '#e0f4ff'); csClouds(g, W, t, 70, 'rgba(255,255,255,0.8)');
      g.fillStyle = '#62a043'; g.fillRect(0, 300, W, H); g.fillStyle = '#b8935a'; g.beginPath(); g.moveTo(W / 2 - 60, 300); g.lineTo(W / 2 + 60, 300); g.lineTo(W / 2 + 260, H); g.lineTo(W / 2 - 260, H); g.fill();
      csGate(g, W / 2, 310, Math.max(0, (k - 0.5) * 2.5));
      csPerson(g, csHero().look, W / 2, 520 - k * 150, 2.4 - k * 0.9, t * 2);
    } },
    { d: 4.5, title: 'WELCOME!', cap: 'The villagers wave hello! Here you can rest, shop, sell your loot and train your dragons.', zoom: 0.08, draw(g, W, H, k, t) {
      csSky(g, W, H, '#8fd3ff', '#e0f4ff'); g.fillStyle = '#62a043'; g.fillRect(0, 300, W, H); g.fillStyle = '#b8935a'; g.fillRect(0, 380, W, 50);
      [[150, '#a0412d'], [400, '#2e7d4f'], [650, '#6b4c9a'], [880, '#d4ac0d']].forEach(([x, c]) => csHouse(g, x, 330, c));
      VLOOKS.forEach((L, i) => csPerson(g, L, 180 + i * 190, 470 + Math.abs(Math.sin(t * 6 + i)) * -10, 1.7, t));
      csPerson(g, csHero().look, 80 + k * 300, 420, 1.8, t * 2);
      if (Math.random() < 0.05) csPart({ x: 200 + Math.random() * 600, y: 400, vy: -1, life: 40, txt: pick(['Hello!', 'Welcome!', 'Hi hero!', '👋']) });
    } },
  ],
  chef: [
    { d: 5, title: 'WAIT, HERO!', cap: '"Wait, hero!" Chef Gus runs out of his kitchen, holding something that glows…', zoom: 0.12, draw(g, W, H, k, t) {
      csSky(g, W, H, '#8fd3ff', '#e0f4ff'); g.fillStyle = '#62a043'; g.fillRect(0, 300, W, H); csHouse(g, 760, 330, '#c0392b');
      g.fillStyle = '#fff'; g.font = 'bold 18px Georgia'; g.textAlign = 'center'; g.fillText("GUS'S KITCHEN", 760, 225);
      for (let i = 0; i < 2; i++) csPart({ x: 790, y: 230, vx: 0.3, vy: -0.8, life: 60, c: 'rgba(240,240,240,0.5)', r: 8, smoke: 1, grow: 0.2 });
      const cx = 760 - k * 330; csChef(g, cx, 440, t * 3); csCrystal(g, cx - 40, 370, 0.9, t);
      csPerson(g, csHero().look, 260, 440, 2, t);
    } },
    { d: 6, title: 'THE VILLAGE CRYSTAL', cap: '"Take this Village Crystal. If you ever fall in battle, it will bring you back here — safe and fully healed!"', zoom: 0.18, draw(g, W, H, k, t) {
      csSky(g, W, H, '#3a2a6a', '#8fd3ff'); g.fillStyle = '#62a043'; g.fillRect(0, 300, W, H);
      g.save(); g.translate(W / 2, 280); g.rotate(t * 0.5); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = 'rgba(125,249,255,0.12)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-20, -500); g.lineTo(20, -500); g.fill(); } g.restore();
      csChef(g, 640, 440, t); csPerson(g, csHero().look, 320, 440, 2, t);
      const cx = 600 - Math.min(1, k * 1.5) * 220, cy = 340 - Math.sin(Math.min(1, k * 1.5) * Math.PI) * 60; csCrystal(g, cx, cy, 1.2 + k * 0.4, t);
      if (k > 0.66) once('got', () => { cut.flash = 0.8; csBoom(380, 330, ['#9ff3ff', '#ffffff', '#7df9ff'], 1); });
      if (Math.random() < 0.3) csPart({ x: cx + (Math.random() - .5) * 40, y: cy, vy: -1, life: 30, c: '#bff', r: 2, glow: 1 });
    } },
  ],
  village_out: [
    { d: 4.5, title: 'GOODBYE!', cap: 'You wave goodbye to the village and head out on the long road…', zoom: 0.08, draw(g, W, H, k, t) {
      csSky(g, W, H, '#ffb36b', '#ffe3b0'); g.fillStyle = '#62a043'; g.fillRect(0, 300, W, H); csGate(g, 220, 320, 1);
      VLOOKS.slice(0, 3).forEach((L, i) => csPerson(g, L, 130 + i * 80, 470, 1.4, t));
      if (Math.random() < 0.05) csPart({ x: 150 + Math.random() * 200, y: 380, vy: -1, life: 40, txt: pick(['Bye!', 'Good luck!', 'Come back soon!', '👋']) });
      csPerson(g, csHero().look, 300 + k * 600, 450, 1.8, t * 2);
    } },
    { d: 5, title: 'INTO THE SAND', cap: 'Days of walking… the grass turns to sand, and the air gets HOT.', zoom: 0.1, draw(g, W, H, k, t) {
      csSky(g, W, H, '#ff8c42', '#ffd27a'); g.fillStyle = '#fff3b0'; g.shadowColor = '#fff3b0'; g.shadowBlur = 40; g.beginPath(); g.arc(780, 120, 50, 0, 7); g.fill(); g.shadowBlur = 0;
      csDunes(g, W, H, t, '#e2b866', '#d4a24c');
      for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, 200 + i * 40 + Math.sin(x / 30 + t * 3 + i) * 5); g.stroke(); }
      csPerson(g, csHero().look, 100 + k * 760, 400 + Math.sin(k * 20) * 4, 1.6, t * 2);
      if (Math.random() < 0.4) csPart({ x: -5, y: 300 + Math.random() * 200, vx: 4 + Math.random() * 3, vy: (Math.random() - .5), life: 200, c: 'rgba(230,190,120,0.7)', r: 1.5 });
    } },
    { d: 6, title: 'SAND & SKY', cap: 'SandWings burst out of the dunes, and SkyWings dive from the burning sky! Welcome to the desert.', zoom: 0.14, draw(g, W, H, k, t) {
      csSky(g, W, H, '#ff6b2d', '#ffc06b'); csDunes(g, W, H, t, '#e2b866', '#d4a24c');
      [[220, 'sand', 0], [740, 'sand', 1]].forEach(([x, tr, i]) => { const up = Math.min(1, Math.max(0, k * 2 - i * 0.4)); csDragon(g, tr, x, 470 - up * 150, 1.4, t, { flip: x < W / 2, n: i });
        if (up > 0 && up < 1) for (let j = 0; j < 3; j++) csPart({ x: x + (Math.random() - .5) * 80, y: 400, vx: (Math.random() - .5) * 5, vy: -3 - Math.random() * 4, life: 35, c: '#e2c27a', r: 3 }); });
      [[0, 120], [1, 70]].forEach(([i, y]) => { const x = W + 100 - ((k * 1100 + i * 300) % (W + 300)); csDragon(g, 'sky', x, y + Math.sin(t * 3 + i) * 10, 1.1, t, { n: i + 4, glow: '#ff6b2d' }); if (Math.random() < 0.4) csFire(x - 40, y + 10, FIRE, -1, 2); });
      csPerson(g, csHero().look, W / 2, 470, 1.8, t);
    } },
  ],
  toforest: [
    { d: 5, title: 'THE GREEN WALL', cap: 'The SkyWing Queen agrees to peace. You walk until the desert ends at a HUGE green forest…', zoom: 0.08, draw(g, W, H, k, t) {
      csSky(g, W, H, '#7ec8e3', '#d9f2e6'); g.fillStyle = '#e2b866'; g.fillRect(0, 380, W * 0.45, H); g.fillStyle = '#3f8a36'; g.fillRect(W * 0.45, 380, W, H);
      csTrees(g, W * 0.6, 360, t, 5); g.save(); g.translate(W * 0.45, 0); csTrees(g, W * 0.55, 380, t, 5, 1.2); g.restore();
      csPerson(g, csHero().look, 80 + k * 420, 450, 1.8, t * 2);
    } },
    { d: 6, title: 'ALL THE OTHER TRIBES', cap: 'Every other tribe hides in here: RainWings, LeafWings, SilkWings, HiveWings… even IceWings!', zoom: 0.14, draw(g, W, H, k, t) {
      csSky(g, W, H, '#1e3d1e', '#2f6b2a'); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,180,0.08)'; g.beginPath(); g.moveTo(100 + i * 240, 0); g.lineTo(170 + i * 240, 0); g.lineTo(90 + i * 240, H); g.lineTo(30 + i * 240, H); g.fill(); }
      csTrees(g, W, 520, t, 6, 1.6);
      ['rain', 'leaf', 'silk', 'hive', 'ice'].forEach((tr, i) => { const show = Math.min(1, Math.max(0, k * 3 - i * 0.45)); csDragon(g, tr, 120 + i * 180, 200 + (i % 2) * 90, 1.1, t, { flip: i % 2 === 0, n: i, alpha: show }); });
      if (Math.random() < 0.3) csPart({ x: Math.random() * W, y: -5, vx: 0.6, vy: 1.4, life: 200, c: pick(['#6ab04c', '#badc58', '#e1b12c']), r: 3 });
      csPerson(g, csHero().look, W / 2, 480, 1.6, t);
    } },
  ],
  tostronghold: [
    { d: 5.5, title: 'THE STRONGHOLD', cap: 'Past the forest, a dark stronghold rises on the mountain. NightWings circle its towers…', zoom: 0.12, draw(g, W, H, k, t) {
      csSky(g, W, H, '#05081a', '#2a1a4a'); csStars(g, W, H, t); if (Math.random() < 0.02) { cut.flash = 0.4; cut.bolt = { x: 300 + Math.random() * 400, t: 5 }; } if (cut.bolt && cut.bolt.t-- > 0) csLightning(g, cut.bolt.x, 0, 200);
      g.fillStyle = '#14101f'; g.beginPath(); g.moveTo(0, H); g.lineTo(300, 260); g.lineTo(480, 180); g.lineTo(660, 260); g.lineTo(W, H); g.fill();
      g.fillStyle = '#2a2438'; g.fillRect(400, 110, 160, 110); [[390, 80], [470, 50], [550, 80]].forEach(([x, y]) => { g.fillRect(x, y, 30, 140); g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 15, y - 30); g.lineTo(x + 36, y); g.fill(); });
      g.fillStyle = '#c9a0ff'; [[420, 150], [520, 150], [470, 120]].forEach(([x, y]) => g.fillRect(x, y, 12, 16));
      [0, 1, 2].forEach(i => { const a = t * 0.8 + i * 2.1; csDragon(g, 'night', 480 + Math.cos(a) * 200, 120 + Math.sin(a) * 50, 0.6, t, { flip: Math.sin(a) > 0, n: i }); });
      csPerson(g, csHero().look, 160 + k * 200, 470, 1.6, t * 2);
    } },
  ],
  timewarp: [
    { d: 5, title: 'THROUGH TIME', cap: 'The time portal pulls you through HUNDREDS of years…', zoom: 0.2, draw(g, W, H, k, t) {
      g.fillStyle = '#05000f'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 18; i++) { const r = ((i * 40 + t * 260) % 720); g.strokeStyle = `hsla(${(i * 25 + t * 120) % 360},90%,60%,${1 - r / 720})`; g.lineWidth = 8; g.beginPath(); g.ellipse(W / 2, H / 2, r * 1.3, r * 0.7, 0, 0, 7); g.stroke(); }
      for (let i = 0; i < 3; i++) csPart({ x: W / 2, y: H / 2, vx: (Math.random() - .5) * 16, vy: (Math.random() - .5) * 10, life: 40, c: pick(['#fff', '#c9a0ff', '#7df9ff']), r: 2, glow: 1 });
      g.font = '40px sans-serif'; g.textAlign = 'center'; ['🕰️', '⏳', '⌛', '🕛'].forEach((e, i) => { const a = t * 2 + i * 1.57; g.fillText(e, W / 2 + Math.cos(a) * 260, H / 2 + Math.sin(a) * 140); });
      csPerson(g, csHero().look, W / 2, H / 2 + 40, 2, t, t * 6);
    } },
    { d: 5, title: 'THE FUTURE', cap: '…and drops you right in front of Yorkson Creek Middle School. In the FUTURE!', zoom: 0.1, draw(g, W, H, k, t) {
      csSky(g, W, H, '#7ec8e3', '#e0f4ff'); csClouds(g, W, t, 80, 'rgba(255,255,255,0.85)');
      g.fillStyle = '#5a983c'; g.fillRect(0, 400, W, H); g.fillStyle = '#9e3b2e'; g.fillRect(200, 180, 560, 220); g.fillStyle = '#7a2c22'; g.fillRect(180, 165, 600, 22);
      g.fillStyle = '#fff'; g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.fillText('YORKSON CREEK MIDDLE', W / 2, 220);
      for (let i = 0; i < 6; i++) { g.fillStyle = '#bfe6ff'; g.fillRect(230 + i * 90, 250, 50, 40); } g.fillStyle = '#2a1a10'; g.fillRect(440, 320, 80, 80);
      const y = Math.min(450, -40 + k * 1100); csPerson(g, csHero().look, 300, y, 2, t, y < 450 ? t * 5 : 0);
      if (y >= 450) once('land', () => csBoom(300, 470, ['#7cc36b', '#5a983c', '#fff'], 0.8));
    } },
  ],
  summoned: [
    { d: 6, title: 'SOMEWHERE ELSE…', cap: 'Somewhere far away, the last humans — scavengers like you — are fighting dragons for their lives…', zoom: 0.1, draw(g, W, H, k, t) {
      csSky(g, W, H, '#2a0a0a', '#7a2a10'); g.fillStyle = '#3a2e26'; g.fillRect(0, 380, W, H); csEmbers(W, H, FIRE, 2);
      HUMAN_LOOKS.forEach((L, i) => csPerson(g, L, 120 + i * 110, 450 + (i % 2) * 30, 1.5, t * 2));
      [['sky', 640, 220], ['sea', 800, 300], ['mud', 760, 150]].forEach(([tr, x, y], i) => { csDragon(g, tr, x + Math.sin(t * 2 + i) * 20, y, 1.2, t, { n: i }); if (Math.random() < 0.3) csFire(x - 60, y + 10, FIRE, -1, 2); });
      if (Math.random() < 0.05) csBoom(200 + Math.random() * 400, 420, FIRE, 0.4);
    } },
    { d: 5.5, title: 'A PRAYER', cap: '"Gods, please… send us a hero!" they pray around an old stone summoning table.', zoom: 0.14, draw(g, W, H, k, t) {
      g.fillStyle = '#1a1420'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a2232'; g.fillRect(0, 380, W, H);
      g.fillStyle = '#6d6259'; g.fillRect(W / 2 - 140, 330, 280, 50); g.fillStyle = '#857a70'; g.fillRect(W / 2 - 150, 320, 300, 16);
      g.strokeStyle = `rgba(160,120,255,${0.4 + 0.3 * Math.sin(t * 3)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(W / 2, 328, 120, 10, 0, 0, 7); g.stroke();
      HUMAN_LOOKS.slice(0, 4).forEach((L, i) => csPerson(g, L, [250, 360, 600, 710][i], 460, 1.5, 0, i < 2 ? 0.2 : -0.2));
      g.font = '28px sans-serif'; g.textAlign = 'center'; g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2); g.fillText('🙏', W / 2, 250); g.globalAlpha = 1;
      [[150, 200], [810, 200]].forEach(([x, y]) => { g.fillStyle = '#ff9f1a'; g.beginPath(); g.ellipse(x, y + Math.sin(t * 9) * 2, 8, 14, 0, 0, 7); g.fill(); g.fillStyle = '#5a3418'; g.fillRect(x - 4, y + 10, 8, 40); });
    } },
    { d: 5, title: 'SUMMONED!', cap: 'A pillar of golden light… and YOU step out of the summoning table!', zoom: 0.16, draw(g, W, H, k, t) {
      g.fillStyle = '#1a1420'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a2232'; g.fillRect(0, 380, W, H);
      once('pillar', () => { cut.flash = 1; cut.shake = 18; });
      const gr = g.createLinearGradient(W / 2 - 80, 0, W / 2 + 80, 0); gr.addColorStop(0, 'rgba(255,215,0,0)'); gr.addColorStop(0.5, 'rgba(255,240,170,0.9)'); gr.addColorStop(1, 'rgba(255,215,0,0)');
      g.fillStyle = gr; g.fillRect(W / 2 - 80, 0, 160, 330);
      g.fillStyle = '#6d6259'; g.fillRect(W / 2 - 140, 330, 280, 50); g.fillStyle = '#857a70'; g.fillRect(W / 2 - 150, 320, 300, 16);
      g.save(); g.shadowColor = '#ffd700'; g.shadowBlur = 40; csPerson(g, csHero().look, W / 2, 310 - Math.max(0, 1 - k * 2) * 60, 2.2, t); g.restore();
      HUMAN_LOOKS.slice(0, 4).forEach((L, i) => csPerson(g, L, [230, 340, 620, 730][i], 460, 1.5, t));
      csEmbers(W, H, ['#ffd700', '#fff3a0'], 2);
    } },
    { d: 5.5, title: 'OUTSIDE', cap: 'You walk outside and look around. Everyone is fighting for their lives…', zoom: 0.1, draw(g, W, H, k, t) {
      csSky(g, W, H, '#3a0a0a', '#9a3a10'); g.fillStyle = '#3a2e26'; g.fillRect(0, 380, W, H); csEmbers(W, H, FIRE, 3);
      g.fillStyle = '#4a4040'; g.fillRect(0, 160, 120, 260); g.fillStyle = '#000'; g.fillRect(30, 260, 60, 120);
      HUMAN_LOOKS.forEach((L, i) => csPerson(g, L, 300 + i * 120 + Math.sin(t * 4 + i) * 10, 440 + (i % 2) * 30, 1.4, t * 3));
      ['sky', 'night', 'ice', 'sea'].forEach((tr, i) => { const x = 300 + i * 170 + Math.sin(t + i) * 40, y = 120 + (i % 2) * 70; csDragon(g, tr, x, y, 0.9, t, { n: i, flip: i % 2 === 0 }); if (Math.random() < 0.15) csBeam(g, x, y + 10, x - 40, 420, tr === 'ice' ? ICE : FIRE, t, 10); });
      csPerson(g, csHero().look, 60 + Math.min(1, k * 2) * 120, 440, 1.8, t);
    } },
    { d: 7, title: 'THE QUEENS', cap: 'Then ALL the queens land in front of you. The people beside you fall… only YOU are left standing. FIGHT!', zoom: 0.16, draw(g, W, H, k, t) {
      csSky(g, W, H, '#2a0505', '#6a1a10'); g.fillStyle = '#3a2e26'; g.fillRect(0, 380, W, H); csEmbers(W, H, FIRE, 2);
      ['sea', 'mud', 'sky', 'sand', 'ice'].forEach((tr, i) => { const land = Math.min(1, Math.max(0, k * 2.4 - i * 0.18)), x = 560 + (i % 3) * 140 - (i > 2 ? 70 : 0), y = (i > 2 ? 330 : 240) - (1 - land) * 400;
        csDragon(g, tr, x, y, 1.5, t, { queen: true, n: i, glow: '#ffd700' }); if (land >= 1) once('land' + i, () => csBoom(x, y + 60, ['#8a7a6a', '#5a4a3a', '#ffd27a'], 0.7)); });
      HUMAN_LOOKS.slice(0, 4).forEach((L, i) => { const fall = Math.min(1, Math.max(0, (k - 0.45) * 3)); g.save(); g.globalAlpha = 1 - fall * 0.85; csPerson(g, L, [140, 220, 360, 440][i], 450, 1.5, t, fall * (i % 2 ? 1.4 : -1.4)); g.restore(); });
      g.save(); g.shadowColor = '#ffd700'; g.shadowBlur = 30 + Math.sin(t * 5) * 10; csPerson(g, csHero().look, 290, 440, 2.2, t); g.restore();
      if (k > 0.75) { g.font = 'bold 60px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#ffd700'; g.strokeStyle = '#3a0505'; g.lineWidth = 6; g.strokeText('⚔️ THE LAST STAND ⚔️', W / 2, 130); g.fillText('⚔️ THE LAST STAND ⚔️', W / 2, 130); }
    } },
  ],
});


// ---------- Pearl's grand entrance ----------
const PEARLC = ['#f4eefa', '#ffd6ea', '#a8e4f0', '#ffffff'];
function csSpot(g, x, y, ang, col) { g.save(); g.translate(x, y); g.rotate(ang); const gr = g.createLinearGradient(0, 0, 0, 600); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.globalCompositeOperation = 'lighter'; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.lineTo(90, 600); g.lineTo(-90, 600); g.fill(); g.restore(); }
CUTSCENES.pearl = [
  { d: 5, title: 'THE CROWD GOES WILD', cap: 'The whole arena stands up and chants one name… "PEARL! PEARL! PEARL!"', zoom: 0.1, draw(g, W, H, k, t) {
    csArena(g, W, H, t, 3); cut.shake = Math.max(cut.shake, 2);
    csSpot(g, 120, 0, -0.5 + Math.sin(t) * 0.4, 'rgba(255,214,234,0.5)'); csSpot(g, 840, 0, 0.5 - Math.sin(t * 1.2) * 0.4, 'rgba(168,228,240,0.5)');
    if (Math.random() < 0.25) csPart({ x: 60 + Math.random() * 840, y: 80 + Math.random() * 380, vy: -1, life: 40, txt: pick(['PEARL!', 'PEARL!!', '🐚', 'PEARL! PEARL!']) });
    csPerson(g, csHero().look, W / 2, 360, 1.2, t);
  } },
  { d: 5, title: 'THE GATE OPENS', cap: 'A giant gate grinds open… mist pours out… and two glowing eyes blink in the dark.', zoom: 0.18, draw(g, W, H, k, t) {
    csArena(g, W, H, 0, 0.2);
    g.fillStyle = '#2a2018'; g.fillRect(W / 2 - 170, 60, 340, 260); g.fillStyle = '#05030a'; g.fillRect(W / 2 - 140, 90, 280, 230);
    const eyes = Math.min(1, Math.max(0, (k - 0.45) * 3)); g.fillStyle = `rgba(255,120,200,${eyes})`; g.shadowColor = '#ff7ac8'; g.shadowBlur = 25 * eyes;
    g.beginPath(); g.ellipse(W / 2 - 40, 200, 14, 6, 0, 0, 7); g.ellipse(W / 2 + 40, 200, 14, 6, 0, 0, 7); g.fill(); g.shadowBlur = 0;
    const lift = Math.min(1, k * 1.4); g.fillStyle = '#5a5048'; for (let x = -130; x <= 130; x += 26) g.fillRect(W / 2 + x - 4, 90 - lift * 220, 8, 230); for (let y = 0; y < 230; y += 40) g.fillRect(W / 2 - 140, 90 - lift * 220 + y, 280, 6);
    if (Math.random() < 0.7) csPart({ x: W / 2 + (Math.random() - .5) * 260, y: 310, vx: (Math.random() - .5) * 3, vy: 0.5 + Math.random(), life: 80, c: 'rgba(220,230,255,0.35)', r: 14, smoke: 1, grow: 0.5 });
    cut.shake = Math.max(cut.shake, k < 0.7 ? 4 : 0);
  } },
  { d: 6.5, title: 'PEARL', cap: 'Out of a whirlpool of shining pearls rises PEARL — the undefeated champion. 99 wins. ZERO losses.', zoom: 0.14, draw(g, W, H, k, t) {
    csArena(g, W, H, t, 2);
    csSpot(g, W / 2 - 200, 0, -0.35, 'rgba(255,214,234,0.6)'); csSpot(g, W / 2 + 200, 0, 0.35, 'rgba(168,228,240,0.6)');
    g.save(); g.translate(W / 2, 330); for (let i = 0; i < 5; i++) { g.rotate(t * 1.5); g.strokeStyle = `rgba(168,228,240,${0.5 - i * 0.08})`; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, 60 + i * 35, 18 + i * 9, 0, 0, 4.5); g.stroke(); } g.restore();
    const rise = Math.min(1, k * 1.6); csDragon(g, 'pearl', W / 2, 330 - rise * 120, 1.6 + rise * 0.8, t, { boss: true, glow: '#ffd6ea', alpha: Math.min(1, rise * 1.5) });
    for (let i = 0; i < 10; i++) { const a = t * 2 + i * 0.63; g.fillStyle = '#fff'; g.shadowColor = '#ffd6ea'; g.shadowBlur = 12; g.beginPath(); g.arc(W / 2 + Math.cos(a) * 180, 230 + Math.sin(a) * 60, 7, 0, 7); g.fill(); g.shadowBlur = 0; }
    if (k > 0.6) once('roar', () => { csBoom(W / 2, 260, PEARLC, 1.8); cut.flash = 0.9; });
    if (k > 0.62) { const a = Math.min(1, (k - 0.62) * 5); g.globalAlpha = a; g.font = 'bold 110px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#c2185b'; g.lineWidth = 8;
      g.strokeText('PEARL', W / 2, 415); g.fillText('PEARL', W / 2, 415); g.font = 'bold 22px sans-serif'; g.lineWidth = 4; g.strokeStyle = '#000'; g.strokeText('UNDEFEATED CHAMPION · 99 WINS · 0 LOSSES', W / 2, 452); g.fillStyle = '#ffd6ea'; g.fillText('UNDEFEATED CHAMPION · 99 WINS · 0 LOSSES', W / 2, 452); g.globalAlpha = 1; }
  } },
  { d: 5, title: 'YOUR NIGHTMARE', cap: 'She looks down at you and smiles. "Another one? This won\'t take long." …Good luck.', zoom: 0.25, draw(g, W, H, k, t) {
    csSky(g, W, H, '#2a0a1a', '#5a1a3a'); g.fillStyle = `rgba(255,100,180,${0.12 + 0.1 * Math.sin(t * 6)})`; g.fillRect(0, 0, W, H);
    csDragon(g, 'pearl', W / 2 + 80, 250, 3.4 + k * 0.6, t, { boss: true, glow: '#ff7ac8' }); cut.shake = Math.max(cut.shake, 3);
    csPerson(g, csHero().look, 180, 470, 1.6, t);
    for (let i = 0; i < 2; i++) csPart({ x: Math.random() * W, y: H + 5, vy: -2 - Math.random() * 2, life: 90, c: pick(PEARLC), r: 2, glow: 1 });
  } },
];


// ---------- CREDITS ----------
function heroLine() { const p = S && S.players[0]; return p ? `${p.name} the ${CLASSES[p.cls].name}` : 'The Scavenger'; }
function petLine() { const p = S && S.players[0]; return p && p.pet ? `${p.pet.name} the baby dragon` : 'every dragon you hatched'; }
CUTSCENES.credits = [
  { d: 11, title: 'THE END', zoom: 0.05, cap: '🎬 Thank you for playing Dragon Realms D&D!', draw(g, W, H, k, t) {
      csSky(g, W, H, '#0a0f24', '#24324f'); csStars(g, W, H, t); csSea(g, W, H, 330, '#0b3d62', t); csShip(g, 200 + k * 500, 350, 1, t); },
    roll: () => ['#DRAGON REALMS D&D', '', 'A Scavenger blessed by the gods', 'must balance the world…', '', '#STARRING', heroLine(), '', 'with', petLine()] },
  { d: 10, title: 'THE JOURNEY', zoom: 0.05, cap: 'From a sinking ship… to a muddy swamp… to a little village.', draw(g, W, H, k, t) {
      csSky(g, W, H, '#8fd3ff', '#e0f4ff'); g.fillStyle = '#62a043'; g.fillRect(0, 300, W, H);
      [[150, '#a0412d'], [400, '#2e7d4f'], [650, '#6b4c9a'], [880, '#d4ac0d']].forEach(([x, c]) => csHouse(g, x, 330, c));
      VLOOKS.forEach((L, i) => csPerson(g, L, 180 + i * 190, 470 + Math.abs(Math.sin(t * 6 + i)) * -10, 1.6, t)); csChef(g, 90, 470, t, 1.6); },
    roll: ['#THE VILLAGE', 'Chef Gus — keeper of the Crystal', 'Innkeeper Rosa', 'Shopkeeper Bram', 'Bag Maker Wren', 'Blacksmith Hilda', 'Dragon Keeper Ash', 'Wheel Master Zed', 'Trader Pip'] },
  { d: 11, title: 'THE DRAGONS', zoom: 0.08, cap: 'Every tribe you met — and every queen who made peace.', draw(g, W, H, k, t) {
      csSky(g, W, H, '#ff9a4a', '#5b2a1a'); csDunes(g, W, H, t, '#e2b866', '#d4a24c');
      ['sea', 'mud', 'sky', 'sand', 'rain', 'leaf', 'silk', 'hive', 'ice', 'night'].forEach((tr, i) => { const x = ((i * 120 + t * 60) % (W + 200)) - 100; csDragon(g, tr, x, 110 + (i % 3) * 70 + Math.sin(t * 2 + i) * 8, 0.7, t, { n: i, flip: true }); }); },
    roll: ['#THE QUEENS', 'The SeaWing Queen', 'The MudWing Queen', 'The SkyWing Queen', '', '#THE TRIBES', 'SeaWings · MudWings · SkyWings', 'SandWings · RainWings · LeafWings', 'SilkWings · HiveWings · IceWings', 'and the NightWing Timekeeper'] },
  { d: 10, title: 'THE FUTURE', zoom: 0.06, cap: 'Five days at Yorkson Creek Middle School…', draw(g, W, H, k, t) {
      csSky(g, W, H, '#7ec8e3', '#e0f4ff'); csClouds(g, W, t, 80, 'rgba(255,255,255,0.85)'); g.fillStyle = '#5a983c'; g.fillRect(0, 400, W, H);
      g.fillStyle = '#9e3b2e'; g.fillRect(200, 180, 560, 220); g.fillStyle = '#7a2c22'; g.fillRect(180, 165, 600, 22);
      KID_LOOKS.forEach((L, i) => csPerson(g, L, 120 + i * 140, 470, 1.4, t * 2)); },
    roll: ['#YORKSON CREEK MIDDLE', 'Every friendly student', 'Every teacher on hallway duty', '', '#THE BULLIES', 'Brutus the Bully King', 'and his not-so-tough crew', '(All school characters are made up)'] },
  { d: 10, title: 'THE ARENA', zoom: 0.08, cap: 'And one undefeated champion… who finally lost.', draw(g, W, H, k, t) {
      csArena(g, W, H, t, 1.5); csDragon(g, 'pearl', W / 2 + 120, 330, 1.6, t, { rot: 1.2, alpha: 0.85 }); csPerson(g, csHero().look, W / 2 - 80, 360, 1.8, t); },
    roll: ['#THE SKYWING ARENA', 'Pearl — as herself', '99 wins, 1 loss', '', 'The four prisoners:', 'IceWing · SandWing · RainWing · HiveWing', 'who are finally free'] },
  { d: 9, title: 'THANK YOU', zoom: 0.1, cap: 'THE END — thanks for playing! 🐉', draw(g, W, H, k, t) {
      csSky(g, W, H, '#2a1a05', '#6a4a10');
      g.save(); g.translate(W / 2, 330); g.rotate(t * 0.3); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = 'rgba(255,215,0,0.12)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-40, -700); g.lineTo(40, -700); g.fill(); } g.restore();
      g.save(); g.shadowColor = '#ffd700'; g.shadowBlur = 40; csPerson(g, csHero().look, W / 2, 380, 2.6, t); g.restore();
      const p = S && S.players[0]; if (p && p.pet) csDragon(g, p.pet.tribe, W / 2 - 90, 280 + Math.sin(t * 3) * 8, 0.6, t, { flip: true });
      csEmbers(W, H, ['#ffd700', '#fff3a0'], 2); },
    roll: ['#GAME DESIGN', 'You — the player with all the ideas!', '', '#MADE WITH', 'Claude', '', '#THANK YOU FOR PLAYING!', '', 'The gods smile on you, scavenger.', 'The world is balanced.'] },
];
// "Keep playing": fighting credits — the last humans battle dragons… then they summon you
const FIGHTERS = ['Captain Rowan', 'Archer Mira', 'Old Bren the Blacksmith', 'Healer Sana', 'Scout Kip', 'Knight Dalia', 'Torin the Brave', 'Little Pell'];
CUTSCENES.fightcredits = [
  { d: 10, title: 'MEANWHILE…', zoom: 0.08, cap: 'Far away, in another land, the story is NOT over…', draw(g, W, H, k, t) {
      csSky(g, W, H, '#2a0a0a', '#7a2a10'); g.fillStyle = '#3a2e26'; g.fillRect(0, 380, W, H); csEmbers(W, H, FIRE, 2);
      HUMAN_LOOKS.forEach((L, i) => csPerson(g, L, 90 + i * 85 + Math.sin(t * 4 + i) * 8, 450 + (i % 2) * 30, 1.4, t * 3));
      [['sky', 640, 200], ['mud', 800, 280], ['sea', 720, 120]].forEach(([tr, x, y], i) => { csDragon(g, tr, x + Math.sin(t * 2 + i) * 20, y, 1.1, t, { n: i }); if (Math.random() < 0.25) csBeam(g, x - 50, y + 10, x - 280, 440, tr === 'sea' ? WATER : FIRE, t, 12); });
      if (Math.random() < 0.05) csBoom(150 + Math.random() * 400, 430, FIRE, 0.5); },
    roll: ['#THE LAST HUMANS', 'The scavengers who never gave up', '', ...FIGHTERS.slice(0, 4)] },
  { d: 10, title: 'THE BATTLE', zoom: 0.1, cap: 'The last humans fight for their lives against the dragon armies…', draw(g, W, H, k, t) {
      csSky(g, W, H, '#3a0a0a', '#9a3a10'); g.fillStyle = '#3a2e26'; g.fillRect(0, 380, W, H); csEmbers(W, H, FIRE, 3); cut.shake = Math.max(cut.shake, 2);
      g.fillStyle = '#4a4040'; g.fillRect(0, 170, 140, 250); g.fillRect(820, 200, 140, 220);
      HUMAN_LOOKS.forEach((L, i) => { const x = 220 + i * 120 + Math.sin(t * 5 + i) * 14; csPerson(g, L, x, 445 + (i % 2) * 25, 1.4, t * 3); if (Math.random() < 0.03) csPart({ x, y: 360, vy: -1, life: 40, txt: pick(['CHARGE!', 'Hold the line!', 'For the village!', 'NOW!']) }); });
      ['sky', 'night', 'ice', 'sand', 'rain'].forEach((tr, i) => { const a = t * 0.9 + i * 1.25, x = W / 2 + Math.cos(a) * 340, y = 150 + Math.sin(a * 1.3) * 50; csDragon(g, tr, x, y, 0.8, t, { n: i, flip: Math.cos(a) < 0 }); if (Math.random() < 0.08) csBoom(x, 420, tr === 'ice' ? ICE : FIRE, 0.4); }); },
    roll: ['#THE DEFENDERS', ...FIGHTERS.slice(4), '', 'and every farmer, baker and kid', 'who picked up a sword'] },
  { d: 9, title: 'NO HOPE LEFT', zoom: 0.14, cap: 'They are losing. There is only one thing left to do… ask the gods for a hero.', draw(g, W, H, k, t) {
      csSky(g, W, H, '#1a0505', '#4a1a10'); g.fillStyle = '#2a2232'; g.fillRect(0, 380, W, H);
      g.fillStyle = '#6d6259'; g.fillRect(W / 2 - 140, 330, 280, 50); g.fillStyle = '#857a70'; g.fillRect(W / 2 - 150, 320, 300, 16);
      g.strokeStyle = `rgba(160,120,255,${0.3 + 0.4 * k})`; g.lineWidth = 4; g.beginPath(); g.ellipse(W / 2, 328, 120, 10, 0, 0, 7); g.stroke();
      HUMAN_LOOKS.slice(0, 4).forEach((L, i) => csPerson(g, L, [250, 360, 600, 710][i], 460, 1.5, 0, i < 2 ? 0.2 : -0.2));
      g.font = '30px sans-serif'; g.textAlign = 'center'; g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2); g.fillText('🙏', W / 2, 250); g.globalAlpha = 1; },
    roll: ['#AND SO…', 'they gathered around', 'the old summoning table', 'and called out to the gods…', '', '#"SEND US A HERO!"'] },
];


// ---------------- MUSIC: which theme plays where ----------------
var CS_MUSIC = { intro: 'storm', mudfall: 'pond', village_in: 'village', chef: 'wonder', village_out: 'desert', toforest: 'forest', tostronghold: 'stronghold',
  timewarp: 'wonder', invasion: 'danger', chains: 'epic', pearl: 'pearl', summoned: 'laststand', fightcredits: 'danger', credits: 'credits', towerclimb: 'tower' };
function themeFor(s) {
  if (!s || s.phase === 'lobby') return 'menu';
  if (s.story2 && !s.arena && !s.rush && ['clear', 'levelup', 'victory'].includes(s.phase)) return 'crystaltheme'; // 💎 Story 2's theme song
  if (s.phase === 'victory') return 'victory';
  if (s.phase === 'over') return 'sad';
  if (s.phase === 'theend') return 'credits';
  if (s.arena) return 'arena';
  const M = MAPS[s.map], st = M.stages[s.stage] || {};
  if (s.rush && s.phase === 'battle') return 'rush';
  if (st.warden) return 'magmaw';
  if (st.seaBoss) return 'leviathan';
  if (st.mecha) return 'mecha';
  if (st.final) return 'pearl';
  if (st.darkBoss) return 'darkstalker';
  if (st.godBoss) return 'origin';
  if (st.crystalBoss || st.vexBoss || st.genBoss || st.allGenerals || st.riftBoss) return 'crystalvex';
  if ((s.enemies || []).some(e => e.alive && e.legendDragon)) return 'legend';
  if (st.allQueens) return 'laststand';
  if (st.queen || st.boss || (s.enemies || []).some(e => e.alive && e.ptype === 'bullyking')) return (s.enemies || []).some(e => e.alive && e.chief && e.rage) ? 'rage' : 'boss';
  if (s.phase === 'battle' && (s.enemies || []).some(e => e.alive && e.elite)) return 'elite';
  if (M.key === 'skytemple' || M.key === 'school2') return THEMES[M.key] ? M.key : 'sky';
  if (THEMES[M.key + '2'] && s.stage % 2 === 1) return M.key + '2'; // 🎵 every other stage has a second song
  return THEMES[M.key] ? M.key : 'menu';
}
function toggleMusic() { music.unlock(); music.setOn(!music.on); renderMusicBtns(); }
function renderMusicBtns() { document.querySelectorAll('.musicBtn').forEach(b => { b.textContent = (music.on ? '🔊' : '🔇') + (b.closest('#topbar') ? '' : music.on ? ' Music' : ' Muted'); b.title = `Music ${music.on ? 'on' : 'off'} (M key) — now playing: ${THEMES[music.want] ? THEMES[music.want].name : ''}`; }); }
document.querySelectorAll('.musicBtn').forEach(b => b.onclick = toggleMusic);
renderMusicBtns();


// ---------- the queens' tower ----------
function csTowerBig(g, x, base, h, t) {
  g.fillStyle = '#3a3242'; g.fillRect(x - 70, base - h, 140, h); g.fillStyle = '#2a2432';
  for (let y = base - h; y < base; y += 40) g.fillRect(x - 70, y, 140, 3);
  for (let i = 0; i < 15; i++) { const y = base - 30 - i * (h - 40) / 15; g.fillStyle = `rgba(255,190,90,${0.5 + 0.3 * Math.sin(t * 3 + i)})`; g.fillRect(x - 8, y, 16, 14); }
  g.fillStyle = '#3a3242'; g.beginPath(); g.moveTo(x - 90, base - h); g.lineTo(x, base - h - 70); g.lineTo(x + 90, base - h); g.fill();
}
CUTSCENES.towerclimb = [
  { d: 6, title: "THE QUEENS' TOWER", cap: 'The queens laugh and fly up to the top of their giant tower…', zoom: 0.08, draw(g, W, H, k, t) {
      csSky(g, W, H, '#1a0a2a', '#7a2a30'); csStars(g, W, H, t); if (Math.random() < 0.02) { cut.flash = 0.4; cut.bolt = { x: 200 + Math.random() * 560, t: 5 }; } if (cut.bolt && cut.bolt.t-- > 0) csLightning(g, cut.bolt.x, 0, 220);
      g.fillStyle = '#2a1e1a'; g.fillRect(0, 470, W, H); csTowerBig(g, W / 2, 470, 400, t);
      ['sea', 'mud', 'sky', 'sand', 'ice'].forEach((tr, i) => { const up = Math.min(1, Math.max(0, k * 1.6 - i * 0.12)); csDragon(g, tr, W / 2 + (i - 2) * 70, 430 - up * 380, 0.55, t, { queen: true, n: i }); });
      if (Math.random() < 0.04) csPart({ x: W / 2 + (Math.random() - .5) * 200, y: 60, vy: -0.5, life: 50, txt: pick(['HA HA HA!', 'Come and get us!', 'Climb, little human!']) }); } },
  { d: 6, title: '15 FLOORS', cap: '15 floors. 2 dragons guard EVERY floor. The queens wait at the very top. Start climbing!', zoom: -0.1, draw(g, W, H, k, t) {
      csSky(g, W, H, '#2a1a3a', '#8a4a30'); g.fillStyle = '#2a1e1a'; g.fillRect(0, 470, W, H); csTowerBig(g, W / 2 + 120, 470, 430, t);
      g.save(); g.shadowColor = '#ffd700'; g.shadowBlur = 25; csPerson(g, csHero().look, 240, 470, 2, t); g.restore();
      g.font = 'bold 44px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#ffd700'; g.strokeStyle = '#000'; g.lineWidth = 6;
      const n = Math.min(15, Math.floor(k * 22)); g.strokeText(`🗼 ${n} / 15`, 250, 150); g.fillText(`🗼 ${n} / 15`, 250, 150); } },
];

function toggleSfx() { music.unlock(); music.sfxReady(); music.setSfx(!music.sfxOn); if (music.sfxOn) music.sfx('coin'); renderSfxBtns(); }
function renderSfxBtns() { let on = true; try { on = localStorage.getItem('dnd_sfx') !== 'off'; } catch (e) {} if (music.sfxOn !== undefined) on = music.sfxOn;
  document.querySelectorAll('.sfxBtn').forEach(b => { b.textContent = (on ? '🔔' : '🔕') + (b.closest('#topbar') ? '' : on ? ' Sounds' : ' No sounds'); }); }
document.querySelectorAll('.sfxBtn').forEach(b => b.onclick = toggleSfx);
renderSfxBtns();


// ---------------- 🛠️ CRAFTING ----------------
function invCount(p) { return invCounts(p.inv); }
function openCraft() {
  const me = myHero(); if (!me) return popup('Start a game first!');
  const have = invCount(me), fighting = S.phase === 'battle';
  const box = $('popup');
  box.innerHTML = `<div class="card wide"><h2>🛠️ Crafting</h2><p class="muted">Put items together to make something better! Find ⛏️ Iron Ore and 💎 Magic Gems in chests, from dragons, or buy them at the General Store.
    ${fighting ? '<br><b style="color:#ff8a80">You can only craft when you are not fighting.</b>' : ''}</p>` +
    CRAFTS.map((R, i) => { const O = ITEMS[R.out], ok = Object.entries(R.need).every(([k, n]) => (have[k] || 0) >= n);
      return `<div class="craftRow"><span class="ic">${O.icon}</span><div class="need"><b>${esc(O.name)}</b> <span class="muted">— ${esc(O.desc)}</span><br>` +
        Object.entries(R.need).map(([k, n]) => `<span class="${(have[k] || 0) >= n ? 'ok' : 'no'}">${ITEMS[k].icon} ${ITEMS[k].name} ${Math.min(have[k] || 0, n)}/${n}</span>`).join(' + ') +
        `</div><button class="${ok ? 'gold' : ''}" data-c="${i}" ${ok && !fighting ? '' : 'disabled'}>Craft</button></div>`; }).join('') +
    `<p><button id="popOk">Close</button></p></div>`;
  box.style.display = 'flex';
  $('popOk').onclick = () => { box.style.display = 'none'; };
  box.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const err = sendAction({ type: 'craft', pid: me.id, idx: +b.dataset.c }); if (err) hint('⚠️ ' + err); setTimeout(openCraft, 250); });
}
$('btnCraft').onclick = openCraft;

// ---------------- 😀 EMOTES ----------------
$('emoteBar').innerHTML += EMOTES.map(e => `<button data-e="${e}" title="Show this emote over your hero">${e}</button>`).join('');
$('emoteBar').querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const p = myHero(); if (p && p.alive !== undefined) sendAction({ type: 'emote', pid: p.id, e: b.dataset.e }); });

// ---------------- 🎯 DAILY QUESTS (3 new ones every day) ----------------
const DAILY_TRIBES = ['mud', 'sand', 'sky', 'ice', 'rain', 'night', 'sea'];
function dailyToday() {
  const day = new Date().toISOString().slice(0, 10);
  let seed = 0; for (const c of day) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
  const tr = DAILY_TRIBES[Math.floor(rnd() * DAILY_TRIBES.length)];
  const pool = [
    { k: 'kills', n: 6 + Math.floor(rnd() * 5), text: n => `Beat ${n} enemies`, gold: 80, xp: 150 },
    { k: 'k_' + tr, n: 2 + Math.floor(rnd() * 2), text: n => `Beat ${n} ${TRIBES[tr].name}s`, gold: 100, xp: 200 },
    { k: 'chests', n: 2, text: n => `Open ${n} treasure chests 🧰`, gold: 90, xp: 120 },
    { k: 'potions', n: 1 + Math.floor(rnd() * 2), text: n => `Drink ${n} Speed / Strength / Resistance potion${n > 1 ? 's' : ''}`, gold: 70, xp: 100 },
    { k: 'crafts', n: 1, text: n => `Craft ${n} item 🛠️`, gold: 90, xp: 150 },
    { k: 'duels', n: 1, text: n => `Win ${n} PvP duel 🤺`, gold: 150, xp: 250 },
  ];
  const out = []; while (out.length < 3) { const q = pool[Math.floor(rnd() * pool.length)]; if (!out.includes(q)) out.push(q); }
  return { day, quests: out };
}
function dailyState() {
  const T = dailyToday(); let d = load('dnd_daily');
  if (!d || d.day !== T.day) d = { day: T.day, prog: [0, 0, 0], claimed: [false, false, false], seen: d ? d.seen || {} : {} };
  return { T, d };
}
function trackDaily(s) {
  if (!s || watch.on || !s.players) return;
  const { T, d } = dailyState(); let changed = false;
  for (const p of s.players) {
    if (p.owner !== myOwner || !p.tally) continue;
    const key = p.id + '|' + p.name, seen = d.seen[key] || {};
    T.quests.forEach((q, i) => {
      const cur = p.tally[q.k] || 0, was = seen[q.k] || 0, delta = cur >= was ? cur - was : cur;
      if (delta > 0 && d.prog[i] < q.n) { const before = d.prog[i]; d.prog[i] = Math.min(q.n, d.prog[i] + delta); changed = true;
        if (before < q.n && d.prog[i] >= q.n) { hint(`🎯 Daily quest done: ${q.text(q.n)}! Open 🎯 Daily quests to claim your reward.`); music.sfx('confetti'); } }
    });
    if (JSON.stringify(seen) !== JSON.stringify(p.tally)) { d.seen[key] = { ...p.tally }; changed = true; }
  }
  if (changed) { const keys = Object.keys(d.seen); if (keys.length > 40) keys.slice(0, keys.length - 40).forEach(k => delete d.seen[k]); store('dnd_daily', d); }
  renderDailyDot();
}
function renderDailyDot() { const { T, d } = dailyState(), n = T.quests.filter((q, i) => d.prog[i] >= q.n && !d.claimed[i]).length; if ($('dailyDot')) $('dailyDot').textContent = n ? `(${n} to claim!)` : ''; }
function openDaily() {
  const { T, d } = dailyState(), me = S && myHero(), canClaim = me && S.phase !== 'lobby' && !watch.on;
  const box = $('popup');
  box.innerHTML = `<div class="card wide"><h2>🎯 Daily Quests</h2><p class="muted">3 new quests every day (${d.day}). Finish them in any game, then claim the reward${canClaim ? '' : ' <b>while you are in a game</b>'}!</p>` +
    T.quests.map((q, i) => `<div class="qRow"><b>${q.text(q.n)}</b> <span class="muted">— 💰 ${q.gold} gold · ✨ ${q.xp} XP</span>
      <div class="qBar"><i style="width:${Math.round(100 * Math.min(1, d.prog[i] / q.n))}%"></i></div>${d.prog[i]}/${q.n}
      ${d.claimed[i] ? ' <b style="color:#7dffa0">✔ Claimed</b>' : d.prog[i] >= q.n ? ` <button class="gold" data-q="${i}" ${canClaim ? '' : 'disabled'}>🎁 Claim</button>` : ''}</div>`).join('') +
    `<p><button id="popOk">Close</button></p></div>`;
  box.style.display = 'flex';
  $('popOk').onclick = () => { box.style.display = 'none'; };
  box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    const i = +b.dataset.q, st = dailyState(); if (st.d.claimed[i] || st.d.prog[i] < T.quests[i].n) return;
    st.d.claimed[i] = true; store('dnd_daily', st.d);
    sendAction({ type: 'daily', pid: me.id, gold: T.quests[i].gold, xp: T.quests[i].xp }); renderDailyDot(); openDaily();
  });
}
$('btnDaily').onclick = openDaily;
$('btnDailyMenu').onclick = openDaily;

// ---------------- 🌑 DARKSTALKER ----------------
CUTSCENES.darkstalker = [
  { d: 6, title: 'A SHADOW RISES', cap: 'The queens are beaten… but far away, on a dark mountain under the three moons, something wakes up.', zoom: 0.08, draw(g, W, H, k, t) {
      csSky(g, W, H, '#05030f', '#2a1a4a'); csStars(g, W, H, t);
      for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(235,235,255,0.9)'; g.beginPath(); g.arc(250 + i * 230, 80 + i * 15, 30 - i * 6, 0, 7); g.fill(); }
      g.fillStyle = '#120c22'; g.beginPath(); g.moveTo(0, H); g.lineTo(W * 0.5, 230); g.lineTo(W, H); g.fill();
      g.save(); g.globalAlpha = Math.min(1, k * 1.5); csDragon(g, 'darkstalker', W / 2, 250 - k * 50, 0.9, t, {}); g.restore();
      if (Math.random() < 0.04) csPart({ x: W / 2 + (Math.random() - .5) * 220, y: 140, vy: -0.5, life: 50, txt: pick(['I have waited 2,000 years…', 'Animus magic is MINE.', 'Come to me, little human.']) }); } },
  { d: 5, title: "DARKSTALKER'S PEAK", cap: 'The most powerful NightWing EVER. He reads minds, sees the future and does animus magic. Climb his mountain and stop him!', zoom: -0.08, draw(g, W, H, k, t) {
      csSky(g, W, H, '#140a2a', '#4a2a6a'); csStars(g, W, H, t); csEmbers(W, H, ['#8a5cff', '#c9a0ff'], 1);
      g.fillStyle = '#1a1230'; g.beginPath(); g.moveTo(0, H); g.lineTo(W * 0.7, 120); g.lineTo(W, H); g.fill();
      g.save(); g.shadowColor = '#ffd700'; g.shadowBlur = 25; csPerson(g, csHero().look, 220, 470, 2, t); g.restore(); } },
];
CUTSCENES.darkboss = [
  { d: 5, title: 'DARKSTALKER', cap: '"You beat ALL the queens? Impressive… for a scavenger. But I already know every move you will make."', zoom: 0.12, draw(g, W, H, k, t) {
      csSky(g, W, H, '#000', '#3a1a5a'); csStars(g, W, H, t);
      if (Math.random() < 0.04) { cut.flash = 0.5; cut.bolt = { x: 200 + Math.random() * 560, t: 5 }; } if (cut.bolt && cut.bolt.t-- > 0) csLightning(g, cut.bolt.x, 0, 300);
      csDragon(g, 'darkstalker', W / 2, 290, 1.3 + k * 0.2, t, {}); } },
];
CS_MUSIC.darkstalker = 'darkpeak'; CS_MUSIC.darkboss = 'darkstalker';


// ---------------- 🧳 TRADER TIBBS (on every map) ----------------
function openMerchant() {
  const me = myHero(); if (!me || !S || !(S.npcs || []).some(n => n.merchant)) return;
  const box = $('popup');
  const sell = me.inv.map((e, i) => e ? `<button data-sell="${i}" title="${esc(itemOf(e).name)}" style="padding:4px 8px">${itemOf(e).icon} +${Math.floor((itemOf(e).price || 20) / 2)}</button>` : '').join(' ');
  box.innerHTML = `<div class="card wide"><div class="who" style="display:flex;gap:10px;align-items:center;text-align:left"><span style="font-size:40px">${MERCHANT.icon}</span><div><b style="font-size:18px">${esc(MERCHANT.name)}</b><div class="bubble">${esc(MERCHANT.greet)}</div></div></div>
    <p class="muted">${CLASSES[me.cls].icon} ${esc(me.name)} · 💰 <b style="color:var(--gold)">${me.gold}</b> gold · 🎒 ${me.inv.filter(Boolean).length}/${me.inv.length}</p>
    <h3>💰 Sell (half price)</h3><div>${sell.trim() || '<span class="muted">Your backpack is empty.</span>'}</div>
    <h3>🛒 Buy</h3><div class="shop">${MERCHANT.goods.map(id => { const I = ITEMS[id]; return `<button data-buy="${id}" ${me.gold < I.price || !canGive(me.inv, id) ? 'disabled' : ''}><span class="ic">${I.icon}</span><b>${I.name}</b><br>💰 ${I.price} · <span class="muted">${esc(I.desc)}</span></button>`; }).join('')}</div>
    <p><button id="popOk">👋 Bye</button></p></div>`;
  box.style.display = 'flex';
  $('popOk').onclick = () => { box.style.display = 'none'; };
  const act = o => { const err = sendAction(Object.assign({ type: 'merchant', pid: me.id }, o)); if (err) hint('⚠️ ' + err); setTimeout(() => { if (box.style.display === 'flex') openMerchant(); }, 200); };
  box.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => act({ op: 'sell', slot: +b.dataset.sell }));
  box.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => act({ op: 'buy', item: b.dataset.buy }));
}
$('btnTrader').onclick = openMerchant;

// ---------------- 🤝 TRADING BETWEEN PLAYERS ----------------
const tradeSel = {}; // tradeId|pid -> { slots: Set, gold }
function humanPlayers() { return S ? S.players.filter(p => !p.companion && !p.away) : []; }
function renderTradeBtns() {
  if (!S) return;
  $('btnTrader').style.display = (S.npcs || []).some(n => n.merchant) && S.phase !== 'lobby' ? '' : 'none';
  $('btnTrade').style.display = humanPlayers().length >= 2 && !S.pvp && S.phase !== 'lobby' && myHero() ? '' : 'none';
}
$('btnTrade').onclick = () => {
  const me = myHero(); if (!me) return;
  if ((S.trades || []).some(t => t.a === me.id || t.b === me.id)) return renderTrade(true);
  const others = humanPlayers().filter(p => p.id !== me.id);
  const box = $('popup');
  box.innerHTML = `<div class="card"><h2>🤝 Trade with…</h2><p class="muted">Pick a player. You both put items and gold on the table, then BOTH press Accept.</p>
    ${others.map(p => `<button class="gold" data-with="${p.id}" style="margin:4px">${CLASSES[p.cls].icon} ${esc(p.name)}</button>`).join('') || '<p>No other players here.</p>'}
    <p><button id="popOk">Close</button></p></div>`;
  box.style.display = 'flex'; $('popOk').onclick = () => { box.style.display = 'none'; };
  box.querySelectorAll('[data-with]').forEach(b => b.onclick = () => { box.style.display = 'none'; const err = sendAction({ type: 'trade', pid: me.id, op: 'start', with: b.dataset.with }); if (err) popup(err); });
};
function renderTrade() {
  const box = $('tradeBox'); if (!S) return;
  const T = (S.trades || []).find(t => S.players.some(p => (p.id === t.a || p.id === t.b) && p.owner === myOwner));
  if (!T || S.pvp) { box.style.display = 'none'; box.dataset.h = ''; return; }
  const side = pid => {
    const p = S.players.find(x => x.id === pid), o = T.offer[pid] || { slots: [], items: [], gold: 0 }, mine = p && p.owner === myOwner;
    if (!p) return '<div>…</div>';
    const key = T.id + '|' + pid, sel = tradeSel[key] || (tradeSel[key] = { slots: new Set(o.slots), gold: o.gold });
    const offer = o.items.map(it => `<span title="${esc(itemOf(it).name)}">${itemOf(it).icon}</span>`).join(' ') + (o.gold ? ` 💰${o.gold}` : '');
    return `<div><h3 style="margin:0">${CLASSES[p.cls].icon} ${esc(p.name)} ${mine ? '<span class="muted">(you)</span>' : ''}</h3>
      <div class="muted">Puts on the table:</div><div class="offer">${offer || '<span class="muted" style="font-size:14px">nothing yet</span>'}</div>
      <div class="${T.ok[pid] ? 'ok' : 'muted'}">${T.ok[pid] ? '✅ ACCEPTED' : '⏳ not accepted yet'}</div>
      ${mine ? `<div class="muted" style="margin-top:6px">Click your items to add or remove them:</div>
        <div class="slots">${p.inv.map((e, i) => e ? `<button data-tp="${pid}" data-slot="${i}" class="${sel.slots.has(i) ? 'on' : ''}" title="${esc(itemOf(e).name)}">${itemOf(e).icon}</button>` : '').join('')}</div>
        <div>💰 Gold: <input type="number" min="0" max="${p.gold}" value="${sel.gold}" data-gold="${pid}" style="width:90px"> <span class="muted">(you have ${p.gold})</span></div>
        <p><button data-put="${pid}">📥 Put on the table</button> <button class="gold" data-ok="${pid}" ${T.ok[pid] ? 'disabled' : ''}>✔ Accept</button></p>` : ''}</div>`;
  };
  const h = `<div class="card"><h2>🤝 Trade</h2><p class="muted">Put items and gold on the table, then BOTH players press ✔ Accept. If anything changes, both have to accept again.</p>
    <div class="tradeCols">${side(T.a)}${side(T.b)}</div><p><button id="tradeCancel">❌ Cancel trade</button></p></div>`;
  box.style.display = 'flex';
  if (box.dataset.h === h) return; box.dataset.h = h; box.innerHTML = h;
  const send = (pid, o) => { const err = sendAction(Object.assign({ type: 'trade', pid, tid: T.id }, o)); if (err) hint('⚠️ ' + err); };
  box.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { const sel = tradeSel[T.id + '|' + b.dataset.tp], i = +b.dataset.slot; sel.slots.has(i) ? sel.slots.delete(i) : sel.slots.add(i); b.classList.toggle('on'); });
  box.querySelectorAll('[data-gold]').forEach(inp => inp.oninput = () => { tradeSel[T.id + '|' + inp.dataset.gold].gold = Math.max(0, Math.floor(+inp.value || 0)); });
  box.querySelectorAll('[data-put]').forEach(b => b.onclick = () => { const pid = b.dataset.put, sel = tradeSel[T.id + '|' + pid]; send(pid, { op: 'set', slots: [...sel.slots], gold: sel.gold }); });
  box.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => send(b.dataset.ok, { op: 'ok' }));
  $('tradeCancel').onclick = () => { const me = S.players.find(p => (p.id === T.a || p.id === T.b) && p.owner === myOwner); if (me) send(me.id, { op: 'cancel' }); };
}

// ---------------- 💬 FEEDBACK ----------------
const FB_KINDS = [['idea', '💡 Idea'], ['bug', '🐛 Bug'], ['love', '❤️ I love it'], ['hard', '😓 Too hard'], ['easy', '😴 Too easy']];
const fb = { stars: 5, kind: 'idea', list: null, msg: '' };
function fbOnline() { return location.protocol.startsWith('http'); }
function openFeedback() {
  const box = $('popup'), last = load('dnd_last_hero');
  const name = fb.name != null ? fb.name : (last && last.name) || '';
  const list = fb.list || (fbOnline() ? null : load('dnd_feedback') || []);
  box.innerHTML = `<div class="card wide"><h2>💬 Feedback</h2>
    <p class="muted">What do you think of Dragon Realms? Tell us what you like, your ideas, or bugs you found!</p>
    <div class="row" style="justify-content:center">Name: <input id="fbName" maxlength="20" value="${esc(name)}" placeholder="(optional)"></div>
    <div class="fbStars">${[1, 2, 3, 4, 5].map(n => `<button data-s="${n}" class="${n <= fb.stars ? 'on' : ''}">⭐</button>`).join('')}</div>
    <div class="row fbKinds" style="justify-content:center;flex-wrap:wrap;gap:6px">${FB_KINDS.map(([k, n]) => `<button data-k="${k}" class="${fb.kind === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <textarea id="fbText" maxlength="500" placeholder="Write your feedback here…">${esc(fb.draft || '')}</textarea>
    <p><button class="gold big" id="fbSend">📨 Send feedback</button> <button id="popOk">Close</button></p>
    <p id="fbMsg" style="color:#7dffa0">${esc(fb.msg)}</p>
    <h3>📬 ${fbOnline() ? 'Feedback wall (newest first)' : 'Feedback saved on this device'}</h3>
    ${fbOnline() ? '' : '<p class="muted">You opened the game as a file, so feedback is saved on this computer. Play through the server (start-server.bat) to share it with everyone — it gets saved in feedback.json.</p>'}
    <div id="fbList">${list ? (list.length ? list.map(fbItem).join('') : '<span class="muted">No feedback yet — be the first!</span>') : '<span class="muted">Loading…</span>'}</div></div>`;
  box.style.display = 'flex'; fb.msg = '';
  const keep = () => { fb.name = $('fbName').value; fb.draft = $('fbText').value; };
  $('popOk').onclick = () => { keep(); box.style.display = 'none'; };
  box.querySelectorAll('.fbStars button').forEach(b => b.onclick = () => { keep(); fb.stars = +b.dataset.s; openFeedback(); });
  box.querySelectorAll('.fbKinds button').forEach(b => b.onclick = () => { keep(); fb.kind = b.dataset.k; openFeedback(); });
  $('fbSend').onclick = sendFeedback;
  if (fbOnline() && !fb.list) fetch('/api/feedback').then(r => r.json()).then(d => { fb.list = d.list || []; if (box.style.display === 'flex' && $('fbList')) { keep(); openFeedback(); } }).catch(() => {});
}
function fbItem(f) {
  const k = FB_KINDS.find(x => x[0] === f.kind) || FB_KINDS[0];
  return `<div class="fbItem"><b>${esc(f.name || 'A player')}</b> ${'⭐'.repeat(f.stars || 5)} · ${k[1]} <span class="muted">${esc((f.time || '').slice(0, 10))}</span><br>${esc(f.text)}</div>`;
}
function sendFeedback() {
  const text = $('fbText').value.trim(), name = $('fbName').value.trim();
  if (!text) return void ($('fbMsg').textContent = '✏️ Write something first!');
  const entry = { name, stars: fb.stars, kind: fb.kind, text };
  fb.name = name;
  if (!fbOnline()) {
    const list = [{ ...entry, time: new Date().toISOString() }].concat(load('dnd_feedback') || []).slice(0, 50); store('dnd_feedback', list);
    fb.draft = ''; fb.msg = '✅ Thank you! Your feedback is saved.'; return openFeedback();
  }
  $('fbSend').disabled = true;
  fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entry) })
    .then(r => r.json()).then(d => {
      if (d.error) { fb.draft = text; fb.msg = '⚠️ ' + d.error; } else { fb.draft = ''; fb.msg = '✅ Thank you! Everyone can see your feedback now.'; }
      fb.list = d.list || fb.list; openFeedback();
    }).catch(() => { $('fbSend').disabled = false; $('fbMsg').textContent = '⚠️ Could not reach the server.'; });
}

// ---------------- 📖 STORY PART 2: cutscenes ----------------
CUTSCENES.captured = [
  { d: 5, title: 'AMBUSH!', cap: "On your way home, Darkstalker's followers drop out of the night sky… and GRAB you!", zoom: 0.1, draw(g, W, H, k, t) {
      csSky(g, W, H, '#0a0612', '#3a1a2a'); csStars(g, W, H, t);
      g.fillStyle = '#1a0f0a'; g.beginPath(); g.moveTo(W * 0.55, H); g.lineTo(W * 0.78, 200); g.lineTo(W * 0.86, 200); g.lineTo(W, H); g.fill();
      g.fillStyle = `rgba(255,90,0,${0.5 + 0.3 * Math.sin(t * 4)})`; g.beginPath(); g.ellipse(W * 0.82, 200, 30, 10, 0, 0, 7); g.fill(); csEmbers(W, H, ['#ff7b00', '#ffcc00'], 1);
      for (let i = 0; i < 3; i++) csDragon(g, 'night', 120 + i * 140 + k * 200, 120 + i * 40 + Math.sin(t * 3 + i) * 10, 0.6, t, {});
      csPerson(g, csHero().look, 260 + k * 120, 460 - k * 160, 1.8, t, Math.sin(t * 8) * 0.2); } },
  { d: 5, title: 'THE VOLCANO PRISON', cap: 'You wake up in a cage deep inside a volcano. Your weapons and armor are GONE. Time to break out!', zoom: -0.06, draw(g, W, H, k, t) {
      csSky(g, W, H, '#2a0a04', '#7a2a08'); csEmbers(W, H, ['#ff7b00', '#ffcc00', '#ff3b00'], 2);
      g.fillStyle = `rgb(${220 + 30 * Math.sin(t * 2)},90,10)`; g.fillRect(0, H - 60, W, 60);
      csPerson(g, csHero().look, W / 2, 440, 2.2, t);
      g.fillStyle = '#222'; for (let x = W / 2 - 140; x <= W / 2 + 140; x += 35) g.fillRect(x, 220, 8, 280); g.fillRect(W / 2 - 150, 210, 310, 14); } },
];
CUTSCENES.warden = [
  { d: 5, title: 'WARDEN MAGMAW', cap: '"NOBODY escapes MY prison! When I get angry… the whole volcano ERUPTS!"', zoom: 0.12, draw(g, W, H, k, t) {
      csSky(g, W, H, '#1a0602', '#8a2a04'); csEmbers(W, H, ['#ff7b00', '#ffcc00', '#ff3b00'], 3);
      if (Math.random() < 0.05) { cut.shake = 8; csBoom(Math.random() * W, H - 40, FIRE, 0.6); }
      csDragon(g, 'magmaw', W / 2, 300, 1.3 + k * 0.2, t, {}); } },
];
CUTSCENES.dive = [
  { d: 5, title: 'A CALL FOR HELP', cap: 'A SeaWing messenger flies to you: "The LEVIATHAN took Prince Riptide! Please, hero — save him!"', zoom: 0.06, draw(g, W, H, k, t) {
      csSky(g, W, H, '#5ab0e0', '#cfefff'); csSea(g, W, H, 360, '#1f6fb2', t);
      csDragon(g, 'sea', 640 - k * 60, 250 + Math.sin(t * 3) * 10, 0.9, t, {}); csPerson(g, csHero().look, 250, 380, 2, t); } },
  { d: 5, title: 'THE KINGDOM OF THE SEA', cap: 'You take a DEEP breath and dive. Underwater you lose air every turn — swim to bubbles 🫧 to breathe!', zoom: -0.08, draw(g, W, H, k, t) {
      csSky(g, W, H, '#0e5a8a', '#062a44');
      g.fillStyle = 'rgba(180,240,255,0.08)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(80 + i * 200, 0); g.lineTo(150 + i * 200, 0); g.lineTo(100 + i * 200, H); g.lineTo(40 + i * 200, H); g.fill(); }
      if (Math.random() < 0.4) csPart({ x: Math.random() * W, y: H + 10, vy: -2 - Math.random() * 2, life: 120, r: 3 + Math.random() * 5, c: 'rgba(220,250,255,0.6)' });
      g.fillStyle = '#ff6f91'; for (let i = 0; i < 8; i++) { g.fillRect(40 + i * 120, H - 70 - (i % 3) * 20, 12, 70 + (i % 3) * 20); }
      csDragon(g, 'sea', 680, 220 + Math.sin(t * 2) * 15, 0.7, t, {}); csPerson(g, csHero().look, 300 + Math.sin(t) * 20, 200 + k * 160, 2, t, 0.3); } },
];
CUTSCENES.leviathan = [
  { d: 5, title: 'THE LEVIATHAN', cap: "In the deepest trench, a giant electric serpent wraps around Prince Riptide's cage. Its eyes glow in the dark…", zoom: 0.12, draw(g, W, H, k, t) {
      csSky(g, W, H, '#020a14', '#0a2a3a');
      if (Math.random() < 0.05) { cut.flash = 0.4; cut.bolt = { x: 200 + Math.random() * 560, t: 5 }; } if (cut.bolt && cut.bolt.t-- > 0) csLightning(g, cut.bolt.x, 0, 300);
      if (Math.random() < 0.3) csPart({ x: Math.random() * W, y: H + 10, vy: -1.5, life: 140, r: 2 + Math.random() * 3, c: 'rgba(120,255,220,0.5)' });
      csDragon(g, 'leviathan', W / 2, 290, 1.3 + k * 0.15, t, {});
      g.save(); g.globalAlpha = 0.85; csDragon(g, 'sea', W - 160, 380, 0.5, t, {}); g.restore();
      g.strokeStyle = '#888'; g.lineWidth = 4; for (let x = W - 210; x <= W - 110; x += 20) { g.beginPath(); g.moveTo(x, 320); g.lineTo(x, 430); g.stroke(); } } },
];
function csSchool(g, x, y) {
  g.fillStyle = '#b5523b'; g.fillRect(x - 260, y - 170, 520, 190); g.fillStyle = '#8e3b2a'; g.fillRect(x - 280, y - 190, 560, 24);
  g.fillStyle = '#cfe8ff'; for (let r = 0; r < 2; r++) for (let c = 0; c < 7; c++) g.fillRect(x - 230 + c * 68, y - 145 + r * 70, 40, 40);
  g.fillStyle = '#5a3418'; g.fillRect(x - 35, y - 60, 70, 80); g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillText('YORKSON CREEK MIDDLE', x, y - 172);
}
CUTSCENES.backtoschool = [
  { d: 6, title: 'BACK TO SCHOOL', cap: 'The world is safe… so you go back to Yorkson Creek Middle. But the bullies heard about you. They want REVENGE!', zoom: 0.06, draw(g, W, H, k, t) {
      csSky(g, W, H, '#7ec8f0', '#e8f6ff'); csClouds(g, W, t, 70, 'rgba(255,255,255,0.8)');
      g.fillStyle = '#6ab04c'; g.fillRect(0, H - 90, W, 90); csSchool(g, W / 2, H - 90);
      KID_LOOKS.slice(0, 3).forEach((L, i) => csPerson(g, L, 120 + i * 70, H - 60, 1.3, t * 2));
      csPerson(g, csHero().look, 160 + k * 240, H - 50, 1.8, t * 2);
      if (Math.random() < 0.03) csPart({ x: W - 160, y: H - 140, vy: -0.5, life: 60, txt: pick(['"There they are!"', '"GET THEM!"', '"The boss has a SURPRISE…"']) }); } },
];
CUTSCENES.mecha = [
  { d: 6, title: 'MECHA-BRUTUS', cap: '"Remember me? I saved up ALL my stolen lunch money… and built a GIANT ROBOT!"', zoom: 0.1, draw(g, W, H, k, t) {
      csSky(g, W, H, '#ff9a5a', '#ffd9a0'); g.fillStyle = '#555'; g.fillRect(0, H - 60, W, 60);
      const x = W / 2, y = 300 + Math.sin(t * 3) * 6;
      g.fillStyle = '#5d6d7e'; g.fillRect(x - 90, y - 60, 180, 160); g.fillRect(x - 150, y - 40, 50, 120); g.fillRect(x + 100, y - 40, 50, 120);
      g.fillRect(x - 70, y + 100, 50, 90); g.fillRect(x + 20, y + 100, 50, 90); g.fillStyle = '#85929e'; g.fillRect(x - 60, y - 140, 120, 80);
      g.fillStyle = '#aee'; g.fillRect(x - 40, y - 125, 80, 45); csPerson(g, { ...defaultLook('boy'), hair: 'spiky', outfit: '#1b1b1b', hat: 'crown' }, x, y - 85, 0.9, t);
      g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(x - 30, y - 20, 9, 0, 7); g.arc(x + 30, y - 20, 9, 0, 7); g.fill();
      if (Math.random() < 0.1) csFire(x - 70, y + 195, FIRE, 0, 2); if (Math.random() < 0.1) csFire(x + 45, y + 195, FIRE, 0, 2);
      csPerson(g, csHero().look, 150, H - 40, 1.8, t); } },
];
CUTSCENES.ending = [
  { d: 8, get title() { const E = ENDINGS[(S && S.ending) || 'hero']; return E.icon + ' ' + E.name.toUpperCase(); }, get cap() { return ENDINGS[(S && S.ending) || 'hero'].text; }, zoom: 0.05, draw(g, W, H, k, t) {
      const e = (S && S.ending) || 'hero';
      if (e === 'shadow') { csSky(g, W, H, '#05020c', '#2a0a3a'); csStars(g, W, H, t); csEmbers(W, H, ['#8a5cff', '#c9a0ff'], 2);
        g.save(); g.shadowColor = '#8a5cff'; g.shadowBlur = 40; csPerson(g, csHero().look, W / 2, 440, 2.6, t); g.restore();
        for (let i = 0; i < 4; i++) { g.save(); g.globalAlpha = 0.6; csDragon(g, ['night', 'sky', 'sea', 'mud'][i], 120 + i * 240, 520 - Math.abs(Math.sin(t + i)) * 8, 0.5, t, {}); g.restore(); } }
      else if (e === 'peace') { csSky(g, W, H, '#ffb36b', '#ffe9c4'); g.fillStyle = `rgba(255,240,180,0.9)`; g.beginPath(); g.arc(W / 2, 360 - k * 60, 70, 0, 7); g.fill();
        g.fillStyle = '#6ab04c'; g.fillRect(0, H - 90, W, 90);
        ['sea', 'mud', 'sky', 'ice', 'rain'].forEach((tr, i) => csDragon(g, tr, 100 + i * 190, 200 + Math.sin(t * 2 + i) * 20, 0.55, t, {}));
        KID_LOOKS.forEach((L, i) => csPerson(g, L, 90 + i * 150, H - 60 + Math.abs(Math.sin(t * 5 + i)) * -10, 1.3, t));
        csPerson(g, csHero().look, W / 2, H - 50, 2, t); if (Math.random() < 0.05) csPart({ x: Math.random() * W, y: 120, vy: -0.4, life: 60, txt: pick(['❤️', '🕊️', '🎉']) }); }
      else { csSky(g, W, H, '#ffd36b', '#fff6d0'); g.fillStyle = '#e0c080'; g.fillRect(0, H - 90, W, 90);
        csDragon(g, 'sky', 220, 240 + Math.sin(t * 2) * 15, 0.8, t, {}); csDragon(g, 'night', W - 220, 240 + Math.cos(t * 2) * 15, 0.8, t, {});
        g.save(); g.shadowColor = '#ffd700'; g.shadowBlur = 30; csPerson(g, csHero().look, W / 2, H - 60, 2.4, t); g.restore();
        if (Math.random() < 0.08) csPart({ x: Math.random() * W, y: -5, vy: 2, life: 120, r: 4, c: pick(['#ffd700', '#ff6b6b', '#7df9ff']) }); } } },
];
Object.assign(CS_MUSIC, { captured: 'volcano', warden: 'magmaw', dive: 'seakingdom', leviathan: 'leviathan', backtoschool: 'school2', mecha: 'mecha', ending: 'credits' });

// ---------------- ⏱️ BOSS RUSH leaderboard ----------------
let rushOnline = null, rushSaved = null;
function fmtTime(ms) { const sec = Math.round((ms || 0) / 1000); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; }
function rushSort(a, b) { return (a.rounds + a.retries * 5) - (b.rounds + b.retries * 5) || a.ms - b.ms; }
function saveRush(s) {
  if (rushSaved === s.rush.t0) return; rushSaved = s.rush.t0;
  const entry = { name: s.players.filter(p => !p.companion).map(p => p.name).join(' & ').slice(0, 40), rounds: s.rush.rounds, ms: s.rush.ms, retries: s.rush.retries };
  const list = (load('dnd_rush') || []).concat([entry]).sort(rushSort).slice(0, 10); store('dnd_rush', list);
  if (!location.protocol.startsWith('http')) return;
  fetch('/api/rush', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entry) })
    .then(r => r.json()).then(top => { rushOnline = top; $('modal').dataset.h = ''; renderModal(); }).catch(() => {});
}


// ---------------- 🎬 MORE CUTSCENES ----------------
const csEv = () => cut.ev || {};
CUTSCENES.queenfall = [
  { d: 5, title: 'THE QUEEN BOWS', get cap() { return `The ${TRIBES[csEv().tribe || 'sea'].name} Queen lowers her great head. "You fought with honor, little scavenger… I will fight you no more."`; },
    get who() { return `👑 ${TRIBES[csEv().tribe || 'sea'].name} Queen`; }, zoom: 0.1, draw(g, W, H, k, t) {
      const tr = csEv().tribe || 'sea'; csSky(g, W, H, '#2a1640', '#ff9a5a'); g.fillStyle = 'rgba(255,220,150,0.9)'; g.beginPath(); g.arc(W * 0.7, 330, 70, 0, 7); g.fill();
      g.fillStyle = '#2a1a22'; g.fillRect(0, 420, W, 120);
      g.save(); g.translate(W * 0.62, 320); g.rotate(k * 0.35); csDragon(g, tr, 0, 0, 1.8, t, {}); g.restore();
      csPerson(g, csHero().look, W * 0.25, 415, 2, t); } },
  { d: 5, title: 'PEACE', get cap() { return `The ${TRIBES[csEv().tribe || 'sea'].name}s agree to peace. One more step to balance the world!`; }, zoom: -0.06, draw(g, W, H, k, t) {
      const tr = csEv().tribe || 'sea'; csSky(g, W, H, '#5ab0e0', '#ffe6b0'); csClouds(g, W, t, 90, 'rgba(255,255,255,0.8)');
      for (let i = 0; i < 4; i++) csDragon(g, tr, ((i * 260 + t * 60) % (W + 300)) - 150, 160 + (i % 2) * 90 + Math.sin(t * 2 + i) * 10, 0.45, t, {});
      if (Math.random() < 0.08) csPart({ x: Math.random() * W, y: H, vy: -1.2, life: 120, txt: '🕊️' });
      g.fillStyle = '#5a8a3a'; g.fillRect(0, 450, W, 90); KID_LOOKS.slice(0, 4).forEach((L, i) => csPerson(g, L, 200 + i * 170, 470 + Math.abs(Math.sin(t * 5 + i)) * -8, 1.4, t)); } },
];
CUTSCENES.evolve = [
  { d: 6, title: 'EVOLUTION!', get cap() { return `${csEv().name || 'Your dragon'} glows brighter and brighter… and grows into a mighty ELDER DRAGON!`; }, zoom: 0.14, draw(g, W, H, k, t) {
      const tr = csEv().tribe || 'sky'; csSky(g, W, H, '#0a0614', '#2a1a40'); csStars(g, W, H, t);
      g.save(); g.translate(W / 2, H / 2); g.rotate(t * 0.3); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = `rgba(255,215,120,${0.08 + 0.08 * k})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(600, -40); g.lineTo(600, 40); g.fill(); } g.restore();
      if (k < 0.5) { g.save(); g.shadowColor = '#ffe066'; g.shadowBlur = 20 + k * 80; csDragon(g, tr, W / 2, H / 2 + 20, 0.45 + k * 0.4, t, {}); g.restore(); }
      else { once('evoFlash', () => { cut.flash = 1; cut.shake = 14; csBoom(W / 2, H / 2, ['#fff', '#ffe066', '#ffd27a'], 1.5); });
        g.save(); g.shadowColor = '#ffd700'; g.shadowBlur = 40; csDragon(g, tr, W / 2, H / 2 + 30, 1.35, t, {}); g.restore();
        if (Math.random() < 0.3) csPart({ x: W / 2 + (Math.random() - .5) * 300, y: H / 2 + 80, vy: -2, life: 60, r: 3, c: '#ffe066', glow: 1 }); } } },
];
CUTSCENES.choice_dark_spare = [
  { d: 6, title: 'MERCY', who: '🌑 Darkstalker', cap: '"…Thank you, human. I will remember this." He spreads his wings and flies away under the three moons.', zoom: 0.06, draw(g, W, H, k, t) {
      csSky(g, W, H, '#05030f', '#2a1a4a'); csStars(g, W, H, t);
      for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(235,235,255,0.9)'; g.beginPath(); g.arc(560 + i * 120, 90 + i * 20, 32 - i * 7, 0, 7); g.fill(); }
      csDragon(g, 'darkstalker', W * 0.35 + k * W * 0.4, 330 - k * 230, 1.1 - k * 0.7, t, {});
      g.fillStyle = '#120c22'; g.fillRect(0, 430, W, 110); csPerson(g, csHero().look, 200, 430, 2, t); } },
];
CUTSCENES.choice_dark_finish = [
  { d: 6, title: 'DARK POWER', cap: 'You take Darkstalker\'s scroll of animus magic. Power floods into you… and far away, glowing eyes open in the dark.', zoom: 0.12, draw(g, W, H, k, t) {
      csSky(g, W, H, '#000', '#2a0a3a'); csEmbers(W, H, ['#8a5cff', '#c9a0ff'], 2);
      for (let i = 0; i < 6; i++) { const x = 120 + i * 140, y = 150 + (i % 2) * 40; g.fillStyle = `rgba(200,120,255,${0.4 + 0.4 * Math.sin(t * 3 + i)})`; g.beginPath(); g.ellipse(x - 10, y, 6, 3, 0, 0, 7); g.ellipse(x + 10, y, 6, 3, 0, 0, 7); g.fill(); }
      g.save(); g.translate(W / 2, 380); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(160,90,255,0.4)'; g.lineWidth = 6; g.beginPath(); g.arc(0, -40, 60 + i * 20 - (t * 40 % 20), t * 2 + i, t * 2 + i + 2); g.stroke(); } g.restore();
      g.save(); g.shadowColor = '#a05aff'; g.shadowBlur = 30; csPerson(g, csHero().look, W / 2, 420, 2.4, t); g.restore();
      g.font = '40px sans-serif'; g.textAlign = 'center'; g.fillText('📜', W / 2 + 40, 360 + Math.sin(t * 3) * 6); } },
];
CUTSCENES.choice_prisoners_free = [
  { d: 6, title: 'FREEDOM!', who: '⛓️ Kestrel', cap: '"You came back for us!" The cages swing open and the prisoners pour out, cheering. A brave warrior named Kestrel joins your team!', zoom: 0.08, draw(g, W, H, k, t) {
      csSky(g, W, H, '#2a0a04', '#7a2a08'); csEmbers(W, H, ['#ff7b00', '#ffcc00'], 2);
      g.fillStyle = `rgb(${220 + 30 * Math.sin(t * 2)},90,10)`; g.fillRect(0, H - 50, W, 50);
      for (let c = 0; c < 3; c++) { const cx = 180 + c * 300; g.fillStyle = '#222'; g.fillRect(cx - 80, 230 - k * 160, 160, 10); for (let x = cx - 70; x <= cx + 70; x += 28) g.fillRect(x, 240 - k * 160, 6, 200); }
      HUMAN_LOOKS.forEach((L, i) => csPerson(g, L, 120 + i * 150 + k * 60, 440 + Math.abs(Math.sin(t * 8 + i)) * -14, 1.5, t * 3));
      if (Math.random() < 0.05) csPart({ x: Math.random() * W, y: 300, vy: -0.6, life: 60, txt: pick(['FREE!', 'THANK YOU!', 'HOORAY!']) }); } },
];
CUTSCENES.choice_prisoners_alone = [
  { d: 5, title: 'RUN!', cap: 'You grab the Warden\'s treasure and RUN. Behind you, the whole volcano EXPLODES!', zoom: 0.1, draw(g, W, H, k, t) {
      csSky(g, W, H, '#3a0a04', '#ff6a1a'); g.fillStyle = '#1a0a08'; g.beginPath(); g.moveTo(W * 0.45, H); g.lineTo(W * 0.7, 180); g.lineTo(W * 0.82, 180); g.lineTo(W, H); g.fill();
      if (Math.random() < 0.15) { csBoom(W * 0.76 + (Math.random() - .5) * 60, 180, FIRE, 0.8); cut.shake = 8; }
      csPerson(g, csHero().look, 160 + k * 300, 440 + Math.abs(Math.sin(t * 12)) * -10, 1.9, t * 4);
      g.font = '34px sans-serif'; g.textAlign = 'center'; g.fillText('💰', 200 + k * 300, 390 + Math.sin(t * 12) * 4); } },
];
CUTSCENES.choice_crown_return = [
  { d: 6, title: 'A KIND HEART', who: '🌊 Prince Riptide', cap: '"You… you\'re giving it back?" The SeaWings sing a blessing over you. Everyone feels stronger!', zoom: 0.08, draw(g, W, H, k, t) {
      csSky(g, W, H, '#0e5a8a', '#062a44');
      if (Math.random() < 0.4) csPart({ x: Math.random() * W, y: H + 10, vy: -2, life: 120, r: 3 + Math.random() * 4, c: 'rgba(220,250,255,0.6)' });
      csDragon(g, 'sea', W * 0.62, 300, 1.1, t, {}); g.save(); g.shadowColor = '#ffd700'; g.shadowBlur = 25; g.font = '40px sans-serif'; g.textAlign = 'center'; g.fillText('👑', W * 0.6, 220 + Math.sin(t * 2) * 6); g.restore();
      for (let i = 0; i < 3; i++) csDragon(g, 'sea', 120 + i * 120, 160 + Math.sin(t * 2 + i) * 15, 0.4, t, {});
      if (Math.random() < 0.1) csPart({ x: 100 + Math.random() * 400, y: 200, vy: -0.8, life: 60, txt: pick(['♪', '♫']) });
      csPerson(g, csHero().look, 220, 435, 2, t); } },
];
CUTSCENES.choice_crown_keep = [
  { d: 5, title: 'THE SEA CROWN', cap: 'You put on the Sea Crown. Power rushes through you… but the SeaWings swim away, sad and quiet.', zoom: 0.12, draw(g, W, H, k, t) {
      csSky(g, W, H, '#062a44', '#020a14');
      for (let i = 0; i < 3; i++) { g.save(); g.globalAlpha = 1 - k * 0.8; csDragon(g, 'sea', W * 0.7 + i * 60 + k * 300, 200 + i * 70, 0.5, t, {}); g.restore(); }
      g.save(); g.shadowColor = '#5ad1ff'; g.shadowBlur = 30; csPerson(g, { ...csHero().look, hat: 'crown' }, W * 0.35, 420, 2.4, t); g.restore(); } },
];
CUTSCENES.mechafall = [
  { d: 6, title: 'GAME OVER, ROBOT!', who: '😵 Brutus', cap: 'MECHA-BRUTUS explodes into a pile of bolts! Brutus crawls out: "Okay, okay… I give up. For REAL this time." The whole school cheers!', zoom: 0.1, draw(g, W, H, k, t) {
      csSky(g, W, H, '#ff9a5a', '#ffd9a0'); g.fillStyle = '#555'; g.fillRect(0, H - 60, W, 60);
      if (k < 0.45) { g.fillStyle = '#5d6d7e'; g.fillRect(W / 2 - 90, 240, 180, 160); if (Math.random() < 0.3) { csBoom(W / 2 + (Math.random() - .5) * 160, 300 + (Math.random() - .5) * 100, FIRE, 0.6); cut.shake = 10; } }
      else { once('mechaBoom', () => { cut.flash = 1; csBoom(W / 2, 320, FIRE, 2); });
        g.fillStyle = '#4a5562'; for (let i = 0; i < 8; i++) g.fillRect(W / 2 - 160 + i * 40, H - 80 + (i % 3) * 6, 26, 14);
        csPerson(g, { ...defaultLook('boy'), hair: 'spiky', outfit: '#1b1b1b', hat: 'crown' }, W / 2, H - 70, 1.6, t, 0.4);
        KID_LOOKS.forEach((L, i) => csPerson(g, L, 80 + i * 160, H - 40 + Math.abs(Math.sin(t * 8 + i)) * -14, 1.3, t * 3)); } } },
];
CUTSCENES.rushstart = [
  { d: 5, title: 'BOSS RUSH', cap: 'Every boss you ever faced… all in a row. No rest. No mercy. How fast can you beat them all?', zoom: 0.08, draw(g, W, H, k, t) {
      csSky(g, W, H, '#000', '#3a0a0a'); csEmbers(W, H, FIRE, 2);
      const bosses = ['sea', 'mud', 'sky', 'night', 'pearl', 'darkstalker', 'magmaw', 'leviathan'];
      bosses.forEach((tr, i) => { if (k * 10 < i * 0.9) return; g.save(); g.globalAlpha = Math.min(1, k * 10 - i * 0.9); csDragon(g, tr, 80 + i * 115, 300 + (i % 2) * 60, 0.55, t, {}); g.restore(); });
      g.save(); g.shadowColor = '#ffd700'; g.shadowBlur = 25; csPerson(g, csHero().look, W / 2, 440, 1.6, t); g.restore(); } },
];
Object.assign(CS_MUSIC, { queenfall: 'victory', evolve: 'wonder', choice_dark_spare: 'darkpeak', choice_dark_finish: 'darkstalker', choice_prisoners_free: 'victory', choice_prisoners_alone: 'volcano',
  choice_crown_return: 'seakingdom', choice_crown_keep: 'leviathan', mechafall: 'victory', rushstart: 'rush' });


// ---------------- ⚡ SIMPLER: quick start, auto stats, tidy tabs ----------------
function autoSpend(cls, stats, n) { // spend points the smart way for this class
  const C = CLASSES[cls], main = (C.atk && C.atk.stat) || 'str', plan = [main, main, 'res', main, 'spd', main, 'lck', 'res'];
  if (C.healer || C.spell.partyHeal) plan.splice(2, 0, 'eng');
  for (let i = 0; i < n; i++) stats[plan[i % plan.length]]++;
  return stats;
}
$('btnAutoStats').onclick = () => { draft.stats = autoSpend(draft.cls, { ...CLASSES[draft.cls].base }, START_POINTS); renderCreate(); };
$('btnQuickStart').onclick = () => {
  if (!$('heroName').value.trim()) { $('heroName').focus(); return popup('Type a name for your hero first! ✏️'); }
  if (spentPoints() < START_POINTS) draft.stats = autoSpend(draft.cls, { ...draft.stats }, START_POINTS - spentPoints());
  const h = takeDraft(); if (!h) return; heroes.push(h); mode = 'single'; startLocal();
};
// side panel tabs: Battle / Bag / Dragons
(() => {
  const tag = (el, t) => { const c = el && el.closest('.card'); if (c) c.dataset.tab = t; };
  tag($('equip'), 'bag'); tag($('btnCraft'), 'bag'); tag($('inv'), 'bag'); $('dragonArea').dataset.tab = 'dragons'; tag($('party'), 'battle'); tag($('log'), 'battle');
  $('side').dataset.tab = 'battle';
  document.querySelectorAll('#sideTabs [data-st]').forEach(b => b.onclick = () => { $('side').dataset.tab = b.dataset.st; document.querySelectorAll('#sideTabs [data-st]').forEach(x => x.classList.toggle('on', x === b)); });
})();
const _selectSlot = selectSlot;

// ---------------- 📖 TALKING SCENES ----------------
function talkMusic(ev) { const T = TALKS[(ev || {}).key]; if (!T) return 'wonder'; const sad = T.lines.filter(l => l[1] === 'sad').length, angry = T.lines.filter(l => l[1] === 'angry').length;
  return sad >= 2 ? 'sad' : angry >= 2 ? 'darkstalker' : T.bg === 'school' ? 'school' : 'wonder'; }
const TALK_BG = { storm: ['#0a1a2a', '#3a4a5a', '#1a2a3a'], swamp: ['#3a4a2a', '#8a9a5a', '#4a3a1e'], village: ['#7ec8f0', '#e8f6ff', '#6ab04c'], desert: ['#ffb36b', '#ffe6a0', '#e2b866'],
  forest: ['#2a6a3a', '#a8d8a0', '#2f6b2a'], night: ['#05030f', '#2a1a4a', '#1a1230'], school: ['#7ec8f0', '#e8f6ff', '#6ab04c'], arena: ['#c9341c', '#f2a33a', '#e0c080'],
  tower: ['#5a7ab0', '#c8d8f0', '#6e6676'], fire: ['#3a0a04', '#ff6a1a', '#3a2e26'], darkpeak: ['#05030f', '#3a1a5a', '#1a1230'], volcano: ['#2a0a04', '#7a2a08', '#3a1a10'],
  sea: ['#0e5a8a', '#062a44', '#c8b070'], sunset: ['#2a1640', '#ff9a5a', '#2a1a22'] };
function talkBackground(g, W, H, bg, t) {
  const c = TALK_BG[bg] || TALK_BG.sunset; csSky(g, W, H, c[0], c[1]);
  if (['night', 'darkpeak', 'sunset', 'storm'].includes(bg)) csStars(g, W, H, t);
  if (bg === 'darkpeak') for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(235,235,255,0.9)'; g.beginPath(); g.arc(560 + i * 120, 90 + i * 18, 28 - i * 6, 0, 7); g.fill(); }
  if (bg === 'sunset') { g.fillStyle = 'rgba(255,220,150,0.9)'; g.beginPath(); g.arc(W / 2, 330, 80, 0, 7); g.fill(); }
  if (['village', 'school', 'tower', 'desert', 'forest'].includes(bg)) csClouds(g, W, t, 70, 'rgba(255,255,255,0.7)');
  if (bg === 'storm') { csRain(W, H, 3); if (Math.random() < 0.01) { cut.flash = 0.4; } }
  if (bg === 'fire' || bg === 'volcano') csEmbers(W, H, ['#ff7b00', '#ffcc00'], 2);
  if (bg === 'sea' && Math.random() < 0.3) csPart({ x: Math.random() * W, y: H + 10, vy: -1.6, life: 140, r: 2 + Math.random() * 4, c: 'rgba(220,250,255,0.6)' });
  if (bg === 'arena') csArena(g, W, H, t, 1);
  if (bg === 'forest') csTrees(g, W, 380, t, 9, 1);
  if (bg === 'school') csSchool(g, W / 2, 400);
  g.fillStyle = c[2]; g.fillRect(0, 420, W, H - 420);
  if (bg === 'volcano') { g.fillStyle = `rgb(${220 + 30 * Math.sin(t * 2)},90,10)`; g.fillRect(0, 470, W, 30); }
}
function drawSpeaker(g, key, x, y, t, active, talking, flip) {
  const SP = SPEAKERS[key] || {}; g.save(); g.globalAlpha = active ? 1 : 0.45; const bob = talking ? Math.abs(Math.sin(t * 9)) * -5 : 0;
  if (key === 'hero') csPerson(g, csHero().look, x, y + bob, 2.4, t);
  else if (SP.look) csPerson(g, SP.look, x, y + bob, 2.4, t);
  else if (SP.dragon) { if (SP.glow) { g.shadowColor = SP.glow; g.shadowBlur = 30; } g.translate(x, y - 70 + bob); if (flip) g.scale(-1, 1); csDragon(g, SP.dragon, 0, 0, SP.small ? 0.75 : 1.2, t, {}); }
  g.restore();
}
function talkScenes(ev) {
  const T = TALKS[ev.key]; if (!T) return [];
  const heroName = (myHero() || (S && S.players[0]) || {}).name || 'You';
  const partners = T.lines.map(l => l[0]).filter(k => k !== 'hero' && k !== 'narrator');
  return T.lines.map(([who, mood, text], i) => {
    let partner = who !== 'hero' && who !== 'narrator' ? who : null;
    if (!partner) { for (let j = i - 1; j >= 0 && !partner; j--) if (partners.includes(T.lines[j][0])) partner = T.lines[j][0]; if (!partner) partner = partners[0] || (emberAway(S) ? null : 'ember'); }
    const SP = SPEAKERS[who] || {}, name = who === 'hero' ? heroName : SP.name;
    return { d: Math.max(3.6, 1.6 + text.length / 16), title: i === 0 ? (ev.chapter || '') : '', zoom: 0.03, cap: text,
      who: who === 'narrator' ? '' : `${who === 'hero' ? '🧍' : SP.icon || ''} ${name}${MOODS[mood] ? ' ' + MOODS[mood] : ''}`,
      draw(g, W, H, k, t) {
        talkBackground(g, W, H, T.bg, t);
        const talking = cut.el < 0.3 + text.length / 40;
        drawSpeaker(g, 'hero', W * 0.24, 430, t, who === 'hero', who === 'hero' && talking);
        if (partner) drawSpeaker(g, partner, W * 0.74, 430, t, who === partner, who === partner && talking, true);
        if (who === 'narrator') { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, W, H); }
        // feelings!
        const sx = who === 'hero' ? W * 0.24 : W * 0.74;
        if (mood === 'sad') { g.fillStyle = 'rgba(40,80,160,0.22)'; g.fillRect(0, 0, W, H); if (Math.random() < 0.5) csPart({ x: Math.random() * W, y: -10, vx: -0.5, vy: 7, life: 70, r: 1.5, c: 'rgba(170,200,255,0.6)' });
          if (who !== 'narrator' && Math.random() < 0.1) csPart({ x: sx + 14, y: 250, vy: 1.5, life: 40, r: 3, c: '#7dc8ff' }); }
        if (mood === 'angry') { g.fillStyle = `rgba(200,20,0,${0.14 + 0.06 * Math.sin(t * 8)})`; g.fillRect(0, 0, W, H); once('angry' + i, () => { cut.shake = 9; }); }
        if (mood === 'happy' && Math.random() < 0.25) csPart({ x: sx + (Math.random() - .5) * 160, y: 260 + Math.random() * 80, vy: -1.2, life: 50, r: 3, c: pick(['#ffd700', '#fff3a0', '#ff9ff3']), glow: 1 });
        if (mood === 'scared') { cut.shake = Math.max(cut.shake, 2.5); }
        if (MOODS[mood] && who !== 'narrator') { const by = 210 + Math.sin(t * 4) * 5; g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(sx + 70, by, 30, 0, 7); g.fill();
          g.beginPath(); g.moveTo(sx + 50, by + 20); g.lineTo(sx + 40, by + 44); g.lineTo(sx + 66, by + 26); g.fill(); g.font = '34px sans-serif'; g.textAlign = 'center'; g.fillText(MOODS[mood], sx + 70, by + 12); }
      } };
  });
}

// ---------------- 🐉 EMBER THE GUIDE: flies next to you and gives tips ----------------
let emberTurnKey = '';
function emberTick() {
  const me = myHero(), on = S && !emberAway(S) && !S.rush && me && me.alive && (S.phase === 'battle' || S.phase === 'explore');
  renderer.guideFor = on ? me.id : null;
  const p = myTurn(); if (!on || !p || watch.on) return;
  const key = S.round + ':' + S.cur; if (key === emberTurnKey) return; emberTurnKey = key;
  const foes = S.enemies.filter(e => e.alive && e.hostile), inv = invCount(p);
  let tip = null;
  if (p.hp < p.maxHp * 0.35) tip = inv.potion || inv.pie ? 'Your health is LOW! Drink a potion from your 🎒 Bag!' : 'Your health is low! Use 💚 Heal or 🩹 Bandage!';
  else if (p.god >= 6) tip = 'Your 🌟 God Power is FULL! Use it to heal everyone and hit every enemy!';
  else if (S.exitOpen && S.exit) tip = `The exit ${S.exit.icon} is open — walk there to keep going!`;
  else if (foes.some(e => e.hp < e.maxHp * 0.2)) tip = 'One enemy is almost beaten — finish it off!';
  else if (S.air != null || ((MAPS[S.map].stages[S.stage] || {}).underwater && (p.air ?? 6) <= 2)) tip = 'You need AIR! Swim to a bubble 🫧!';
  else if (Math.random() < 0.3) tip = pick(['You can do this! 💪', 'Walk close, then attack!', 'Tip: Magic moves cost MP — it comes back every turn.', 'I believe in you!', 'Watch out — dragons hit hard when they are angry!', 'Fast heroes can DODGE and hit back! 💨', 'Use your ability — it\'s stronger than a normal attack!']);
  if (tip) { renderer.says = renderer.says || []; renderer.says.push({ id: p.id, text: '🐉 Ember: ' + tip, t0: renderer.now() }); }
}

// ---------------- 📖 STORY JOURNAL ----------------
function openJournal() {
  if (!S) return; const box = $('popup'), cur = S.arena || S.pvp ? -1 : S.map;
  const chaps = MAPS.map((M, i) => { const n = i + 1;
    if (i < cur) return `<div class="chap"><b>📖 Chapter ${n}: ${esc(M.name)}</b><br>${esc(CHAPTER_TEXT[M.key] || '')}</div>`;
    if (i === cur) return `<div class="chap now"><b>📍 Chapter ${n}: ${esc(M.name)}</b><br><i>You are here! Your story is still being written…</i></div>`;
    return `<div class="chap lock"><b>🔒 Chapter ${n}: ???</b></div>`; }).join('');
  const ch = Object.entries(S.choices || {}).map(([k, v]) => { const o = (CHOICES[k] || { opts: [] }).opts.find(x => x.k === v); return o ? `<li>${o.label}</li>` : ''; }).join('');
  const hero = myHero() || S.players[0];
  box.innerHTML = `<div class="card wide journal">${hero ? `<div class="journalHero"><canvas id="jHero" width="90" height="100"></canvas><div><h2 style="margin:0">📖 The Legend of ${esc(hero.name)}</h2><div>${CLASSES[hero.cls].icon} ${CLASSES[hero.cls].name} · Level ${hero.lvl}${hero.pet ? ` · 🐲 ${esc(hero.pet.name)}` : ''}</div><div class="muted">The hero of this story — that's YOU!</div></div></div>` : ''}<h2>📖 The Story So Far</h2>${cur < 0 ? '<p class="muted">Play Story Mode to write your story!</p>' : chaps}
    ${ch ? `<h3>🔀 Your choices</h3><ul style="text-align:left">${ch}</ul>` : ''}<p><button id="popOk">Close</button></p></div>`;
  box.style.display = 'flex'; $('popOk').onclick = () => { box.style.display = 'none'; };
  const jc = $('jHero'); if (jc && hero) { const g = jc.getContext('2d'); g.scale(1.7, 1.7); renderer.drawPlayer(g, { ...hero, id: 'jHero', x: 0, y: 0, status: {}, alive: true }, 26, 34, performance.now() / 1000, true); }
}
$('btnStory').onclick = openJournal;

// ---------- 💎 STORY 2 cutscenes ----------
CUTSCENES.crystal = [
  { d: 4.5, title: 'THE STAR CRYSTAL', cap: 'Deep in a hidden lab, the hunters found the STAR CRYSTAL — the heart that holds every world together.', zoom: 0.06, draw(g, W, H, k, t) {
    csSky(g, W, H, '#0b1424', '#1d2b40'); g.fillStyle = '#2a3644'; g.fillRect(0, 380, W, H);
    for (let i = 0; i < 6; i++) { g.fillStyle = '#3a4656'; g.fillRect(60 + i * 160, 150, 90, 230); g.fillStyle = `rgba(0,255,150,${0.3 + 0.2 * Math.sin(t * 3 + i)})`; g.fillRect(75 + i * 160, 180, 60, 30); }
    g.fillStyle = '#556270'; g.fillRect(W / 2 - 90, 330, 180, 60); csCrystal(g, W / 2, 270, 2.2 + Math.sin(t * 2) * 0.1, t);
    csPerson(g, { gender: 'boy', skin: '#f1c27d', hairColor: '#e8c45c', hair: 'spiky', outfit: '#2c3e50', hat: 'none' }, W / 2 + 200, 400, 2.4, t);
  } },
  { d: 4, title: 'FULL POWER!', cap: 'Dr. Vex wanted to control EVERY dragon. He turned the crystal machine up to FULL POWER…', zoom: 0.1, draw(g, W, H, k, t) {
    csSky(g, W, H, '#0b1424', '#1d2b40'); g.fillStyle = '#2a3644'; g.fillRect(0, 380, W, H); g.fillStyle = '#556270'; g.fillRect(W / 2 - 90, 330, 180, 60);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + t * 3; csBeam(g, W / 2, 270, W / 2 + Math.cos(a) * 400, 270 + Math.sin(a) * 300, ['#7df9ff', '#ffffff'], t, 6 + k * 10); }
    csCrystal(g, W / 2 + (Math.random() - .5) * k * 14, 270, 2.2 + k, t);
  } },
  { d: 3.5, title: 'KA-BOOOOM!', cap: 'The crystal EXPLODED into 30 shards!', zoom: 0.12, draw(g, W, H, k, t) {
    g.fillStyle = `rgb(${255 - k * 200},${255 - k * 200},${255 - k * 150})`; g.fillRect(0, 0, W, H);
    if (k < 0.1) csBoom(W / 2, 270, ['#7df9ff', '#ffffff', '#b06bff'], 2);
    for (let i = 0; i < TOTAL_SHARDS; i++) { const a = i / TOTAL_SHARDS * Math.PI * 2, d = k * 420; csCrystal(g, W / 2 + Math.cos(a) * d, 270 + Math.sin(a) * d * 0.6, 0.8, t + i); }
  } },
  { d: 5, title: '30 SHARDS, 30 WORLDS', cap: 'The shards flew into 30 different worlds — Heaven, Hell, the Wild West, Atlantis, The End and more. Without them, every world will crack apart!', zoom: 0.05, draw(g, W, H, k, t) {
    csSky(g, W, H, '#14082a', '#2c1650'); csStars(g, W, H, t);
    CRYSTAL_WORLDS.forEach((w, i) => { const x = 75 + (i % 6) * 170, y = 100 + Math.floor(i / 6) * 78; const r = 31 + Math.sin(t * 3 + i) * 3;
      const gr = g.createRadialGradient(x, y, 4, x, y, r); gr.addColorStop(0, w.sky[1]); gr.addColorStop(1, w.sky[0]); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.strokeStyle = '#7df9ff'; g.lineWidth = 3; g.stroke(); g.font = '30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w.icon, x, y); g.textBaseline = 'alphabetic';
      if (k > i / TOTAL_SHARDS) csCrystal(g, x + 30, y - 28, 0.4, t + i); });
  } },
];
CUTSCENES.crystalend = [
  { d: 5, title: 'THE STAR CRYSTAL IS WHOLE', cap: 'All 30 shards are home. The Star Crystal shines warm and gentle again.', zoom: 0.06, draw(g, W, H, k, t) {
    csSky(g, W, H, '#ffd9a0', '#ff9f68'); csClouds(g, W, t, 90, 'rgba(255,255,255,0.8)');
    const gr = g.createRadialGradient(W / 2, 250, 10, W / 2, 250, 260); gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    csCrystal(g, W / 2, 250, 3 + Math.sin(t * 2) * 0.2, t); csPerson(g, csHero().look, W / 2 - 160, 460, 2.6, t); csDragon(g, 'sky', W / 2 + 180, 430, 0.9, t, { flip: true, glow: '#ffd27a' });
  } },
  { d: 5, title: 'EVERY WORLD IS SAVED', cap: 'Heaven sings, the Candy Kingdom throws a party, and even The End looks a little brighter. Thank you, hero!', zoom: 0.04, draw(g, W, H, k, t) {
    csSky(g, W, H, '#0e1a3a', '#3a2a6a'); csStars(g, W, H, t);
    CRYSTAL_WORLDS.forEach((w, i) => { const a = i / TOTAL_SHARDS * Math.PI * 2 + t * 0.3, x = W / 2 + Math.cos(a) * 330, y = 270 + Math.sin(a) * 180; g.font = '40px sans-serif'; g.textAlign = 'center'; g.fillText(w.icon, x, y); });
    csCrystal(g, W / 2, 270, 2.4, t);
  } },
];
Object.assign(CS_MUSIC, { crystal: 'crystaltheme', crystalend: 'crystaltheme' });
