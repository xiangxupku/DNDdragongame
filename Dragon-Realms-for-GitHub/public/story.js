// ============ 📖 THE STORY: talking scenes, the guide dragon Ember, chapters and the story journal ============
// Each talking scene: lines of [speaker, mood, text]. Moods: normal, happy, sad, angry, scared.
const SPEAKERS = {
  ember:   { name: 'Ember', icon: '🐉', dragon: 'sky', small: true, glow: '#ffd27a' },
  hero:    { name: null, icon: '🧍' },
  narrator:{ name: 'Story', icon: '📖' },
  gus:     { name: 'Chef Gus', icon: '👨‍🍳', look: { gender: 'boy', skin: '#e0ac69', hairColor: '#5a3825', hair: 'short', outfit: '#ecf0f1', hat: 'none' } },
  nova:    { name: 'Nova', icon: '🏹', look: { gender: 'girl', skin: '#8d5524', hairColor: '#e05fb4', hair: 'ponytail', outfit: '#8e44ad', hat: 'cap' } },
  brutus:  { name: 'Brutus', icon: '😈', look: { gender: 'boy', skin: '#f1c27d', hairColor: '#1b1b1b', hair: 'spiky', outfit: '#1b1b1b', hat: 'crown' } },
  seaqueen:{ name: 'SeaWing Queen', icon: '👑', dragon: 'sea' },
  mudqueen:{ name: 'MudWing Queen', icon: '👑', dragon: 'mud' },
  skyqueen:{ name: 'SkyWing Queen', icon: '👑', dragon: 'sky' },
  timekeeper: { name: 'The Timekeeper', icon: '⏳', dragon: 'night' },
  pearl:   { name: 'Pearl', icon: '🐚', dragon: 'pearl' },
  darkstalker: { name: 'Darkstalker', icon: '🌑', dragon: 'darkstalker' },
  magmaw:  { name: 'Warden Magmaw', icon: '🌋', dragon: 'magmaw' },
  messenger: { name: 'SeaWing Messenger', icon: '🌊', dragon: 'sea', small: true },
  riptide: { name: 'Prince Riptide', icon: '🌊', dragon: 'sea', small: true },
  leviathan: { name: 'The Leviathan', icon: '🐍', dragon: 'leviathan' },
  elder:   { name: 'Elder Frida', icon: '🧓', look: { gender: 'girl', skin: '#f1c27d', hairColor: '#f2f2f2', hair: 'bun', outfit: '#2980b9', hat: 'hood' } },
  icequeen:{ name: 'IceWing Queen', icon: '👑', dragon: 'ice' },
  grimsby: { name: 'Professor Grimsby', icon: '🎩', look: { gender: 'boy', skin: '#ffe0c2', hairColor: '#f2f2f2', hair: 'bald', outfit: '#5b2c6f', hat: 'none' } },
  testdragon: { name: 'Test Dragon #7', icon: '😿', dragon: 'sky', small: true },
};
const MOODS = { normal: '', happy: '😄', sad: '😢', angry: '😡', scared: '😱' };
// bg: background look for the scene
const TALKS = {
  'ship:0': { bg: 'storm', lines: [
    ['ember', 'happy', 'Psst! Wake up! Hi, I\'m Ember — a tiny spirit dragon. The gods sent me to be your guide!'],
    ['hero', 'scared', 'Where am I?! Why is this ship full of DRAGONS?!'],
    ['ember', 'normal', 'You are a scavenger chosen by the gods. Dragons and humans are at war… and YOU can stop it.'],
    ['ember', 'happy', 'First, let\'s get off this ship! Beat the guards and climb the ladders. I\'ll give you tips — I\'m small but smart!']] },
  'ship:2': { bg: 'storm', lines: [
    ['seaqueen', 'angry', 'A HUMAN on MY ship? Throw it to the sharks!'],
    ['hero', 'angry', 'I don\'t want to fight you… but I won\'t let you hurt me either!'],
    ['ember', 'normal', 'She\'s strong. Use your best moves, and drink a potion when your health gets low!']] },
  'pond:0': { bg: 'swamp', lines: [
    ['hero', 'sad', 'Ugh… the ship crashed. I\'m covered in mud from head to toe.'],
    ['ember', 'happy', 'Hehe! You look like a MudWing! Careful — mud puddles HEAL them.']] },
  'pond:3': { bg: 'swamp', lines: [
    ['mudqueen', 'normal', 'My soldiers say you fight with honor, little human. Show me.'],
    ['hero', 'normal', 'If I win… will you stop fighting the humans?'],
    ['mudqueen', 'normal', 'A MudWing keeps her word. Win, and there will be peace.']] },
  'village:0': { bg: 'village', lines: [
    ['gus', 'happy', 'A visitor! Welcome to our little village! You look hungry, friend.'],
    ['gus', 'sad', 'Most of our village burned in the war. My little brother went to fight… and he never came home.'],
    ['hero', 'sad', 'I\'m so sorry, Gus.'],
    ['gus', 'happy', 'Then end this war for all of us. Take this crystal — if you ever fall, it will bring you home.'],
    ['ember', 'happy', 'Shops, a wheel of fortune, and PIE! Let\'s get ready!']] },
  'desert:0': { bg: 'desert', lines: [
    ['ember', 'scared', 'It\'s SO hot! And watch out — quicksand and SkyWing fire traps are everywhere!'],
    ['hero', 'normal', 'Two queens made peace. Only a few more to go.']] },
  'desert:3': { bg: 'desert', lines: [
    ['skyqueen', 'angry', 'You beat the SeaWings AND the MudWings? HA! You will MELT in my fire!'],
    ['hero', 'angry', 'Then I\'ll be the first human who doesn\'t!']] },
  'forest:0': { bg: 'forest', lines: [
    ['ember', 'happy', 'Look at all the colors! RainWings, LeafWings, SilkWings… this forest is ALIVE!'],
    ['hero', 'happy', 'It\'s beautiful. It\'s hard to believe there\'s a war at all.']] },
  'stronghold:0': { bg: 'night', lines: [
    ['ember', 'scared', 'I don\'t like this place. It feels like… time is broken here.'],
    ['hero', 'normal', 'Stay close to me, Ember. We\'ll be okay.']] },
  'stronghold:2': { bg: 'night', lines: [
    ['timekeeper', 'angry', 'Fools! I hold the power of TIME. I will erase you from history!'],
    ['ember', 'angry', 'Leave my friend ALONE!']] },
  'stronghold:after': { bg: 'night', lines: [
    ['timekeeper', 'angry', 'If I fall… then you fall WITH ME!'],
    ['ember', 'scared', 'LOOK OUT!!'],
    ['narrator', 'sad', 'Ember jumps in front of the time blast to save you.'],
    ['hero', 'sad', 'EMBER! No… no, no, no…'],
    ['ember', 'sad', 'Don\'t cry… you have to keep going. Balance the world… for me… promise?'],
    ['hero', 'sad', 'I promise, Ember. I promise.'],
    ['narrator', 'sad', 'Ember\'s light breaks into tiny golden sparks. Only a glowing feather is left. Then the time portal pulls you away…']] },
  'school:0': { bg: 'school', lines: [
    ['hero', 'sad', 'The future?! A SCHOOL?! …and Ember is gone.'],
    ['nova', 'happy', 'Hey, new kid! Why so sad? I\'m Nova. Stick with me — and watch out for the bullies.'],
    ['hero', 'normal', 'Thanks, Nova. I really need a friend right now.']] },
  'school:bully': { bg: 'school', lines: [
    ['brutus', 'angry', 'So YOU\'RE the new kid everyone talks about? Give me your lunch money… AND that stupid glowing feather!'],
    ['hero', 'angry', 'That feather is all I have left of Ember. You will NOT touch it!']] },
  'arena:0': { bg: 'arena', lines: [
    ['hero', 'sad', 'Another timeline… my gear is gone, my levels are gone… and I\'m all alone.'],
    ['narrator', 'normal', 'The SkyWing crowd roars. But deep in your pocket, the feather glows… just a little.']] },
  'arena:4': { bg: 'arena', lines: [
    ['pearl', 'angry', 'Nobody has EVER beaten me. You\'re just a weak little human!'],
    ['hero', 'angry', 'I\'m not weak. I made a promise to my best friend — and I\'m keeping it!']] },
  'tower:0': { bg: 'tower', lines: [
    ['narrator', 'normal', 'The last humans summoned you to save their world. Fifteen floors stand between you and the queens.'],
    ['hero', 'normal', 'Then I\'ll climb all fifteen.']] },
  'battlefield:0': { bg: 'fire', lines: [
    ['narrator', 'scared', 'ALL the queens land at once. You are surrounded… and then the feather starts to BURN with golden light!'],
    ['ember', 'happy', 'Did you miss me?! The gods let me come back — because you kept your promise!'],
    ['hero', 'happy', 'EMBER!!! You\'re BACK!'],
    ['ember', 'happy', 'Now let\'s end this war — TOGETHER!']] },
  'darkpeak:0': { bg: 'darkpeak', lines: [
    ['darkstalker', 'normal', 'Welcome, scavenger. Did you ever wonder WHY the queens went to war?'],
    ['darkstalker', 'angry', 'It was ME. I whispered in their minds for years. Your whole journey… was just my game.'],
    ['hero', 'angry', 'YOU started this war?! People lost their homes! Gus lost his BROTHER!'],
    ['ember', 'angry', 'Let\'s stop him. For everyone he hurt!']] },
  'darkpeak:2': { bg: 'darkpeak', lines: [
    ['darkstalker', 'angry', 'I can see every move you will make. You cannot win.'],
    ['hero', 'angry', 'Then you already know what happens next!']] },
  'volcano:0': { bg: 'volcano', lines: [
    ['hero', 'angry', 'They took EVERYTHING… again?!'],
    ['ember', 'normal', 'Hey. We\'ve escaped worse than this. Your gear is locked in the Warden\'s vault at the top — let\'s go get it!']] },
  'volcano:2': { bg: 'volcano', lines: [
    ['magmaw', 'angry', 'NOBODY escapes MY prison! Melt, little bugs!'],
    ['ember', 'happy', 'He\'s all bark and lava. Stay out of the hot spots and hit him hard!']] },
  'seakingdom:0': { bg: 'sea', lines: [
    ['messenger', 'scared', 'Please, hurry! The Leviathan took our Prince Riptide down to the deep trench!'],
    ['ember', 'happy', 'Take a deep breath! Underwater you lose air — grab the bubbles to breathe!']] },
  'seakingdom:2': { bg: 'sea', lines: [
    ['riptide', 'scared', 'HELP! Please! It\'s going to eat me!'],
    ['hero', 'angry', 'Let him GO, you giant electric eel!']] },
  'school2:0': { bg: 'school', lines: [
    ['nova', 'happy', 'YOU\'RE BACK!!! I knew you would come back!'],
    ['hero', 'happy', 'Nova! I missed you so much! …Wait, why is everyone hiding?'],
    ['nova', 'scared', 'Brutus built something. Something BIG.']] },
  'school2:2': { bg: 'school', lines: [
    ['brutus', 'angry', 'MECHA-BRUTUS ONLINE! Bow before me, nerds!'],
    ['nova', 'angry', 'We\'re NOT scared of you anymore, Brutus!']] },
  'frostvillage:0': { bg: 'snow', lines: [
    ['elder', 'happy', 'Brrr! Visitors in the Frozen North? Welcome to Frostholm! Come warm up by the fire.'],
    ['elder', 'sad', 'But be careful… men with nets and cages have been stealing dragons from the mountains. Even our little snow dragons.'],
    ['hero', 'angry', 'Stealing dragons?! Who would do that?'],
    ['ember', 'scared', 'I have a bad feeling about this…']] },
  'frost:0': { bg: 'snow', lines: [
    ['ember', 'happy', 'SNOW! Look, I can see my breath! …wait, do spirit dragons breathe?'],
    ['hero', 'happy', 'Haha! Come on, let\'s find out who is stealing the dragons.']] },
  'frost:1': { bg: 'cave', lines: [
    ['ember', 'scared', 'It\'s so DARK in these caves. Stay close — I\'ll glow as bright as I can!'],
    ['narrator', 'normal', 'Crystals glow on the walls. Somewhere deep inside, a dragon is crying for help.']] },
  'frost:3': { bg: 'snow', lines: [
    ['icequeen', 'angry', 'HUMANS! Your kind took my children from their nests! Leave my mountain or freeze!'],
    ['hero', 'sad', 'It wasn\'t me… but I want to help you get them back.'],
    ['icequeen', 'angry', 'Words are cheap, human. Prove it — in battle!']] },
  'frost:after': { bg: 'snow', lines: [
    ['icequeen', 'sad', 'You fight with honor… maybe not all humans are cruel. The hunters took my children to a lab in the south.'],
    ['hero', 'angry', 'Then that\'s where we\'re going. We\'ll bring them home. I PROMISE.']] },
  'lab:0': { bg: 'lab', lines: [
    ['narrator', 'sad', 'Cages. Hundreds of cages. Dragons of every tribe look up at you with tired, scared eyes.'],
    ['ember', 'sad', 'They\'re… they\'re just babies, some of them…'],
    ['hero', 'angry', 'Who would DO this?! I\'m getting every single one of them out!']] },
  'lab:1': { bg: 'lab', lines: [
    ['grimsby', 'happy', 'Welcome to my Test Arena! Today we test… how well my dragons fight a HUMAN!'],
    ['testdragon', 'sad', 'Please… we don\'t want to fight you. The collars hurt us… they make us do it…'],
    ['hero', 'angry', 'Grimsby, you MONSTER! I\'ll break those collars!']] },
  'lab:2': { bg: 'lab', lines: [
    ['grimsby', 'angry', 'You ruined YEARS of my research! Dragons are just tools, you foolish child!'],
    ['ember', 'angry', 'Dragons are NOT tools! They are our FRIENDS!'],
    ['hero', 'angry', 'This ends now, Grimsby!']] },
  'lab:after': { bg: 'snow', lines: [
    ['narrator', 'happy', 'The collars break. The cages swing open. Hundreds of dragons fly out into the open sky — FREE!'],
    ['icequeen', 'happy', 'My children! You brought them home… Thank you, hero. The IceWings will never forget you.'],
    ['testdragon', 'happy', 'We\'re free! We\'re FREE! Thank you, thank you, thank you!'],
    ['hero', 'happy', 'Go home, everyone. Nobody will ever put you in a cage again.']] },
  'skytemple:0': { bg: 'tower', lines: [
    ['narrator', 'scared', 'A golden light lifts you into the clouds… to a temple floating in the sky.'],
    ['ember', 'scared', 'This is the home of the gods… and HIM. Origin. The very first dragon. He made every dragon that ever lived.'],
    ['narrator', 'normal', 'A voice like a thousand thunderstorms: "LITTLE HUMAN. YOU BALANCED THE WORLD. NOW SHOW ME YOU ARE WORTHY OF IT."'],
    ['hero', 'angry', 'I\'ve come too far to give up now. Bring it on!'],
    ['ember', 'happy', 'This is the hardest fight of all. Use EVERYTHING you have. I believe in you!']] },
  'skytemple:after': { bg: 'tower', lines: [
    ['narrator', 'happy', 'Origin bows his enormous golden head. "WORTHY. YOU ARE TRULY WORTHY."'],
    ['narrator', 'happy', 'The whole sky shines gold. Far below, every dragon and every human looks up… and cheers.'],
    ['ember', 'happy', 'You did it… you actually did it! You beat the FIRST DRAGON!']] },
  'ending': { bg: 'sunset', lines: [
    ['ember', 'sad', 'Hero… it\'s time. The world is balanced now. The gods are calling me home.'],
    ['hero', 'sad', 'No! Can\'t you stay? You\'re my best friend…'],
    ['ember', 'happy', 'I\'ll always be with you. Whenever you see a spark of fire in the night sky — that\'s me saying hi.'],
    ['hero', 'sad', '…Goodbye, Ember. Thank you. For everything.'],
    ['narrator', 'happy', 'And a tiny golden spark flew up into the stars… where it still shines today.']] },
};
// Ember is gone from the Time Vault until she comes back at the Last Stand
function emberAway(s) { if (!s || s.arena || s.pvp) return true; const k = MAPS[s.map] && MAPS[s.map].key; return k === 'school' || k === 'arena' || k === 'tower' || (k === 'stronghold' && s.emberGone); }
// 📖 the story journal: one chapter per map
// ================= 💎 STORY 2 talks =================
SPEAKERS.vex = { name: 'Dr. Vex', icon: '🥽', look: { gender: 'boy', skin: '#f1c27d', hairColor: '#e8c45c', hair: 'spiky', outfit: '#2c3e50', hat: 'none' } };
TALKS['crystal:0'] = { bg: 'lab', lines: [
  ['ember', 'scared', 'Did you feel that?! The whole sky just SHOOK!'],
  ['narrator', 'normal', 'A new hunter leader, Dr. Vex, found the STAR CRYSTAL — the heart that holds every world together.'],
  ['vex', 'angry', 'With this crystal, I will control EVERY dragon in EVERY world! Turn it on — FULL POWER!'],
  ['narrator', 'scared', 'KA-BOOOOM! The crystal EXPLODED into 30 shards. They flew through the sky into 30 different worlds!'],
  ['ember', 'sad', 'Without the crystal, all the worlds will slowly crack apart… and the shards are making the dragons there go wild.'],
  ['hero', 'angry', 'Then we\'ll find every single shard. All 30. Let\'s go!'],
  ['ember', 'happy', 'The shards opened magic portals. First stop… HEAVEN!']] };
