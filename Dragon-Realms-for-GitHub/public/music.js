// ============ MUSIC: every map and cutscene has its own theme, made live with Web Audio (no files needed) ============
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10],
  phrygdom: [0, 1, 4, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], harm: [0, 2, 3, 5, 7, 8, 11], pent: [0, 2, 4, 7, 9],
};
// 16 steps per bar: k = kick, s = snare, h = hi-hat
const GROOVES = {
  none:   { k: '', s: '', h: '' },
  soft:   { k: 'x.......x.......', s: '', h: '..x...x...x...x.' },
  march:  { k: 'x...x...x...x...', s: '....x.......x.xx', h: 'x.x.x.x.x.x.x.x.' },
  shanty: { k: 'x.....x.x.....x.', s: '...x.....x.....x', h: 'x..x..x.x..x..x.' },
  swamp:  { k: 'x.......x..x....', s: '....x.......x...', h: '.....x.......x..' },
  skip:   { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx' },
  tribal: { k: 'x..x..x...x..x..', s: '..x...x...x...xx', h: 'x.xxx.xxx.xxx.xx' },
  pop:    { k: 'x...x...x...x...', s: '....x.......x...', h: '.x.x.x.x.x.x.x.x' },
  rock:   { k: 'x...x.x.x...x.x.', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' },
  epic:   { k: 'x..x..x.x..x..x.', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.' },
  boss:   { k: 'x.x.x.x.x.x.x.x.', s: '....x.......x.x.', h: 'xxxxxxxxxxxxxxxx' },
};
// root = MIDI note, prog = chord roots (scale degrees), one per bar
const THEMES = {
  menu:       { name: 'Dragon Realms',        bpm: 100, root: 60, scale: 'major',    prog: [0, 5, 3, 4],             lead: 'square',   pad: 'sawtooth', groove: 'march',  density: 0.45, arp: true },
  ship:       { name: 'Storm Galleon Shanty', bpm: 116, root: 62, scale: 'dorian',   prog: [0, 0, 6, 4, 0, 3, 6, 0], lead: 'triangle', pad: 'sawtooth', groove: 'shanty', density: 0.6 },
  pond:       { name: 'Muddy Bog Blues',      bpm: 78,  root: 57, scale: 'minor',    prog: [0, 3, 0, 4],             lead: 'triangle', pad: 'sine',     groove: 'swamp',  density: 0.35, wobble: true },
  village:    { name: 'Peaceful Village',     bpm: 112, root: 67, scale: 'major',    prog: [0, 3, 4, 0, 5, 3, 1, 4], lead: 'square',   pad: 'triangle', groove: 'skip',   density: 0.55, arp: true },
  desert:     { name: 'Burning Sands',        bpm: 96,  root: 64, scale: 'phrygdom', prog: [0, 1, 0, 6],             lead: 'sawtooth', pad: 'sine',     groove: 'tribal', density: 0.5 },
  forest:     { name: 'The Wild Forest',      bpm: 88,  root: 65, scale: 'lydian',   prog: [0, 1, 4, 3],             lead: 'sine',     pad: 'triangle', groove: 'soft',   density: 0.4, arp: true },
  stronghold: { name: 'Night Stronghold',     bpm: 84,  root: 48, scale: 'harm',     prog: [0, 5, 3, 4],             lead: 'sawtooth', pad: 'sawtooth', groove: 'march',  density: 0.35 },
  school:     { name: 'Yorkson Creek Bop',    bpm: 124, root: 60, scale: 'major',    prog: [0, 4, 5, 3],             lead: 'square',   pad: 'triangle', groove: 'pop',    density: 0.6 },
  arena:      { name: 'SkyWing Arena',        bpm: 128, root: 50, scale: 'minor',    prog: [0, 5, 6, 4],             lead: 'sawtooth', pad: 'sawtooth', groove: 'epic',   density: 0.5 },
  pearl:      { name: "Pearl's Nightmare",    bpm: 146, root: 51, scale: 'harm',     prog: [0, 0, 5, 4, 0, 1, 5, 6], lead: 'square',   pad: 'sawtooth', groove: 'boss',   density: 0.7 },
  boss:       { name: 'Royal Battle',         bpm: 136, root: 52, scale: 'minor',    prog: [0, 5, 3, 4],             lead: 'sawtooth', pad: 'sawtooth', groove: 'boss',   density: 0.6 },
  tower:      { name: "The Queens' Tower",  bpm: 120, root: 52, scale: 'harm',     prog: [0, 5, 6, 4, 0, 3, 4, 4], lead: 'sawtooth', pad: 'sawtooth', groove: 'march',  density: 0.55 },
  darkpeak:   { name: "Darkstalker's Peak", bpm: 96,  root: 45, scale: 'harm',     prog: [0, 6, 5, 4],             lead: 'triangle', pad: 'sawtooth', groove: 'march',  density: 0.45 },
  darkstalker:{ name: 'The Animus King',    bpm: 144, root: 47, scale: 'harm',     prog: [0, 1, 5, 4],             lead: 'sawtooth', pad: 'sawtooth', groove: 'boss',   density: 0.65 },
  volcano:    { name: 'Volcano Prison Break', bpm: 126, root: 45, scale: 'phrygdom', prog: [0, 1, 0, 6],             lead: 'sawtooth', pad: 'sawtooth', groove: 'rock',   density: 0.55 },
  magmaw:     { name: 'The Lava Warden',      bpm: 140, root: 43, scale: 'phrygdom', prog: [0, 1, 6, 5],             lead: 'square',   pad: 'sawtooth', groove: 'boss',   density: 0.65 },
  seakingdom: { name: 'Kingdom Under the Sea', bpm: 90, root: 62, scale: 'lydian',   prog: [0, 4, 5, 3],             lead: 'sine',     pad: 'triangle', groove: 'soft',   density: 0.4, arp: true, wobble: true },
  leviathan:  { name: 'Terror of the Deep',   bpm: 138, root: 46, scale: 'harm',     prog: [0, 5, 1, 4],             lead: 'sawtooth', pad: 'sawtooth', groove: 'boss',   density: 0.6, wobble: true },
  school2:    { name: 'Back to School Bop',   bpm: 132, root: 62, scale: 'mixo',     prog: [0, 3, 4, 6],             lead: 'square',   pad: 'triangle', groove: 'pop',    density: 0.65, arp: true },
  mecha:      { name: 'Mecha-Brutus',         bpm: 150, root: 48, scale: 'minor',    prog: [0, 6, 5, 4],             lead: 'square',   pad: 'sawtooth', groove: 'rock',   density: 0.7 },
  rush:       { name: 'Boss Rush',            bpm: 156, root: 50, scale: 'harm',     prog: [0, 5, 6, 4, 0, 1, 5, 4], lead: 'sawtooth', pad: 'sawtooth', groove: 'boss',   density: 0.7 },
  frostvillage: { name: 'Frostholm Hearth',   bpm: 92,  root: 65, scale: 'mixo',     prog: [0, 3, 4, 0, 5, 3, 1, 4], lead: 'bell',     pad: 'choir',    groove: 'soft',   density: 0.5, arp: true },
  frost:      { name: 'The Frozen North',     bpm: 100, root: 52, scale: 'dorian',   prog: [0, 6, 3, 4],             lead: 'bell',     pad: 'choir',    groove: 'march',  density: 0.45, wobble: true },
  lab:        { name: "The Hunters' Lab",     bpm: 118, root: 46, scale: 'phrygdom', prog: [0, 1, 0, 6],             lead: 'square',   pad: 'sawtooth', groove: 'rock',   density: 0.5 },
  skytemple:  { name: 'The Sky Temple',       bpm: 96,  root: 62, scale: 'lydian',   prog: [0, 4, 5, 3, 0, 1, 4, 4], lead: 'brass',    pad: 'choir',    groove: 'march',  density: 0.5, harmony: true },
  origin:     { name: 'Origin, the First Dragon', bpm: 150, root: 50, scale: 'harm', prog: [0, 5, 6, 4, 0, 1, 5, 4], lead: 'brass',    pad: 'choir',    groove: 'boss',   density: 0.75, harmony: true, fire: true, toms: 'x..x..x.x..x.xx.' },
  laststand:  { name: 'The Last Stand',       bpm: 132, root: 50, scale: 'dorian',   prog: [0, 6, 5, 6, 0, 3, 4, 4], lead: 'square',   pad: 'sawtooth', groove: 'epic',   density: 0.65 },
  victory:    { name: 'Victory!',             bpm: 120, root: 60, scale: 'major',    prog: [0, 3, 4, 0],             lead: 'square',   pad: 'triangle', groove: 'march',  density: 0.6, arp: true },
  sad:        { name: 'Fallen',               bpm: 66,  root: 57, scale: 'minor',    prog: [0, 5, 3, 4],             lead: 'sine',     pad: 'triangle', groove: 'none',   density: 0.3 },
  credits:    { name: 'Thanks for Playing',   bpm: 92,  root: 62, scale: 'major',    prog: [0, 4, 5, 3, 0, 4, 3, 4], lead: 'triangle', pad: 'triangle', groove: 'soft',   density: 0.45, arp: true },
  storm:      { name: 'Storm at Sea',         bpm: 104, root: 50, scale: 'minor',    prog: [0, 6, 5, 4],             lead: 'sawtooth', pad: 'sawtooth', groove: 'shanty', density: 0.45 },
  danger:     { name: 'Danger!',              bpm: 138, root: 49, scale: 'harm',     prog: [0, 1, 0, 6],             lead: 'square',   pad: 'sawtooth', groove: 'rock',   density: 0.55 },
  epic:       { name: 'Legends',              bpm: 118, root: 55, scale: 'mixo',     prog: [0, 6, 3, 0],             lead: 'square',   pad: 'sawtooth', groove: 'epic',   density: 0.5 },
  wonder:     { name: 'Wonder',               bpm: 84,  root: 64, scale: 'lydian',   prog: [0, 1, 3, 4],             lead: 'sine',     pad: 'triangle', groove: 'soft',   density: 0.35, arp: true },
  // 🎵 v3.4: more songs! second songs for many maps + special fight songs
  ship2:      { name: 'Sea Spray Jig',        bpm: 132, root: 62, scale: 'mixo',     prog: [0, 6, 0, 4, 0, 6, 3, 4], lead: 'bell',     pad: 'choir',    groove: 'shanty', density: 0.65, toms: 'x.......x.......' },
  pond2:      { name: 'Frog Choir',           bpm: 92,  root: 55, scale: 'dorian',   prog: [0, 3, 6, 3],             lead: 'triangle', pad: 'choir',    groove: 'swamp',  density: 0.45, wobble: true },
  village2:   { name: 'Market Day',           bpm: 120, root: 65, scale: 'mixo',     prog: [0, 4, 3, 0, 6, 3, 4, 4], lead: 'bell',     pad: 'triangle', groove: 'skip',   density: 0.6, arp: true, harmony: true },
  desert2:    { name: 'Mirage Caravan',       bpm: 104, root: 62, scale: 'harm',     prog: [0, 1, 4, 0],             lead: 'brass',    pad: 'sine',     groove: 'tribal', density: 0.55, fire: true, toms: 'x..x..x...x..x..' },
  forest2:    { name: 'Fireflies at Dusk',    bpm: 80,  root: 62, scale: 'pent',     prog: [0, 3, 1, 4],             lead: 'bell',     pad: 'choir',    groove: 'soft',   density: 0.4, arp: true },
  volcano2:   { name: 'Ash and Embers',       bpm: 134, root: 44, scale: 'harm',     prog: [0, 5, 1, 4],             lead: 'brass',    pad: 'sawtooth', groove: 'rock',   density: 0.6, fire: true, toms: 'x.x..x..x.x..x..' },
  seakingdom2:{ name: 'Coral Lullaby',        bpm: 76,  root: 65, scale: 'major',    prog: [0, 5, 3, 4],             lead: 'bell',     pad: 'choir',    groove: 'soft',   density: 0.35, arp: true, wobble: true },
  frost2:     { name: 'Aurora Lights',        bpm: 88,  root: 57, scale: 'lydian',   prog: [0, 1, 4, 3, 0, 1, 5, 4], lead: 'bell',     pad: 'choir',    groove: 'soft',   density: 0.45, arp: true },
  stronghold2:{ name: 'Moonlit Flight',       bpm: 108, root: 50, scale: 'minor',    prog: [0, 5, 6, 3],             lead: 'triangle', pad: 'choir',    groove: 'march',  density: 0.5, harmony: true },
  tower2:     { name: 'Wings of the Queens',  bpm: 126, root: 53, scale: 'dorian',   prog: [0, 3, 6, 4],             lead: 'brass',    pad: 'choir',    groove: 'epic',   density: 0.55, harmony: true, toms: 'x...x...x...x.x.' },
  elite:      { name: 'Golden Challenger',    bpm: 132, root: 52, scale: 'mixo',     prog: [0, 6, 3, 4],             lead: 'brass',    pad: 'sawtooth', groove: 'epic',   density: 0.55, harmony: true, toms: 'x..x..x.x..x..x.' },
  legend:     { name: 'Ancient Wrath',        bpm: 142, root: 45, scale: 'phrygdom', prog: [0, 1, 6, 0, 5, 1, 6, 4], lead: 'brass',    pad: 'choir',    groove: 'boss',   density: 0.65, fire: true, harmony: true, toms: 'x.x.x..xx.x.x..x' },
  rage:       { name: 'BOSS RAGE!',           bpm: 164, root: 49, scale: 'harm',     prog: [0, 1, 0, 5, 0, 1, 6, 4], lead: 'sawtooth', pad: 'sawtooth', groove: 'boss',   density: 0.75, fire: true, harmony: true, toms: 'xxx.x.x.xxx.x.xx' },
  hero:       { name: 'Rise of the Hero',     bpm: 116, root: 55, scale: 'major',    prog: [0, 4, 5, 3, 0, 4, 3, 4], lead: 'brass',    pad: 'choir',    groove: 'epic',   density: 0.5, harmony: true, toms: 'x...x...x...x.x.' },
  campfire:   { name: 'Campfire Stories',     bpm: 72,  root: 60, scale: 'pent',     prog: [0, 3, 4, 3],             lead: 'triangle', pad: 'triangle', groove: 'none',   density: 0.35, arp: true, fire: true },
  sky:        { name: 'Above the Clouds',     bpm: 100, root: 64, scale: 'lydian',   prog: [0, 1, 3, 4, 0, 1, 5, 4], lead: 'bell',     pad: 'choir',    groove: 'soft',   density: 0.45, arp: true, harmony: true },
};
// 🔥 instruments for each theme: brass horns, choir, bells, war drums (toms), fire crackle, power chords, harmony
const THEME_FX = {
  menu:        { name: "Dragon's Fire", bpm: 112, root: 50, scale: 'dorian', prog: [0, 5, 6, 4, 0, 3, 6, 4], lead: 'brass', pad: 'choir', groove: 'epic', density: 0.55, fire: true, toms: 'x..x..x.x..x.x..', harmony: true },
  ship:        { toms: 'x.......x.......', pad: 'choir' },
  village:     { lead: 'bell', pad: 'choir' },
  desert:      { fire: true, toms: 'x..x..x...x..x..', lead: 'brass' },
  forest:      { lead: 'bell', pad: 'choir' },
  stronghold:  { pad: 'choir', lead: 'brass', toms: 'x.......x..x....' },
  arena:       { fire: true, toms: 'x..x..x.x..x..x.', lead: 'brass', harmony: true },
  pearl:       { lead: 'brass', pad: 'choir', harmony: true, toms: 'x.x...x.x.x...x.' },
  boss:        { fire: true, lead: 'brass', pad: 'choir', harmony: true, toms: 'x..x..x.x..x.xx.' },
  tower:       { lead: 'brass', pad: 'choir', toms: 'x...x...x...x.x.' },
  darkpeak:    { pad: 'choir', lead: 'bell' },
  darkstalker: { lead: 'brass', pad: 'choir', harmony: true, toms: 'x.x.x..xx.x.x..x' },
  laststand:   { fire: true, lead: 'brass', pad: 'choir', harmony: true, toms: 'x..x..x.x..x.xx.' },
  volcano:     { fire: true, lead: 'brass', toms: 'x..x..x.x..x..x.' },
  magmaw:      { fire: true, lead: 'brass', pad: 'choir', harmony: true, toms: 'x.x.x..xx.x.x..x' },
  seakingdom:  { lead: 'bell', pad: 'choir' },
  leviathan:   { pad: 'choir', lead: 'brass', toms: 'x..x....x..x..x.' },
  mecha:       { toms: 'x.x.x.x.x.x.x.x.', harmony: true },
  rush:        { fire: true, lead: 'brass', pad: 'choir', harmony: true, toms: 'x..x..x.x..x.xx.' },
  victory:     { lead: 'brass', pad: 'choir', harmony: true, toms: 'x...x...x...x.x.' },
  credits:     { lead: 'bell', pad: 'choir', harmony: true },
  wonder:      { lead: 'bell', pad: 'choir' },
  storm:       { pad: 'choir', toms: 'x..x....x..x....' },
  epic:        { fire: true, lead: 'brass', pad: 'choir', harmony: true },
};
for (const k in THEME_FX) if (THEMES[k]) Object.assign(THEMES[k], THEME_FX[k]);
// 💎 Story 2: every world has its own song
if (typeof CRYSTAL_WORLDS !== 'undefined') CRYSTAL_WORLDS.forEach((w, i) => { const m = w.music; THEMES[w.key] = { prog: [[0, 5, 3, 4], [0, 3, 4, 0, 5, 3, 1, 4], [0, 6, 3, 4], [0, 1, 4, 3]][i % 4], density: 0.5, ...m }; });
THEMES.crystalcore = { name: 'The Crystal Core', bpm: 104, root: 59, scale: 'lydian', prog: [0, 1, 4, 3], lead: 'bell', pad: 'choir', groove: 'soft', density: 0.45, arp: true };
THEMES.crystalvex = { name: 'CRYSTAL VEX', bpm: 152, root: 47, scale: 'harm', prog: [0, 1, 5, 4, 0, 6, 5, 4], lead: 'brass', pad: 'choir', groove: 'boss', density: 0.7, fire: true, harmony: true, toms: 'x.x.x..xx.x.x..x' };
THEMES.shattered = { name: 'The Shattered Crystal', bpm: 96, root: 57, scale: 'harm', prog: [0, 5, 6, 4], lead: 'bell', pad: 'choir', groove: 'epic', density: 0.45, harmony: true };

// 🎤 THE THEME SONG: a real written song (intro, verses, chorus, bridge, big finish), not a made-up-by-the-computer melody.
// mel = one string per bar, "note:length" (16 lengths fill a bar). lyr = one line of words for every 2 bars.
THEMES.dragonfire = { ...THEMES.menu, seed: 'menu' }; // the old title song is still in the 🎵 Songs list
const CHORUS = { prog: [2, 6, 0, 5, 2, 6, 5, 6], groove: 'epic', lead: 'brass', harmony: true, fire: true, toms: 'x..x..x.x..x.xx.',
  mel: ['9:4 11:4 13:8', '13:4 12:2 11:2 10:8', '11:4 9:4 14:8', '14:4 13:2 11:2 12:8', '9:4 11:4 13:8', '13:4 14:2 14:2 15:8', '16:4 15:2 14:2 12:8', '11:4 12:2 13:2 15:8'],
  lyr: ['Dragon Realms! We hear you call!', 'Brave and strong, we\'ll save them all!', 'Dragon Realms! Through fire and snow,', 'Where heroes ride, the legends grow!'] };
const VERSE = ['7:4 7:2 8:2 9:8', '9:2 8:2 7:4 5:8', '6:4 8:2 8:2 10:8', '9:2 8:2 8:4 7:8', '7:4 7:2 8:2 9:4 11:4', '12:4 11:4 9:8', '10:4 10:2 9:2 8:8', '10:4 9:2 9:2 8:8'];
const THEME_SONG = [
  { prog: [0, 5, 6, 0], groove: 'none', lead: 'brass', toms: 'x.......x..x..x.', mel: ['4:6 7:2 8:8', '9:6 8:2 7:8', '8:6 7:2 6:4 8:4', '7:16'], lyr: ['', ''] },
  { prog: [0, 5, 6, 0, 0, 5, 6, 4], groove: 'march', lead: 'brass', mel: VERSE,
    lyr: ['Deep in the night, the dragons rise,', 'With burning wings across the skies.', 'One little hero, sword in hand,', 'Must bring the peace back to the land!'] },
  CHORUS,
  { prog: [0, 5, 6, 0, 0, 5, 6, 4], groove: 'skip', lead: 'bell', arp: true, mel: VERSE,
    lyr: ['The crystal broke, the worlds were torn,', 'But from the light, new hope was born.', 'So climb up high and hold on tight,', 'We\'ll fly together through the night!'] },
  CHORUS,
  { prog: [5, 2, 3, 4], groove: 'soft', lead: 'bell', arp: true, mel: ['12:8 11:4 9:4', '11:12 9:4', '10:8 12:4 14:4', '15:16'], lyr: ['Whoa-oh-oh, whoa-oh…', 'Whoa-oh-oh, whoa!'] },
  { ...CHORUS, root: 52 }, // the last chorus jumps up higher!
  { prog: [5, 6, 0, 0], root: 52, groove: 'epic', lead: 'brass', harmony: true, fire: true, toms: 'x.x.x..xx.x.x..x', mel: ['12:4 14:4 16:8', '15:4 13:4 15:8', '14:16', '7:4 9:4 14:8'], lyr: ['', 'Dragon Realms!'] },
];
const makeSong = (base, parts) => { const S = { density: 0.5, groove: 'none', pad: 'choir', ...base, song: parts, prog: parts.flatMap(x => x.prog) };
  S.bars = parts.flatMap(x => { const { prog, mel, lyr, ...style } = x; const T = { ...S, ...style, prog: S.prog }; return prog.map((_, b) => ({ T, mel: mel[b], lyr: lyr[b >> 1] })); });
  S.bars.forEach(b => { b.T.bars = S.bars; }); return S; };
THEMES.menu = makeSong({ name: 'Dragon Realms: The Theme Song', bpm: 120, root: 50, scale: 'minor', lead: 'brass' }, THEME_SONG);
// 💎 STORY 2's own theme song: plays in the opening, when you rest between fights, and at the end
const SHINE = { prog: [3, 4, 0, 5, 3, 4, 0, 0], groove: 'epic', lead: 'brass', harmony: true, arp: true, toms: 'x...x..x.x..x.x.',
  mel: ['12:8 14:8', '13:4 12:2 13:2 11:8', '11:4 12:4 14:8', '16:4 14:2 12:2 14:8', '14:4 12:4 14:8', '15:4 13:2 14:2 15:8', '16:4 14:4 16:8', '15:2 14:2 13:4 14:8'],
  lyr: ['Shine, shine, Star Crystal, shine!', 'Thirty lights, all in a line!', 'Piece by piece, we\'ll win the fight,', 'Bring the worlds back to the light!'] };
const WORLDS = ['7:4 7:4 9:4 8:4', '8:4 6:4 4:8', '9:4 9:4 12:4 11:4', '10:4 9:2 8:2 7:8', '11:4 11:4 9:4 7:4', '8:4 9:4 11:8', '12:4 10:4 12:8', '11:4 10:4 8:8'];
THEMES.crystaltheme = makeSong({ name: 'Shine, Star Crystal (Story 2 Theme)', bpm: 126, root: 48, scale: 'major', lead: 'bell', resume: true }, [
  { prog: [5, 3, 0, 4], groove: 'soft', mel: ['7:2 9:2 11:4 12:8', '10:2 12:2 14:4 12:8', '11:2 9:2 7:4 9:8', '8:4 10:4 11:8'], lyr: ['', ''] },
  { prog: [0, 4, 5, 3, 0, 4, 3, 4], groove: 'skip', arp: true, mel: WORLDS,
    lyr: ['Thirty worlds are calling me,', 'Past the stars and under the sea.', 'Shining shards are hiding there,', 'Find them all, if you dare!'] },
  SHINE,
  { prog: [0, 4, 5, 3, 0, 4, 3, 4], groove: 'pop', lead: 'square', arp: true, mel: WORLDS,
    lyr: ['Candy hills and pirate bays,', 'Robots, ghosts and a slimy maze!', 'Doctor Vex is on our trail,', 'Run, Vex, run! You will fail!'] },
  SHINE,
  { prog: [5, 2, 3, 4], groove: 'soft', arp: true, mel: ['9:8 12:4 11:4', '9:12 11:4', '10:8 12:4 14:4', '15:16'], lyr: ['Ooh-ooh-ooh, ooh-ooh…', 'Ooh-ooh-ooh, ahh!'] },
  { ...SHINE, root: 50, fire: true },
  { prog: [3, 4, 0, 0], root: 50, groove: 'epic', lead: 'brass', harmony: true, toms: 'x.x.x..xx.x.x..x', mel: ['12:4 14:4 12:8', '13:4 11:4 13:8', '14:16', '7:4 9:2 11:2 14:8'], lyr: ['', 'Star Crystal, shine!'] },
]);

class Music {
  constructor() { this.ctx = null; this.on = true; this.theme = null; this.want = 'menu'; this.timer = null; this.pick = 'auto'; try { this.on = localStorage.getItem('dnd_music') !== 'off'; this.pick = localStorage.getItem('dnd_song') || 'auto'; } catch (e) {} }
  // 🎵 song picker: 'auto' = song follows the map, 'shuffle' = random songs, or one favorite song
  setPick(p) { this.pick = p; try { localStorage.setItem('dnd_song', p); } catch (e) {} this.lastAuto = null; this.play(this.auto || 'menu', true); }
  randomSong(not) { const ks = Object.keys(THEMES).filter(k => k !== not); return ks[Math.floor(Math.random() * ks.length)]; }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = this.on ? 0.16 : 0; this.master.connect(this.ctx.destination);
      { const c = this.ctx; this.fxIn = c.createGain(); const d = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter(), wet = c.createGain(); // echo hall
        d.delayTime.value = 0.27; fb.gain.value = 0.33; lp.type = 'lowpass'; lp.frequency.value = 2400; wet.gain.value = 0.32;
        this.fxIn.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(this.master); }
      const len = this.ctx.sampleRate; this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.timer = setInterval(() => this.tick(), 30);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.want && this.theme !== this.want) this.start(this.want);
  }
  setOn(v) { this.on = v; try { localStorage.setItem('dnd_music', v ? 'on' : 'off'); } catch (e) {} if (this.master) this.master.gain.setTargetAtTime(v ? 0.16 : 0, this.ctx.currentTime, 0.1); }
  play(key, force) { if (!THEMES[key]) key = 'menu'; this.auto = key;
    if (this.pick === 'shuffle') { if (force || this.lastAuto !== key || !this.want) { this.lastAuto = key; key = this.randomSong(this.want); } else key = this.want; }
    else if (this.pick !== 'auto' && THEMES[this.pick]) key = this.pick;
    this.want = key; if (this.ctx && this.theme !== key) this.start(key); }
  start(key) {
    if (this.T && this.T.resume) (this.pos || (this.pos = {}))[this.theme] = Math.floor((this.step % (this.T.prog.length * 16)) / 64) * 64; // remember our place, so the next rest carries on with the song
    const T = THEMES[key]; this.theme = key; this.T = T; this.sc = SCALES[T.scale]; this.step = (T.resume && this.pos && this.pos[key]) || 0;
    this.nextTime = this.ctx.currentTime + 0.08; this.melody = this.compose(key);
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setValueAtTime(0, this.ctx.currentTime); this.master.gain.linearRampToValueAtTime(this.on ? 0.16 : 0, this.ctx.currentTime + 0.6);
  }
  // a catchy, repeating melody made from the theme's name (so each theme always sounds the same)
  compose(key) {
    if (this.T.song) return this.T.bars.flatMap((b, i) => { let at = i * 16; return b.mel.split(' ').map(x => { const [deg, len] = x.split(':').map(Number), n = { step: at, deg, len }; at += len; return n; }); });
    let seed = 0; for (const c of this.T.seed || key) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const T = this.T, n = this.sc.length, bars = T.prog.length, notes = [];
    const motif = []; let deg = T.prog[0] + 2;
    for (let s = 0; s < 32; s++) { // a 2-bar motif, reused with variations
      const strong = s % 4 === 0, play = strong ? rnd() < 0.85 : rnd() < T.density;
      if (!play) continue;
      deg += Math.round((rnd() - 0.5) * 4); deg = Math.max(-2, Math.min(n + 4, deg));
      motif.push({ s, deg, len: [1, 2, 2, 3, 4][Math.floor(rnd() * 5)] });
    }
    for (let b = 0; b < bars; b += 2) {
      const shift = T.prog[b] - T.prog[0], vary = b % 4 === 2;
      for (const m of motif) notes.push({ step: b * 16 + m.s, deg: m.deg + shift + (vary && m.s >= 24 ? 1 : 0), len: m.len });
    }
    return notes;
  }
  freq(deg, oct) { const n = this.sc.length, o = Math.floor(deg / n), i = ((deg % n) + n) % n; return 440 * Math.pow(2, (this.T.root + 12 * (o + oct) + this.sc[i] - 69) / 12); }
  tick() {
    if (!this.ctx || !this.T) return;
    if (this.pick === 'shuffle' && this.step >= 16 * (this.T.song ? this.T.prog.length : 48)) { this.want = this.randomSong(this.theme); this.start(this.want); if (typeof renderMusicBtns === 'function') renderMusicBtns(); } // 🔀 next song
    while (this.nextTime < this.ctx.currentTime + 0.15) { this.schedule(this.step, this.nextTime); this.step++; this.nextTime += 60 / this.T.bpm / 4; }
  }
  // the words being sung right now (only the theme song has words)
  lyric() { const T = this.T; if (!T || !T.song || !this.on) return ''; const lag = Math.max(0, this.nextTime - this.ctx.currentTime) / (60 / T.bpm / 4);
    return T.bars[Math.floor(Math.max(0, this.step - lag) / 16) % T.bars.length].lyr; }
  schedule(step, t) {
    if (this.T.song) this.T = this.T.bars[Math.floor(step / 16) % this.T.bars.length].T; // each part of the song has its own instruments
    const T = this.T, bars = T.prog.length, s16 = step % 16, bar = Math.floor(step / 16) % bars, chord = T.prog[bar], sd = 60 / T.bpm / 4, G = GROOVES[T.groove];
    if (G.k[s16] === 'x') this.kick(t);
    if (G.s[s16] === 'x') this.snare(t);
    if (G.h[s16] === 'x') this.hat(t);
    // bass
    if ([0, 6, 8, 14].includes(s16) && (s16 === 0 || s16 === 8 || T.bpm > 110)) this.tone(this.freq(chord, -2), t, sd * (s16 % 8 === 0 ? 3 : 1.5), 'triangle', 0.5, T.wobble ? 300 + 200 * Math.sin(step / 3) : 900);
    // pad chord, one per bar
    if (s16 === 0) for (const d of [0, 2, 4]) this.tone(this.freq(chord + d, -1), t, sd * 15, T.pad, T.pad === 'choir' ? 0.05 : 0.07, 1200, 0.2, true);
    if (T.toms && T.toms[s16] === 'x') this.tom(t, s16 % 8 === 0 ? 90 : 130);
    if (T.fire && s16 === 0) this.tone(this.freq(chord, -1), t, sd * 6, 'power', 0.06, 1300, 0.01);
    if (T.fire && Math.random() < 0.3) this.noiseHit(t + Math.random() * sd, 'highpass', 2500 + Math.random() * 4000, 0.025, 0.015); // crackling fire
    // arpeggio
    if (T.arp && s16 % 2 === 1) this.tone(this.freq(chord + [0, 2, 4, 7][(s16 >> 1) % 4], 1), t, sd * 0.9, 'sine', 0.06, 3000);
    // lead melody
    const loopStep = step % (bars * 16);
    for (const m of this.melody) if (m.step === loopStep) {
      this.tone(this.freq(m.deg, 0), t, sd * m.len * 0.95, T.lead, T.lead === 'brass' ? 0.12 : T.lead === 'bell' ? 0.13 : 0.16, T.lead === 'sawtooth' || T.lead === 'brass' ? 2200 : 4000, 0.01, true);
      if (T.harmony) this.tone(this.freq(m.deg - 2, 0), t, sd * m.len * 0.95, T.lead === 'bell' ? 'sine' : T.lead, 0.06, 1800);
    }
  }
  tone(f, t, dur, wave, vol, cutoff, attack = 0.01, send = false) {
    const c = this.ctx, g = c.createGain(), fl = c.createBiquadFilter(), oscs = [];
    fl.type = 'lowpass'; fl.frequency.value = cutoff || 3000;
    const mk = (type, fr, det = 0, lvl = 1) => { const o = c.createOscillator(), og = c.createGain(); o.type = type; o.frequency.value = fr; o.detune.value = det; og.gain.value = lvl; o.connect(og); og.connect(fl); oscs.push(o); };
    if (wave === 'brass') { mk('sawtooth', f, -9); mk('sawtooth', f, 9); mk('square', f / 2, 0, 0.3); fl.frequency.setValueAtTime((cutoff || 2000) * 0.25, t); fl.frequency.linearRampToValueAtTime(cutoff || 2000, t + 0.09); attack = Math.max(attack, 0.035); }
    else if (wave === 'bell') { mk('sine', f); mk('sine', f * 2.76, 0, 0.35); mk('sine', f * 5.4, 0, 0.12); dur = Math.max(dur, 0.9); attack = 0.004; }
    else if (wave === 'choir') { mk('triangle', f, -12); mk('triangle', f, 12); mk('sine', f * 2, 5, 0.3); attack = Math.max(attack, 0.3); }
    else if (wave === 'power') { mk('sawtooth', f); mk('sawtooth', f * 1.5, 0, 0.8); mk('sawtooth', f * 2, 0, 0.5); }
    else mk(wave, f);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.02, dur));
    fl.connect(g); g.connect(this.master); if (send && this.fxIn) g.connect(this.fxIn);
    oscs.forEach(o => { o.start(t); o.stop(t + dur + 0.05); });
  }
  tom(t, f) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.25);
    g.gain.setValueAtTime(0.45, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(this.master); if (this.fxIn) g.connect(this.fxIn); o.start(t); o.stop(t + 0.32);
    this.noiseHit(t, 'lowpass', 400, 0.12, 0.08); }
  kick(t) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.2); }
  noiseHit(t, type, freq, vol, dur) { const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.noise;
    f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); n.connect(f); f.connect(g); g.connect(this.master); n.start(t); n.stop(t + dur + 0.02); }
  snare(t) { this.noiseHit(t, 'bandpass', 1800, 0.35, 0.14); }
  hat(t) { this.noiseHit(t, 'highpass', 7000, 0.08, 0.04); }
}
const music = new Music();
// browsers only allow sound after the first click or key press
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => music.unlock(), { passive: true }));
