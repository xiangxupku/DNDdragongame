// ============ 📜 UPDATES LIST · 🌐 LANGUAGE · 📱 PHONE/PC MODE · 💬 CHAT · 📷 SKIN UPLOAD ============
// ---------------- 📜 every update we added ----------------
const UPDATES = [
  { v: '4.9', name: 'The Armory Update', items: ['🧰 13 STORY TOOLS: find the glowing tool before the exit opens! 5 in Story 1 and 8 in Story 2, each with a team power', '🧨 6 NEW TOOLS for your bag: Dragon Net, Dynamite, First Aid Kit, War Horn, Smoke Pellet and Magic Hourglass', '⚔️ 10 NEW WEAPONS with powers: poison, burn, stun, extra reach, healing and more', '🛡️ 8 NEW ARMORS with powers: spikes, extra dodge, healing every turn, even hits that vanish into a rift', '✨ 3 matching sets (Phoenix, Rift and Star Crystal): wear the weapon and the armor for a bonus', '🎁 Story 2 bosses drop special gear for every hero', '👀 Your weapon and armor now show on your hero', '🛠️ 6 new crafting recipes, and more gear at both Blacksmiths', '📖 See every special item in How to Play, under Items & gear'] },
  { v: '4.8', name: 'The Musical Update', items: ['🎵 NEW ROLE: Musicians! 4 new classes, and the Bard joins them too', '🎸 Rockstar, 🥁 War Drummer, 🎧 DJ and 🎤 Opera Singer', '🎶 ENCORE: every move plays a note. 4 notes heal your team, make them Inspired and blast enemies', '🎼 Band bonus: with 2 or more Musicians you only need 3 notes', '🔊 New instrument sounds and attack animations', '💎 Story 2 has its own THEME SONG: Shine, Star Crystal. Sing along when you rest between fights', '🧭 New musical answers in the Which class are you? quiz', '🏆 Fixed: the Story 2 win screen now tells the Story 2 ending'] },
  { v: '4.7', name: 'The Theme Song', items: ['🎤 Dragon Realms has its own THEME SONG, with verses, a chorus and a big finish', '🎶 Sing along! The words show up on the title screen while the song plays', '🔥 The old title song, Dragon\'s Fire, is still in the 🎵 Songs list'] },
  { v: '4.6', name: 'Rift Keepers', items: ['🌀 6 NEW BOSSES: the Rift Keepers live in the cracks between worlds', '🐉 Each Rift Keeper pulls in dragons from the worlds on BOTH sides of its rift', '🌌 Swirling rift portal effect during Rift Keeper fights', '🦾 2 NEW Dr. Vex machines: the VEX-TANK (Wild West) and the VEX MEGA-SAUCER (Alien Planet)', '🗨️ New talking scenes for every new boss', '💰 Gold rewards for closing every rift'] },
  { v: '4.5', name: 'Story 2: 30 Worlds', items: ['🌍 5 NEW WORLDS in Story 2 — now 30 worlds and 30 shards!', '🏰 The Fairy-Tale Kingdom: a yellow brick path and Queen Thornheart', '🤠 The Wild West: tumbleweeds and Outlaw Rattlefang', '🔱 The Lost City of Atlantis: fish, light rays and Poseidragon', '🌸 The Cherry Blossom Dojo: falling petals and the Shadow Shogun', '🕹️ The Arcade World: pixel coins, a score counter and GLITCH, the Final Boss', '🐉 5 new dragon tribes, 5 Shard Guardians, 5 mini-bosses and 5 new songs'] },
  { v: '4.4', name: 'The Crystal Generals', items: ['💎 5 NEW BOSSES: Dr. Vex\'s Crystal Generals ambush you in Story 2', '❤️ Ruby (fire), 💙 Sapphire (ice), 💚 Emerald (poison), 💛 Topaz (thunder), 🖤 Obsidian (shadow)', '🚪 NEW final gate: fight ALL 5 generals at the same time before Crystal Vex', '🗨️ New talking scenes for every general', '💰 Big gold rewards for every general'] },
  { v: '4.3', name: 'Even More Story 2 Worlds', items: ['🌍 5 NEW WORLDS in Story 2 — now 25 worlds and 25 shards!', '🧸 The Toy Box: giant building blocks and General Teddy', '🏴‍☠️ Pirate Island: waves, a pirate ship and Captain Blackscale', '🎸 The Music World: a piano floor that lights up, and DJ Thunderbeat', '📚 The Endless Library: flying books and the Bookworm King', '👽 The Alien Planet: two suns, a UFO and Emperor Zorg', '🐉 5 new dragon tribes, 5 Shard Guardians, 5 mini-bosses and 5 new songs'] },
  { v: '4.2', name: 'Story 2 Bosses', items: ['⚔️ 20 NEW MINI-BOSSES — every Story 2 world now has one before its Shard Guardian', '🎪 Meet Bobo the Juggling Clown, Cerberus the Three-Headed, The Sandman, Gloop and Glop and more', '🦾 Dr. Vex ambushes you 3 times in his crystal battle machines', '🤖 VEX-MECH Mk I, 🐉 Mk II: The Crystal Hydra, and 🌑 SHADOW VEX', '💰 Gold for every boss you beat', '🔧 Fixed the Story 2 win message'] },
  { v: '4.1', name: 'More Story 2 Worlds', items: ['🌍 5 NEW WORLDS in Story 2 — now 20 worlds and 20 shards!', "🐞 The Giant's Garden: you shrink to the size of an ant", '🎨 The Paint World: everything is drawn in crayon', '🎪 The Circus of Chaos: clown dragons and spotlights', '🟢 The Slime World: bouncy jelly ground', "🏺 The Pharaoh's Tomb: torches, traps and a Sun-King dragon", '🐉 5 new dragon tribes, 5 new Shard Guardians and 5 new songs'] },
  { v: '4.0', name: 'STORY 2: The Shattered Crystal', items: ['💎 A whole NEW STORY: Dr. Vex tried to use the Star Crystal… and it EXPLODED into 15 shards!', '🌍 15 NEW WORLDS: Heaven, the Candy Kingdom, the Glowing Mushroom Forest, Dino Jungle, Blockworld, the Mirror World, Robot City, Ghost Town, the Storm Realm, the Crystal Caves, the Clockwork World, the Dream World, the Moon, Hell (the Fiery Underworld) and The End', '🐉 15 new dragon tribes and 15 Shard Guardian bosses', '💠 Final boss: CRYSTAL VEX', '🎵 17 new songs and new cutscenes', 'Start it from the main menu: 💎 Story 2'] },
  { v: '3.4', name: 'More Songs', items: ['🎵 16 NEW SONGS: Sea Spray Jig, Frog Choir, Market Day, Mirage Caravan, Fireflies at Dusk, Ash and Embers, Coral Lullaby, Aurora Lights, Moonlit Flight, Wings of the Queens, Golden Challenger, Ancient Wrath, BOSS RAGE!, Rise of the Hero, Campfire Stories and Above the Clouds', '🗺️ Many maps now have a second song that plays on every other stage', '⭐ Elite dragons, 🐉 Legendary dragons and 💢 raging bosses have their own fight songs', '🎵 NEW Songs menu: pick your favorite song, or 🔀 Shuffle all of them'] },
  { v: '3.3', name: 'Boss Fury & Cool Graphics', items: ['✨ Cooler graphics: big boss health bar, glowing boss rune circles, bouncing turn arrow, punchy damage numbers, hit sparks, health bars that show what you just lost, floating embers / fireflies / bubbles and sun rays', '💪 Every boss has much more HP and hits harder', '💢 BOSS RAGE: at half HP a boss gets stronger, tougher and attacks TWICE every turn', '💥 FURY SHOCKWAVE: every 3rd turn a boss blasts all heroes near it', '💚 Bosses heal a little every turn — burn or poison them to stop it!', '🛡️ Boss armor: stun, freeze and roots only last 1 turn on bosses', '📖 Story difficulty stays easy'] },
  { v: '3.2', name: 'Custom Textures', items: ['🎨 Hero textures: stripes, spots, dragon scales, stars, flames, checker, zigzag, camo, metal, glow, rainbow and galaxy, in any color', '📷 Upload your own picture as a texture', '🐲 Your pet dragon (and the dragon you ride) wears your texture too!', '🗺️ World textures: make the floor and walls Lava, Crystal, Candy, Night, Neon, Gold, Jungle or Snow', '💬 Chat style: pick your name color, font and a badge like 🐉 or 👑'] },
  { v: '3.1', name: 'Legends & the First Dragon', items: ['🐉👑 5 LEGENDARY Ancient Dragons can appear from level 4: Inferno the Ancient, Glacius the Eternal, Tempest the Deep, Umbra the Void and Gaia the Mountain — 3× your HP, they attack twice a turn, and give 5× XP + rare treasure',
    '☀️ NEW FINAL CHAPTER: the Sky Temple — fight ORIGIN, THE FIRST DRAGON, the hardest boss in the game (4 phases!)', '💪 All dragons are stronger, and bosses get MUCH stronger as you level up (and often attack twice)', '✨ You get 50% more XP from every fight'] },
  { v: '3.0', name: 'Legendary Classes', items: ['👑 6 secret LEGENDARY classes you unlock by finishing the game:', '🐲 Dragon Knight (beat the story) — starts riding a full-grown dragon!', '🌟 Starcaller (Peace Ending) — the best healer, throws falling stars',
    '🌑 Shadow Lord (Shadow Ending) — drinks life and reads minds', '🏆 Champion (Hero Ending) — strong at everything', '⏱️ Rush Master (finish Boss Rush) — the fastest hero ever', '☀️ Phoenix Knight (beat New Game+) — comes back to life once every fight!'] },
  { v: '2.9', name: 'Elite Dragons', items: ['⭐ From level 5, 1 in every 3 dragons is an ELITE: it has 1.5× the HP of your strongest hero and hits for about 2/3 of your damage', 'Elites glow gold with a ⭐ star, so you can see them coming'] },
  { v: '2.8', name: 'Every Village Is Different', items: ['❄️ Frostholm got its own 9 people: Elder Frida, Ice Fisher Nils, Furrier Olga, Blacksmith Bjorn, Sled-Dragon Inga, Lucky Lars, Fur Trader Sven, Cocoa Mae and your Winter Cabin',
    'Its own shops (Frost Forge sells Frost Blades and Crystal Armor!) and ☕ Hot Cocoa that heals and thaws you out',
    'A new layout: log cabins, a round stone plaza around a frozen pond, glowing lanterns, snowmen and an ice dragon statue', '🎵 New music for Frostholm, the Frozen North and the Hunters\' Lab'] },
  { v: '2.7', name: 'Deep Snow', items: ['❄️ 2 new snow dragons: FrostFang (fast, icy bites) and AuroraWing (glows like the northern lights, its flash can stun)', 'MORE dragons in every snowy area',
    'Snow details: snowdrifts, footprints that YOU and the dragons leave behind, breath clouds in the cold, sparkling glints, wind, snowbanks and a cracked frozen lake',
    'Giant dragon shadows fly over the snow', 'Frostholm: snow on the roofs, icicles, chimney smoke, snowmen, an ice dragon statue and baby snow dragons hopping around'] },
  { v: '2.6', name: 'The Frozen North & the Dragon Hunters', items: ['New chapters: ❄️ Frostholm Village (a snowy village!), the Frozen North (Snowy Pass, dark glowing Crystal Caves, the Frozen Lake, the IceWing Queen) and 🧪 the Hunters\' Lab',
    'Fight HUMAN dragon hunters who use dragons for tests — free the dragons and beat Professor Grimsby', 'New dragons: SnowWings and CrystalWings', '🎁 Gift boxes instead of chests in the snow',
    '🔧 ALL weapons and armor wear out now (fix them with Repair Kits or the Blacksmith)', '🐲 Your dragon grows by fighting — and you can set dragons free 🕊️', '💫 Teleport Stones + 2 new side quests',
    '🔥 New Game+: keep your level and play again harder', '🧱 New role: Tanks + 4 new classes (Guardian, Viking, Witch, Sniper)', 'Dragons are always 1–2 levels above you!',
    '📜 This updates list, 💬 chat on the main screen, 🌐 language (English / 中文 / Español), 📱/💻 phone or computer mode, 📷 upload your own skin', '🔊 More sound effects and ✨ better graphics (falling snow, cave lights, vignette)'] },
  { v: '2.5', name: 'Ember & the Story', items: ['🐉 Ember, your guide dragon', '💬 26 talking scenes with feelings (sad, happy, angry, scary) and chapter titles', '📖 Story journal', '⚡ Quick Start, auto stats, auto level-up, 📖 Story difficulty, side panel tabs', '✨ More effects', '6 new classes'] },
  { v: '2.4', name: 'Action!', items: ['⚔️ Every class has its own attack animations (39 styles, meteor Finishing Blow)', '📱 Phone controls dock + bigger sideways map', '🎬 Cinematic cutscenes + 10 new cutscenes'] },
  { v: '2.3', name: 'Fantasy RPG Look', items: ['🏰 Animated dragon kingdom background with a fire-breathing dragon', 'Gold & bronze theme, glowing buttons, scroll quests, gem skill icons'] },
  { v: '2.2', name: 'Classes & Quiz', items: ['6 new classes', '🎨 New class picker with filters and stat bars', '🧭 Personality quiz (MBTI-style)'] },
  { v: '2.1', name: 'Main Screen & Trading', items: ['🏠 Main screen + 📖 How to Play guide', '🔥 New music instruments', '🧳 Trader Tibbs on every map', '🤝 Player trading', '📦 Item stacking + bigger backpack'] },
  { v: '2.0', name: 'ONLINE!', items: ['🌍 The game became a real website anyone can play'] },
  { v: '1.9', name: 'Draw Yourself', items: ['🖌️ Draw your own hero', '💬 Feedback wall'] },
  { v: '1.8', name: 'Story Part 2', items: ['🌋 Volcano Prison, 🌊 Kingdom of the Sea, 🏫 Back to School', '🔀 Choices with 3 endings', '🤝 Companions, 📜 side quests, 🏠 your base, ✨ dragon evolution, ⏱️ Boss Rush'] },
  { v: '1.7', name: 'Online PvP', items: ['🏟️ PvP lobby, duels, 2v2, chat, trophies and ranks, 3 servers', 'Potions, crafting, riding dragons, daily quests, emotes', '🌑 Darkstalker\'s Peak'] },
  { v: '1.0', name: 'The First Adventure', items: ['The ship, the pond, the village, the desert, the forest, the stronghold, the school, the SkyWing Arena, the Queens\' Tower and the Last Stand', 'Online co-op, Watch Mode, PvP, Dragon Arena'] },
];
function openUpdates() {
  const box = $('popup');
  box.innerHTML = `<div class="card wide"><h2>📜 Every Update</h2><div class="updList">${UPDATES.map((u, i) => `<div class="upd"><b>v${u.v} — ${esc(u.name)}</b>${i === 0 ? ' <span style="background:#ff3b6b;color:#fff;border-radius:6px;padding:0 6px;font-size:11px">NEWEST</span>' : ''}
    <ul>${u.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div><p><button id="popOk">Close</button></p></div>`;
  box.style.display = 'flex'; $('popOk').onclick = () => { box.style.display = 'none'; };
}
$('tUpdates').onclick = openUpdates; $('btnUpdatesMenu').onclick = openUpdates;

// ---------------- 🌐 LANGUAGE (menus and buttons) ----------------
const LANG = {
  '#tPlay': { zh: '▶ 开始游戏', es: '▶ JUGAR' }, '#tHow': { zh: '📖 玩法说明', es: '📖 Cómo jugar' }, '#tFeedback': { zh: '💬 反馈', es: '💬 Comentarios' },
  '.titleCrest': { zh: '⚔ ⸻ 龙与地下城冒险 ⸻ ⚔', es: '⚔ ⸻ UNA AVENTURA DE D&D ⸻ ⚔' },
  '.titleSub': { zh: '一位被众神祝福的拾荒者，必须让世界恢复平衡……并在未来生存下去。', es: 'Un buscador bendecido por los dioses debe equilibrar el mundo… y sobrevivir al futuro.' },
  '#tUpdates': { zh: '📜 更新列表', es: '📜 Novedades' }, '#tChat': { zh: '💬 聊天', es: '💬 Chat' },
  '#btnSingle b': { zh: '开始', es: 'JUGAR' }, '#btnSingle small': { zh: '故事模式——一个人玩或轮流玩', es: 'Modo historia — solo o por turnos' },
  '#btnHowMenu b': { zh: '玩法说明', es: 'Cómo jugar' }, '#btnHowMenu small': { zh: '一步一步学会所有东西', es: 'Aprende todo, paso a paso' },
  '#btnFeedback b': { zh: '反馈', es: 'Comentarios' }, '#btnFeedback small': { zh: '想法、错误，或你喜欢的东西', es: 'Ideas, errores o lo que te encanta' },
  '.moreTitle': { zh: '🎮 更多玩法', es: '🎮 Más modos de juego' },
  '#btnOnline b': { zh: '在线合作', es: 'Cooperativo en línea' }, '#btnPvpOnline b': { zh: '在线对战大厅', es: 'Sala PvP en línea' }, '#btnRush b': { zh: '首领连战', es: 'Jefes seguidos' },
  '#btnPvp b': { zh: '玩家对战', es: 'Batalla PvP' }, '#btnArena b': { zh: '龙之竞技场', es: 'Arena de dragones' }, '#btnWatch b': { zh: '观看模式', es: 'Modo espectador' }, '#btnDailyMenu b': { zh: '每日任务', es: 'Misiones diarias' },
  '#btnAddHero': { zh: '➕ 添加英雄', es: '➕ Añadir héroe' }, '#btnNewHero': { zh: '🔄 新英雄', es: '🔄 Nuevo héroe' }, '#btnUpdatesMenu': { zh: '📜 更新列表', es: '📜 Novedades' }, '#btnChatMenu': { zh: '💬 聊天', es: '💬 Chat' },
  '#menuHome': { zh: '🏠 主界面', es: '🏠 Pantalla principal' }, '#pickHome': { zh: '🏠 主界面', es: '🏠 Pantalla principal' },
  '#pickClass p b': { zh: '第1步：选择你的职业', es: 'Paso 1: Elige tu clase' }, '#btnQuiz': { zh: '🧭 不知道选什么？做个小测验！', es: '🧭 ¿No sabes? ¡Haz el test!' },
  '#pickNext': { zh: '下一步：名字和属性 ➡', es: 'Siguiente: nombre y estadísticas ➡' }, '#btnQuickStart': { zh: '⚡ 快速开始——马上玩！', es: '⚡ Inicio rápido — ¡juega ya!' },
  '#createDone': { zh: '✔ 进入世界', es: '✔ Entrar al mundo' }, '#createBack': { zh: '⬅ 换职业', es: '⬅ Cambiar clase' }, '#btnAutoStats': { zh: '✨ 自动分配', es: '✨ Automático' },
  '#aEnd': { zh: '⏭️ 结束回合', es: '⏭️ Terminar turno' }, '#btnCraft': { zh: '🛠️ 制作', es: '🛠️ Fabricar' }, '#btnStory': { zh: '📖 故事', es: '📖 Historia' },
  '#sideTabs [data-st="battle"]': { zh: '⚔️ 战斗', es: '⚔️ Batalla' }, '#sideTabs [data-st="bag"]': { zh: '🎒 背包', es: '🎒 Bolsa' }, '#sideTabs [data-st="dragons"]': { zh: '🐲 龙', es: '🐲 Dragones' },
  '#btnQuit': { zh: '☰ 菜单', es: '☰ Menú' }, '#howBack': { zh: '⬅ 返回', es: '⬅ Volver' }, '#howPlay': { zh: '▶️ 开始！', es: '▶️ ¡Jugar!' },
};
function applyLang(lang) {
  for (const [sel, tr] of Object.entries(LANG)) document.querySelectorAll(sel).forEach(el => {
    if (el.dataset.en == null) el.dataset.en = el.innerHTML;
    el.innerHTML = lang !== 'en' && tr[lang] ? tr[lang] : el.dataset.en;
  });
  document.documentElement.lang = lang === 'zh' ? 'zh' : lang === 'es' ? 'es' : 'en';
}
(() => { const L = load('dnd_lang') || 'en'; $('langPick').value = L; applyLang(L);
  $('langPick').onchange = () => { store('dnd_lang', $('langPick').value); applyLang($('langPick').value); hint(''); if ($('langPick').value !== 'en') popup($('langPick').value === 'zh' ? '🌐 菜单和按钮已经换成中文了！（故事和战斗文字还是英文。）' : '🌐 ¡Los menús y botones ahora están en español! (La historia y las batallas siguen en inglés.)'); }; })();

// ---------------- 📱 PHONE or 💻 COMPUTER mode ----------------
function applyDevice(v) { document.body.classList.toggle('forcePhone', v === 'phone'); document.body.classList.toggle('forcePC', v === 'pc'); if (typeof fitBoard === 'function') fitBoard(); if (S) phoneDock(); }
(() => { const v = load('dnd_device') || 'auto'; $('devicePick').value = v; applyDevice(v);
  $('devicePick').onchange = () => { store('dnd_device', $('devicePick').value); applyDevice($('devicePick').value); }; })();

// ---------------- 💬 CHAT on the main screen (everyone online) ----------------
let wws = null, wLines = [];
function chatName() { return (heroes[0] && heroes[0].name) || (load('dnd_last_hero') || {}).name || 'Player'; }
function renderWChat() { const log = $('wLog'); if (!log) return; log.innerHTML = wLines.map(l => l.sys ? `<div class="sys">${esc(l.text)}</div>` : `<div>${chatNameHtml(l.name, l.st)}${chatTextHtml(l.text, l.st)}</div>`).join(''); log.scrollTop = 1e6; }
function openChat() {
  const box = $('popup');
  box.innerHTML = `<div class="card wide"><h2>💬 Chat</h2><p class="muted">Talk with everyone who is playing right now. Be kind! 🛡️ Never share your real name, school, address or passwords.</p>
    <div class="chatLog" id="wLog"></div><div class="row" style="margin-top:6px"><input id="wIn" maxlength="200" placeholder="Type a message…" style="flex:1"><button class="gold" id="wSend">Send</button></div>
    <p><button id="popOk">Close</button></p></div>`;
  box.style.display = 'flex'; $('popOk').onclick = () => { box.style.display = 'none'; };
  const send = () => { const t = $('wIn').value.trim(); if (!t) return; if (!wws || wws.readyState !== 1) { wLines.push({ sys: 1, text: 'Not connected to the server.' }); return renderWChat(); }
    wws.send(JSON.stringify({ t: 'wchat', name: chatName(), text: t, st: chatStyle })); $('wIn').value = ''; };
  $('wSend').onclick = send; $('wIn').onkeydown = e => { if (e.key === 'Enter') send(); };
  if (!location.protocol.startsWith('http')) { wLines = [{ sys: 1, text: 'Chat works when you play on the website or through the server (start-server.bat).' }]; return renderWChat(); }
  if (wws && wws.readyState <= 1) return renderWChat();
  wLines = [{ sys: 1, text: 'Connecting…' }]; renderWChat();
  wws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  wws.onopen = () => { wws.send(JSON.stringify({ t: 'hello', srv: 1 })); wws.send(JSON.stringify({ t: 'wchatJoin' })); };
  wws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.t === 'wchatHist') { wLines = [{ sys: 1, text: 'Connected! Say hi 👋' }].concat(m.list); renderWChat(); }
    if (m.t === 'wchat') { wLines.push(m); if (wLines.length > 80) wLines.shift(); renderWChat(); if ($('popup').style.display !== 'flex') hint(`💬 ${m.name}: ${m.text}`); }
    if (m.t === 'wchatErr') { wLines.push({ sys: 1, text: m.why }); renderWChat(); } };
  wws.onclose = () => { wLines.push({ sys: 1, text: 'Disconnected.' }); renderWChat(); };
}
$('tChat').onclick = openChat; $('btnChatMenu').onclick = openChat;

// ---------------- 🎨 CUSTOM TEXTURES: world look + chat text style + uploaded hero texture ----------------
const WORLD_TEXES = [['normal', '🗺️ Normal'], ['lava', '🌋 Lava'], ['crystal', '💎 Crystal'], ['candy', '🍭 Candy'], ['night', '🌙 Night'], ['neon', '🟪 Neon'], ['gold', '🪙 Gold'], ['jungle', '🌴 Jungle'], ['snow', '❄️ Snow']];
window.WORLD_TEX = localStorage.getItem('dnd_worldtex') || 'normal';
const CHAT_COLORS = ['#ffd166', '#ffffff', '#ff6b6b', '#ff9f43', '#2ecc71', '#48dbfb', '#7d8cff', '#c56cf0', '#ff6bd6', '#7df9ff'];
const CHAT_FONTS = [['Normal', 'inherit'], ['Storybook', "Georgia, 'Times New Roman', serif"], ['Comic', "'Comic Sans MS', 'Chalkboard SE', cursive"], ['Typewriter', "'Courier New', monospace"], ['Fancy', "'Brush Script MT', 'Segoe Script', cursive"], ['BIG & LOUD', "Impact, 'Arial Black', sans-serif"]];
const CHAT_BADGES = ['', '🐉', '🔥', '❄️', '⭐', '👑', '⚔️', '🛡️', '🌊', '🌙', '💎', '🍕', '🐱', '😎', '🌈'];
function cStyle(st) { st = st || {}; const n = (v, a) => Math.max(0, Math.min(a.length - 1, v | 0)); return { c: n(st.c, CHAT_COLORS), f: n(st.f, CHAT_FONTS), b: n(st.b, CHAT_BADGES) }; }
let chatStyle = cStyle(load('dnd_chatstyle'));
function chatNameHtml(name, st) { st = cStyle(st); const b = CHAT_BADGES[st.b]; return `<b style="color:${CHAT_COLORS[st.c]};font-family:${CHAT_FONTS[st.f][1]}">${b ? b + ' ' : ''}${esc(name)}:</b> `; }
function chatTextHtml(text, st) { st = cStyle(st); return `<span style="font-family:${CHAT_FONTS[st.f][1]}">${esc(text)}</span>`; }
function openTextures() {
  const box = $('popup');
  const draw = () => {
    const st = chatStyle;
    box.innerHTML = `<div class="card wide texBox"><h2>🎨 Textures</h2>
      <h3>🗺️ World texture</h3><p class="muted">Changes how the floor and walls look on YOUR screen.</p>
      <div class="lookRow">${WORLD_TEXES.map(([k, n]) => `<button data-w="${k}" class="${window.WORLD_TEX === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <h3>💬 Chat text style</h3><p class="muted">Everyone sees your style in chat.</p>
      <div class="lookRow"><span>Color</span>${CHAT_COLORS.map((c, i) => `<button data-c="${i}" class="sw ${st.c === i ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>
      <div class="lookRow"><span>Font</span>${CHAT_FONTS.map(([n, f], i) => `<button data-f="${i}" class="${st.f === i ? 'on' : ''}" style="font-family:${f}">${n}</button>`).join('')}</div>
      <div class="lookRow"><span>Badge</span>${CHAT_BADGES.map((b, i) => `<button data-b="${i}" class="${st.b === i ? 'on' : ''}">${b || 'None'}</button>`).join('')}</div>
      <div class="chatLog" style="height:auto;padding:8px">${chatNameHtml(chatName(), st)}${chatTextHtml('Hi! This is how my messages look 🐲', st)}</div>
      <h3>🧍 Hero &amp; dragon texture</h3><p class="muted">Make or edit a hero, then pick a <b>🎨 Texture</b> (stripes, scales, flames, galaxy…) or <b>📷 Upload a texture</b>. Your pet dragon wears it too!</p>
      <p><button class="gold" id="popOk">Done</button></p></div>`;
    box.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { window.WORLD_TEX = b.dataset.w; localStorage.setItem('dnd_worldtex', b.dataset.w); draw(); });
    for (const k of ['c', 'f', 'b']) box.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => { chatStyle = cStyle({ ...chatStyle, [k]: +b.dataset[k] }); localStorage.setItem('dnd_chatstyle', JSON.stringify(chatStyle)); draw(); });
    $('popOk').onclick = () => { box.style.display = 'none'; };
  };
  draw(); box.style.display = 'flex';
}
for (const id of ['tTex', 'btnTexMenu', 'btnTex']) if ($(id)) $(id).onclick = openTextures;

// ---------------- 🎵 SONGS: pick your favorite song, shuffle, or let the map choose ----------------
function openSongs() {
  try { music.unlock(); } catch (e) {}
  const box = $('popup');
  const draw = () => {
    const keys = Object.keys(THEMES), cur = music.want;
    box.innerHTML = `<div class="card wide"><h2>🎵 Songs</h2><p class="muted">${keys.length} songs, all made by the game itself! Now playing: <b>${esc(THEMES[cur] ? THEMES[cur].name : '')}</b></p>
      <div class="lookRow"><button data-p="auto" class="${music.pick === 'auto' ? 'on' : ''}">🗺️ Auto (each map has its song)</button> <button data-p="shuffle" class="${music.pick === 'shuffle' ? 'on' : ''}">🔀 Shuffle</button> <button id="songMute">${music.on ? '🔇 Mute' : '🔊 Unmute'}</button></div>
      <div class="songList">${keys.map(k => `<button data-p="${k}" class="${music.pick === k ? 'on' : cur === k ? 'playing' : ''}">${cur === k ? '▶️ ' : '🎵 '}${esc(THEMES[k].name)}</button>`).join('')}</div>
      <p class="muted">Tap a song to keep playing it everywhere. Tap 🗺️ Auto to go back to normal.</p>
      <p><button class="gold" id="popOk">Done</button></p></div>`;
    box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { music.unlock(); music.setPick(b.dataset.p); renderMusicBtns(); draw(); });
    $('songMute').onclick = () => { toggleMusic(); draw(); };
    $('popOk').onclick = () => { box.style.display = 'none'; };
  };
  draw(); box.style.display = 'flex';
}
// 🎤 sing along: the words show on the title screen, in cutscenes, and while you rest between fights
setInterval(() => { const w = music.lyric(), txt = w ? '🎤 ' + w : '';
  const put = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };
  put($('titleLyric'), txt);
  if (cut.on && music.T && music.T.song) put($('csSong'), (txt || '🎵 ' + music.T.name) + ' ·');
  const gl = $('gameLyric'), on = music.on && !!(music.T && music.T.song) && !!S && !cut.on && ['clear', 'levelup', 'victory'].includes(S.phase);
  if (gl) { put(gl, on ? txt : ''); gl.style.display = on ? 'block' : 'none'; } }, 100);
for (const id of ['tSongs', 'btnSongsMenu', 'btnSongs']) if ($(id)) $(id).onclick = openSongs;
// 📷 upload a picture → a tiny 32x32 pattern for your clothes and pet dragon
function uploadTex() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; if (f.size > 8 * 1024 * 1024) return popup('That picture is too big (max 8 MB).');
    const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => {
      let url = null; for (const n of [32, 24, 16]) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
        const sc = Math.max(n / im.width, n / im.height), w = im.width * sc, h = im.height * sc; g.drawImage(im, (n - w) / 2, (n - h) / 2, w, h);
        const u = c.toDataURL('image/png'); if (validTex(u)) { url = u; break; } }
      if (!url) return popup('Sorry, that picture didn\'t work. Try another one!');
      draft.look.texImg = url; draft.look.tex = 'img'; renderLook(); popup('📷 Your picture is now a texture on your clothes (and your pet dragon)!'); };
      im.onerror = () => popup('Sorry, that file is not a picture.'); im.src = rd.result; }; rd.readAsDataURL(f); };
  inp.click();
}

// ---------------- 📷 UPLOAD A SKIN (your own picture becomes your hero) ----------------
function uploadSkin() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; if (f.size > 8 * 1024 * 1024) return popup('That picture is too big (max 8 MB).');
    const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => {
      const c = document.createElement('canvas'); c.width = DRAW_W; c.height = DRAW_H; const g = c.getContext('2d');
      const sc = Math.min(DRAW_W / im.width, DRAW_H / im.height), w = im.width * sc, h = im.height * sc; g.drawImage(im, (DRAW_W - w) / 2, DRAW_H - h, w, h);
      const d = g.getImageData(0, 0, DRAW_W, DRAW_H); for (let i = 0; i < d.data.length; i += 4) if (d.data[i] > 235 && d.data[i + 1] > 235 && d.data[i + 2] > 235) d.data[i + 3] = 0; // white background → see-through
      g.putImageData(d, 0, 0); const url = c.toDataURL('image/png'); if (!validDrawn(url)) return popup('Sorry, that picture didn\'t work. Try another one!');
      draft.look.drawn = url; renderLook(); popup('📷 Your picture is now your hero skin! Press 🖌️ Edit my drawing to touch it up.'); };
      im.onerror = () => popup('Sorry, that file is not a picture.'); im.src = rd.result; }; rd.readAsDataURL(f); };
  inp.click();
}