TALKS['crystalcore:0'] = { bg: 'cave', lines: [
  ['narrator', 'normal', 'A giant gate made of crystal blocks the way to the Crystal Core.'],
  ['ember', 'scared', 'Uh oh. Look who\'s guarding it…'],
  ['narrator', 'scared', 'Ruby, Sapphire, Emerald, Topaz and Obsidian. ALL FIVE Crystal Generals, back for revenge — at the SAME TIME!'],
  ['hero', 'angry', 'We beat every one of you once. We can do it again. ALL AT ONCE!']] };
TALKS['crystalcore:1'] = { bg: 'cave', lines: [
  ['narrator', 'happy', 'The 30 shards fly together and click into place. The Star Crystal is WHOLE again!'],
  ['vex', 'happy', 'Thank you SO much for collecting them all for me, little hero.'],
  ['hero', 'scared', 'Dr. Vex?! AGAIN?! We smashed all three of your machines!'],
  ['vex', 'angry', 'Now the crystal is MINE! Watch me become the most powerful dragon of all!'],
  ['ember', 'angry', 'He fused with the crystal! This is it — the final battle of Story 2!']] };
TALKS['crystalcore:after'] = { bg: 'sunset', lines: [
  ['narrator', 'normal', 'CRYSTAL VEX shatters… and Dr. Vex falls out, tiny and dizzy. The Star Crystal floats into your hands, glowing warm and gentle.'],
  ['vex', 'sad', 'I… I just wanted to be strong. I\'m sorry.'],
  ['hero', 'normal', 'Being strong means protecting people. Not controlling them.'],
  ['ember', 'happy', 'All 30 worlds are healing! Heaven, the Fairy-Tale Kingdom, the Wild West, Atlantis, the Arcade, even The End… everyone is safe!'],
  ['ember', 'happy', 'You did it AGAIN, hero. You are the greatest hero of every world!']] };
CRYSTAL_WORLDS.forEach(w => { TALKS[w.key + ':0'] = { bg: w.talkBg, lines: w.talk }; });
const VEX_TALK = [null,
  [['narrator', 'scared', 'CLANK… CLANK… CLANK. A giant metal dragon stomps out of the jungle!'], ['vex', 'angry', 'Surprise! It\'s me, Dr. Vex! Hand over those shards, or my VEX-MECH will squash you!'], ['ember', 'angry', 'He survived the explosion?! Smash that robot!']],
  [['vex', 'happy', 'Ladies and gentlemen… the main event! My new VEX-MECH Mk II: THE CRYSTAL HYDRA!'], ['hero', 'scared', 'It has THREE heads now?!'], ['ember', 'normal', 'Three heads, three times the smashing. Let\'s go!']],
  [['narrator', 'scared', 'The clocks all stop. Everything goes dark…'], ['vex', 'angry', 'I used my stolen shard power to become SHADOW VEX! This time, you lose!'], ['ember', 'scared', 'He\'s using a little bit of the crystal\'s power… be careful, hero!'], ['hero', 'angry', 'Not a chance. Those shards belong to the worlds!']]];
const GEN_TALK = [null,
  [['narrator', 'scared', 'A red crystal portal cracks open in the mushrooms. A dragon made of RUBY steps out!'], ['vex', 'angry', '(on a hologram) Meet General Ruby, the first of my 5 CRYSTAL GENERALS! Get those shards!'], ['ember', 'angry', 'Five?! Okay. One at a time. Let\'s go!']],
  [['narrator', 'normal', 'The sea freezes solid. A blue crystal dragon skates across the ice toward you.'], ['ember', 'scared', 'General Sapphire! She froze the whole pirate bay!'], ['hero', 'angry', 'Then let\'s melt her plans.']],
  [['narrator', 'scared', 'Green poison fog fills Ghost Town. Even the ghosts are hiding!'], ['ember', 'normal', 'General Emerald, number three. Don\'t breathe the fog!']],
  [['narrator', 'scared', 'ZZZAP! Lightning bounces across the slime. A yellow crystal dragon crackles with power.'], ['ember', 'happy', 'General Topaz! Only one more general after this one!']],
  [['narrator', 'scared', 'The Moon goes dark. A black crystal dragon rises out of a crater…'], ['vex', 'happy', '(on a hologram) General Obsidian is my STRONGEST general. Goodbye, little hero!'], ['hero', 'angry', 'That\'s what you said about the other four.']]];
Object.keys(GEN_FIGHTS).forEach(k => { const M = MAPS.find(m => m.key === k); const si = M.stages.findIndex(x => x.genBoss); TALKS[k + ':' + si] = { bg: CW[k].talkBg, lines: GEN_TALK[GEN_FIGHTS[k]] }; });
VEX_TALK.splice(2, 0, [['narrator', 'scared', 'RUMBLE RUMBLE. A giant tank with crystal drills rolls out of the desert dust!'], ['vex', 'happy', 'Howdy, hero! My VEX-TANK will crush you flatter than a pancake!'], ['ember', 'angry', 'This town ain\'t big enough for the two of us, Vex!']]);
VEX_TALK.push([['narrator', 'scared', 'The sky goes green. A GIANT flying saucer lowers out of the clouds…'], ['vex', 'happy', 'I borrowed some alien tech! Meet my VEX MEGA-SAUCER, my BEST machine ever!'], ['hero', 'angry', 'You stole it, you mean.'], ['ember', 'happy', 'Last machine, hero. Let\'s make it count!']]);
const RIFT_TALK = [null,
  [['narrator', 'scared', 'The air in front of you RIPS open like paper. Behind it: swirling purple nothing.'], ['ember', 'scared', 'The crystal blast tore holes BETWEEN the worlds! And something lives inside them…'], ['narrator', 'scared', 'Gloomgate, the Rift Wyrm, slithers out!'], ['hero', 'angry', 'Then we\'ll close every rift ourselves!']],
  [['narrator', 'scared', 'Another rift! A two-headed hydra, with each head poking out of a different world!'], ['ember', 'normal', 'Twinfang lives in two worlds at once. Watch both heads!']],
  [['narrator', 'scared', 'The music skips… and skips… and skips. A rift is eating the sound!'], ['ember', 'scared', 'That\'s Echo! Cover your ears!']],
  [['narrator', 'normal', 'The cherry petals freeze in the air. Time itself has a crack in it.'], ['ember', 'scared', 'Chronox, the Time-Tear Dragon! Don\'t let it freeze you in time!']],
  [['narrator', 'scared', 'The arcade screens all fill with fuzz. Bzzzzt… a dragon made of static climbs out of the rift!'], ['ember', 'happy', 'Four rifts closed already. Let\'s make it five!']],
  [['narrator', 'scared', 'At the very end of everything, ALL the rifts join into one giant swirl…'], ['narrator', 'scared', 'Omnirift, the Keeper of ALL Rifts, the oldest monster between the worlds, opens its eyes.'], ['ember', 'angry', 'This is the last rift standing between us and the Crystal Core!'], ['hero', 'angry', 'Then let\'s zip it shut. FOREVER!']]];
Object.keys(RIFT_FIGHTS).forEach(k => { const M = MAPS.find(m => m.key === k); const si = M.stages.findIndex(x => x.riftBoss); TALKS[k + ':' + si] = { bg: CW[k].talkBg, lines: RIFT_TALK[RIFT_FIGHTS[k]] }; });
Object.keys(VEX_FIGHTS).forEach(k => { const M = MAPS.find(m => m.key === k); const si = M.stages.findIndex(x => x.vexBoss); TALKS[k + ':' + si] = { bg: CW[k].talkBg, lines: VEX_TALK[VEX_FIGHTS[k]] }; });
const CHAPTER_TEXT = {
  ship: 'You woke up on a dragon ship in a storm. Ember, a tiny spirit dragon, became your guide. You beat the SeaWing Queen and made peace.',
  pond: 'The ship crashed into a muddy swamp. The MudWing Queen tested your honor — and agreed to peace.',
  village: 'Chef Gus welcomed you to a village hurt by the war. He gave you the Village Crystal and asked you to end the war.',
  desert: 'In the burning desert you dodged quicksand and fire traps, and beat the proud SkyWing Queen.',
  forest: 'You walked through the wild, colorful forest of RainWings, LeafWings, SilkWings, HiveWings and IceWings.',
  stronghold: 'In the NightWing Stronghold you beat the Timekeeper… but Ember gave her life to save you. Only her glowing feather was left.',
  school: 'The time portal threw you into the future, at Yorkson Creek Middle School. Nova became your friend, and you stood up to the Bully King.',
  arena: 'In another timeline you lost everything and fought as a prisoner in the SkyWing Arena — and beat the champion, Pearl.',
  tower: 'The last humans summoned you to their world. You climbed the fifteen floors of the Queens\' Tower.',
  battlefield: 'At the Last Stand, Ember came BACK! Together you beat all the queens at once and ended the war.',
  darkpeak: 'You learned the truth: Darkstalker started the whole war. You climbed his peak and beat him.',
  volcano: 'Darkstalker\'s followers threw you into the Volcano Prison. You escaped and beat Warden Magmaw.',
  seakingdom: 'You dove into the Kingdom of the Sea and saved Prince Riptide from the Leviathan.',
  school2: 'Back at school, you and Nova beat MECHA-BRUTUS, the Bully King\'s giant robot.',
  frostvillage: 'In snowy Frostholm, Elder Frida told you that hunters with nets and cages were stealing dragons.',
  frost: 'You crossed the Snowy Pass, the dark Crystal Caves and the Frozen Lake. The IceWing Queen told you her children were stolen.',
  lab: 'You found the Dragon Hunters\' Lab, beat Professor Grimsby and set hundreds of dragons free.',
  skytemple: 'The gods lifted you to the Sky Temple, where you faced Origin, the First Dragon — and proved you were worthy. Then Ember said goodbye and became a star.',
};

for (const k in STORY_TOOLS) { const T = STORY_TOOLS[k]; TALKS['tool:' + k] = { bg: T.bg || (CW[T.at[0]] || {}).talkBg || 'cave', lines: [['narrator', 'happy', `You found the ${T.name}!`], ['hero', 'happy', T.say[0]], ['ember', 'happy', T.say[1]], ['narrator', 'normal', `The whole team gets: ${T.power}.`]] }; }
CRYSTAL_WORLDS.forEach(w => { CHAPTER_TEXT[w.key] = `Story 2 · World ${w.i + 1} of ${TOTAL_SHARDS}: get the ${w.shard} back from ${w.guard.name}.`; });
CHAPTER_TEXT.crystalcore = 'Story 2 · The final battle against CRYSTAL VEX.';
