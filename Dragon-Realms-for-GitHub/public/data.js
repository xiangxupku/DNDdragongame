// ===== Game data: classes, dragon tribes, maps, items, statuses =====
const COLS = 14, ROWS = 9;
const STAT_NAMES = { spd: 'Speed', str: 'Strength', eng: 'Energy', lck: 'Luck', res: 'Resistance' };
const STAT_HELP = {
  spd: 'More tiles to walk, act earlier, harder to hit',
  str: 'Bonus damage for weapon attacks',
  eng: 'More MP (magic energy), stronger spells & healing',
  lck: 'Better hit chance & critical hits',
  res: 'More HP, reduces damage & status length'
};
const START_POINTS = 20, LEVEL_POINTS = 10;

// Action spec fields: dice [n,sides], flat, range, stat, hits, aoe, auto (no miss), target ('enemy'|'self'|'party'),
// effect {type, turns:[a,b], chance}, lifesteal, self {type,turns}, party {type,turns}, partyHeal [n,s], selfHeal [n,s], shield, cleanse
const CLASSES = {
  barbarian: { name: 'Barbarian', icon: '🪓', color: '#c0392b', hp: 46, ac: 2, base: { spd: 3, str: 6, eng: 1, lck: 2, res: 4 }, desc: 'Raging warrior with huge HP.',
    atk: { name: 'Greataxe', dice: [1, 12], range: 1, stat: 'str' },
    ability: { name: 'Rage Strike', mp: 5, dice: [2, 12], range: 1, stat: 'str', self: { type: 'rage', turns: 3 }, desc: '2d12 blow, then Rage (+4 dmg) 3 turns' },
    spell: { name: 'War Cry', mp: 4, target: 'party', party: { type: 'inspired', turns: 3 }, desc: 'All allies Inspired (+3 hit & dmg)' },
    heal: [1, 6] },
  bard: { name: 'Bard', icon: '🎻', color: '#e67e22', hp: 34, ac: 1, base: { spd: 4, str: 2, eng: 4, lck: 5, res: 2 }, desc: 'Music magic, buffs and heals the team.',
    atk: { name: 'Rapier', dice: [1, 8], range: 1, stat: 'lck' },
    ability: { name: 'Song of Rest', mp: 5, target: 'party', partyHeal: [2, 6], party: { type: 'inspired', turns: 2 }, desc: 'Heal all allies 2d6 + Inspire' },
    spell: { name: 'Vicious Mockery', mp: 3, dice: [2, 6], range: 5, stat: 'eng', auto: true, effect: { type: 'blur', turns: [2, 3], chance: 1 }, desc: '2d6 psychic, dragon misses more' },
    heal: [1, 8] },
  cleric: { name: 'Cleric', icon: '✨', color: '#f1c40f', hp: 38, ac: 2, base: { spd: 2, str: 3, eng: 6, lck: 3, res: 4 }, desc: 'Holy healer. Best healing in the game.',
    atk: { name: 'Mace', dice: [1, 8], range: 1, stat: 'str' },
    ability: { name: 'Mass Heal', mp: 6, target: 'party', partyHeal: [2, 8], cleanse: true, desc: 'Heal all allies 2d8 + remove bad effects' },
    spell: { name: 'Sacred Flame', mp: 4, dice: [2, 8], range: 5, stat: 'eng', auto: true, desc: '2d8 holy fire, never misses' },
    heal: [2, 8], healer: true },
  druid: { name: 'Druid', icon: '🌿', color: '#27ae60', hp: 36, ac: 1, base: { spd: 3, str: 2, eng: 6, lck: 3, res: 4 }, desc: 'Nature magic, roots dragons, bear form.',
    atk: { name: 'Quarterstaff', dice: [1, 6], range: 1, stat: 'str' },
    ability: { name: 'Bear Form', mp: 5, target: 'self', shield: 20, self: { type: 'rage', turns: 3 }, desc: 'Gain 20 shield and +4 dmg 3 turns' },
    spell: { name: 'Thorn Whip', mp: 3, dice: [1, 10], range: 4, stat: 'eng', effect: { type: 'root', turns: [2, 2], chance: 0.8 }, desc: '1d10 and roots the dragon in place' },
    heal: [2, 6], healer: true },
  fighter: { name: 'Fighter', icon: '⚔️', color: '#7f8c8d', hp: 44, ac: 3, base: { spd: 3, str: 6, eng: 1, lck: 3, res: 4 }, desc: 'Master of weapons & armor.',
    atk: { name: 'Longsword', dice: [1, 10], range: 1, stat: 'str' },
    ability: { name: 'Action Surge', mp: 4, dice: [1, 10], hits: 2, range: 1, stat: 'str', desc: 'Attack twice' },
    spell: { name: 'Second Wind', mp: 3, target: 'self', selfHeal: [2, 10], shield: 6, desc: 'Heal 2d10 + 6 shield' },
    heal: [1, 6] },
  monk: { name: 'Monk', icon: '🥋', color: '#d35400', hp: 38, ac: 3, base: { spd: 7, str: 3, eng: 3, lck: 3, res: 1 }, desc: 'Fast martial artist, stuns foes.',
    atk: { name: 'Unarmed Strike', dice: [1, 8], range: 1, stat: 'spd' },
    ability: { name: 'Flurry of Blows', mp: 3, dice: [1, 6], hits: 3, range: 1, stat: 'spd', desc: '3 quick hits of 1d6' },
    spell: { name: 'Stunning Strike', mp: 4, dice: [1, 8], range: 1, stat: 'spd', effect: { type: 'stun', turns: [1, 1], chance: 0.65 }, desc: '1d8 + 65% stun' },
    heal: [1, 6] },
  paladin: { name: 'Paladin', icon: '🛡️', color: '#ecf0f1', hp: 44, ac: 3, base: { spd: 2, str: 5, eng: 3, lck: 2, res: 5 }, desc: 'Holy knight: smites and protects.',
    atk: { name: 'Warhammer', dice: [1, 10], range: 1, stat: 'str' },
    ability: { name: 'Divine Smite', mp: 5, dice: [3, 8], range: 1, stat: 'str', desc: '3d8 radiant smite' },
    spell: { name: 'Aura of Protection', mp: 4, target: 'party', shield: 10, desc: 'All allies gain 10 shield' },
    heal: [2, 8], healer: true },
  ranger: { name: 'Ranger', icon: '🏹', color: '#16a085', hp: 38, ac: 2, base: { spd: 5, str: 3, eng: 2, lck: 5, res: 2 }, desc: 'Long-range archer & hunter.',
    atk: { name: 'Longbow', dice: [1, 8], range: 6, stat: 'lck' },
    ability: { name: 'Volley', mp: 5, dice: [1, 10], range: 6, aoe: 1, stat: 'lck', desc: 'Arrows hit all dragons near target' },
    spell: { name: "Hunter's Mark", mp: 3, dice: [1, 4], range: 6, auto: true, effect: { type: 'hexed', turns: [4, 4], chance: 1 }, desc: 'Marked dragon takes +1d6 per hit' },
    heal: [1, 8] },
  rogue: { name: 'Rogue', icon: '🗡️', color: '#2c3e50', hp: 34, ac: 3, base: { spd: 6, str: 3, eng: 2, lck: 6, res: 1 }, desc: 'Sneaky, huge sneak-attack damage.',
    atk: { name: 'Twin Daggers', dice: [1, 6], hits: 2, range: 1, stat: 'lck' },
    ability: { name: 'Sneak Attack', mp: 4, dice: [4, 6], range: 1, stat: 'lck', desc: '4d6 sneak attack' },
    spell: { name: 'Smoke Bomb', mp: 3, target: 'self', self: { type: 'camo', turns: 2 }, desc: 'Hide: dragons miss you 50% for 2 turns' },
    heal: [1, 6] },
  sorcerer: { name: 'Sorcerer', icon: '🔥', color: '#e74c3c', hp: 30, ac: 0, base: { spd: 3, str: 1, eng: 7, lck: 4, res: 2 }, desc: 'Born with wild, explosive magic.',
    atk: { name: 'Fire Bolt', dice: [1, 10], range: 5, stat: 'eng' },
    ability: { name: 'Chaos Bolt', mp: 4, dice: [2, 8], range: 6, stat: 'eng', effect: { type: 'random', turns: [2, 3], chance: 0.7 }, desc: '2d8 + random effect' },
    spell: { name: 'Fireball', mp: 6, dice: [3, 6], range: 6, aoe: 1, stat: 'eng', auto: true, effect: { type: 'burn', turns: [2, 3], chance: 0.6 }, desc: '3d6 explosion around target, burns' },
    heal: [1, 6] },
  warlock: { name: 'Warlock', icon: '🔮', color: '#8e44ad', hp: 32, ac: 1, base: { spd: 3, str: 1, eng: 6, lck: 4, res: 3 }, desc: 'Pact magic: curses and blasts.',
    atk: { name: 'Eldritch Blast', dice: [1, 10], range: 6, stat: 'eng' },
    ability: { name: 'Hex', mp: 3, dice: [1, 6], range: 6, auto: true, effect: { type: 'hexed', turns: [4, 4], chance: 1 }, desc: 'Curse: dragon takes +1d6 per hit' },
    spell: { name: 'Hunger of Hadar', mp: 6, dice: [2, 6], range: 6, aoe: 1, auto: true, effect: { type: 'blur', turns: [2, 2], chance: 1 }, desc: 'Darkness: 2d6 area + blind' },
    heal: [1, 6] },
  wizard: { name: 'Wizard', icon: '🧙', color: '#3498db', hp: 30, ac: 0, base: { spd: 3, str: 1, eng: 8, lck: 3, res: 2 }, desc: 'Scholar of powerful spells.',
    atk: { name: 'Ray of Frost', dice: [1, 8], range: 5, stat: 'eng', effect: { type: 'slow', turns: [2, 2], chance: 0.5 } },
    ability: { name: 'Magic Missile', mp: 4, dice: [1, 4], flat: 2, hits: 3, range: 7, auto: true, stat: 'eng', desc: '3 darts that never miss' },
    spell: { name: 'Ice Storm', mp: 7, dice: [2, 8], range: 6, aoe: 1, stat: 'eng', auto: true, effect: { type: 'freeze', turns: [1, 1], chance: 0.4 }, desc: '2d8 area, may freeze' },
    heal: [1, 6] },
  knight: { name: 'Knight', icon: '🏰', color: '#95a5a6', hp: 48, ac: 4, base: { spd: 2, str: 5, eng: 2, lck: 2, res: 6 }, desc: 'Heavy armor, protects the team.', extra: true,
    atk: { name: 'Lance Thrust', dice: [1, 10], range: 2, stat: 'str' },
    ability: { name: 'Shield Bash', mp: 4, dice: [2, 6], range: 1, stat: 'str', effect: { type: 'stun', turns: [1, 1], chance: 0.6 }, desc: '2d6 + 60% stun' },
    spell: { name: 'Rally Banner', mp: 5, target: 'party', shield: 12, party: { type: 'inspired', turns: 2 }, desc: 'All allies: 12 shield + Inspired' },
    heal: [1, 8] },
  samurai: { name: 'Samurai', icon: '🎌', color: '#b03a2e', hp: 42, ac: 3, base: { spd: 5, str: 6, eng: 2, lck: 4, res: 2 }, desc: 'Master swordsman, deadly precise cuts.', extra: true,
    atk: { name: 'Katana', dice: [1, 10], range: 1, stat: 'str' },
    ability: { name: 'Iaido Strike', mp: 5, dice: [3, 8], range: 1, stat: 'str', effect: { type: 'bleed', turns: [3, 3], chance: 0.7 }, desc: '3d8 lightning draw + bleed' },
    spell: { name: 'Focus', mp: 3, target: 'self', self: { type: 'inspired', turns: 3 }, shield: 8, desc: 'Inspired 3 turns + 8 shield' },
    heal: [1, 6] },
  ninja: { name: 'Ninja', icon: '🥷', color: '#1c2833', hp: 34, ac: 4, base: { spd: 8, str: 3, eng: 3, lck: 5, res: 1 }, desc: 'Super fast shadow fighter.', extra: true,
    atk: { name: 'Shuriken', dice: [1, 6], hits: 2, range: 4, stat: 'spd' },
    ability: { name: 'Shadow Strike', mp: 4, dice: [3, 6], range: 1, stat: 'spd', auto: true, desc: '3d6 strike that never misses' },
    spell: { name: 'Vanish', mp: 3, target: 'self', self: { type: 'camo', turns: 2 }, desc: 'Disappear: 50% dodge 2 turns' },
    heal: [1, 6] },
  pirate: { name: 'Pirate', icon: '🏴‍☠️', color: '#784212', hp: 40, ac: 2, base: { spd: 4, str: 4, eng: 2, lck: 6, res: 2 }, desc: 'Lucky swashbuckler with a flintlock.', extra: true,
    atk: { name: 'Cutlass', dice: [1, 8], range: 1, stat: 'lck' },
    ability: { name: 'Flintlock Blast', mp: 4, dice: [2, 10], range: 5, stat: 'lck', desc: '2d10 pistol shot' },
    spell: { name: 'Grog Toast', mp: 4, target: 'party', partyHeal: [1, 8], party: { type: 'inspired', turns: 2 }, desc: 'Team heals 1d8 + Inspired' },
    heal: [1, 8] },
  shaman: { name: 'Shaman', icon: '🪶', color: '#1e8449', hp: 36, ac: 1, base: { spd: 3, str: 2, eng: 6, lck: 4, res: 3 }, desc: 'Spirit magic: totems, lightning and healing.', extra: true,
    atk: { name: 'Spirit Bolt', dice: [1, 8], range: 5, stat: 'eng' },
    ability: { name: 'Chain Lightning', mp: 5, dice: [2, 8], range: 5, aoe: 1, stat: 'eng', auto: true, effect: { type: 'stun', turns: [1, 1], chance: 0.3 }, desc: 'Lightning jumps around the target' },
    spell: { name: 'Healing Totem', mp: 5, target: 'party', partyHeal: [2, 6], cleanse: true, desc: 'Team heals 2d6 + cleansed' },
    heal: [2, 6], healer: true },
  alchemist: { name: 'Alchemist', icon: '⚗️', color: '#16a085', hp: 34, ac: 1, base: { spd: 3, str: 2, eng: 6, lck: 5, res: 2 }, desc: 'Throws potions: acid, fire and healing.', extra: true,
    atk: { name: 'Acid Flask', dice: [1, 8], range: 4, stat: 'eng', effect: { type: 'melt', turns: [2, 2], chance: 0.4 } },
    ability: { name: 'Explosive Brew', mp: 5, dice: [3, 6], range: 5, aoe: 1, stat: 'eng', auto: true, effect: { type: 'burn', turns: [2, 3], chance: 0.6 }, desc: 'Fiery area blast' },
    spell: { name: 'Elixir Rain', mp: 5, target: 'party', partyHeal: [2, 8], desc: 'Team heals 2d8' },
    heal: [2, 6], healer: true },
  gunslinger: { name: 'Gunslinger', icon: '🤠', color: '#a04000', hp: 36, ac: 2, base: { spd: 6, str: 2, eng: 2, lck: 7, res: 1 }, desc: 'Quick-draw sharpshooter.', extra: true,
    atk: { name: 'Revolver', dice: [1, 10], range: 6, stat: 'lck' },
    ability: { name: 'Fan the Hammer', mp: 4, dice: [1, 8], hits: 3, range: 5, stat: 'lck', desc: '3 fast shots' },
    spell: { name: 'Trick Shot', mp: 4, dice: [2, 8], range: 7, auto: true, effect: { type: 'blur', turns: [2, 2], chance: 1 }, desc: 'Ricochet that never misses + blind' },
    heal: [1, 6] },
  beastmaster: { name: 'Beast Master', icon: '🦁', color: '#ca6f1e', hp: 40, ac: 2, base: { spd: 4, str: 4, eng: 3, lck: 4, res: 3 }, desc: 'Fights with wild animals (pets are stronger!).', extra: true,
    atk: { name: 'Whip', dice: [1, 8], range: 2, stat: 'str' },
    ability: { name: 'Wolf Pack', mp: 5, dice: [1, 8], hits: 3, range: 4, stat: 'str', desc: '3 wolves bite the target' },
    spell: { name: 'Bear Hug', mp: 4, target: 'self', shield: 18, desc: 'Your bear shields you (18)' },
    heal: [1, 8] },
  chronomancer: { name: 'Chronomancer', icon: '⏳', color: '#5b2c6f', hp: 32, ac: 1, base: { spd: 5, str: 1, eng: 7, lck: 4, res: 2 }, desc: 'Time magic: freezes and speeds up time.', extra: true,
    atk: { name: 'Time Bolt', dice: [1, 10], range: 5, stat: 'eng' },
    ability: { name: 'Time Stop', mp: 6, dice: [2, 6], range: 5, stat: 'eng', auto: true, effect: { type: 'freeze', turns: [1, 2], chance: 0.8 }, desc: 'Freezes the target in time' },
    spell: { name: 'Rewind', mp: 5, target: 'party', partyHeal: [2, 6], cleanse: true, desc: 'Rewind wounds: team heals + cleansed' },
    heal: [1, 8] },
  artificer: { name: 'Artificer', icon: '🔧', color: '#a0522d', hp: 36, ac: 2, base: { spd: 3, str: 2, eng: 6, lck: 3, res: 4 }, desc: 'Magic inventor with turrets and gadgets.', extra: true,
    atk: { name: 'Thunder Cannon', dice: [1, 8], range: 5, stat: 'eng' },
    ability: { name: 'Flame Turret', mp: 5, dice: [2, 8], range: 5, aoe: 1, stat: 'eng', auto: true, effect: { type: 'burn', turns: [2, 2], chance: 0.5 }, desc: 'Turret sprays fire on an area' },
    spell: { name: 'Infuse Armor', mp: 4, target: 'party', shield: 8, cleanse: true, desc: 'All allies: 8 shield + remove bad effects' },
    heal: [1, 8] },
  vampire: { name: 'Vampire', icon: '🧛', color: '#7b0f1f', hp: 38, ac: 2, base: { spd: 5, str: 5, eng: 3, lck: 2, res: 2 }, desc: 'Drinks dragon blood to heal itself.',
    atk: { name: 'Bite', dice: [1, 8], range: 1, stat: 'str', lifesteal: 0.5 },
    ability: { name: 'Blood Drain', mp: 5, dice: [2, 10], range: 1, stat: 'str', lifesteal: 1, desc: '2d10, heals you for all damage' },
    spell: { name: 'Bat Swarm', mp: 5, dice: [1, 8], range: 4, aoe: 1, auto: true, effect: { type: 'blur', turns: [2, 2], chance: 0.8 }, desc: 'Bats bite & blind an area' },
    heal: [1, 8] },
  werewolf: { name: 'Werewolf', icon: '🐺', color: '#6d4c41', hp: 44, ac: 2, base: { spd: 5, str: 6, eng: 1, lck: 2, res: 3 }, desc: 'Savage beast, makes dragons bleed.',
    atk: { name: 'Claws', dice: [1, 10], range: 1, stat: 'str' },
    ability: { name: 'Frenzy', mp: 5, dice: [1, 10], hits: 2, range: 1, stat: 'str', effect: { type: 'bleed', turns: [3, 3], chance: 0.8 }, desc: '2 slashes + bleeding' },
    spell: { name: 'Moon Howl', mp: 3, target: 'party', party: { type: 'inspired', turns: 2 }, self: { type: 'rage', turns: 3 }, desc: 'Inspire allies, you Rage' },
    heal: [1, 6] },
  necromancer: { name: 'Necromancer', icon: '💀', color: '#4a235a', hp: 32, ac: 0, base: { spd: 2, str: 1, eng: 7, lck: 3, res: 4 }, desc: 'Dark magic, steals life.',
    atk: { name: 'Bone Dart', dice: [1, 8], range: 5, stat: 'eng' },
    ability: { name: 'Life Siphon', mp: 5, dice: [2, 8], range: 5, stat: 'eng', auto: true, lifesteal: 1, desc: '2d8, heals you for it all' },
    spell: { name: 'Bone Spear', mp: 5, dice: [3, 8], range: 6, stat: 'eng', desc: '3d8 piercing bone' },
    heal: [1, 8] },
  dragonslayer: { name: 'Dragonslayer', icon: '🐉', color: '#b7950b', hp: 44, ac: 3, base: { spd: 3, str: 6, eng: 2, lck: 3, res: 3 }, desc: 'Trained only to fight dragons.',
    atk: { name: 'Dragon Lance', dice: [1, 12], range: 2, stat: 'str' },
    ability: { name: 'Dragonbane', mp: 6, dice: [3, 10], range: 2, stat: 'str', desc: '3d10 dragon-killing strike' },
    spell: { name: 'Scale Shield', mp: 3, target: 'self', shield: 15, cleanse: true, desc: '15 shield + remove bad effects' },
    heal: [1, 6] },
  // ---- 👑 LEGENDARY classes: unlocked by finishing the game in different ways ----
  dragonknight: { name: 'Dragon Knight', icon: '🐲', color: '#e74c3c', hp: 50, ac: 4, base: { spd: 3, str: 7, eng: 3, lck: 2, res: 6 }, desc: 'A legendary knight who starts with a full-grown dragon to ride!', extra: true, legend: 'story', startPet: true,
    atk: { name: 'Dragon Lance', dice: [1, 12], range: 2, stat: 'str' },
    ability: { name: 'Dragon Dive', mp: 5, dice: [3, 10], range: 3, aoe: 1, stat: 'str', effect: { type: 'burn', turns: [2, 3], chance: 0.7 }, desc: 'Dive from the sky: 3d10 fire on an area' },
    spell: { name: 'Dragon Roar', mp: 5, target: 'party', shield: 8, party: { type: 'mighty', turns: 2 }, desc: 'All allies: 8 shield + Strong' },
    heal: [1, 8] },
  starcaller: { name: 'Starcaller', icon: '🌟', color: '#ffd700', hp: 40, ac: 2, base: { spd: 4, str: 2, eng: 9, lck: 5, res: 4 }, desc: 'Ember taught her the magic of the stars. The best healer AND a star thrower.', extra: true, legend: 'end_peace',
    atk: { name: 'Starlight', dice: [1, 10], range: 6, stat: 'eng', auto: true },
    ability: { name: 'Falling Stars', mp: 6, dice: [3, 8], range: 6, aoe: 1, stat: 'eng', auto: true, desc: 'Stars rain on an area: 3d8, never misses' },
    spell: { name: "Ember's Blessing", mp: 6, target: 'party', partyHeal: [3, 8], cleanse: true, party: { type: 'inspired', turns: 2 }, desc: 'Team heals 3d8 + cleansed + Inspired' },
    heal: [3, 8], healer: true },
  shadowlord: { name: 'Shadow Lord', icon: '🌑', color: '#5b2c6f', hp: 44, ac: 3, base: { spd: 5, str: 4, eng: 8, lck: 4, res: 3 }, desc: 'Took Darkstalker\'s power for yourself. Drinks life and reads minds.', extra: true, legend: 'end_shadow',
    atk: { name: 'Shadow Claw', dice: [1, 10], range: 1, stat: 'eng', lifesteal: 0.5 },
    ability: { name: 'Animus Storm', mp: 6, dice: [3, 8], range: 6, aoe: 1, stat: 'eng', auto: true, effect: { type: 'hexed', turns: [3, 3], chance: 1 }, desc: 'Dark storm: 3d8 area + Hexed' },
    spell: { name: 'Mind Read', mp: 4, target: 'self', self: { type: 'camo', turns: 3 }, shield: 12, desc: 'Know every attack before it comes: 50% dodge 3 turns + 12 shield' },
    heal: [1, 8] },
  champion: { name: 'Champion', icon: '🏆', color: '#d4ac0d', hp: 52, ac: 4, base: { spd: 4, str: 7, eng: 3, lck: 4, res: 5 }, desc: 'The hero of every song. Strong at everything.', extra: true, legend: 'end_hero',
    atk: { name: 'Legendary Blade', dice: [1, 12], range: 1, stat: 'str' },
    ability: { name: "Hero's Strike", mp: 5, dice: [2, 10], hits: 2, range: 1, stat: 'str', desc: 'Two mighty strikes of 2d10' },
    spell: { name: 'Rally the Team', mp: 5, target: 'party', shield: 10, party: { type: 'inspired', turns: 3 }, desc: 'All allies: 10 shield + Inspired 3 turns' },
    heal: [2, 6] },
  rushmaster: { name: 'Rush Master', icon: '⏱️', color: '#5dade2', hp: 38, ac: 4, base: { spd: 9, str: 4, eng: 3, lck: 5, res: 2 }, desc: 'Beat every boss in a row. Faster than anyone alive.', extra: true, legend: 'rush',
    atk: { name: 'Speed Strike', dice: [1, 8], hits: 3, range: 1, stat: 'spd' },
    ability: { name: 'Blink Barrage', mp: 5, dice: [2, 8], hits: 2, range: 5, stat: 'spd', auto: true, desc: 'Teleport hits: 2× 2d8 from range 5, never misses' },
    spell: { name: 'Overclock', mp: 4, target: 'self', self: { type: 'haste', turns: 3 }, shield: 8, desc: 'Speedy 3 turns + 8 shield' },
    heal: [1, 6] },
  phoenix: { name: 'Phoenix Knight', icon: '☀️', color: '#ff7a1a', hp: 46, ac: 3, base: { spd: 4, str: 6, eng: 5, lck: 3, res: 4 }, desc: 'Rises from the ashes! Comes back to life ONCE in every fight.', extra: true, legend: 'ngplus', rebirth: true,
    atk: { name: 'Phoenix Talon', dice: [1, 10], range: 1, stat: 'str', effect: { type: 'burn', turns: [2, 2], chance: 0.4 } },
    ability: { name: 'Rising Flame', mp: 5, dice: [3, 8], range: 4, aoe: 1, stat: 'eng', auto: true, effect: { type: 'burn', turns: [2, 3], chance: 0.6 }, desc: 'A wave of fire: 3d8 area, burns' },
    spell: { name: 'Warm Ashes', mp: 5, target: 'party', partyHeal: [2, 8], shield: 6, desc: 'Team heals 2d8 + 6 shield' },
    heal: [2, 6] },
  // ---- the newest classes ----
  guardian: { name: 'Guardian', icon: '🧱', color: '#7f8c8d', hp: 52, ac: 5, base: { spd: 2, str: 4, eng: 2, lck: 2, res: 7 }, desc: 'A living wall. Takes the hits so friends don\'t have to.', extra: true,
    atk: { name: 'Shield Slam', dice: [1, 8], range: 1, stat: 'str', effect: { type: 'stun', turns: [1, 1], chance: 0.2 } },
    ability: { name: 'Stone Wall', mp: 4, target: 'self', shield: 22, self: { type: 'tough', turns: 3 }, desc: '22 shield + Tough for 3 turns' },
    spell: { name: 'Protect Everyone', mp: 5, target: 'party', shield: 10, party: { type: 'tough', turns: 2 }, desc: 'All allies: 10 shield + Tough' },
    heal: [1, 8] },
  viking: { name: 'Viking', icon: '⚓', color: '#a04000', hp: 46, ac: 2, base: { spd: 3, str: 7, eng: 1, lck: 3, res: 4 }, desc: 'A wild sea warrior with a huge axe and a battle horn.', extra: true,
    atk: { name: 'Bearded Axe', dice: [1, 12], range: 1, stat: 'str' },
    ability: { name: 'Berserk Charge', mp: 5, dice: [2, 10], range: 1, stat: 'str', self: { type: 'rage', turns: 2 }, desc: '2d10 charge, then Rage (+4 dmg)' },
    spell: { name: 'Battle Horn', mp: 4, target: 'party', party: { type: 'mighty', turns: 2 }, desc: 'All allies Strong (+5 damage) for 2 turns' },
    heal: [1, 6] },
  witch: { name: 'Witch', icon: '🧹', color: '#27ae60', hp: 30, ac: 1, base: { spd: 3, str: 1, eng: 7, lck: 4, res: 2 }, desc: 'Brews poison and turns enemies into frogs (almost).', extra: true,
    atk: { name: 'Hex Bolt', dice: [1, 8], range: 5, stat: 'eng', effect: { type: 'poison', turns: [2, 2], chance: 0.3 } },
    ability: { name: 'Bubbling Cauldron', mp: 5, dice: [2, 8], range: 5, aoe: 1, stat: 'eng', auto: true, effect: { type: 'poison', turns: [2, 3], chance: 0.7 }, desc: 'Poison bubbles splash an area' },
    spell: { name: 'Frog Curse', mp: 5, dice: [2, 6], range: 5, stat: 'eng', auto: true, effect: { type: 'hexed', turns: [3, 3], chance: 1 }, desc: '2d6 + Hexed (ribbit!)' },
    heal: [1, 6] },
  sniper: { name: 'Sniper', icon: '🎯', color: '#566573', hp: 32, ac: 2, base: { spd: 4, str: 2, eng: 2, lck: 8, res: 1 }, desc: 'Hits from SUPER far away. Never needs to get close.', extra: true,
    atk: { name: 'Long Rifle', dice: [1, 12], range: 8, stat: 'lck' },
    ability: { name: 'Headshot', mp: 5, dice: [3, 10], range: 8, stat: 'lck', desc: '3d10 perfect shot from very far' },
    spell: { name: 'Ghillie Suit', mp: 3, target: 'self', self: { type: 'camo', turns: 3 }, desc: 'Hide: 50% dodge for 3 turns' },
    heal: [1, 6] },
  // ---- even MORE classes ----
  falconer: { name: 'Falconer', icon: '🦅', color: '#b9770e', hp: 36, ac: 2, base: { spd: 5, str: 2, eng: 2, lck: 6, res: 2 }, desc: 'Fights with a trained war falcon from far away.', extra: true,
    atk: { name: 'Falcon Dive', dice: [1, 8], range: 6, stat: 'lck' },
    ability: { name: 'Talon Storm', mp: 5, dice: [2, 6], range: 6, aoe: 1, stat: 'lck', effect: { type: 'bleed', turns: [2, 2], chance: 0.5 }, desc: 'The falcon slashes everyone near the target' },
    spell: { name: 'Eagle Eye', mp: 3, target: 'self', self: { type: 'inspired', turns: 3 }, desc: 'Inspired for 3 turns: +3 hit and damage' },
    heal: [1, 6] },
  fairy: { name: 'Fairy', icon: '🧚', color: '#ff8ad8', hp: 28, ac: 2, base: { spd: 6, str: 1, eng: 6, lck: 4, res: 1 }, desc: 'Tiny, fast and full of healing magic.', extra: true,
    atk: { name: 'Pixie Dust', dice: [1, 8], range: 5, stat: 'eng', auto: true },
    ability: { name: 'Fairy Ring', mp: 5, target: 'party', partyHeal: [2, 8], desc: 'A ring of flowers heals the whole team 2d8' },
    spell: { name: 'Sparkle Shield', mp: 4, target: 'party', shield: 8, cleanse: true, desc: 'All allies: 8 shield + remove bad effects' },
    heal: [2, 8], healer: true },
  jester: { name: 'Jester', icon: '🃏', color: '#d35400', hp: 32, ac: 3, base: { spd: 6, str: 2, eng: 3, lck: 6, res: 1 }, desc: 'A silly trickster who juggles knives and throws joke bombs.', extra: true,
    atk: { name: 'Juggling Knives', dice: [1, 6], hits: 2, range: 3, stat: 'lck' },
    ability: { name: 'Joke Bomb', mp: 4, dice: [2, 6], range: 4, aoe: 1, stat: 'lck', auto: true, effect: { type: 'blur', turns: [2, 2], chance: 1 }, desc: 'A confetti bomb: area damage + blinded by laughing' },
    spell: { name: 'Now You See Me', mp: 3, target: 'self', self: { type: 'camo', turns: 2 }, shield: 6, desc: 'Vanish: 50% dodge 2 turns + 6 shield' },
    heal: [1, 6] },
  forgemaster: { name: 'Forgemaster', icon: '🔨', color: '#ca6f1e', hp: 46, ac: 3, base: { spd: 2, str: 6, eng: 2, lck: 2, res: 5 }, desc: 'A blacksmith warrior with a red-hot hammer.', extra: true,
    atk: { name: 'Forge Hammer', dice: [1, 10], range: 1, stat: 'str' },
    ability: { name: 'Molten Strike', mp: 5, dice: [2, 10], range: 1, stat: 'str', effect: { type: 'burn', turns: [2, 3], chance: 0.8 }, desc: '2d10 red-hot hit that burns' },
    spell: { name: 'Iron Skin', mp: 4, target: 'self', self: { type: 'tough', turns: 3 }, shield: 10, desc: 'Tough for 3 turns + 10 shield' },
    heal: [1, 8] },
  summoner: { name: 'Summoner', icon: '🌀', color: '#2e86c1', hp: 30, ac: 1, base: { spd: 3, str: 1, eng: 8, lck: 3, res: 2 }, desc: 'Calls spirits and stone golems to fight for them.', extra: true,
    atk: { name: 'Spirit Orb', dice: [1, 10], range: 5, stat: 'eng' },
    ability: { name: 'Golem Fist', mp: 5, dice: [3, 8], range: 3, stat: 'eng', effect: { type: 'stun', turns: [1, 1], chance: 0.4 }, desc: 'A giant stone fist: 3d8, may stun' },
    spell: { name: 'Spirit Storm', mp: 6, dice: [2, 8], range: 6, aoe: 1, stat: 'eng', auto: true, desc: 'Spirits swirl around an area: 2d8' },
    heal: [1, 6] },
  frostknight: { name: 'Frost Knight', icon: '❄️', color: '#85c1e9', hp: 44, ac: 4, base: { spd: 3, str: 5, eng: 2, lck: 2, res: 5 }, desc: 'A knight in armor of never-melting ice.', extra: true,
    atk: { name: 'Frost Blade', dice: [1, 10], range: 1, stat: 'str', effect: { type: 'slow', turns: [2, 2], chance: 0.3 } },
    ability: { name: 'Glacier Smash', mp: 5, dice: [2, 8], range: 1, aoe: 1, stat: 'str', effect: { type: 'freeze', turns: [1, 1], chance: 0.35 }, desc: 'Smash the ground: area damage, may freeze' },
    spell: { name: 'Ice Armor', mp: 4, target: 'self', shield: 14, self: { type: 'tough', turns: 2 }, desc: '14 shield + Tough for 2 turns' },
    heal: [1, 6] },
  // ---- NEW classes ----
  stormcaller: { name: 'Stormcaller', icon: '🌩️', color: '#5dade2', hp: 32, ac: 1, base: { spd: 4, str: 1, eng: 7, lck: 4, res: 2 }, desc: 'Calls lightning and wind down from the sky.', extra: true,
    atk: { name: 'Spark', dice: [1, 8], range: 5, stat: 'eng', effect: { type: 'stun', turns: [1, 1], chance: 0.15 } },
    ability: { name: 'Thunderclap', mp: 5, dice: [2, 8], range: 5, aoe: 1, stat: 'eng', auto: true, effect: { type: 'stun', turns: [1, 1], chance: 0.35 }, desc: 'Lightning hits an area, may stun' },
    spell: { name: 'Tailwind', mp: 4, target: 'party', party: { type: 'haste', turns: 3 }, desc: 'All allies Speedy (+3 walk, +15% dodge) for 3 turns' },
    heal: [1, 6] },
  illusionist: { name: 'Illusionist', icon: '🎭', color: '#af7ac5', hp: 30, ac: 2, base: { spd: 5, str: 1, eng: 6, lck: 5, res: 1 }, desc: 'Tricks enemies with fake copies and scary dreams.', extra: true,
    atk: { name: 'Mind Needle', dice: [1, 8], range: 5, stat: 'eng', effect: { type: 'blur', turns: [1, 2], chance: 0.3 } },
    ability: { name: 'Phantom Copies', mp: 4, target: 'self', self: { type: 'camo', turns: 3 }, shield: 6, desc: 'Fake copies: 50% dodge for 3 turns + 6 shield' },
    spell: { name: 'Nightmare', mp: 5, dice: [3, 6], range: 5, stat: 'eng', auto: true, effect: { type: 'hexed', turns: [3, 3], chance: 1 }, desc: '3d6 scary dream + Hexed' },
    heal: [1, 6] },
  battlechef: { name: 'Battle Chef', icon: '🍳', color: '#e59866', hp: 40, ac: 2, base: { spd: 3, str: 4, eng: 4, lck: 3, res: 4 }, desc: 'Cooks in the middle of battle: hot pans and tasty heals!', extra: true,
    atk: { name: 'Frying Pan', dice: [1, 10], range: 1, stat: 'str' },
    ability: { name: 'Hot Sauce Splash', mp: 4, dice: [2, 6], range: 3, aoe: 1, stat: 'str', effect: { type: 'burn', turns: [2, 3], chance: 0.7 }, desc: 'A spicy splash burns an area' },
    spell: { name: 'Feast!', mp: 6, target: 'party', partyHeal: [2, 8], party: { type: 'mighty', turns: 2 }, desc: 'Team heals 2d8 + Strong (+5 dmg) for 2 turns' },
    heal: [2, 6], healer: true },
  moonpriest: { name: 'Moon Priest', icon: '🌙', color: '#5b6abf', hp: 34, ac: 1, base: { spd: 3, str: 1, eng: 7, lck: 3, res: 4 }, desc: 'Prays to the three moons for healing and curses.', extra: true,
    atk: { name: 'Moonbeam', dice: [1, 8], range: 5, stat: 'eng', auto: true },
    ability: { name: 'Lunar Curse', mp: 4, dice: [2, 6], range: 5, stat: 'eng', auto: true, effect: { type: 'hexed', turns: [3, 3], chance: 1 }, desc: '2d6 + Hexed (takes more damage)' },
    spell: { name: 'Three Moons Blessing', mp: 6, target: 'party', partyHeal: [2, 8], shield: 6, desc: 'Team heals 2d8 + 6 shield' },
    heal: [2, 8], healer: true },
  flamedancer: { name: 'Flame Dancer', icon: '💃', color: '#e74c3c', hp: 34, ac: 3, base: { spd: 7, str: 3, eng: 4, lck: 4, res: 1 }, desc: 'Spins through battle with burning fans.', extra: true,
    atk: { name: 'Fire Fans', dice: [1, 6], hits: 2, range: 2, stat: 'spd', effect: { type: 'burn', turns: [2, 2], chance: 0.25 } },
    ability: { name: 'Blazing Spin', mp: 5, dice: [2, 8], range: 1, aoe: 1, stat: 'spd', effect: { type: 'burn', turns: [2, 3], chance: 0.6 }, desc: 'A spin attack that burns everyone next to the target' },
    spell: { name: 'Dance of Embers', mp: 4, target: 'self', self: { type: 'haste', turns: 3 }, shield: 8, desc: 'Speedy for 3 turns + 8 shield' },
    heal: [1, 6] },
  tidewarden: { name: 'Tide Warden', icon: '🔱', color: '#1f6fb2', hp: 46, ac: 3, base: { spd: 2, str: 5, eng: 3, lck: 2, res: 6 }, desc: 'Ocean guardian with a heavy trident. Protects the team.', extra: true,
    atk: { name: 'Trident', dice: [1, 10], range: 2, stat: 'str' },
    ability: { name: 'Tidal Wave', mp: 5, dice: [2, 8], range: 3, aoe: 1, stat: 'str', effect: { type: 'slow', turns: [2, 2], chance: 0.8 }, desc: 'A wave hits an area and slows enemies' },
    spell: { name: 'Coral Wall', mp: 5, target: 'party', shield: 12, party: { type: 'tough', turns: 2 }, desc: 'All allies: 12 shield + Tough for 2 turns' },
    heal: [1, 8] },
  // ---- 🎵 MUSICIANS: every move plays a note, and 4 notes start an ENCORE ----
  rockstar: { name: 'Rockstar', icon: '🎸', color: '#e84393', hp: 36, ac: 2, base: { spd: 4, str: 2, eng: 6, lck: 4, res: 1 }, desc: 'LOUD! Blasts dragons with an electric guitar.', extra: true, isNew: true,
    atk: { name: 'Power Chord', dice: [1, 10], range: 4, stat: 'eng' },
    ability: { name: 'Guitar Solo', mp: 5, dice: [2, 8], range: 5, aoe: 1, stat: 'eng', auto: true, effect: { type: 'stun', turns: [1, 1], chance: 0.3 }, desc: 'A wild solo: 2d8 area, never misses, may stun' },
    spell: { name: 'Crowd Goes Wild', mp: 5, target: 'party', party: { type: 'mighty', turns: 2 }, desc: 'All allies Strong (+5 damage) for 2 turns' },
    heal: [1, 6] },
  drummer: { name: 'War Drummer', icon: '🥁', color: '#c0392b', hp: 46, ac: 3, base: { spd: 3, str: 6, eng: 2, lck: 2, res: 4 }, desc: 'Giant drums that shake the ground. Tough and up close.', extra: true, isNew: true,
    atk: { name: 'Drumstick Smash', dice: [1, 6], hits: 2, range: 1, stat: 'str' },
    ability: { name: 'Thunder Roll', mp: 5, dice: [2, 8], range: 2, aoe: 1, stat: 'str', effect: { type: 'slow', turns: [2, 2], chance: 0.8 }, desc: 'The ground shakes: 2d8 area + slowed' },
    spell: { name: 'March of Heroes', mp: 5, target: 'party', shield: 10, party: { type: 'tough', turns: 2 }, desc: 'All allies: 10 shield + Tough for 2 turns' },
    heal: [1, 8] },
  dj: { name: 'DJ', icon: '🎧', color: '#00b8d4', hp: 34, ac: 2, base: { spd: 6, str: 1, eng: 3, lck: 6, res: 1 }, desc: 'Throws records and drops the bass. Speeds up the whole team.', extra: true, isNew: true,
    atk: { name: 'Record Throw', dice: [1, 8], range: 6, stat: 'lck' },
    ability: { name: 'Bass Drop', mp: 5, dice: [2, 8], range: 5, aoe: 1, stat: 'lck', effect: { type: 'blur', turns: [2, 2], chance: 0.8 }, desc: 'BOOM: 2d8 area, enemies get dizzy and miss more' },
    spell: { name: 'Speed Remix', mp: 4, target: 'party', party: { type: 'haste', turns: 3 }, desc: 'All allies Speedy (+3 walk, +15% dodge) for 3 turns' },
    heal: [1, 6] },
  singer: { name: 'Opera Singer', icon: '🎤', color: '#8e44ad', hp: 34, ac: 1, base: { spd: 3, str: 1, eng: 7, lck: 3, res: 3 }, desc: 'A voice so strong it heals friends and puts dragons to sleep.', extra: true, isNew: true,
    atk: { name: 'High Note', dice: [1, 6], range: 5, stat: 'eng', auto: true },
    ability: { name: 'Lullaby', mp: 5, dice: [1, 6], range: 5, stat: 'eng', auto: true, effect: { type: 'stun', turns: [1, 1], chance: 0.65 }, desc: '1d6 + 65% to fall asleep (lose a turn)' },
    spell: { name: 'Healing Aria', mp: 5, target: 'party', partyHeal: [2, 8], cleanse: true, desc: 'Team heals 2d8 + remove bad effects' },
    heal: [2, 8], healer: true },
};
// 🎭 class groups (for the filter buttons and the personality quiz)
const CLASS_ROLES = {
  fighter: { icon: '⚔️', name: 'Fighters', type: 'The Brave Warrior', classes: ['fighter', 'barbarian', 'viking', 'samurai', 'paladin', 'forgemaster', 'dragonslayer', 'werewolf'] },
  tank:    { icon: '🧱', name: 'Tanks', type: 'The Unbreakable Wall', classes: ['guardian', 'knight', 'tidewarden', 'frostknight'] },
  magic:   { icon: '🔮', name: 'Magic', type: 'The Clever Spellcaster', classes: ['wizard', 'sorcerer', 'witch', 'stormcaller', 'summoner', 'warlock', 'illusionist', 'chronomancer', 'necromancer'] },
  healer:  { icon: '💚', name: 'Healers', type: 'The Kind Protector', classes: ['cleric', 'fairy', 'moonpriest', 'battlechef', 'druid', 'shaman', 'alchemist'] },
  music:   { icon: '🎵', name: 'Musicians', type: 'The Star of the Show', classes: ['rockstar', 'drummer', 'dj', 'singer', 'bard'] },
  sneaky:  { icon: '💨', name: 'Fast & Sneaky', type: 'The Speedy Trickster', classes: ['rogue', 'ninja', 'jester', 'flamedancer', 'monk', 'vampire', 'pirate'] },
  legend:  { icon: '👑', name: 'Legendary', type: 'The Living Legend', classes: ['dragonknight', 'starcaller', 'shadowlord', 'champion', 'rushmaster', 'phoenix'] },
  ranged:  { icon: '🏹', name: 'Ranged', type: 'The Sharp-Eyed Hunter', classes: ['ranger', 'sniper', 'falconer', 'gunslinger', 'artificer', 'beastmaster'] },
};
// 👑 how each Legendary class is unlocked (saved on this device)
const LEGEND_HOW = { story: 'Beat the whole story (any ending)', end_peace: 'Get the 🕊️ Peace Ending', end_shadow: 'Get the 🌑 Shadow Ending', end_hero: 'Get the ⚔️ Hero Ending', rush: 'Finish the ⏱️ Boss Rush', ngplus: 'Beat the story on 🔥 New Game+' };
const ENCORE_AT = 4; // 🎵 a Musician's moves each play a note; this many notes = an ENCORE (one less when 2+ Musicians play together)
function isMusician(p) { return !!p && CLASS_ROLES.music.classes.includes(p.cls); }
function roleOf(cls) { for (const k in CLASS_ROLES) if (CLASS_ROLES[k].classes.includes(cls)) return k; return 'fighter'; }
// 🧭 personality quiz: 5 questions, answers A-E
const QUIZ = [
  { q: 'A HUGE dragon blocks the road. What do you do?', a: [
    ['Charge right at it! ⚔️', 'fighter', 'ET'], ['Cast a giant spell from far away 🔮', 'magic', 'IN'], ['Stand in front of my friends 🛡️', 'tank', 'FJ'], ['Sneak around it quietly 🥷', 'sneaky', 'IP']] },
  { q: 'What do you like to do on a free day?', a: [
    ['Play sports outside ⚽', 'fighter', 'ES'], ['Read, build or invent things 📚', 'magic', 'IN'], ['Hang out and help my friends 🤗', 'healer', 'EF'], ['Explore somewhere new 🗺️', 'ranged', 'NP'], ['Sing, dance or play music 🎵', 'music', 'EF']] },
  { q: 'Pick your pet dragon:', a: [
    ['A giant strong one that nothing can hurt 🐉', 'tank', 'SJ'], ['A smart one that knows magic ✨', 'magic', 'NT'], ['A gentle one that heals 💚', 'healer', 'FJ'], ['A tiny fast one nobody can catch 💨', 'sneaky', 'EP']] },
  { q: 'Your friend is in trouble. You…', a: [
    ['Jump in and fight for them! 💪', 'fighter', 'ES'], ['Make a clever plan 🧠', 'magic', 'TJ'], ['Heal them and cheer them up 😊', 'healer', 'EF'], ['Hit the bad guys from far away 🏹', 'ranged', 'IT'], ['Start a song that makes everyone brave 🎶', 'music', 'EF']] },
  { q: 'Pick a superpower:', a: [
    ['Super strength 💪', 'fighter', 'S'], ['Control time or minds 🌀', 'magic', 'N'], ['Healing touch 💚', 'healer', 'F'], ['Super speed ⚡', 'sneaky', 'P'], ['Music that moves the whole world 🎸', 'music', 'N']] },
];

const PHB_CLASSES = ['barbarian', 'bard', 'cleric', 'druid', 'fighter', 'monk', 'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard'];

// Status effects: dot = damage each turn, skip = lose turn
const STATUS = {
  burn: { icon: '🔥', name: 'Burning', dot: 4, bad: true },
  freeze: { icon: '❄️', name: 'Frozen', skip: true, bad: true },
  stun: { icon: '💫', name: 'Stunned', skip: true, bad: true },
  poison: { icon: '☠️', name: 'Poisoned', dot: 3, bad: true },
  bleed: { icon: '🩸', name: 'Bleeding', dot: 3, bad: true },
  melt: { icon: '🧪', name: 'Acid', dot: 5, bad: true },
  root: { icon: '🌱', name: 'Rooted (no walking)', bad: true },
  slow: { icon: '🐌', name: 'Slowed (half walk)', bad: true },
  blur: { icon: '🌫️', name: 'Blurred (miss more)', bad: true },
  inspired: { icon: '🎵', name: 'Inspired (+3 hit/dmg)' },
  rage: { icon: '😡', name: 'Rage (+4 dmg)' },
  hexed: { icon: '🔮', name: 'Hexed (+1d6 dmg taken)', bad: true },
  camo: { icon: '👻', name: 'Hidden (50% dodge)' },
  haste: { icon: '💨', name: 'Speedy (+3 walk, +15% dodge)' },
  mighty: { icon: '💪', name: 'Strong (+5 damage)' },
  tough: { icon: '🪨', name: 'Tough (take 4 less damage)' },
};

// Dragon tribes. a1 = 3d6+2 (5-20), a2 = 2d6-2 (0-10) + status for 2-5 turns
const TRIBES = {
  sky:   { name: 'SkyWing', el: 'Fire', body: '#c9341c', belly: '#f2a33a', wing: '#ff6b2d', fx: 'fire', style: 'hover', move: 4, ac: 12, fly: true,
           a1: { name: 'Talon Swipe', range: 1 }, a2: { name: 'Fire Breath', range: 3, status: 'burn' },
           desc: 'Aggressive flyer. Swoops in fast and burns you. In the desert it hides fire traps (burn 5-10 rounds)!' },
  ice:   { name: 'IceWing', el: 'Ice', body: '#bfe6ff', belly: '#ffffff', wing: '#8fd3ff', fx: 'ice', style: 'shimmer', move: 3, ac: 13,
           a1: { name: 'Serrated Claws', range: 1 }, a2: { name: 'Frost Breath', range: 3, status: 'freeze' },
           desc: 'Cold & patient. Frost breath FREEZES you (lose 2-5 turns).' },
  sea:   { name: 'SeaWing', el: 'Water', body: '#1f6fb2', belly: '#35d0c0', wing: '#2a9df4', fx: 'water', style: 'sway', move: 3, ac: 12,
           a1: { name: 'Tail Slam', range: 1 }, a2: { name: 'Tidal Surge', range: 3, status: 'slow', aoe: 1 },
           desc: 'Ocean fighter. Tidal Surge hits everyone near the target and slows them.' },
  sand:  { name: 'SandWing', el: 'Venom', body: '#e5c07b', belly: '#fff1c1', wing: '#d4a24c', fx: 'venom', style: 'tail', move: 3, ac: 12,
           a1: { name: 'Bite', range: 1 }, a2: { name: 'Venom Barb', range: 2, status: 'poison' },
           desc: 'Desert hunter with a poison tail barb.' },
  mud:   { name: 'MudWing', el: 'Earth', body: '#7a5230', belly: '#a77a4b', wing: '#5c3b20', fx: 'mud', style: 'wobble', move: 2, ac: 13,
           a1: { name: 'Mud Slam', range: 1, status: 'slow', chance: 0.5 }, a2: { name: 'Mud Spray', range: 3, status: 'blur' },
           desc: 'Tough & slow. Mud makes you SLOWER and BLURS your vision so you miss more. Heals in mud once.' },
  rain:  { name: 'RainWing', el: 'Acid', body: '#2ecc71', belly: '#f1c40f', wing: '#e84393', fx: 'acid', style: 'rainbow', move: 3, ac: 11,
           a1: { name: 'Prehensile Tail', range: 1 }, a2: { name: 'Venom Spit', range: 3, status: 'melt' },
           desc: 'Color-changer. Turns invisible (camouflage) and spits melting acid.' },
  night: { name: 'NightWing', el: 'Shadow', body: '#1b1b3a', belly: '#2d2d6b', wing: '#111133', fx: 'dark', style: 'fade', move: 3, ac: 13, fly: true,
           a1: { name: 'Shadow Bite', range: 1 }, a2: { name: 'Shadow Fire', range: 3, status: 'burn' },
           desc: 'Reads minds to dodge attacks and always hunts the weakest hero.' },
  silk:  { name: 'SilkWing', el: 'Silk', body: '#f8a5c2', belly: '#fde2ec', wing: '#a29bfe', fx: 'silk', style: 'flutter', move: 3, ac: 11,
           a1: { name: 'Wing Buffet', range: 1 }, a2: { name: 'Silk Web', range: 3, status: 'root' },
           desc: 'Four butterfly wings. Shoots silk webs that ROOT you in place.' },
  hive:  { name: 'HiveWing', el: 'Sting', body: '#f1c40f', belly: '#222222', wing: '#d35400', fx: 'sting', style: 'buzz', move: 3, ac: 12,
           a1: { name: 'Stinger Strike', range: 1 }, a2: { name: 'Paralyzing Venom', range: 2, status: 'stun' },
           desc: 'Buzzing and jittery. Paralyzing venom STUNS you.' },
  leaf:  { name: 'LeafWing', el: 'Plant', body: '#2d8f3c', belly: '#9be564', wing: '#3fae4a', fx: 'leaf', style: 'leafy', move: 3, ac: 12,
           a1: { name: 'Thorn Tail', range: 1, status: 'poison', chance: 0.4 }, a2: { name: 'Leafspeak Vines', range: 3, status: 'root' },
           desc: 'Commands plants: vines root you and thorns poison you.' },
  pearl: { name: 'Pearl', el: 'Pearl', body: '#f4eefa', belly: '#ffd6ea', wing: '#a8e4f0', fx: 'water', style: 'shimmer', move: 4, ac: 14, fly: true, special: true, blink: true,
           moves: ['m1', 'm2', 'm3', 'm4', 'm5'],
           m1: { name: 'Pearl Claws', range: 1, dice: [3, 10, 4] },
           m2: { name: 'Shimmer Beam', range: 4, dice: [2, 8, 2], status: 'blur', turns: [2, 3], aoe: 1 },
           m3: { name: 'Tidal Crush', range: 2, dice: [3, 8, 2], status: 'slow', turns: [2, 3], aoe: 1 },
           m4: { name: 'Pearl Prison', range: 4, dice: [2, 6, 2], status: 'root', turns: [2, 2] },
           m5: { name: 'Riptide Bite', range: 1, dice: [4, 8, 0], status: 'bleed', turns: [2, 3] },
           a1: { name: 'Pearl Claws', range: 1, dice: [3, 10, 4] }, a2: { name: 'Shimmer Beam', range: 4, status: 'blur', aoe: 1, dice: [2, 8, 2] },
           desc: 'The undefeated champion of the SkyWing Arena. Her shimmering beam blinds everyone near you.' },
  darkstalker: { name: 'Darkstalker', el: 'Animus', body: '#1c1530', belly: '#5a3a9a', wing: '#4b2a8a', fx: 'dark', style: 'hover', move: 4, ac: 15, fly: true, special: true, blink: true,
           moves: ['m1', 'm2', 'm3', 'm4', 'm5'],
           m1: { name: 'Shadow Claws', range: 1, dice: [3, 10, 5] },
           m2: { name: 'Animus Lightning', range: 5, dice: [3, 8, 2], status: 'stun', turns: [1, 1] },
           m3: { name: 'Mind Read', range: 4, dice: [2, 6, 2], status: 'blur', turns: [2, 3], aoe: 1 },
           m4: { name: 'Darkfire Breath', range: 3, dice: [3, 8, 3], status: 'burn', turns: [2, 3], aoe: 1 },
           m5: { name: 'Moonlight Curse', range: 4, dice: [2, 8, 2], status: 'hexed', turns: [2, 3] },
           a1: { name: 'Shadow Claws', range: 1, dice: [3, 10, 5] }, a2: { name: 'Darkfire Breath', range: 3, status: 'burn', aoe: 1, dice: [3, 8, 3] },
           desc: 'The most powerful NightWing ever. He reads minds, sees the future and does ANIMUS magic.' },
  snow:    { name: 'SnowWing', el: 'Snow', body: '#e8f4ff', belly: '#ffffff', wing: '#a8d8f0', fx: 'ice', style: 'shimmer', move: 3, ac: 13,
           a1: { name: 'Frost Bite', range: 1 }, a2: { name: 'Blizzard', range: 3, status: 'slow', aoe: 1 },
           desc: 'Lives in the Frozen North. Its Blizzard slows everyone near you.' },
  crystal: { name: 'CrystalWing', el: 'Crystal', body: '#b38cff', belly: '#e8d8ff', wing: '#7dd3ff', fx: 'ice', style: 'shimmer', move: 3, ac: 14,
           a1: { name: 'Crystal Claws', range: 1 }, a2: { name: 'Prism Beam', range: 4, status: 'blur' },
           desc: 'Hides in glowing caves. Its Prism Beam blinds you with rainbow light.' },
  frostfang: { name: 'FrostFang', el: 'Ice', body: '#d0e4f0', belly: '#ffffff', wing: '#7fb3d5', fx: 'ice', style: 'tail', move: 4, ac: 13,
           a1: { name: 'Icy Fangs', range: 1, status: 'bleed', chance: 0.4 }, a2: { name: 'Frost Pounce', range: 2, status: 'slow' },
           desc: 'A fast pack hunter of the snowfields. Its icy bite makes you bleed.' },
  aurora:  { name: 'AuroraWing', el: 'Light', body: '#5ad1ff', belly: '#c8ffe8', wing: '#b38cff', fx: 'ice', style: 'shimmer', move: 3, ac: 14, fly: true,
           a1: { name: 'Shimmer Claws', range: 1 }, a2: { name: 'Aurora Flash', range: 4, status: 'stun', chance: 0.35, aoe: 1 },
           desc: 'Glows like the northern lights. Its flash can stun everyone near you.' },
  // ---- 🐉👑 LEGENDARY ANCIENT DRAGONS: rare, huge, and they give amazing rewards ----
  ancientfire: { name: 'Inferno the Ancient', el: 'Fire', body: '#7a0f0f', belly: '#ffb347', wing: '#ff3b00', fx: 'fire', style: 'hover', move: 4, ac: 16, fly: true, special: true, legendDragon: true,
    moves: ['m1', 'm2', 'm3', 'm4'], m1: { name: 'Meteor Claws', range: 1, dice: [3, 10, 4] }, m2: { name: 'Inferno Breath', range: 4, dice: [3, 8, 2], status: 'burn', turns: [2, 3], aoe: 1 },
    m3: { name: 'Volcano Stomp', range: 2, dice: [2, 10, 2], status: 'stun', chance: 0.35, turns: [1, 1], aoe: 1 }, m4: { name: 'Ancient Roar', range: 4, dice: [2, 6, 2], status: 'blur', turns: [2, 2], aoe: 1 },
    a1: { name: 'Meteor Claws', range: 1, dice: [3, 10, 4] }, a2: { name: 'Inferno Breath', range: 4, status: 'burn', aoe: 1, dice: [3, 8, 2] }, desc: 'A LEGENDARY dragon older than the queens. Its fire melts mountains.' },
  ancientice: { name: 'Glacius the Eternal', el: 'Ice', body: '#9fd4f0', belly: '#ffffff', wing: '#5ad1ff', fx: 'ice', style: 'shimmer', move: 4, ac: 17, fly: true, special: true, legendDragon: true,
    moves: ['m1', 'm2', 'm3', 'm4'], m1: { name: 'Glacier Fangs', range: 1, dice: [3, 10, 4], status: 'bleed', chance: 0.5, turns: [2, 2] }, m2: { name: 'Absolute Zero', range: 4, dice: [3, 8, 2], status: 'freeze', chance: 0.35, turns: [1, 1], aoe: 1 },
    m3: { name: 'Ice Prison', range: 3, dice: [2, 8, 2], status: 'root', turns: [2, 2] }, m4: { name: 'Blizzard Wings', range: 4, dice: [2, 8, 2], status: 'slow', turns: [2, 3], aoe: 1 },
    a1: { name: 'Glacier Fangs', range: 1, dice: [3, 10, 4] }, a2: { name: 'Absolute Zero', range: 4, status: 'freeze', aoe: 1, dice: [3, 8, 2] }, desc: 'A LEGENDARY ice dragon. Everything it touches turns to ice.' },
  ancientsea: { name: 'Tempest the Deep', el: 'Storm', body: '#0e3b6a', belly: '#5ff2d0', wing: '#2a9df4', fx: 'water', style: 'sway', move: 4, ac: 16, fly: true, special: true, legendDragon: true,
    moves: ['m1', 'm2', 'm3', 'm4'], m1: { name: 'Riptide Bite', range: 1, dice: [3, 10, 4] }, m2: { name: 'Tsunami', range: 4, dice: [3, 8, 2], status: 'slow', turns: [2, 3], aoe: 1 },
    m3: { name: 'Thunder Storm', range: 5, dice: [3, 8, 2], status: 'stun', chance: 0.35, turns: [1, 1] }, m4: { name: 'Whirlpool', range: 3, dice: [2, 8, 2], status: 'root', turns: [1, 2], aoe: 1 },
    a1: { name: 'Riptide Bite', range: 1, dice: [3, 10, 4] }, a2: { name: 'Tsunami', range: 4, status: 'slow', aoe: 1, dice: [3, 8, 2] }, desc: 'A LEGENDARY sea dragon that controls storms and giant waves.' },
  ancientnight: { name: 'Umbra the Void', el: 'Void', body: '#120a24', belly: '#7d3cff', wing: '#3a1a6a', fx: 'dark', style: 'hover', move: 4, ac: 17, fly: true, special: true, legendDragon: true, blink: true,
    moves: ['m1', 'm2', 'm3', 'm4'], m1: { name: 'Void Claws', range: 1, dice: [3, 10, 4] }, m2: { name: 'Black Hole', range: 4, dice: [3, 8, 2], status: 'hexed', turns: [2, 3], aoe: 1 },
    m3: { name: 'Nightmare Gaze', range: 5, dice: [2, 8, 2], status: 'blur', turns: [2, 3] }, m4: { name: 'Shadow Eclipse', range: 4, dice: [2, 10, 2], status: 'stun', chance: 0.3, turns: [1, 1], aoe: 1 },
    a1: { name: 'Void Claws', range: 1, dice: [3, 10, 4] }, a2: { name: 'Black Hole', range: 4, status: 'hexed', aoe: 1, dice: [3, 8, 2] }, desc: 'A LEGENDARY dragon made of the night sky. It teleports through shadows.' },
  ancientearth: { name: 'Gaia the Mountain', el: 'Earth', body: '#4a6a2a', belly: '#c8a46a', wing: '#2f6b2a', fx: 'leaf', style: 'tail', move: 3, ac: 18, special: true, legendDragon: true,
    moves: ['m1', 'm2', 'm3', 'm4'], m1: { name: 'Boulder Tail', range: 1, dice: [4, 10, 4], status: 'stun', chance: 0.3, turns: [1, 1] }, m2: { name: 'Earthquake', range: 3, dice: [3, 8, 2], aoe: 1 },
    m3: { name: 'Thorn Forest', range: 4, dice: [2, 8, 2], status: 'root', turns: [2, 2], aoe: 1 }, m4: { name: 'Poison Spores', range: 4, dice: [2, 8, 2], status: 'poison', turns: [2, 3], aoe: 1 },
    a1: { name: 'Boulder Tail', range: 1, dice: [4, 10, 4] }, a2: { name: 'Earthquake', range: 3, aoe: 1, dice: [3, 8, 2] }, desc: 'A LEGENDARY dragon as big as a mountain. Trees grow on its back.' },
  // ---- ☀️ ORIGIN, the First Dragon: the hardest boss in the game ----
  origin: { name: 'Origin', el: 'Everything', body: '#e8a317', belly: '#fff3c4', wing: '#ff7a1a', fx: 'fire', style: 'hover', move: 4, ac: 18, fly: true, special: true, blink: true,
    moves: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'], m1: { name: 'Creation Claws', range: 1, dice: [4, 10, 5] }, m2: { name: 'Sunfire Breath', range: 4, dice: [3, 10, 3], status: 'burn', turns: [2, 3], aoe: 1 },
    m3: { name: 'Moonfrost Breath', range: 4, dice: [3, 10, 3], status: 'freeze', chance: 0.3, turns: [1, 1], aoe: 1 }, m4: { name: 'Star Storm', range: 6, dice: [3, 8, 3], aoe: 1 },
    m5: { name: 'Judgment', range: 5, dice: [3, 8, 2], status: 'hexed', turns: [3, 3] }, m6: { name: 'Time Stop', range: 4, dice: [2, 8, 2], status: 'stun', chance: 0.4, turns: [1, 1] },
    a1: { name: 'Creation Claws', range: 1, dice: [4, 10, 5] }, a2: { name: 'Sunfire Breath', range: 4, status: 'burn', aoe: 1, dice: [3, 10, 3] },
    desc: 'The FIRST dragon, who made all the others. The gods\' final test. The hardest fight in the whole game.' },
  magmaw: { name: 'Warden Magmaw', el: 'Lava', body: '#3a1a10', belly: '#ff7b00', wing: '#c0392b', fx: 'fire', style: 'tail', move: 3, ac: 15, special: true,
           moves: ['m1', 'm2', 'm3', 'm4', 'm5'],
           m1: { name: 'Magma Claws', range: 1, dice: [3, 10, 4], status: 'burn', turns: [2, 2], chance: 0.5 },
           m2: { name: 'Lava Spit', range: 4, dice: [2, 8, 3], status: 'burn', turns: [2, 3] },
           m3: { name: 'Eruption', range: 3, dice: [3, 8, 2], aoe: 1 },
           m4: { name: 'Prison Chains', range: 3, dice: [2, 6, 2], status: 'root', turns: [2, 2] },
           m5: { name: 'Obsidian Tail', range: 1, dice: [4, 8, 2], status: 'stun', turns: [1, 1], chance: 0.4 },
           a1: { name: 'Magma Claws', range: 1, dice: [3, 10, 4] }, a2: { name: 'Lava Spit', range: 4, status: 'burn', dice: [2, 8, 3] },
           desc: 'The warden of the Volcano Prison. Made of living lava. When he gets angry, the volcano ERUPTS.' },
  leviathan: { name: 'The Leviathan', el: 'Deep Sea', body: '#0e3b4a', belly: '#5ff2d0', wing: '#1a7a8a', fx: 'water', style: 'sway', move: 4, ac: 15, special: true, blink: true,
           moves: ['m1', 'm2', 'm3', 'm4', 'm5'],
           m1: { name: 'Crushing Coils', range: 1, dice: [3, 10, 4], status: 'root', turns: [1, 2] },
           m2: { name: 'Whirlpool', range: 4, dice: [2, 8, 2], status: 'slow', turns: [2, 3], aoe: 1 },
           m3: { name: 'Electric Shock', range: 3, dice: [3, 8, 2], status: 'stun', turns: [1, 1], chance: 0.5 },
           m4: { name: 'Ink Cloud', range: 4, dice: [2, 6, 2], status: 'blur', turns: [2, 3], aoe: 1 },
           m5: { name: 'Abyss Bite', range: 1, dice: [4, 8, 2], status: 'bleed', turns: [2, 3] },
           a1: { name: 'Crushing Coils', range: 1, dice: [3, 10, 4] }, a2: { name: 'Whirlpool', range: 4, status: 'slow', aoe: 1, dice: [2, 8, 2] },
           desc: 'A giant electric sea serpent from the deepest trench. It captured the SeaWing prince!' },
};
// dragons you can pick in the Dragon Arena (special bosses are left out)
const ARENA_TRIBES = Object.keys(TRIBES).filter(k => !TRIBES[k].special);

// ================= WORLD =================
// Each dragon map has ONE home tribe: dragons only appear where they come from.
// start = enemies at the start, kills = defeats needed before the exit opens,
// every = a new enemy appears every N rounds (anywhere), exit = tile you must walk to.
// ================= 💎 STORY 2: THE SHATTERED CRYSTAL — 30 worlds, 30 shards =================
// look = how the world is drawn · sky = background colors · floor = 2 floor colors · deco = things standing in the world
const CRYSTAL_WORLDS = [
  { key: 'heaven', name: 'Heaven', icon: '😇', look: 'heaven', sky: ['#bfe6ff', '#fff4d6'], floor: ['#fffdf2', '#f4ecd0'], line: '#e8c55a', talkBg: 'sunset', area: 'The Golden Gates', shard: 'Shard of Light',
    tribe: { name: 'AngelWing', el: 'Holy', body: '#fff6d6', belly: '#ffe39a', wing: '#ffffff', fx: 'ice', style: 'hover', a1: 'Halo Slash', a2: ['Holy Beam', 'blur'], desc: 'Shining white dragons with golden halos.' },
    guard: { name: 'Seraphina, Angel of the Gates', body: '#ffffff', wing: '#ffd700', moves: ['Wing of Light', 'Heaven\'s Fire', 'Blinding Halo', 'Choir of Thunder'], st: ['burn', 'blur'] },
    deco: ['☁️', '🏛️', '🕊️', '⛲'], music: { bpm: 84, root: 64, scale: 'lydian', lead: 'bell', pad: 'choir', groove: 'soft', name: 'Halls of Heaven' },
    talk: [['narrator', 'happy', 'Soft clouds, golden gates and singing light… you are in HEAVEN!'], ['ember', 'scared', 'The first shard fell here. Its wild power made the angel dragons forget who their friends are!'], ['hero', 'normal', 'Then let\'s get it back and calm them down.']] },
  { key: 'candy', name: 'The Candy Kingdom', icon: '🍭', look: 'candy', sky: ['#ffd1ec', '#c9f1ff'], floor: ['#ffe3f1', '#fff7fb'], line: '#ff7eb9', talkBg: 'village', area: 'Lollipop Lane', shard: 'Sugar Shard',
    tribe: { name: 'SugarWing', el: 'Sugar', body: '#ff7eb9', belly: '#fff0f6', wing: '#7de2ff', fx: 'water', style: 'wobble', a1: 'Gumdrop Bite', a2: ['Sticky Syrup', 'slow'], desc: 'Candy dragons. Sweet… but sticky!' },
    guard: { name: 'King Gobstopper', body: '#e84393', wing: '#fdcb6e', moves: ['Jawbreaker Chomp', 'Syrup Flood', 'Rock Candy Rain', 'Sugar Crash'], st: ['slow', 'stun'] },
    deco: ['🍭', '🧁', '🍬', '🍩'], music: { bpm: 128, root: 67, scale: 'major', lead: 'bell', pad: 'triangle', groove: 'pop', name: 'Sugar Rush', arp: true },
    talk: [['narrator', 'happy', 'Gumdrop hills and a river of chocolate milk. It smells AMAZING here.'], ['ember', 'angry', 'Don\'t eat the floor! The shard made King Gobstopper greedy — he wants ALL the sugar!']] },
  { key: 'mushroom', name: 'The Glowing Mushroom Forest', icon: '🍄', look: 'mush', sky: ['#1b0f33', '#3d1f5c'], floor: ['#3b2d55', '#33274b'], line: '#9bffb0', talkBg: 'forest', area: 'Spore Hollow', shard: 'Spore Shard',
    tribe: { name: 'SporeWing', el: 'Spore', body: '#7b4bb5', belly: '#c9f7a5', wing: '#ff6fae', fx: 'leaf', style: 'sway', a1: 'Cap Smash', a2: ['Sleepy Spores', 'poison'], desc: 'Glowing mushroom dragons that puff poison spores.' },
    guard: { name: 'Old Mother Morel', body: '#5e2a8a', wing: '#7dff9a', moves: ['Root Grab', 'Spore Cloud', 'Glow Blast', 'Fungus Quake'], st: ['root', 'poison'] },
    deco: ['🍄', '🌿', '🪵', '✨'], music: { bpm: 88, root: 62, scale: 'dorian', lead: 'sine', pad: 'choir', groove: 'soft', name: 'Glowing Spores', wobble: true },
    talk: [['narrator', 'scared', 'Giant mushrooms glow blue and pink in the dark. Tiny lights float everywhere.'], ['ember', 'normal', 'Hold your breath near the spores! The third shard is deep inside Spore Hollow.']] },
  { key: 'dino', name: 'Dino Jungle', icon: '🦖', look: 'dino', sky: ['#7fd36b', '#2f6b2a'], floor: ['#5d9b3a', '#558f35'], line: '#2f5a1e', talkBg: 'forest', area: 'The Fern Swamp', shard: 'Fossil Shard',
    tribe: { name: 'RaptorWing', el: 'Wild', body: '#5c8a2e', belly: '#d9c27a', wing: '#b5502b', fx: 'leaf', style: 'tail', a1: 'Raptor Claws', a2: ['Tail Whip', 'bleed'], desc: 'Dragons that are half dinosaur. FAST.' },
    guard: { name: 'Rexadon the Thunder Lizard', body: '#3d6b1f', wing: '#c0392b', moves: ['T-Rex Chomp', 'Earth Stomp', 'Roar of Ages', 'Tail Hammer'], st: ['stun', 'bleed'] },
    deco: ['🌴', '🥚', '🌋', '🦴'], music: { bpm: 112, root: 57, scale: 'mixo', lead: 'brass', pad: 'sawtooth', groove: 'tribal', name: 'Stomp of the Giants', toms: 'x..x..x...x..x..' },
    talk: [['narrator', 'scared', 'STOMP. STOMP. The ground shakes. Something HUGE is walking nearby…'], ['ember', 'happy', 'Dinosaurs AND dragons?! This world is so cool! …and so dangerous.']] },
  { key: 'blocky', name: 'Blockworld', icon: '🧱', look: 'block', sky: ['#8ec5ff', '#cfe8ff'], floor: ['#6fbf3f', '#65b33a'], line: '#7a5230', talkBg: 'village', area: 'The Square Hills', shard: 'Cube Shard',
    tribe: { name: 'BlockWing', el: 'Pixel', body: '#5fae3c', belly: '#8b5a2b', wing: '#8a8a8a', fx: 'mud', style: 'tail', a1: 'Block Bash', a2: ['Pixel Blast', 'stun'], desc: 'Square dragons made of little blocks.' },
    guard: { name: 'The Cube King', body: '#3b7dd8', wing: '#f1c40f', moves: ['Big Block Slam', 'TNT Toss', 'Pixel Storm', 'Build a Wall'], st: ['stun', 'burn'] },
    deco: ['🧱', '🌳', '📦', '⛏️'], music: { bpm: 130, root: 60, scale: 'major', lead: 'square', pad: 'square', groove: 'pop', name: '8-Bit Adventure', arp: true },
    talk: [['narrator', 'normal', 'Everything here is made of SQUARES. Square trees, square clouds… even a square sun!'], ['hero', 'happy', 'Even MY hands look kind of square right now.'], ['ember', 'happy', 'The Cube Shard is at the top of the Square Hills. Let\'s build our way there!']] },
  { key: 'mirror', name: 'The Mirror World', icon: '🪞', look: 'mirror', sky: ['#cfd6ff', '#f4f0ff'], floor: ['#dfe6f2', '#cfd8e8'], line: '#9fb4ff', talkBg: 'tower', area: 'The Hall of Reflections', shard: 'Mirror Shard',
    tribe: { name: 'MirrorWing', el: 'Mirror', body: '#c9d6e8', belly: '#ffffff', wing: '#9fb4ff', fx: 'ice', style: 'shimmer', a1: 'Glass Claws', a2: ['Reflection Ray', 'blur'], desc: 'Dragons made of mirrors. They copy your moves!' },
    guard: { name: 'The Looking-Glass Queen', body: '#a29bfe', wing: '#ffffff', moves: ['Shatter Claw', 'Mirror Beam', 'Copy Cat', 'Glass Storm'], st: ['blur', 'bleed'] },
    deco: ['🪞', '💠', '🔮', '🕯️'], music: { bpm: 96, root: 59, scale: 'harm', lead: 'bell', pad: 'choir', groove: 'soft', name: 'Through the Looking Glass' },
    talk: [['narrator', 'scared', 'You see a thousand copies of yourself in the mirrors… and one of them WINKS at you.'], ['ember', 'scared', 'In this world, everything is backwards. Trust your heart, not your eyes!']] },
  { key: 'robot', name: 'Robot City', icon: '🤖', look: 'robot', sky: ['#0a0f24', '#1b2a4a'], floor: ['#252b3a', '#1f2533'], line: '#00e5ff', talkBg: 'lab', area: 'Neon Street', shard: 'Circuit Shard',
    tribe: { name: 'MechWing', el: 'Metal', body: '#7f8c8d', belly: '#f1c40f', wing: '#34495e', fx: 'fire', style: 'hover', a1: 'Laser Claws', a2: ['Shock Cannon', 'stun'], desc: 'Robot dragons with laser eyes.' },
    guard: { name: 'OMEGA-9, the Steel Dragon', body: '#5d6d7e', wing: '#e74c3c', moves: ['Drill Claw', 'Mega Laser', 'Rocket Barrage', 'System Overload'], st: ['stun', 'burn'] },
    deco: ['🤖', '📡', '🛰️', '⚙️'], music: { bpm: 140, root: 50, scale: 'minor', lead: 'square', pad: 'sawtooth', groove: 'rock', name: 'Circuit Breaker' },
    talk: [['narrator', 'normal', 'Neon signs buzz. Flying cars zoom past. Every dragon here is made of METAL.'], ['ember', 'angry', 'The Circuit Shard is powering OMEGA-9, the biggest robot ever built. We have to unplug it!']] },
  { key: 'ghost', name: 'Ghost Town', icon: '👻', look: 'ghost', sky: ['#2a2d3a', '#4a4f63'], floor: ['#5a5e6b', '#535764'], line: '#9fb0d0', talkBg: 'night', area: 'The Foggy Graveyard', shard: 'Spirit Shard',
    tribe: { name: 'PhantomWing', el: 'Spirit', body: '#b9c3d6', belly: '#eef3ff', wing: '#7a86a8', fx: 'dark', style: 'fade', a1: 'Ghost Grab', a2: ['Spooky Wail', 'hexed'], desc: 'See-through ghost dragons. BOO!' },
    guard: { name: 'Lady Wisp, the Ghost Queen', body: '#dfe6ff', wing: '#6c5ce7', moves: ['Chilling Touch', 'Haunted Howl', 'Vanish', 'Soul Storm'], st: ['freeze', 'hexed'] },
    deco: ['🪦', '🕸️', '🎃', '🏚️'], music: { bpm: 92, root: 55, scale: 'harm', lead: 'triangle', pad: 'choir', groove: 'swamp', name: 'Ghost Town Waltz' },
    talk: [['narrator', 'scared', 'Fog. Creaky doors. A bell rings… but nobody is there.'], ['hero', 'scared', 'I am NOT scared. Nope. Not at all.'], ['ember', 'happy', 'Hehe. Stay close to me — my fire keeps the ghosts away!']] },
  { key: 'storm', name: 'The Storm Realm', icon: '⚡', look: 'storm', sky: ['#141b3a', '#2c3e70'], floor: ['#4b5a7a', '#435170'], line: '#ffe066', talkBg: 'storm', area: 'Thunder Peak', shard: 'Thunder Shard',
    tribe: { name: 'ThunderWing', el: 'Lightning', body: '#2c3e70', belly: '#ffe066', wing: '#6c8cff', fx: 'water', style: 'flutter', a1: 'Spark Bite', a2: ['Lightning Bolt', 'stun'], desc: 'Dragons that ride the storm clouds.' },
    guard: { name: 'Tempestra the Thunder Queen', body: '#1e2a5a', wing: '#ffd32a', moves: ['Thunder Claw', 'Chain Lightning', 'Hurricane', 'Sky Crash'], st: ['stun', 'slow'] },
    deco: ['🌩️', '🌪️', '🪨', '⚡'], music: { bpm: 138, root: 50, scale: 'minor', lead: 'brass', pad: 'sawtooth', groove: 'epic', name: 'Eye of the Storm', fire: true },
    talk: [['narrator', 'scared', 'CRACK! Lightning hits the ground right next to you. The wind is screaming.'], ['ember', 'angry', 'Tempestra has the Thunder Shard. She is making the biggest storm in history!']] },
  { key: 'gemcave', name: 'The Crystal Caves', icon: '💎', look: 'caves', sky: ['#081628', '#12304a'], floor: ['#1d3a52', '#19334a'], line: '#7df9ff', talkBg: 'cave', area: 'The Singing Tunnels', shard: 'Gem Shard',
    tribe: { name: 'GemWing', el: 'Gem', body: '#3fd0c9', belly: '#e0fffd', wing: '#b06bff', fx: 'ice', style: 'shimmer', a1: 'Diamond Bite', a2: ['Gem Spray', 'bleed'], desc: 'Dragons with gem scales that sparkle.' },
    guard: { name: 'Prismatica', body: '#00cec9', wing: '#fd79a8', moves: ['Prism Claw', 'Rainbow Laser', 'Crystal Prison', 'Gem Avalanche'], st: ['freeze', 'blur'] },
    deco: ['💎', '🔷', '🪨', '✨'], music: { bpm: 100, root: 64, scale: 'lydian', lead: 'bell', pad: 'choir', groove: 'soft', name: 'Echoing Gems', arp: true },
    talk: [['narrator', 'happy', 'The walls are covered in glowing gems. When you walk, the crystals SING.'], ['ember', 'normal', 'The Gem Shard is hiding with all the other crystals. Prismatica guards it.']] },
  { key: 'clock', name: 'The Clockwork World', icon: '⏰', look: 'clock', sky: ['#3a2a14', '#6b4a22'], floor: ['#a8823e', '#9c7838'], line: '#ffd27a', talkBg: 'desert', area: 'The Gear Bridge', shard: 'Time Shard',
    tribe: { name: 'GearWing', el: 'Time', body: '#b8860b', belly: '#f5deb3', wing: '#8b5a2b', fx: 'fire', style: 'tail', a1: 'Cog Claws', a2: ['Time Slow', 'slow'], desc: 'Clockwork dragons that tick when they breathe.' },
    guard: { name: 'Tick-Tock the Clockmaster', body: '#8e6b1f', wing: '#d4ac0d', moves: ['Gear Grind', 'Rewind', 'Pendulum Swing', 'Time Freeze'], st: ['slow', 'stun'] },
    deco: ['⚙️', '⏳', '🕰️', '🔩'], music: { bpm: 116, root: 57, scale: 'mixo', lead: 'brass', pad: 'triangle', groove: 'march', name: 'Gears of Time', toms: 'x...x...x...x.x.' },
    talk: [['narrator', 'normal', 'TICK. TOCK. Giant gears turn in the sky. The whole world is a huge clock.'], ['ember', 'scared', 'The Time Shard is making time go weird! If we wait too long… we might get OLD!']] },
  { key: 'dream', name: 'The Dream World', icon: '🌈', look: 'dream', sky: ['#ffc8f0', '#c8d8ff'], floor: ['#f4e1ff', '#e9d6ff'], line: '#ff9ff3', talkBg: 'sunset', area: 'The Floating Pillows', shard: 'Dream Shard',
    tribe: { name: 'DreamWing', el: 'Dream', body: '#c49bff', belly: '#fff', wing: '#ff9ff3', fx: 'water', style: 'rainbow', a1: 'Pillow Smack', a2: ['Lullaby', 'stun'], desc: 'Rainbow dragons from your dreams.' },
    guard: { name: 'The Nightmare King', body: '#2d1b4e', wing: '#e84393', moves: ['Bad Dream', 'Shadow Pounce', 'Never-Wake', 'Fear Storm'], st: ['hexed', 'stun'] },
    deco: ['🌈', '⭐', '🧸', '🎈'], music: { bpm: 72, root: 65, scale: 'lydian', lead: 'sine', pad: 'choir', groove: 'soft', name: 'Sweet Dreams', wobble: true, arp: true },
    talk: [['narrator', 'happy', 'Pillows float in a pink sky. Teddy bears wave at you. Is this… a dream?'], ['ember', 'scared', 'It IS a dream — but the Nightmare King stole the Dream Shard and is turning every dream into a nightmare!']] },
  { key: 'moon', name: 'The Moon', icon: '🌙', look: 'moon', sky: ['#05060f', '#151a30'], floor: ['#b9b9c4', '#adadb9'], line: '#7f8fb8', talkBg: 'night', area: 'The Crater Fields', shard: 'Moon Shard',
    tribe: { name: 'MoonWing', el: 'Moon', body: '#d6d6e0', belly: '#fffbe6', wing: '#8aa0c8', fx: 'ice', style: 'hover', a1: 'Crater Claw', a2: ['Moonbeam', 'freeze'], desc: 'Silver dragons that float in low gravity.' },
    guard: { name: 'Luna Prime, the Moon Dragon', body: '#f5f6fa', wing: '#74b9ff', moves: ['Lunar Slash', 'Full Moon Blast', 'Gravity Crush', 'Star Fall'], st: ['freeze', 'slow'] },
    deco: ['🪐', '🌑', '🛸', '⭐'], music: { bpm: 90, root: 60, scale: 'minor', lead: 'bell', pad: 'choir', groove: 'soft', name: 'Moonwalk' },
    talk: [['narrator', 'happy', 'You jump… and float SO high! You are on the MOON. Earth is a tiny blue ball in the sky.'], ['ember', 'normal', 'Only two more shards after this one. Luna Prime is waiting in the Crater Fields.']] },
  { key: 'underworld', name: 'Hell, the Fiery Underworld', icon: '😈', look: 'hell', sky: ['#1a0303', '#4a0b05'], floor: ['#4a1a12', '#42160f'], line: '#ff5a1f', talkBg: 'volcano', area: 'The Burning River', shard: 'Inferno Shard',
    tribe: { name: 'DemonWing', el: 'Hellfire', body: '#5a0f0f', belly: '#ff5a1f', wing: '#1a0505', fx: 'fire', style: 'tail', a1: 'Horn Ram', a2: ['Hellfire', 'burn'], desc: 'Horned dragons from the fiery underworld.' },
    guard: { name: 'Infernus, Lord of the Underworld', body: '#2b0000', wing: '#ff3b00', moves: ['Demon Claws', 'River of Fire', 'Chains of Doom', 'Meteor Rain'], st: ['burn', 'root'] },
    deco: ['🔥', '💀', '⛓️', '🌋'], music: { bpm: 146, root: 45, scale: 'phrygdom', lead: 'brass', pad: 'sawtooth', groove: 'rock', name: 'Flames Below', fire: true, toms: 'x.x..x..x.x..x..' },
    talk: [['narrator', 'scared', 'Rivers of fire. Black rocks. Chains hanging from the ceiling. This is HELL — the fiery underworld.'], ['ember', 'angry', 'Infernus wants to keep the Inferno Shard forever. Watch out for the lava — it burns!']] },
  { key: 'theend', name: 'The End', icon: '🌌', look: 'end', sky: ['#05000d', '#1b0a33'], floor: ['#3d3556', '#372f4f'], line: '#b388ff', talkBg: 'night', area: 'The Floating Islands', shard: 'Last Shard',
    tribe: { name: 'VoidWing', el: 'Void', body: '#1b0f2e', belly: '#b388ff', wing: '#000000', fx: 'dark', style: 'fade', a1: 'Void Bite', a2: ['Void Rift', 'hexed'], desc: 'Dark dragons from the edge of everything.' },
    guard: { name: 'Nullus, Dragon at the End of Everything', body: '#120024', wing: '#a55eea', moves: ['Null Claw', 'Black Hole', 'Erase', 'End of Days'], st: ['hexed', 'stun'] },
    deco: ['🌌', '🗿', '🌑', '💜'], music: { bpm: 108, root: 47, scale: 'harm', lead: 'brass', pad: 'choir', groove: 'epic', name: 'The Edge of Everything', harmony: true },
    talk: [['narrator', 'scared', 'Small islands float in a dark purple nothing. One wrong step and you fall into the VOID.'], ['ember', 'scared', 'This is The End — the very edge of all worlds. The last shard is here… and so is Nullus.']] },
];
// 🌍 v4.1: 5 more unique worlds, slotted into the journey (now 20 worlds, 20 shards)
[
  ['mushroom', { key: 'tiny', name: "The Giant's Garden", icon: '🐞', look: 'tiny', sky: ['#9be7ff', '#e6fff0'], floor: ['#7cc04f', '#74b648'], line: '#3f7a24', talkBg: 'forest', area: 'The Strawberry Patch', shard: 'Garden Shard',
    tribe: { name: 'BeetleWing', el: 'Bug', body: '#2e8b57', belly: '#ffd166', wing: '#9be564', fx: 'sting', style: 'buzz', a1: 'Pincer Pinch', a2: ['Stinger Dart', 'poison'], desc: 'Bug dragons — tiny to a giant, HUGE to you!' },
    guard: { name: 'Queen Buzzworth, the Giant Wasp', body: '#f1c40f', wing: '#2d3436', moves: ['Giant Sting', 'Pollen Storm', 'Wing Gust', 'Swarm Call'], st: ['poison', 'slow'] },
    deco: ['🌻', '🌷', '🍓', '🐛'], music: { bpm: 120, root: 69, scale: 'mixo', lead: 'bell', pad: 'triangle', groove: 'skip', name: "Bug's-Eye View", arp: true },
    talk: [['narrator', 'scared', 'POOF! You shrank to the size of an ANT! A strawberry here is as big as a house.'], ['hero', 'scared', 'Is that a ladybug? It is as big as a CAR!'], ['ember', 'happy', 'Everything is giant here — even the bugs. The Garden Shard is stuck inside a sunflower!']] }],
  ['blocky', { key: 'paint', name: 'The Paint World', icon: '🎨', look: 'paint', sky: ['#fff6e0', '#ffe0f0'], floor: ['#fffaf0', '#fbf3e4'], line: '#333333', talkBg: 'village', area: 'Crayon Hills', shard: 'Paint Shard',
    tribe: { name: 'InkWing', el: 'Paint', body: '#3742fa', belly: '#ffd32a', wing: '#ff4757', fx: 'water', style: 'wobble', a1: 'Brush Swipe', a2: ['Paint Splash', 'blur'], desc: 'Dragons drawn in crayon. They splash paint in your eyes!' },
    guard: { name: 'Scribblor the Doodle Dragon', body: '#ff6b81', wing: '#1e90ff', moves: ['Crayon Slash', 'Rainbow Spill', 'Eraser Wipe', 'Ink Flood'], st: ['blur', 'slow'] },
    deco: ['🖍️', '🎨', '🖌️', '✏️'], music: { bpm: 104, root: 62, scale: 'major', lead: 'triangle', pad: 'triangle', groove: 'skip', name: 'Crayon Adventure', arp: true },
    talk: [['narrator', 'happy', 'Everything looks like a kid\'s drawing — wobbly trees, a smiley sun… and YOU are drawn in crayon!'], ['hero', 'scared', 'Hey! My arm is a scribble!'], ['ember', 'angry', 'Scribblor is using the Paint Shard to ERASE things. Don\'t let him erase us!']] }],
  ['robot', { key: 'circus', name: 'The Circus of Chaos', icon: '🎪', look: 'circus', sky: ['#2b0f3a', '#5a1f5c'], floor: ['#f5e6c8', '#efdcb8'], line: '#ffd32a', talkBg: 'arena', area: 'The Big Top', shard: 'Circus Shard',
    tribe: { name: 'JesterWing', el: 'Trick', body: '#e84393', belly: '#ffeaa7', wing: '#0984e3', fx: 'fire', style: 'flutter', a1: 'Juggle Bonk', a2: ['Confetti Cannon', 'stun'], desc: 'Clown dragons full of tricks and confetti.' },
    guard: { name: 'Ringmaster Rumble', body: '#c0392b', wing: '#f1c40f', moves: ['Whip Crack', 'Human Cannonball', 'Lion Roar', 'Grand Finale'], st: ['stun', 'hexed'] },
    deco: ['🎪', '🎈', '🤡', '🎠'], music: { bpm: 136, root: 58, scale: 'harm', lead: 'square', pad: 'triangle', groove: 'pop', name: 'Circus of Chaos', arp: true },
    talk: [['narrator', 'normal', 'Drums! Balloons! A giant tent full of flashing lights… and every dragon here is a CLOWN!'], ['ember', 'scared', 'I don\'t like clowns. The Ringmaster wants the Circus Shard for the craziest show ever!']] }],
  ['storm', { key: 'slime', name: 'The Slime World', icon: '🟢', look: 'slime', sky: ['#0f3d2e', '#1e7a55'], floor: ['#7bed9f', '#70e095'], line: '#2ed573', talkBg: 'swamp', area: 'The Goo Lagoon', shard: 'Slime Shard',
    tribe: { name: 'JellyWing', el: 'Slime', body: '#2ed573', belly: '#c8ffd4', wing: '#1e90ff', fx: 'acid', style: 'wobble', a1: 'Gloop Slap', a2: ['Slime Spit', 'slow'], desc: 'Wobbly jelly dragons. They are SO sticky.' },
    guard: { name: 'King Goo the Giant Blob', body: '#20bf6b', wing: '#a3cb38', moves: ['Belly Bounce', 'Acid Wave', 'Sticky Trap', 'Split Apart'], st: ['melt', 'root'] },
    deco: ['🟢', '💚', '🧪', '🍵'], music: { bpm: 98, root: 55, scale: 'dorian', lead: 'sine', pad: 'triangle', groove: 'swamp', name: 'Bouncy Goo', wobble: true },
    talk: [['narrator', 'happy', 'SPLOOSH! The ground is made of jelly. Every step goes BOING!'], ['ember', 'angry', 'Ew, my claws are sticky! King Goo SWALLOWED the Slime Shard. We have to make him spit it out!']] }],
  ['clock', { key: 'tomb', name: "The Pharaoh's Tomb", icon: '🏺', look: 'tomb', sky: ['#1a1208', '#3d2a12'], floor: ['#c9a46b', '#bf9a61'], line: '#6b4a22', talkBg: 'desert', area: 'The Hall of Traps', shard: 'Tomb Shard',
    tribe: { name: 'MummyWing', el: 'Curse', body: '#e3d5b8', belly: '#b8a57a', wing: '#6d5a3a', fx: 'dark', style: 'sway', a1: 'Bandage Lash', a2: ['Ancient Curse', 'hexed'], desc: 'Mummy dragons wrapped in old bandages.' },
    guard: { name: 'Pharaoh Ankhara, the Sun-King Dragon', body: '#d4ac0d', wing: '#0652dd', moves: ['Scarab Swarm', 'Sandstorm', 'Sun-Disk Beam', 'Tomb Trap'], st: ['poison', 'blur'] },
    deco: ['🏺', '⚱️', '🪲', '🕯️'], music: { bpm: 100, root: 62, scale: 'phrygdom', lead: 'brass', pad: 'choir', groove: 'tribal', name: 'Sands of the Pharaoh', toms: 'x..x..x...x..x..' },
    talk: [['narrator', 'scared', 'Torches flicker on walls covered in old pictures. Somewhere in the dark, something is moving…'], ['ember', 'normal', 'An ancient tomb! Pharaoh Ankhara hid the Tomb Shard in her golden coffin. Watch out for traps!']] }],
].forEach(([after, w]) => CRYSTAL_WORLDS.splice(CRYSTAL_WORLDS.findIndex(x => x.key === after) + 1, 0, w));
// 🌍 v4.3: 5 more unique worlds (now 25 worlds, 25 shards)
[
  ['candy', { key: 'toy', name: 'The Toy Box', icon: '🧸', look: 'toy', sky: ['#ffd6e7', '#d6f0ff'], floor: ['#f7f1e3', '#efe7d6'], line: '#e84118', talkBg: 'village', area: 'The Building-Block Floor', shard: 'Toy Shard',
    tribe: { name: 'WindUpWing', el: 'Toy', body: '#e84118', belly: '#fbc531', wing: '#0097e6', fx: 'fire', style: 'wobble', a1: 'Wind-Up Bite', a2: ['Bouncy Ball', 'stun'], desc: 'Wind-up toy dragons with keys on their backs. CLICK-CLICK-CLICK!' },
    guard: { name: 'General Teddy, the Giant Bear', body: '#a0522d', wing: '#deb887', moves: ['Stuffing Punch', 'Button Barrage', 'Big Bear Hug', 'Toy Soldier March'], st: ['stun', 'slow'] },
    deco: ['🧸', '🪀', '🧩', '🪁'], music: { bpm: 126, root: 67, scale: 'major', lead: 'bell', pad: 'triangle', groove: 'march', name: 'March of the Toys', arp: true },
    talk: [['narrator', 'happy', 'You are tiny again… inside a GIANT toy box! Building blocks as big as houses tower over you.'], ['hero', 'scared', 'That teddy bear just BLINKED at me!'], ['ember', 'angry', 'The Toy Shard brought all the toys to life. General Teddy wants to be king of the whole toy box!']] }],
  ['paint', { key: 'pirate', name: 'Pirate Island', icon: '🏴‍☠️', look: 'pirate', sky: ['#4fc3f7', '#fff3c4'], floor: ['#f1d18a', '#e8c67c'], line: '#8d6e63', talkBg: 'desert', area: 'Skull Rock Beach', shard: 'Treasure Shard',
    tribe: { name: 'BuccaneerWing', el: 'Pirate', body: '#2c3e50', belly: '#ecf0f1', wing: '#c0392b', fx: 'water', style: 'sway', a1: 'Cutlass Claw', a2: ['Cannon Shot', 'stun'], desc: 'Pirate dragons with eye patches and gold earrings. Arrr!' },
    guard: { name: 'Captain Blackscale', body: '#1e272e', wing: '#8e44ad', moves: ['Hook Slash', 'Broadside Blast', 'Walk the Plank', 'Kraken Call'], st: ['bleed', 'slow'] },
    deco: ['🏴‍☠️', '🦜', '💰', '🌴'], music: { bpm: 132, root: 57, scale: 'minor', lead: 'square', pad: 'sawtooth', groove: 'skip', name: 'Yo-Ho Dragons', arp: true },
    talk: [['narrator', 'normal', 'Palm trees, golden sand, and a pirate ship with a dragon skull on the front…'], ['ember', 'happy', 'Arrr! Captain Blackscale buried the Treasure Shard on this island. X marks the spot!'], ['hero', 'normal', 'Then let\'s go find that X.']] }],
  ['circus', { key: 'music', name: 'The Music World', icon: '🎸', look: 'music', sky: ['#1b1036', '#3d1e6d'], floor: ['#f5f5f5', '#ebebeb'], line: '#111111', talkBg: 'arena', area: 'The Piano Road', shard: 'Song Shard',
    tribe: { name: 'RockWing', el: 'Sound', body: '#6c5ce7', belly: '#fd79a8', wing: '#00cec9', fx: 'ice', style: 'rainbow', a1: 'Drum Smash', a2: ['Sound Blast', 'blur'], desc: 'Rock star dragons. Their roars are SO loud!' },
    guard: { name: 'DJ Thunderbeat', body: '#2d3436', wing: '#fdcb6e', moves: ['Bass Drop', 'Speaker Stack', 'Scratch Attack', 'Encore Explosion'], st: ['stun', 'blur'] },
    deco: ['🎸', '🥁', '🎹', '🎺'], music: { bpm: 140, root: 52, scale: 'dorian', lead: 'square', pad: 'sawtooth', groove: 'rock', name: 'Battle of the Bands' },
    talk: [['narrator', 'happy', 'Every step you take plays a note! The ground is one giant piano.'], ['hero', 'happy', 'Do-re-mi… this is AWESOME!'], ['ember', 'scared', 'DJ Thunderbeat turned the Song Shard up SO loud that it is cracking the sky! Turn him DOWN!']] }],
  ['ghost', { key: 'library', name: 'The Endless Library', icon: '📚', look: 'library', sky: ['#2b1a10', '#4a2f1c'], floor: ['#8b5a2b', '#80522a'], line: '#3e2512', talkBg: 'tower', area: 'The Maze of Shelves', shard: 'Story Shard',
    tribe: { name: 'PageWing', el: 'Paper', body: '#fdf6e3', belly: '#e6d8b8', wing: '#c0a878', fx: 'leaf', style: 'flutter', a1: 'Paper Cut', a2: ['Word Storm', 'hexed'], desc: 'Dragons made of folded book pages. They hiss in big words.' },
    guard: { name: 'The Bookworm King', body: '#556b2f', wing: '#8b0000', moves: ['Chomp Chapter', 'Ink Tide', 'Spell of Sleep', 'The Last Page'], st: ['hexed', 'slow'] },
    deco: ['📚', '📖', '🕯️', '📜'], music: { bpm: 88, root: 60, scale: 'harm', lead: 'triangle', pad: 'choir', groove: 'soft', name: 'Whispering Pages' },
    talk: [['narrator', 'normal', 'Shelves taller than mountains. Books float through the air, flapping like birds.'], ['ember', 'happy', 'Every story ever written is here! The Story Shard is hidden inside one of them.'], ['hero', 'scared', 'Uh… which one? There are a BILLION books!'], ['ember', 'angry', 'Ask the Bookworm King. He ate the index.']] }],
  ['moon', { key: 'alien', name: 'The Alien Planet', icon: '👽', look: 'alien', sky: ['#0b2b26', '#3a0f4a'], floor: ['#5f27cd', '#5722c0'], line: '#10ac84', talkBg: 'night', area: 'The Crater Fields', shard: 'Star Shard',
    tribe: { name: 'ZorgWing', el: 'Alien', body: '#10ac84', belly: '#c8f7c5', wing: '#ff9ff3', fx: 'acid', style: 'hover', a1: 'Tentacle Whip', a2: ['Ray Gun', 'blur'], desc: 'Three-eyed alien dragons from a faraway planet. Bleep bloop!' },
    guard: { name: 'Emperor Zorg the Mothership', body: '#576574', wing: '#00d2d3', moves: ['Tractor Beam', 'UFO Swarm', 'Probe Zap', 'Planet Cracker'], st: ['stun', 'hexed'] },
    deco: ['👽', '🛸', '🪐', '🌵'], music: { bpm: 112, root: 50, scale: 'lydian', lead: 'sine', pad: 'square', groove: 'epic', name: 'Signals from Zorg', wobble: true },
    talk: [['narrator', 'scared', 'Purple ground, green sky, and two suns. A flying saucer zooms over your head!'], ['hero', 'scared', 'Are those… ALIENS?!'], ['ember', 'normal', 'Alien DRAGONS. Emperor Zorg wants the Star Shard to power his giant mothership!']] }],
].forEach(([after, w]) => CRYSTAL_WORLDS.splice(CRYSTAL_WORLDS.findIndex(x => x.key === after) + 1, 0, w));
// 🌍 v4.5: 5 more unique worlds (now 30 worlds, 30 shards)
[
  ['mushroom', { key: 'fairy', name: 'The Fairy-Tale Kingdom', icon: '🏰', look: 'fairy', sky: ['#ffc8dd', '#cdb4db'], floor: ['#b7e4c7', '#abdcbc'], line: '#f4a261', talkBg: 'village', area: 'The Yellow Brick Path', shard: 'Fairy-Tale Shard',
    tribe: { name: 'StoryWing', el: 'Magic', body: '#cdb4db', belly: '#fff0f6', wing: '#ffafcc', fx: 'ice', style: 'rainbow', a1: 'Wand Whack', a2: ['Sleeping Spell', 'slow'], desc: 'Dragons from old fairy tales, with tiny crowns and magic wands.' },
    guard: { name: 'Queen Thornheart, the Wicked Witch Dragon', body: '#3c096c', wing: '#5a189a', moves: ['Thorn Whip', 'Poison Apple', 'Mirror Curse', 'Cauldron Bubble'], st: ['poison', 'hexed'] },
    deco: ['🏰', '🍄', '🌹', '🐸'], music: { bpm: 92, root: 65, scale: 'lydian', lead: 'bell', pad: 'choir', groove: 'soft', name: 'Once Upon a Time', arp: true },
    talk: [['narrator', 'happy', 'A pink castle, a talking frog and a path made of yellow bricks… you are inside a FAIRY TALE!'], ['hero', 'normal', 'Did that frog just say hi?'], ['ember', 'angry', 'Queen Thornheart grabbed the Fairy-Tale Shard and put the whole kingdom to sleep. Every story needs a hero!']] }],
  ['pirate', { key: 'west', name: 'The Wild West', icon: '🤠', look: 'west', sky: ['#f9a03f', '#ffe8a3'], floor: ['#d4a373', '#cc9a69'], line: '#7f5539', talkBg: 'desert', area: 'Dusty Gulch', shard: 'Sheriff Shard',
    tribe: { name: 'OutlawWing', el: 'Dust', body: '#a0522d', belly: '#f4e1c1', wing: '#6b3e26', fx: 'mud', style: 'sway', a1: 'Lasso Lash', a2: ['Dust Devil', 'blur'], desc: 'Cowboy dragons with tiny hats and big lassos. Yee-haw!' },
    guard: { name: 'Outlaw Rattlefang', body: '#6f4518', wing: '#bc6c25', moves: ['Quick-Draw Claw', 'Rattlesnake Strike', 'Stampede', 'High-Noon Blast'], st: ['poison', 'stun'] },
    deco: ['🌵', '🤠', '🐎', '💰'], music: { bpm: 116, root: 55, scale: 'mixo', lead: 'triangle', pad: 'triangle', groove: 'skip', name: 'High Noon', arp: true },
    talk: [['narrator', 'normal', 'Tumbleweeds roll past a dusty little town. Somewhere, a guitar is playing.'], ['ember', 'happy', 'Howdy, partner! Outlaw Rattlefang stole the Sheriff Shard and now HE runs this town.'], ['hero', 'angry', 'This town ain\'t big enough for the two of us.']] }],
  ['music', { key: 'atlantis', name: 'The Lost City of Atlantis', icon: '🔱', look: 'atlantis', sky: ['#023e8a', '#0096c7'], floor: ['#90e0ef', '#83d4e4'], line: '#ffd166', talkBg: 'storm', area: 'The Sunken Streets', shard: 'Ocean Shard',
    tribe: { name: 'CoralWing', el: 'Ocean', body: '#ff7f50', belly: '#ffe5d9', wing: '#48cae4', fx: 'water', style: 'sway', a1: 'Coral Claw', a2: ['Bubble Blast', 'slow'], desc: 'Dragons made of living coral, guarding a lost city.' },
    guard: { name: 'Poseidragon, King of Atlantis', body: '#0077b6', wing: '#ffd166', moves: ['Trident Strike', 'Tidal Wave', 'Whirlpool', 'Call of the Deep'], st: ['slow', 'stun'] },
    deco: ['🔱', '🐚', '🐠', '🏛️'], music: { bpm: 80, root: 60, scale: 'dorian', lead: 'sine', pad: 'choir', groove: 'soft', name: 'Under the Waves', wobble: true },
    talk: [['narrator', 'happy', 'Gold towers glitter under the sea. Fish swim through the windows of a sunken city!'], ['hero', 'scared', 'Wait… how am I breathing?!'], ['ember', 'normal', 'Atlantis magic! But Poseidragon is using the Ocean Shard to flood the whole world. Stop him!']] }],
  ['storm', { key: 'dojo', name: 'The Cherry Blossom Dojo', icon: '🌸', look: 'dojo', sky: ['#ffd6e0', '#fff1f5'], floor: ['#e9d8a6', '#e1cf9a'], line: '#9b2226', talkBg: 'sunset', area: 'The Bamboo Bridge', shard: 'Blossom Shard',
    tribe: { name: 'NinjaWing', el: 'Wind', body: '#212529', belly: '#adb5bd', wing: '#c1121f', fx: 'leaf', style: 'tail', a1: 'Shadow Strike', a2: ['Throwing Star', 'bleed'], desc: 'Silent ninja dragons. You only see them when it is too late!' },
    guard: { name: 'The Shadow Shogun', body: '#370617', wing: '#e85d04', moves: ['Katana Wing', 'Blossom Storm', 'Smoke Bomb', 'Thousand Cuts'], st: ['bleed', 'blur'] },
    deco: ['🌸', '🎋', '⛩️', '🏮'], music: { bpm: 96, root: 62, scale: 'phrygdom', lead: 'bell', pad: 'triangle', groove: 'tribal', name: 'Falling Petals' },
    talk: [['narrator', 'happy', 'Pink petals fall like snow over a quiet dojo. Lanterns glow on the bamboo bridge.'], ['ember', 'scared', 'Shh… ninja dragons are everywhere. The Shadow Shogun hid the Blossom Shard in his tower.'], ['hero', 'normal', 'Then we\'ll be sneaky too.']] }],
  ['tomb', { key: 'arcade', name: 'The Arcade World', icon: '🕹️', look: 'arcade', sky: ['#03001c', '#301e67'], floor: ['#1a1446', '#17123f'], line: '#00f5d4', talkBg: 'night', area: 'Level 1-1', shard: 'Pixel Shard',
    tribe: { name: 'BitWing', el: 'Pixel', body: '#f72585', belly: '#4cc9f0', wing: '#7209b7', fx: 'fire', style: 'wobble', a1: 'Pixel Punch', a2: ['Laser Blip', 'stun'], desc: 'Dragons from an old video game. They go bleep-bloop when they bite.' },
    guard: { name: 'GLITCH, the Final Boss', body: '#00f5d4', wing: '#f15bb5', moves: ['Error Slash', 'Lag Spike', 'Game Over Beam', 'Respawn Rage'], st: ['stun', 'hexed'] },
    deco: ['🕹️', '👾', '🪙', '⭐'], music: { bpm: 150, root: 64, scale: 'major', lead: 'square', pad: 'square', groove: 'pop', name: 'Insert Coin', arp: true },
    talk: [['narrator', 'happy', 'BLEEP! You fell INTO a video game! Everything is made of glowing pixels.'], ['hero', 'happy', 'I have 3 lives… right?!'], ['ember', 'angry', 'Nope, just one! GLITCH ate the Pixel Shard and is breaking the whole game. Beat the final boss!']] }],
].forEach(([after, w]) => CRYSTAL_WORLDS.splice(CRYSTAL_WORLDS.findIndex(x => x.key === after) + 1, 0, w));
// ⚔️ Story 2 mini-bosses: every world has one before its Shard Guardian
const S2_MINI = {
  fairy: { name: 'The Big Bad Wolf Dragon', body: '#6c757d', wing: '#343a40', moves: ['Huff and Puff', 'Big Teeth', 'Sneaky Disguise'], st: ['stun', 'blur'] },
  west: { name: 'Tumbleweed Tex', body: '#bc8a5f', wing: '#8b5e34', moves: ['Tumble Roll', 'Lasso Trap', 'Spit Dust'], st: ['root', 'blur'] },
  atlantis: { name: 'Sir Clamsworth', body: '#e0aaff', wing: '#9d4edd', moves: ['Shell Slam', 'Pearl Cannon', 'Clam Up'], st: ['stun', 'slow'] },
  dojo: { name: 'The Twin Kitsune', body: '#f48c06', wing: '#ffffff', moves: ['Fox Fire', 'Double Trouble', 'Tail Spin'], st: ['burn', 'blur'] },
  arcade: { name: 'The Chomp-o-Tron', body: '#ffd60a', wing: '#003566', moves: ['Chomp Chomp', 'Power Pellet', 'Maze Trap'], st: ['stun', 'root'] },
  toy: { name: 'Jack-in-the-Box', body: '#f1c40f', wing: '#e74c3c', moves: ['Spring Punch', 'Pop Goes!', 'Crank Spin'], st: ['stun', 'blur'] },
  pirate: { name: 'Polly the Parrot Dragon', body: '#27ae60', wing: '#e74c3c', moves: ['Beak Peck', 'Squawk Storm', 'Feather Dive'], st: ['blur', 'bleed'] },
  music: { name: 'Big Drum Bruno', body: '#d35400', wing: '#f39c12', moves: ['Drum Roll', 'Cymbal Crash', 'Beat Drop'], st: ['stun', 'slow'] },
  library: { name: 'The Living Dictionary', body: '#7f5539', wing: '#ddb892', moves: ['Heavy Book Slam', 'Big Word Blast', 'Bookmark Trap'], st: ['hexed', 'root'] },
  alien: { name: 'Blorp the Space Blob', body: '#a3cb38', wing: '#9980fa', moves: ['Goo Laser', 'Anti-Gravity', 'Blorp Bounce'], st: ['slow', 'stun'] },
  heaven: { name: 'Sir Halo, the Golden Knight', body: '#ffe9a8', wing: '#fff8e0', moves: ['Holy Lance', 'Halo Toss', 'Feather Storm'], st: ['blur', 'stun'] },
  candy: { name: 'Captain Lollipop', body: '#ff6fb5', wing: '#7ee0ff', moves: ['Lolly Smack', 'Caramel Glue', 'Sour Spray'], st: ['slow', 'poison'] },
  mushroom: { name: 'Toadstool Tom', body: '#d9483b', wing: '#fff0d8', moves: ['Cap Bonk', 'Sleepy Spores', 'Glow Burst'], st: ['slow', 'blur'] },
  tiny: { name: 'Sergeant Stag Beetle', body: '#3a2a1a', wing: '#8a6a3a', moves: ['Pincer Crunch', 'Dirt Toss', 'Beetle Charge'], st: ['blur', 'stun'] },
  dino: { name: 'Tri-Horn the Stampeder', body: '#6b8f3a', wing: '#c9a46b', moves: ['Horn Ram', 'Stampede', 'Tail Club'], st: ['stun', 'bleed'] },
  blocky: { name: 'The Creeping Cube', body: '#4caf50', wing: '#2e7d32', moves: ['Block Punch', 'Cube Boom', 'Pixel Trap'], st: ['stun', 'root'] },
  paint: { name: 'Smudge the Eraser', body: '#ff9eb5', wing: '#ffffff', moves: ['Rub Out', 'Ink Splash', 'Scribble Storm'], st: ['blur', 'slow'] },
  mirror: { name: 'Reflecto the Copycat', body: '#cfe8ff', wing: '#a0c4ff', moves: ['Glass Claw', 'Copy Beam', 'Shatter Burst'], st: ['hexed', 'bleed'] },
  robot: { name: 'Drill-Bot 3000', body: '#9aa5b1', wing: '#ffb300', moves: ['Drill Punch', 'Oil Spill', 'Rocket Fist'], st: ['slow', 'stun'] },
  circus: { name: 'Bobo the Juggling Clown', body: '#ff3b3b', wing: '#ffe14a', moves: ['Pie Throw', 'Juggling Pins', 'Honk Horn'], st: ['blur', 'stun'] },
  ghost: { name: 'Sir Boo the Headless', body: '#cdd9e5', wing: '#7d8fa3', moves: ['Ghost Sword', 'Spooky Wail', 'Chain Rattle'], st: ['hexed', 'slow'] },
  storm: { name: 'Gusty the Wind Wyrm', body: '#8fb8de', wing: '#e0f0ff', moves: ['Wind Bite', 'Tornado Spin', 'Hail Shower'], st: ['slow', 'freeze'] },
  slime: { name: 'Gloop and Glop', body: '#7dff6b', wing: '#3ccf2a', moves: ['Slime Slap', 'Sticky Goo', 'Split Splash'], st: ['slow', 'poison'] },
  gemcave: { name: 'Quartz the Rock Golem', body: '#b39ddb', wing: '#e1d5ff', moves: ['Boulder Fist', 'Crystal Spikes', 'Cave Rumble'], st: ['bleed', 'stun'] },
  clock: { name: 'Cuckoo the Wind-Up Knight', body: '#c8a24a', wing: '#7a5a20', moves: ['Gear Slash', 'Cuckoo Call', 'Spring Bounce'], st: ['slow', 'stun'] },
  tomb: { name: 'Scarab the Tomb Guard', body: '#2f6f6f', wing: '#d4af37', moves: ['Scarab Swarm', 'Sand Curse', 'Spear Jab'], st: ['hexed', 'bleed'] },
  dream: { name: 'The Sandman', body: '#d8c58a', wing: '#6a5acd', moves: ['Sleepy Dust', 'Pillow Smash', 'Bad Dream'], st: ['slow', 'hexed'] },
  moon: { name: 'Commander Crater', body: '#bfc3c9', wing: '#5b6270', moves: ['Moon Rock', 'Low-Gravity Slam', 'Star Laser'], st: ['stun', 'blur'] },
  underworld: { name: 'Cerberus the Three-Headed', body: '#5a1010', wing: '#ff5a1f', moves: ['Triple Bite', 'Fire Howl', 'Lava Stomp'], st: ['burn', 'bleed'] },
  theend: { name: 'The Void Watcher', body: '#1a0f2e', wing: '#b06bff', moves: ['Void Gaze', 'Nothing Beam', 'Dark Teleport'], st: ['hexed', 'blur'] },
};
// 🦾 Dr. Vex attacks three times on the way, each time in a stronger machine
const VEX_FIGHTS = { dino: 1, west: 2, circus: 3, clock: 4, alien: 5 };
const VEX_BOSSES = [null,
  { name: 'VEX-MECH Mk I', body: '#8a96a3', belly: '#c0c8d0', wing: '#5a6570', fx: 'fire', style: 'shimmer', moves: ['Steel Claw', 'Rocket Barrage', 'Net Launcher', 'Flamethrower'], st: ['root', 'burn'] },
  { name: 'VEX-TANK: The Crystal Crusher', body: '#a1887f', belly: '#d7ccc8', wing: '#6d4c41', fx: 'fire', style: 'shimmer', moves: ['Drill Claw', 'Cannon Blast', 'Lasso Cable', 'Steamroll'], st: ['root', 'stun'] },
  { name: 'VEX-MECH Mk II: The Crystal Hydra', body: '#4fc3f7', belly: '#e0f7ff', wing: '#7e57c2', fx: 'ice', style: 'shimmer', moves: ['Hydra Bite', 'Shard Cannon', 'Freeze Ray', 'Triple Laser'], st: ['freeze', 'bleed'] },
  { name: 'SHADOW VEX, the Dark Crystal Dragon', body: '#2a1a4a', belly: '#7df9ff', wing: '#000000', fx: 'ice', style: 'shimmer', moves: ['Shadow Claws', 'Dark Prism', 'Mind Crystal', 'Shadow Quake'], st: ['hexed', 'stun'], blink: true },
  { name: 'VEX MEGA-SAUCER: The Final Machine', body: '#b0bec5', belly: '#69f0ae', wing: '#7df9ff', fx: 'ice', style: 'shimmer', moves: ['Saucer Ram', 'Abduct-o-Beam', 'Crystal Laser Rain', 'Gravity Smash'], st: ['slow', 'freeze'], blink: true }];
const CW = {}; CRYSTAL_WORLDS.forEach((w, i) => { w.i = i; CW[w.key] = w; });
CRYSTAL_WORLDS.forEach((w, i0) => { // make each world's dragon tribe and its Shard Guardian
  const i = Math.round(i0 * 14 / (CRYSTAL_WORLDS.length - 1)); // difficulty grows from world 1 to the last world
  const T = w.tribe, stat = T.a2[1];
  TRIBES[w.key] = { name: T.name, el: T.el, body: T.body, belly: T.belly, wing: T.wing, fx: T.fx, style: T.style, move: 3 + (i % 2), ac: 12 + Math.floor(i / 4), fly: true,
    a1: { name: T.a1, range: 1 }, a2: { name: T.a2[0], range: 3 + (i % 2), status: stat, chance: 0.4 }, desc: T.desc };
  const G = w.guard, d = (a, b, c) => [a, b + Math.floor(i / 2), c + Math.floor(i / 4)];
  TRIBES[w.key + 'G'] = { name: G.name, el: T.el, body: G.body, belly: T.belly, wing: G.wing, fx: T.fx, style: T.style, move: 4, ac: 14 + Math.floor(i / 3), fly: true, special: true,
    moves: ['m1', 'm2', 'm3', 'm4'], m1: { name: G.moves[0], range: 1, dice: d(2, 8, 2) }, m2: { name: G.moves[1], range: 4, dice: d(2, 6, 1), status: G.st[0], turns: [1, 2], chance: 0.5, aoe: 1 },
    m3: { name: G.moves[2], range: 5, dice: d(2, 6, 1), status: G.st[1], turns: [1, 2], chance: 0.4 }, m4: { name: G.moves[3], range: 3, dice: d(2, 8, 1), aoe: 1 },
    a1: { name: G.moves[0], range: 1, dice: d(2, 8, 2) }, a2: { name: G.moves[1], range: 4, dice: d(2, 6, 1), status: G.st[0], aoe: 1 }, desc: `The Shard Guardian of ${w.name}. It holds the ${w.shard}!` };
  const Mb = S2_MINI[w.key], dm = (a, b, c) => [a, b + Math.floor(i / 3), c + Math.floor(i / 5)];
  if (Mb) TRIBES[w.key + 'M'] = { name: Mb.name, el: T.el, body: Mb.body, belly: T.belly, wing: Mb.wing, fx: T.fx, style: T.style, move: 4, ac: 13 + Math.floor(i / 3), fly: true, special: true,
    moves: ['m1', 'm2', 'm3'], m1: { name: Mb.moves[0], range: 1, dice: dm(2, 6, 2) }, m2: { name: Mb.moves[1], range: 4, dice: dm(2, 6, 1), status: Mb.st[0], turns: [1, 2], chance: 0.45 },
    m3: { name: Mb.moves[2], range: 3, dice: dm(2, 6, 1), status: Mb.st[1], turns: [1, 1], chance: 0.35, aoe: 1 },
    a1: { name: Mb.moves[0], range: 1, dice: dm(2, 6, 2) }, a2: { name: Mb.moves[1], range: 4, dice: dm(2, 6, 1), status: Mb.st[0] }, desc: `The mini-boss of ${w.name}. It guards the way to ${w.guard.name}.` };
});
VEX_BOSSES.forEach((V, k) => { if (!V) return; const d = (a, b, c) => [a, b + k * 2, c + k * 2];
  TRIBES['vex' + k] = { name: V.name, el: 'Crystal', body: V.body, belly: V.belly, wing: V.wing, fx: V.fx, style: V.style, move: 4, ac: 15 + k, fly: true, special: true, blink: !!V.blink,
    moves: ['m1', 'm2', 'm3', 'm4'], m1: { name: V.moves[0], range: 1, dice: d(3, 8, 2) }, m2: { name: V.moves[1], range: 5, dice: d(2, 8, 2), aoe: 1 },
    m3: { name: V.moves[2], range: 4, dice: d(2, 6, 2), status: V.st[0], turns: [1, 2], chance: 0.45 }, m4: { name: V.moves[3], range: 3, dice: d(3, 8, 2), status: V.st[1], turns: [1, 2], chance: 0.35, aoe: 1 },
    a1: { name: V.moves[0], range: 1, dice: d(3, 8, 2) }, a2: { name: V.moves[1], range: 5, aoe: 1, dice: d(2, 8, 2) }, desc: 'Dr. Vex in one of his crystal battle machines!' }; });
// 💎 Dr. Vex's 5 Crystal Generals: each ambushes you once, then all 5 guard the Crystal Gate
const GEN_FIGHTS = { mushroom: 1, pirate: 2, ghost: 3, slime: 4, moon: 5 };
const CRYSTAL_GENERALS = [null,
  { name: 'General Ruby, the Fire Crystal', icon: '❤️', body: '#e0115f', belly: '#ffb3c6', wing: '#8b0000', fx: 'fire', style: 'shimmer', moves: ['Ruby Claws', 'Magma Gem', 'Fire Prism', 'Ruby Rain'], st: ['burn', 'stun'] },
  { name: 'General Sapphire, the Frost Crystal', icon: '💙', body: '#0f52ba', belly: '#bde0ff', wing: '#00bfff', fx: 'ice', style: 'shimmer', moves: ['Sapphire Fang', 'Frost Gem', 'Tidal Prism', 'Blizzard Shards'], st: ['freeze', 'slow'] },
  { name: 'General Emerald, the Poison Crystal', icon: '💚', body: '#009b77', belly: '#b9f6ca', wing: '#1b5e20', fx: 'acid', style: 'shimmer', moves: ['Emerald Lash', 'Poison Gem', 'Thorn Prism', 'Jungle Shards'], st: ['poison', 'root'] },
  { name: 'General Topaz, the Thunder Crystal', icon: '💛', body: '#ffc87c', belly: '#fff3c4', wing: '#ff8f00', fx: 'sting', style: 'shimmer', moves: ['Topaz Strike', 'Spark Gem', 'Thunder Prism', 'Storm Shards'], st: ['stun', 'blur'] },
  { name: 'General Obsidian, the Shadow Crystal', icon: '🖤', body: '#1c1c24', belly: '#6a5acd', wing: '#3a0ca3', fx: 'dark', style: 'shimmer', moves: ['Obsidian Blade', 'Shadow Gem', 'Void Prism', 'Night Shards'], st: ['hexed', 'bleed'] }];
CRYSTAL_GENERALS.forEach((V, k) => { if (!V) return; const d = (a, b, c) => [a, b + k, c + k];
  TRIBES['gen' + k] = { name: V.name, el: 'Crystal', body: V.body, belly: V.belly, wing: V.wing, fx: V.fx, style: V.style, move: 4, ac: 14 + Math.ceil(k / 2), fly: true, special: true, blink: k === 5,
    moves: ['m1', 'm2', 'm3', 'm4'], m1: { name: V.moves[0], range: 1, dice: d(3, 8, 2) }, m2: { name: V.moves[1], range: 4, dice: d(2, 8, 1), status: V.st[0], turns: [1, 2], chance: 0.45 },
    m3: { name: V.moves[2], range: 5, dice: d(2, 8, 2), aoe: 1 }, m4: { name: V.moves[3], range: 3, dice: d(2, 8, 2), status: V.st[1], turns: [1, 1], chance: 0.35, aoe: 1 },
    a1: { name: V.moves[0], range: 1, dice: d(3, 8, 2) }, a2: { name: V.moves[1], range: 4, dice: d(2, 8, 1), status: V.st[0] }, desc: 'One of Dr. Vex\'s 5 Crystal Generals, powered by a stolen bit of the Star Crystal.' }; });
// 🌀 The 6 Rift Keepers: monsters living in the rifts the crystal blast tore between worlds (one after every 5th world)
const RIFT_KEEPERS = [null,
  { name: 'Gloomgate, the Rift Wyrm', icon: '🌀', body: '#4a148c', belly: '#ce93d8', wing: '#12005e', fx: 'dark', moves: ['Rift Bite', 'Portal Slam', 'Warp Pull', 'Void Burst'], st: ['slow', 'blur'] },
  { name: 'Twinfang, the Two-World Hydra', icon: '🐍', body: '#00695c', belly: '#ffcc80', wing: '#bf360c', fx: 'acid', moves: ['Double Bite', 'Two-World Breath', 'Tangle Tails', 'Hydra Roar'], st: ['poison', 'root'] },
  { name: 'Echo, the Sound-Rift Dragon', icon: '🔊', body: '#283593', belly: '#80deea', wing: '#00e5ff', fx: 'sting', moves: ['Echo Claw', 'Sonic Boom', 'Ear-Splitter', 'Shock Wave'], st: ['stun', 'blur'] },
  { name: 'Chronox, the Time-Tear Dragon', icon: '⌛', body: '#5d4037', belly: '#ffe082', wing: '#ffb300', fx: 'fire', moves: ['Second Hand Slash', 'Time Freeze', 'Rewind Blast', 'Hour Quake'], st: ['freeze', 'slow'] },
  { name: 'Static, the Broken-Signal Dragon', icon: '📺', body: '#37474f', belly: '#eeeeee', wing: '#76ff03', fx: 'sting', moves: ['Static Snap', 'Signal Scramble', 'Fuzz Beam', 'Blackout'], st: ['blur', 'stun'] },
  { name: 'Omnirift, Keeper of ALL Rifts', icon: '🌌', body: '#0d0221', belly: '#ff6ec7', wing: '#7df9ff', fx: 'dark', moves: ['Every-World Claw', 'Rift Storm', 'Cosmic Curse', 'Collapse'], st: ['hexed', 'freeze'] }];
const RIFT_FIGHTS = {}; CRYSTAL_WORLDS.forEach((w, i) => { if (i % 5 === 4) RIFT_FIGHTS[w.key] = (i + 1) / 5; });
RIFT_KEEPERS.forEach((V, k) => { if (!V) return; const d = (a, b, c) => [a, b + k, c + k];
  TRIBES['rift' + k] = { name: V.name, el: 'Rift', body: V.body, belly: V.belly, wing: V.wing, fx: V.fx, style: 'shimmer', move: 4, ac: 14 + Math.ceil(k / 2), fly: true, special: true, blink: true,
    moves: ['m1', 'm2', 'm3', 'm4'], m1: { name: V.moves[0], range: 1, dice: d(3, 8, 2) }, m2: { name: V.moves[1], range: 5, dice: d(2, 8, 1), aoe: 1 },
    m3: { name: V.moves[2], range: 4, dice: d(2, 6, 2), status: V.st[0], turns: [1, 2], chance: 0.45 }, m4: { name: V.moves[3], range: 3, dice: d(2, 8, 2), status: V.st[1], turns: [1, 1], chance: 0.35, aoe: 1 },
    a1: { name: V.moves[0], range: 1, dice: d(3, 8, 2) }, a2: { name: V.moves[1], range: 5, aoe: 1, dice: d(2, 8, 1) }, desc: 'A Rift Keeper. It lives in the cracks between worlds and pulls dragons through from both sides!' }; });
TRIBES.crystalvex = { name: 'CRYSTAL VEX', el: 'Crystal', body: '#7df9ff', belly: '#ffffff', wing: '#b06bff', fx: 'ice', style: 'shimmer', move: 4, ac: 17, fly: true, special: true, blink: true,
  moves: ['m1', 'm2', 'm3', 'm4', 'm5'], m1: { name: 'Crystal Claws', range: 1, dice: [4, 10, 4] }, m2: { name: 'Shard Storm', range: 5, dice: [3, 8, 3], aoe: 1, status: 'bleed', turns: [2, 2] },
  m3: { name: 'Prism Beam', range: 6, dice: [3, 10, 2], status: 'blur', turns: [2, 2] }, m4: { name: 'Fifteen Worlds Crash', range: 4, dice: [3, 8, 3], aoe: 1, status: 'stun', chance: 0.3, turns: [1, 1] },
  m5: { name: 'Crystal Prison', range: 4, dice: [2, 8, 2], status: 'freeze', chance: 0.4, turns: [1, 1] },
  a1: { name: 'Crystal Claws', range: 1, dice: [4, 10, 4] }, a2: { name: 'Shard Storm', range: 5, aoe: 1, dice: [3, 8, 3] },
  desc: 'Dr. Vex fused with the Star Crystal and became a giant crystal dragon. The final boss of Story 2.' };
const MAPS = [
  { key: 'ship', type: 'dragon', name: 'The Storm Galleon', tribe: 'sea', icon: '🚢', stages: [
    { name: 'Deck 1 — Lower Hold', start: 1, kills: 2, every: 3, exit: [11, 4], exitIcon: '🪜' },
    { name: 'Deck 2 — Gun Deck', start: 2, kills: 3, every: 3, exit: [11, 4], exitIcon: '🪜' },
    { name: 'Deck 3 — Top Deck: the SeaWing Queen', start: 1, every: 3, queen: true } ] },
  { key: 'pond', type: 'dragon', name: 'The Muddy Pond', tribe: 'mud', icon: '🟤', stages: [
    { name: 'Reed Marsh', start: 1, kills: 3, every: 3, exit: [13, 7], exitIcon: '➡️' },
    { name: 'The Mud Wallow', start: 2, kills: 3, every: 3, exit: [7, 0], exitIcon: '⬆️' },
    { name: 'The Sinking Bog', start: 2, kills: 4, every: 2, exit: [13, 4], exitIcon: '➡️' },
    { name: "The Queen's Nest: the MudWing Queen", start: 1, every: 3, queen: true } ] },
  { key: 'village', type: 'village', name: 'Peaceful Village', icon: '🏘️', stages: [
    { name: 'Peaceful Village', exit: [13, 4], exitIcon: '🏜️' } ] },
  { key: 'desert', type: 'dragon', name: 'The Scorching Desert', tribe: 'sky', icon: '🏜️', stages: [
    { name: 'Burning Dunes', tribes: ['sand', 'sky'], start: 1, kills: 3, every: 3, exit: [7, 8], exitIcon: '⬇️' },
    { name: 'Canyon of Traps', tribes: ['sky', 'sand'], start: 2, kills: 4, every: 2, exit: [13, 1], exitIcon: '➡️' },
    { name: 'Quicksand Valley', tribes: ['sand', 'sky'], start: 2, kills: 4, every: 2, exit: [13, 4], exitIcon: '➡️' },
    { name: 'Sky Fortress Ruins: the SkyWing Queen', start: 1, every: 3, queen: true } ] },
  { key: 'forest', type: 'dragon', name: 'The Wild Forest', tribe: 'rain', icon: '🌲', stages: [
    { name: 'Rainforest Canopy', tribes: ['rain', 'leaf'], start: 2, kills: 4, every: 3, exit: [13, 4], exitIcon: '➡️' },
    { name: 'Silk & Hive Grove', tribes: ['silk', 'hive'], start: 2, kills: 4, every: 2, exit: [7, 0], exitIcon: '⬆️' },
    { name: 'Mushroom Marsh', tribes: ['leaf', 'rain', 'silk'], start: 2, kills: 4, every: 2, exit: [13, 7], exitIcon: '➡️' },
    { name: 'The Frozen Hollow', tribes: ['ice', 'leaf', 'rain', 'silk', 'hive'], start: 2, kills: 5, every: 2, exit: [13, 4], exitIcon: '🏰' } ] },
  { key: 'stronghold', type: 'dragon', name: 'The Stronghold', tribe: 'night', icon: '🏰', stages: [
    { name: 'Stronghold Gate', start: 2, kills: 4, every: 2, exit: [13, 4], exitIcon: '🚪' },
    { name: 'The Night Bridge', start: 2, kills: 4, every: 2, exit: [13, 4], exitIcon: '🚪' },
    { name: 'The Time Vault', start: 1, every: 3, boss: 'NightWing Timekeeper' } ] },
  { key: 'school', type: 'school', name: 'Yorkson Creek Middle School', icon: '🏫', stages: [
    { name: 'Floor 1', floor: 1, doors: 1 }, { name: 'Floor 2', floor: 2, doors: 1 }, { name: 'Floor 3', floor: 3, doors: 2 },
    { name: 'Floor 4', floor: 4, doors: 2 }, { name: 'Floor 5 — Dorm', floor: 5, doors: 2, bed: true } ] },
  { key: 'arena', type: 'dragon', name: 'The SkyWing Arena (another timeline)', tribe: 'sky', icon: '🏟️', noGear: true, stages: [
    { name: 'Prisoner Fight 1', prisoner: 'ice' }, { name: 'Prisoner Fight 2', prisoner: 'sand' },
    { name: 'Prisoner Fight 3', prisoner: 'rain' }, { name: 'Prisoner Fight 4', prisoner: 'hive' },
    { name: 'Champion Fight: PEARL', boss: 'Pearl', bossTribe: 'pearl', final: true } ] },
  { key: 'tower', type: 'dragon', name: "The Queens' Tower", tribe: 'sky', icon: '🗼', epilogue: true,
    stages: Array.from({ length: 15 }, (_, i) => ({ name: `Floor ${i + 1} of 15`, towerFloor: i + 1, start: 2, kills: 2,
      tribes: [ARENA_TRIBES[i % ARENA_TRIBES.length], ARENA_TRIBES[(i + 4) % ARENA_TRIBES.length]], exit: [13, 4], exitIcon: i < 14 ? '🪜' : '👑' })) },
  { key: 'battlefield', type: 'dragon', name: 'The Last Stand', tribe: 'sky', icon: '⚔️', epilogue: true, stages: [
    { name: 'The Last Stand: ALL THE QUEENS', allQueens: ['sea', 'mud', 'sky', 'sand', 'ice'] } ] },
  { key: 'darkpeak', type: 'dragon', name: "Darkstalker's Peak", tribe: 'night', icon: '🌑', epilogue: true, stages: [
    { name: 'Moonlit Slopes', tribes: ['night', 'ice'], start: 2, kills: 4, every: 2, exit: [13, 4], exitIcon: '⛰️' },
    { name: 'The Scroll Vault', tribes: ['night', 'rain', 'sand'], start: 3, kills: 5, every: 2, exit: [13, 4], exitIcon: '🌑' },
    { name: 'The Peak: DARKSTALKER', boss: 'Darkstalker', bossTribe: 'darkstalker', darkBoss: true } ] },
  { key: 'volcano', type: 'dragon', name: 'The Volcano Prison', tribe: 'sky', icon: '🌋', epilogue: true, stripGear: true, stages: [
    { name: 'The Prison Cells', tribes: ['sky', 'sand'], start: 2, kills: 3, every: 2, exit: [13, 4], exitIcon: '🔓' },
    { name: 'The Lava Bridge — RUN!', tribes: ['sky'], start: 1, kills: 3, every: 2, exit: [13, 4], exitIcon: '🌋', lava: true },
    { name: "The Warden's Throne: WARDEN MAGMAW", boss: 'Warden Magmaw', bossTribe: 'magmaw', warden: true } ] },
  { key: 'seakingdom', type: 'dragon', name: 'The Kingdom of the Sea', tribe: 'sea', icon: '🌊', epilogue: true, stages: [
    { name: 'The Coral Reef', tribes: ['sea'], start: 2, kills: 4, every: 2, exit: [13, 4], exitIcon: '🐚', underwater: true },
    { name: 'The Sunken Palace', tribes: ['sea', 'ice'], start: 2, kills: 5, every: 2, exit: [13, 4], exitIcon: '🔱', underwater: true },
    { name: 'The Deep Trench: THE LEVIATHAN', boss: 'The Leviathan', bossTribe: 'leviathan', seaBoss: true, underwater: true } ] },
  { key: 'school2', skin: 'school', type: 'school', revisit: true, name: 'Back to Yorkson Creek Middle', icon: '🏫', epilogue: true, stages: [
    { name: 'Floor 1 — The Revenge', floor: 1, doors: 1 },
    { name: 'Floor 2 — The School Dance', floor: 2, doors: 1, dance: true },
    { name: 'The Rooftop: MECHA-BRUTUS', floor: 5, doors: 0, boss: 'MECHA-BRUTUS', mecha: true } ] },
  { key: 'frostvillage', skin: 'village', snow: true, npcKey: 'frost', type: 'village', name: 'Frostholm Village', icon: '🏔️', epilogue: true, stages: [
    { name: 'Frostholm Village', exit: [13, 4], exitIcon: '❄️' } ] },
  { key: 'frost', type: 'dragon', name: 'The Frozen North', tribe: 'ice', icon: '❄️', epilogue: true, snow: true, stages: [
    { name: 'The Snowy Pass', tribes: ['ice', 'snow', 'frostfang'], start: 3, kills: 5, every: 2, exit: [13, 4], exitIcon: '🕳️' },
    { name: 'The Crystal Caves', tribes: ['crystal', 'aurora', 'snow'], start: 3, kills: 5, every: 2, exit: [13, 4], exitIcon: '🕳️', cave: true },
    { name: 'The Frozen Lake', tribes: ['snow', 'ice', 'crystal', 'frostfang', 'aurora'], start: 4, kills: 6, every: 2, exit: [13, 4], exitIcon: '🏔️', iceLake: true },
    { name: 'The Glacier Throne: the IceWing Queen', tribes: ['ice', 'snow', 'frostfang'], start: 2, every: 2, queen: true } ] },
  { key: 'lab', type: 'dragon', name: "The Hunters' Lab", tribe: 'sky', icon: '🧪', epilogue: true, stages: [
    { name: 'The Cage Room', humans: ['hunter', 'labscientist'], start: 3, kills: 4, every: 2, exit: [13, 4], exitIcon: '🚪', cages: true },
    { name: 'The Test Arena', humans: ['hunter', 'guard', 'labscientist'], testDragons: ['sky', 'sea', 'mud'], start: 3, kills: 5, every: 2, exit: [13, 4], exitIcon: '🚪' },
    { name: 'The Control Room: PROFESSOR GRIMSBY', humans: ['guard', 'hunter'], humanBoss: 'grimsby', boss: 'Professor Grimsby' } ] },
  { key: 'skytemple', type: 'dragon', name: 'The Sky Temple', tribe: 'sky', icon: '🏛️', epilogue: true, stages: [
    { name: "The Gods' Trial: ORIGIN, THE FIRST DRAGON", boss: 'ORIGIN', bossTribe: 'origin', godBoss: true } ] },
];
// 💎 Story 2 maps: each world has a fight stage, a mini-boss and a Shard Guardian (and 3 Dr. Vex ambushes), then the Crystal Core
CRYSTAL_WORLDS.forEach((w, i) => MAPS.push({ key: w.key, type: 'dragon', name: w.name, tribe: w.key, icon: w.icon, epilogue: true, story2: true, stages: [
  { name: w.area, tribes: [w.key], start: 2, kills: 3 + Math.floor(i / 5), every: 2, exit: [13, 4], exitIcon: '✨' },
  { name: `Mini-Boss: ${S2_MINI[w.key].name.toUpperCase()}`, boss: S2_MINI[w.key].name, bossTribe: w.key + 'M', miniBoss: i + 1, tribes: [w.key], start: 1, every: 3 },
  { name: `Shard Guardian: ${w.guard.name.toUpperCase()}`, boss: w.guard.name, bossTribe: w.key + 'G', shard: i + 1, tribes: [w.key], start: 1, every: 3 },
  ...(GEN_FIGHTS[w.key] ? [{ name: `AMBUSH! ${CRYSTAL_GENERALS[GEN_FIGHTS[w.key]].name.toUpperCase()}`, boss: CRYSTAL_GENERALS[GEN_FIGHTS[w.key]].name, bossTribe: 'gen' + GEN_FIGHTS[w.key], genBoss: GEN_FIGHTS[w.key], tribes: [w.key], start: 1, every: 3 }] : []),
  ...(RIFT_FIGHTS[w.key] ? [{ name: `THE RIFT: ${RIFT_KEEPERS[RIFT_FIGHTS[w.key]].name.toUpperCase()}`, boss: RIFT_KEEPERS[RIFT_FIGHTS[w.key]].name, bossTribe: 'rift' + RIFT_FIGHTS[w.key], riftBoss: RIFT_FIGHTS[w.key], tribes: [CRYSTAL_WORLDS[Math.max(0, i - 1)].key, w.key, (CRYSTAL_WORLDS[i + 1] || w).key], start: 2, every: 3 }] : []),
  ...(VEX_FIGHTS[w.key] ? [{ name: `AMBUSH! DR. VEX in ${VEX_BOSSES[VEX_FIGHTS[w.key]].name.toUpperCase()}`, boss: VEX_BOSSES[VEX_FIGHTS[w.key]].name, bossTribe: 'vex' + VEX_FIGHTS[w.key], vexBoss: VEX_FIGHTS[w.key], tribes: [w.key], start: 1, every: 3 }] : []) ] }));
MAPS.push({ key: 'crystalcore', type: 'dragon', name: 'The Crystal Core', tribe: 'gemcave', icon: '💠', epilogue: true, story2: true, stages: [
  { name: 'The Crystal Gate: ALL 5 CRYSTAL GENERALS', allGenerals: true },
  { name: 'The Crystal Core: CRYSTAL VEX', boss: 'CRYSTAL VEX', bossTribe: 'crystalvex', crystalBoss: true } ] });
CW.crystalcore = { key: 'crystalcore', i: 15, look: 'core', sky: ['#05101f', '#1a0f3a'], floor: ['#2a3f5f', '#243756'], line: '#7df9ff', deco: ['💠', '💎', '🔷'] };
const S2_START = MAPS.findIndex(m => m.story2), TOTAL_SHARDS = CRYSTAL_WORLDS.length;
const QUEEN = { hp: 140, ac: 2, pow: 2, guardHp: 50 };
const TOTAL_QUEENS = MAPS.filter(m => m.stages.some(s => s.queen)).length;
const SCHOOL_DAYS = 5;

// ================= SCHOOL PEOPLE =================
// Students are neutral and smart (talk to them for a test hint). Attack them and they fight back!
// Bullies always attack and chase you. dice = [count, sides, bonus]
const PEOPLE = {
  bullyking: { kind: 'bully', boss: true, title: 'BULLY KING', icon: '👑', shirt: '#1b1b1b', move: 4, ac: 15, hp: [170, 200], blink: true, steal: true,
    moves: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'],
    m1: { name: 'Mega Noogie', range: 1, dice: [3, 8, 3], status: 'stun', chance: 0.5, turns: [1, 1] },
    m2: { name: 'Dodgeball Storm', range: 4, dice: [2, 8, 2], aoe: 1 },
    m3: { name: 'Atomic Wedgie', range: 1, dice: [2, 8, 2], status: 'root', turns: [2, 3] },
    m4: { name: 'Spitball Barrage', range: 4, dice: [2, 6, 2], status: 'blur', turns: [2, 3] },
    m5: { name: 'Lunch Money Grab', range: 1, dice: [2, 6, 0], steal: true },
    m6: { name: 'Detention Doom', range: 4, dice: [2, 8, 0], status: 'slow', turns: [2, 3] },
    a1: { name: 'Mega Noogie', range: 1, dice: [3, 8, 3], status: 'stun', chance: 0.5, turns: [1, 1] },
    a2: { name: 'Dodgeball Storm', range: 4, dice: [2, 8, 2], aoe: 1 },
    desc: 'The leader of ALL the bullies. Attacks TWICE a turn with every bully power, teleports, and calls for backup!' },
  mechabrutus: { kind: 'bully', boss: true, title: 'MECHA BULLY KING', icon: '🤖', shirt: '#5d6d7e', move: 4, ac: 16, hp: [220, 240], blink: true, steal: true,
    moves: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'],
    m1: { name: 'Rocket Punch', range: 1, dice: [3, 10, 4], status: 'stun', chance: 0.4, turns: [1, 1] },
    m2: { name: 'Dodgeball Cannon', range: 5, dice: [2, 8, 3], aoe: 1 },
    m3: { name: 'Laser Eyes', range: 5, dice: [3, 6, 2], status: 'blur', turns: [2, 3] },
    m4: { name: 'Magnet Wedgie', range: 3, dice: [2, 8, 2], status: 'root', turns: [2, 2] },
    m5: { name: 'Lunch Money Vacuum', range: 2, dice: [2, 6, 2], steal: true },
    m6: { name: 'Wi-Fi Hack', range: 4, dice: [2, 8, 0], status: 'slow', turns: [2, 3] },
    a1: { name: 'Rocket Punch', range: 1, dice: [3, 10, 4] }, a2: { name: 'Dodgeball Cannon', range: 5, dice: [2, 8, 3], aoe: 1 },
    desc: 'Brutus came back… inside a GIANT ROBOT SUIT. Rocket boots, laser eyes and a dodgeball cannon!' },
  hunter:    { kind: 'hunter', title: 'Dragon Hunter', icon: '🪤', shirt: '#4a5a2a', move: 3, ac: 13, hp: [50, 70],
    a1: { name: 'Net Throw', range: 3, dice: [2, 6, 2], status: 'root', turns: [1, 2] }, a2: { name: 'Crossbow', range: 5, dice: [2, 8, 2] }, desc: 'Catches dragons with nets. Their nets can trap YOU too!' },
  labscientist: { kind: 'hunter', title: 'Mad Scientist', icon: '🧪', shirt: '#ecf0f1', move: 3, ac: 11, hp: [35, 50],
    a1: { name: 'Shock Prod', range: 1, dice: [2, 6, 2], status: 'stun', chance: 0.3, turns: [1, 1] }, a2: { name: 'Poison Flask', range: 4, dice: [2, 6, 0], status: 'poison', turns: [2, 3], aoe: 1 }, desc: 'Does cruel tests on dragons. Throws poison flasks.' },
  guard:     { kind: 'hunter', title: 'Lab Guard', icon: '🛡️', shirt: '#2c3e50', move: 3, ac: 15, hp: [60, 85],
    a1: { name: 'Baton', range: 1, dice: [3, 6, 2] }, a2: { name: 'Stun Dart', range: 4, dice: [1, 8, 0], status: 'slow', turns: [2, 2] }, desc: 'Heavy armor. Protects the lab.' },
  grimsby:   { kind: 'hunter', boss: true, title: 'Leader of the Dragon Hunters', icon: '🎩', shirt: '#5b2c6f', move: 3, ac: 16, hp: [300, 320], blink: true,
    moves: ['m1', 'm2', 'm3', 'm4', 'm5'],
    m1: { name: 'Control Collar', range: 3, dice: [2, 8, 2], status: 'stun', chance: 0.5, turns: [1, 1] },
    m2: { name: 'Freeze Ray', range: 5, dice: [3, 6, 2], status: 'freeze', chance: 0.4, turns: [1, 1] },
    m3: { name: 'Net Cannon', range: 4, dice: [2, 8, 2], status: 'root', turns: [2, 2], aoe: 1 },
    m4: { name: 'Electro Whip', range: 2, dice: [3, 8, 3] },
    m5: { name: 'Sleeping Gas', range: 4, dice: [2, 6, 0], status: 'slow', turns: [2, 3], aoe: 1 },
    a1: { name: 'Electro Whip', range: 2, dice: [3, 8, 3] }, a2: { name: 'Freeze Ray', range: 5, dice: [3, 6, 2] },
    desc: 'He captures dragons and does terrible tests on them. He calls his "test dragons" to fight for him!' },
  teacher:   { kind: 'student', teacher: true, title: 'Teacher', icon: '🍎', shirt: '#2c3e50', move: 4, ac: 14, hp: [80, 100],
    a1: { name: 'Ruler Smack', range: 1, dice: [2, 8, 3] }, a2: { name: 'DETENTION!', range: 4, dice: [2, 6, 2], status: 'stun', chance: 0.5, turns: [1, 1] },
    desc: 'Patrols the hallway and stops bullies. Friendly to you — unless you attack them.' },
  brainiac:  { kind: 'student', title: 'Brainiac', icon: '🧠', shirt: '#8e44ad', move: 2, ac: 11, hp: [30, 45],
    a1: { name: 'Textbook Bonk', range: 1, dice: [2, 6, 2] }, a2: { name: 'Big Brain Blast', range: 4, dice: [2, 6, 0], status: 'stun', chance: 0.5, turns: [1, 1] }, desc: 'Super smart. Big Brain Blast can stun you.' },
  athlete:   { kind: 'student', title: 'Athlete', icon: '🏀', shirt: '#e67e22', move: 5, ac: 13, hp: [40, 55],
    a1: { name: 'Body Check', range: 1, dice: [3, 6, 0] }, a2: { name: 'Fastball', range: 4, dice: [2, 6, 0], status: 'slow', turns: [2, 3] }, desc: 'Super Sprint: moves 5 tiles a turn.' },
  artist:    { kind: 'student', title: 'Artist', icon: '🎨', shirt: '#e84393', move: 3, ac: 11, hp: [28, 40],
    a1: { name: 'Brush Swipe', range: 1, dice: [2, 6, 0] }, a2: { name: 'Paint Splash', range: 3, dice: [1, 8, 0], status: 'blur', turns: [2, 3] }, desc: 'Paint Splash blurs your vision.' },
  gamer:     { kind: 'student', title: 'Gamer', icon: '🎮', shirt: '#27ae60', move: 3, ac: 12, hp: [30, 45],
    a1: { name: 'Controller Smack', range: 1, dice: [2, 6, 1] }, a2: { name: 'Combo Chain', range: 2, dice: [4, 4, 0] }, desc: 'Combo Chain hits 4 times.' },
  musician:  { kind: 'student', title: 'Musician', icon: '🎺', shirt: '#2980b9', move: 3, ac: 11, hp: [28, 40],
    a1: { name: 'Drumstick Tap', range: 1, dice: [2, 6, 0] }, a2: { name: 'Sonic Note', range: 3, aoe: 1, dice: [1, 8, 0], status: 'stun', chance: 0.3, turns: [1, 1] }, desc: 'Sonic Note hits everyone nearby.' },
  scientist: { kind: 'student', title: 'Science Kid', icon: '🧪', shirt: '#f1c40f', move: 3, ac: 11, hp: [28, 42],
    a1: { name: 'Beaker Bash', range: 1, dice: [2, 6, 0] }, a2: { name: 'Volcano Experiment', range: 3, aoe: 1, dice: [2, 6, 0], status: 'burn', turns: [2, 3] }, desc: 'Volcano Experiment burns an area.' },
  robotics:  { kind: 'student', title: 'Robotics Kid', icon: '🤖', shirt: '#7f8c8d', move: 3, ac: 13, hp: [32, 48], shieldPower: 15,
    a1: { name: 'Robo Punch', range: 1, dice: [2, 8, 0] }, a2: { name: 'Laser Pointer', range: 5, dice: [2, 6, 0], status: 'blur', turns: [1, 2] }, desc: 'Robo Buddy gives them a shield.' },
  // ---- bullies ----
  lockerlord: { kind: 'bully', title: 'Locker Lord', icon: '🚪', shirt: '#922b21', move: 3, ac: 13, hp: [45, 70],
    a1: { name: 'Shove', range: 1, dice: [3, 6, 2] }, a2: { name: 'Locker Slam', range: 1, dice: [2, 6, 2], status: 'stun', turns: [1, 2] }, desc: 'Slams you into a locker (stun).' },
  dodgeball:  { kind: 'bully', title: 'Dodgeball Demon', icon: '🔴', shirt: '#cb4335', move: 3, ac: 12, hp: [40, 60],
    a1: { name: 'Punch', range: 1, dice: [3, 6, 0] }, a2: { name: 'Dodgeball Barrage', range: 5, dice: [3, 6, 0] }, desc: 'Throws dodgeballs from far away.' },
  wedgie:     { kind: 'bully', title: 'Wedgie Wizard', icon: '🩲', shirt: '#6c3483', move: 4, ac: 12, hp: [40, 60],
    a1: { name: 'Noogie', range: 1, dice: [3, 6, 0] }, a2: { name: 'Mega Wedgie', range: 1, dice: [2, 6, 0], status: 'root', turns: [2, 3] }, desc: 'Mega Wedgie: you are stuck in place!' },
  spitball:   { kind: 'bully', title: 'Spitball Sniper', icon: '🎯', shirt: '#1e8449', move: 3, ac: 12, hp: [35, 55],
    a1: { name: 'Flick', range: 1, dice: [2, 6, 2] }, a2: { name: 'Spitball', range: 6, dice: [2, 6, 0], status: 'blur', turns: [2, 3] }, desc: 'Spitballs blur your vision from far away.' },
  ghost:      { kind: 'bully', title: 'Rumor Ghost', icon: '👻', shirt: '#566573', move: 3, ac: 13, hp: [35, 55], blink: true,
    a1: { name: 'Mean Whisper', range: 1, dice: [3, 6, 0] }, a2: { name: 'Spread Rumors', range: 3, aoe: 1, dice: [1, 8, 0], status: 'slow', turns: [2, 3] }, desc: 'Teleports right next to you!' },
  thief:      { kind: 'bully', title: 'Lunch Thief', icon: '🥪', shirt: '#b7950b', move: 4, ac: 12, hp: [35, 55], steal: true,
    a1: { name: 'Trip', range: 1, dice: [3, 6, 0] }, a2: { name: 'Steal Lunch', range: 1, dice: [1, 6, 0] }, desc: 'Steals your gold or items!' },
  monitor:    { kind: 'bully', title: 'Hall Monitor Tyrant', icon: '🚨', shirt: '#2e4053', move: 3, ac: 14, hp: [50, 75],
    a1: { name: 'Clipboard Whack', range: 1, dice: [3, 6, 2] }, a2: { name: 'Detention Beam', range: 4, dice: [2, 6, 0], status: 'slow', turns: [2, 3] }, desc: 'Detention Beam slows you down!' },
};
const STUDENT_TYPES = Object.keys(PEOPLE).filter(k => PEOPLE[k].kind === 'student' && !PEOPLE[k].teacher);
const TEACHER_NAMES = ['Mr. Hollis', 'Ms. Ortega', 'Mrs. Pemberton', 'Mr. Okafor', 'Ms. Lindqvist', 'Mr. Castellan', 'Mrs. Duvall', 'Ms. Tanaka'];
const BULLY_TYPES = Object.keys(PEOPLE).filter(k => PEOPLE[k].kind === 'bully' && !PEOPLE[k].boss);
// all made-up names
const FIRST_NAMES = ['Alex', 'Jordan', 'Riley', 'Sam', 'Casey', 'Taylor', 'Morgan', 'Jamie', 'Quinn', 'Avery', 'Rowan', 'Skyler', 'Dakota', 'Reese', 'Parker',
  'Emerson', 'Kai', 'Nova', 'Milo', 'Iris', 'Luca', 'Theo', 'Ivy', 'Owen', 'Hazel', 'Leo', 'Ruby', 'Finn', 'Maya', 'Zara', 'Eli', 'Nico', 'Juno', 'Remy', 'Sage'];
const BULLY_NAMES = ['Brick', 'Knuckles', 'Smash', 'Vex', 'Grim', 'Tank', 'Spike', 'Rocco', 'Crusher', 'Duke', 'Slick', 'Boulder'];
const SUBJECTS = ['Math', 'Science', 'Dragon Lore', 'Geography', 'English', 'History'];
const STUDENT_TIPS = ['Read every answer before you pick!', 'In math, check your work twice.', 'Dragons hatch from eggs, obviously.',
  'The Pacific is the biggest ocean.', 'Water boils at 100°C at sea level.', 'A noun is a person, place or thing.', 'Bullies hate it when you stick together.'];

// Quiz bank: q, answers, c = index of the correct answer
const QUESTIONS = {
  Science: [
    ['What planet is known as the Red Planet?', ['Venus', 'Mars', 'Jupiter', 'Saturn'], 1],
    ['What do plants need to make food from sunlight?', ['Photosynthesis', 'Digestion', 'Erosion', 'Gravity'], 0],
    ['At what temperature does water boil (sea level)?', ['50°C', '90°C', '100°C', '150°C'], 2],
    ['What gas do humans breathe in to live?', ['Carbon dioxide', 'Oxygen', 'Helium', 'Nitrogen'], 1],
    ['What is the center of an atom called?', ['Nucleus', 'Electron', 'Shell', 'Cell'], 0],
    ['Which organ pumps blood around the body?', ['Lungs', 'Brain', 'Heart', 'Liver'], 2],
    ['What force pulls things down to Earth?', ['Magnetism', 'Friction', 'Gravity', 'Wind'], 2],
    ['What is H2O?', ['Salt', 'Water', 'Air', 'Gold'], 1],
    ['Which is the closest star to Earth?', ['The Sun', 'Polaris', 'Sirius', 'The Moon'], 0],
    ['What do bees make?', ['Milk', 'Silk', 'Honey', 'Wax only'], 2],
  ],
  'Dragon Lore': [
    ['Which tribe lives in the sea in this game?', ['MudWings', 'SeaWings', 'SkyWings', 'IceWings'], 1],
    ['What does an IceWing breath do?', ['Burns', 'Freezes', 'Poisons', 'Heals'], 1],
    ['Which dragons turn invisible (camouflage)?', ['RainWings', 'SandWings', 'MudWings', 'SkyWings'], 0],
    ['MudWing mud makes you…', ['Faster', 'Slower & blurry', 'Invisible', 'Stronger'], 1],
    ['SkyWings in the desert hide…', ['Gold', 'Fire traps', 'Eggs', 'Water'], 1],
    ['What do dragons hatch from?', ['Cocoons', 'Eggs', 'Seeds', 'Clouds'], 1],
    ['Which tribe has a poison tail barb?', ['SandWings', 'SeaWings', 'IceWings', 'SilkWings'], 0],
    ['How many queens must you defeat for peace?', ['1', '2', '3', '10'], 2],
  ],
  Geography: [
    ['What is the largest ocean?', ['Atlantic', 'Indian', 'Arctic', 'Pacific'], 3],
    ['What is the capital of Canada?', ['Toronto', 'Vancouver', 'Ottawa', 'Montreal'], 2],
    ['Which continent is Egypt in?', ['Asia', 'Africa', 'Europe', 'South America'], 1],
    ['What is the longest river in the world?', ['Nile', 'Amazon', 'Fraser', 'Thames'], 0],
    ['Which is the biggest country by area?', ['Canada', 'USA', 'Russia', 'China'], 2],
    ['How many continents are there?', ['5', '6', '7', '8'], 2],
    ['What is the tallest mountain on Earth?', ['K2', 'Everest', 'Kilimanjaro', 'Denali'], 1],
    ['Which province is Vancouver in?', ['Alberta', 'Ontario', 'British Columbia', 'Quebec'], 2],
  ],
  English: [
    ['Which word is a noun?', ['Run', 'Happy', 'Dragon', 'Quickly'], 2],
    ['Which word is a verb?', ['Jump', 'Blue', 'Table', 'Soft'], 0],
    ['What is the plural of "mouse"?', ['Mouses', 'Mice', 'Meese', 'Mousies'], 1],
    ['Which is spelled correctly?', ['Recieve', 'Receive', 'Receeve', 'Riceive'], 1],
    ['What is the opposite of "ancient"?', ['Old', 'Modern', 'Huge', 'Dusty'], 1],
    ['Which word is an adjective?', ['Slowly', 'Brave', 'Swim', 'Castle'], 1],
    ['"Their / There / They\'re": ___ going to school.', ['Their', 'There', "They're", 'Thier'], 2],
  ],
  History: [
    ['Who were the first people to live in Canada?', ['Vikings', 'Indigenous peoples', 'Romans', 'Pirates'], 1],
    ['The pyramids were built in…', ['Egypt', 'France', 'Japan', 'Mexico only'], 0],
    ['Knights lived mostly in the…', ['Stone Age', 'Middle Ages', 'Space Age', 'Ice Age'], 1],
    ['What did people use before light bulbs?', ['Phones', 'Candles', 'Lasers', 'TVs'], 1],
    ['In what year did Canada become a country?', ['1492', '1867', '1967', '2001'], 1],
    ['Who built castles to protect kingdoms?', ['Kings & lords', 'Astronauts', 'Cowboys', 'Robots'], 0],
  ],
};

// ================= GEAR & ITEMS =================
// Equipment slots: weapon, armor (has durability), offhand (shield or other thing)
const ITEMS = {
  potion: { name: 'Healing Potion', icon: '🧪', desc: 'Heal 25 HP (you or an ally)', target: 'ally', price: 20 },
  mana:   { name: 'Mana Potion', icon: '🔷', desc: '+15 MP', target: 'self', price: 20 },
  herb:   { name: 'Cleansing Herb', icon: '🌿', desc: 'Removes burn, freeze, poison, blur…', target: 'ally', price: 15 },
  bomb:   { name: 'Fire Bomb', icon: '💣', desc: 'Throw at an enemy: 3d6 damage (range 5)', target: 'enemy', price: 30 },
  scale:  { name: 'Dragon Scale', icon: '🐲', desc: 'Gain 15 shield', target: 'self', price: 35 },
  clover: { name: 'Lucky Clover', icon: '🍀', desc: 'Inspired for 3 turns', target: 'self', price: 25 },
  elixir: { name: 'Phoenix Elixir', icon: '🪶', desc: 'Revive a fallen ally at 50% HP (or full heal)', target: 'ally', dead: true, price: 80 },
  repair: { name: 'Repair Kit', icon: '🔧', desc: 'Fix ALL your gear: +15 durability on each piece', target: 'self', price: 25 },
  cocoa:  { name: 'Hot Cocoa', icon: '☕', desc: 'Heal 30 HP and thaw out (removes freeze and slow)', target: 'ally', price: 30 },
  tpstone: { name: 'Teleport Stone', icon: '💫', desc: 'After a fight: teleport to the Peaceful Village, then come right back', target: 'self', price: 60 },
  ticket: { name: 'Wheel Ticket', icon: '🎟️', desc: 'Spin the Wheel of Fortune for free!', target: 'self', price: 25 },
  treat:  { name: 'Dragon Treat', icon: '🍖', desc: 'Feed your pet dragon: +1 level (max 5)', target: 'self', price: 40 },
  egg_guard:  { name: 'Guardian Dragon Egg', icon: '🥚', desc: 'Hatches a Guardian dragon: gives you bonus HP', target: 'self', price: 120, egg: 'guard' },
  egg_fury:   { name: 'Fury Dragon Egg', icon: '🥚', desc: 'Hatches a Fury dragon: gives you bonus damage', target: 'self', price: 120, egg: 'fury' },
  egg_battle: { name: 'Battle Dragon Egg', icon: '🥚', desc: 'Hatches a Battle dragon that fights with you', target: 'self', price: 140, egg: 'battle' },
  // weapons (+dmg to every attack, +hit)
  w_dagger: { name: 'Iron Dagger', icon: '🗡️', slot: 'weapon', dmg: 2, hit: 1, dur: 30, price: 40, desc: '+2 damage, +1 hit' },
  w_sword:  { name: 'Steel Sword', icon: '⚔️', slot: 'weapon', dmg: 4, hit: 1, dur: 40, price: 90, desc: '+4 damage, +1 hit' },
  w_staff:  { name: 'Crystal Staff', icon: '🪄', slot: 'weapon', dmg: 3, hit: 2, mp: 10, dur: 35, price: 100, desc: '+3 damage, +2 hit, +10 max MP' },
  w_axe:    { name: 'Dragonbone Axe', icon: '🪓', slot: 'weapon', dmg: 6, hit: 0, dur: 45, price: 160, desc: '+6 damage' },
  w_laser:  { name: 'Laser Sword', icon: '🔆', slot: 'weapon', dmg: 8, hit: 2, dur: 60, price: 300, desc: '+8 damage, +2 hit (from the future!)' },
  // armor (+armor class, durability goes down when you get hit)
  a_cloth:  { name: 'Cloth Tunic', icon: '👕', slot: 'armor', ac: 1, dur: 12, price: 10, desc: '+1 armor' },
  a_leather:{ name: 'Leather Armor', icon: '🦺', slot: 'armor', ac: 2, dur: 20, price: 50, desc: '+2 armor' },
  a_chain:  { name: 'Chain Mail', icon: '⛓️', slot: 'armor', ac: 4, dur: 30, price: 110, desc: '+4 armor' },
  a_scale:  { name: 'Dragon Scale Mail', icon: '🧥', slot: 'armor', ac: 6, dur: 40, price: 200, desc: '+6 armor' },
  // off-hand
  o_shield: { name: 'Wooden Shield', icon: '🛡️', slot: 'offhand', ac: 2, block: 0.15, dur: 35, price: 40, desc: '+2 armor, 15% block (half damage)' },
  o_tower:  { name: 'Tower Shield', icon: '🔰', slot: 'offhand', ac: 3, block: 0.25, dur: 50, price: 100, desc: '+3 armor, 25% block' },
  o_torch:  { name: 'Torch', icon: '🔥', slot: 'offhand', burn: 0.25, dur: 25, price: 30, desc: 'Your hits may set enemies on fire' },
  o_tome:   { name: 'Spell Tome', icon: '📕', slot: 'offhand', spell: 3, dur: 40, price: 80, desc: '+3 damage on Energy attacks' },
  o_charm:  { name: 'Lucky Charm', icon: '🧿', slot: 'offhand', hit: 3, dur: 40, price: 60, desc: '+3 hit chance' },
  // pants & boots (they also show on your hero!)
  p_cloth:   { name: 'Cloth Pants', icon: '👖', slot: 'pants', ac: 1, dur: 15, price: 15, color: '#3b5998', desc: '+1 armor' },
  p_leather: { name: 'Leather Pants', icon: '👖', slot: 'pants', ac: 2, dur: 25, price: 60, color: '#6b4a2a', desc: '+2 armor' },
  p_dragon:  { name: 'Dragonhide Pants', icon: '👖', slot: 'pants', ac: 3, hp: 10, dur: 45, price: 150, color: '#2e7d32', desc: '+3 armor, +10 max HP' },
  b_leather: { name: 'Leather Boots', icon: '👢', slot: 'boots', move: 1, dur: 20, price: 45, color: '#5a3418', desc: '+1 walk distance' },
  b_iron:    { name: 'Iron Boots', icon: '🥾', slot: 'boots', ac: 2, dur: 35, price: 70, color: '#7f8c8d', desc: '+2 armor' },
  b_swift:   { name: 'Swift Boots', icon: '👟', slot: 'boots', move: 2, dur: 30, price: 140, color: '#e74c3c', desc: '+2 walk distance' },
  // 🧰 tools you use from your bag
  t_net:     { name: 'Dragon Net', icon: '🕸️', desc: 'Throw at an enemy: it is Rooted and Slowed for 2 turns (range 5)', target: 'enemy', price: 35, tool: true },
  t_dynamite:{ name: 'Dynamite', icon: '🧨', desc: 'Throw at an enemy: 4d6 damage to it and everyone next to it (range 5)', target: 'enemy', price: 60, tool: true },
  t_firstaid:{ name: 'First Aid Kit', icon: '⛑️', desc: 'Heal the WHOLE team 20 HP', target: 'self', price: 55, tool: true },
  t_horn:    { name: 'War Horn', icon: '📯', desc: 'The WHOLE team is Inspired for 2 turns (in battle)', target: 'self', price: 50, tool: true },
  t_smoke:   { name: 'Smoke Pellet', icon: '☁️', desc: 'Hide in smoke: enemies miss you half the time for 2 turns (in battle)', target: 'self', price: 40, tool: true },
  t_hourglass:{ name: 'Magic Hourglass', icon: '⏳', desc: 'Turn back time: use it after your action to act AGAIN this turn', target: 'self', price: 110, tool: true },
  // food from Chef Gus
  pie:  { name: 'Berry Pie', icon: '🥧', desc: 'Heal 40 HP (you or an ally)', target: 'ally', price: 30 },
  stew: { name: 'Dragon Stew', icon: '🍲', desc: 'Heal 15 HP and Inspired for 3 turns', target: 'self', price: 35 },
  // power potions
  pot_speed: { name: 'Speed Potion', icon: '💨', desc: 'Speedy for 4 turns: +3 walk and +15% dodge', target: 'self', price: 35, buff: 'haste' },
  pot_str:   { name: 'Strength Potion', icon: '💪', desc: 'Strong for 4 turns: +5 damage on every hit', target: 'self', price: 35, buff: 'mighty' },
  pot_res:   { name: 'Resistance Potion', icon: '🪨', desc: 'Tough for 4 turns: take 4 less damage from every hit', target: 'self', price: 35, buff: 'tough' },
  // crafting materials
  ore: { name: 'Iron Ore', icon: '⛏️', desc: 'Crafting material (🛠️ Crafting)', mat: true, price: 15 },
  gem: { name: 'Magic Gem', icon: '💎', desc: 'Crafting material (🛠️ Crafting)', mat: true, price: 30 },
  // gear you can only CRAFT
  w_frost:   { name: 'Frost Blade', icon: '❄️', slot: 'weapon', dmg: 7, hit: 3, dur: 50, price: 260, desc: '+7 damage, +3 hit (crafted)' },
  w_dragon:  { name: 'Dragonfire Blade', icon: '🐉', slot: 'weapon', dmg: 11, hit: 3, dur: 70, price: 500, desc: '+11 damage, +3 hit (crafted)' },
  o_crown:   { name: 'Sea Crown', icon: '👑', slot: 'offhand', ac: 3, hit: 3, spell: 3, dur: 80, price: 400, desc: '+3 armor, +3 hit, +3 Energy damage (the SeaWing treasure)' },
  a_crystal: { name: 'Crystal Armor', icon: '💠', slot: 'armor', ac: 7, dur: 55, price: 320, desc: '+7 armor (crafted)' },
  // ⚔️ v4.9 THE ARMORY: weapons with powers. inflict = [status, turns, chance], splash = part of the damage also hits enemies next to the target
  w_spear:   { name: 'Hunter Spear', icon: '🔱', slot: 'weapon', dmg: 3, hit: 3, reach: 1, dur: 40, price: 90, from: '🛒 Blacksmith, chests', desc: '+3 damage, +3 hit. Close-up moves reach 1 square farther' },
  w_viper:   { name: 'Viper Fangs', icon: '🐍', slot: 'weapon', dmg: 4, hit: 2, inflict: ['poison', 3, 0.35], dur: 45, price: 140, from: '🛒 Blacksmith, chests', desc: '+4 damage, +2 hit. 35% to poison' },
  w_harp:    { name: 'Battle Harp', icon: '🎼', slot: 'weapon', dmg: 4, hit: 2, mp: 10, note: 1, dur: 45, price: 170, from: '🛒 Blacksmith', desc: '+4 damage, +2 hit, +10 max MP. 🎵 Musicians start every fight with 1 note' },
  w_bow:     { name: 'Storm Bow', icon: '🏹', slot: 'weapon', dmg: 5, hit: 3, crit: 2, dur: 45, price: 210, from: '🛒 Blacksmith, 🦾 Dr. Vex', desc: '+5 damage, +3 hit. CRITICAL hits happen more' },
  w_hammer:  { name: 'Thunder Hammer', icon: '🔨', slot: 'weapon', dmg: 6, hit: 1, inflict: ['stun', 1, 0.2], dur: 50, price: 240, from: '🛒 Frost Forge, 🌀 Rift Keepers', desc: '+6 damage, +1 hit. 20% to stun with lightning' },
  w_phoenix: { name: 'Phoenix Blade', icon: '🔥', slot: 'weapon', dmg: 8, hit: 2, inflict: ['burn', 2, 0.4], set: 'phoenix', dur: 60, price: 340, from: '🛠️ Crafting, ❤️ General Ruby', desc: '+8 damage, +2 hit. 40% to burn. (Phoenix set)' },
  w_scythe:  { name: 'Moonlight Scythe', icon: '🌙', slot: 'weapon', dmg: 8, hit: 1, drain: 0.2, dur: 60, price: 380, from: '🛠️ Crafting, 💚 General Emerald', desc: '+8 damage, +1 hit. Heals you for 20% of your damage' },
  w_blaster: { name: 'Vex Blaster', icon: '🦾', slot: 'weapon', dmg: 9, hit: 4, inflict: ['melt', 2, 0.3], dur: 65, price: 420, from: '🦾 Dr. Vex', desc: '+9 damage, +4 hit. 30% to melt with acid' },
  w_rift:    { name: 'Rift Cutter', icon: '🌀', slot: 'weapon', dmg: 10, hit: 3, splash: 0.4, set: 'rift', dur: 70, price: 480, from: '🌀 Rift Keepers', desc: '+10 damage, +3 hit. 40% of the damage also hits enemies next to your target. (Rift set)' },
  w_star:    { name: 'Star Crystal Sword', icon: '🌠', slot: 'weapon', dmg: 13, hit: 4, crit: 1, set: 'star', dur: 90, price: 700, from: '🖤 General Obsidian', desc: '+13 damage, +4 hit, more CRITICAL hits. The strongest weapon! (Star set)' },
  // 🛡️ armor with powers. thorns = damage back, evade = extra dodge, immune = statuses that can't hurt you, regen = HP every turn, warp = chance a hit vanishes
  a_robe:    { name: 'Wizard Robe', icon: '👘', slot: 'armor', ac: 2, mp: 15, plate: '#5b3cc4', dur: 25, price: 110, from: '🛒 Blacksmith, chests', desc: '+2 armor, +15 max MP' },
  a_shadow:  { name: 'Shadow Cloak', icon: '🦇', slot: 'armor', ac: 3, evade: 0.1, plate: '#2d2640', dur: 35, price: 170, from: '🛒 Blacksmith, chests', desc: '+3 armor, +10% dodge' },
  a_spike:   { name: 'Spiked Armor', icon: '🦔', slot: 'armor', ac: 4, thorns: 5, plate: '#7d5a3c', dur: 40, price: 190, from: '🛒 Blacksmith, 🌀 Rift Keepers', desc: '+4 armor. Enemies that hit you up close take 5 damage' },
  a_frost:   { name: 'Frostguard Armor', icon: '🧊', slot: 'armor', ac: 6, immune: ['freeze', 'slow'], plate: '#8fd8f5', dur: 50, price: 300, from: '🛠️ Crafting, 💙 General Sapphire', desc: '+6 armor. You can\'t be frozen or slowed' },
  a_phoenix: { name: 'Phoenix Plate', icon: '☀️', slot: 'armor', ac: 7, regen: 4, immune: ['burn'], plate: '#ff7a1a', set: 'phoenix', dur: 60, price: 400, from: '🛠️ Crafting', desc: '+7 armor. Heals 4 HP every turn, and you can\'t be burned. (Phoenix set)' },
  a_general: { name: 'Crystal General Armor', icon: '💎', slot: 'armor', ac: 8, hp: 20, plate: '#ffc93c', dur: 65, price: 450, from: '💛 General Topaz', desc: '+8 armor, +20 max HP' },
  a_rift:    { name: 'Rift Armor', icon: '🌌', slot: 'armor', ac: 8, warp: 0.15, plate: '#4a148c', set: 'rift', dur: 70, price: 500, from: '🌀 Rift Keepers', desc: '+8 armor. 15% of hits vanish into a rift. (Rift set)' },
  a_star:    { name: 'Star Crystal Armor', icon: '🌟', slot: 'armor', ac: 10, hp: 25, thorns: 6, plate: '#7df9ff', set: 'star', dur: 90, price: 750, from: '🦾 Vex Mega-Saucer', desc: '+10 armor, +25 max HP. Enemies that hit you up close take 6 damage. The strongest armor! (Star set)' },
};
// ✨ wear the weapon AND the armor of the same set for a bonus
const GEAR_SETS = { phoenix: { name: 'Phoenix Set', icon: '🔥' }, rift: { name: 'Rift Set', icon: '🌀' }, star: { name: 'Star Crystal Set', icon: '💎' } };
const SET_BONUS = { dmg: 3, ac: 2 };
Object.entries({ a_leather: '#8b5a2b', a_chain: '#9aa5ad', a_scale: '#2e8b57', a_crystal: '#7de0ff' }).forEach(([k, c]) => { ITEMS[k].plate = c; });
// 🎁 Story 2 bosses drop special gear for every hero
const BOSS_GEAR = {
  genBoss: { 1: ['w_phoenix'], 2: ['a_frost'], 3: ['w_scythe'], 4: ['a_general'], 5: ['w_star'] },
  vexBoss: { 1: ['w_bow'], 2: ['w_blaster'], 3: ['w_blaster'], 4: ['a_general'], 5: ['a_star'] },
  riftBoss: { 1: ['a_spike'], 2: ['w_hammer'], 3: ['w_rift'], 4: ['a_rift'], 5: ['w_rift'], 6: ['a_rift'] },
};
// 🛠️ CRAFTING: put items together to make something better
const CRAFTS = [
  { out: 'pot_speed', need: { herb: 1, mana: 1 } },
  { out: 'pot_str', need: { potion: 1, bomb: 1 } },
  { out: 'pot_res', need: { potion: 1, scale: 1 } },
  { out: 'elixir', need: { potion: 2, gem: 1 } },
  { out: 't_firstaid', need: { potion: 1, herb: 1 } },
  { out: 't_dynamite', need: { bomb: 1, ore: 1 } },
  { out: 'w_sword', need: { w_dagger: 1, ore: 2 } },
  { out: 'o_tower', need: { o_shield: 1, ore: 2 } },
  { out: 'b_swift', need: { b_leather: 1, gem: 1 } },
  { out: 'w_frost', need: { w_sword: 1, gem: 2, ore: 1 } },
  { out: 'a_crystal', need: { a_chain: 1, gem: 2, ore: 2 } },
  { out: 'w_dragon', need: { w_axe: 1, scale: 2, gem: 2 } },
  { out: 'w_phoenix', need: { w_sword: 1, bomb: 2, gem: 2 } },
  { out: 'w_scythe', need: { w_axe: 1, elixir: 1, gem: 2 } },
  { out: 'a_frost', need: { a_chain: 1, mana: 2, gem: 2 } },
  { out: 'a_phoenix', need: { a_scale: 1, elixir: 1, gem: 2 } },
];
const EMOTES = ['👋', '😂', '😡', '😮', '👍', '😎', '💪', 'GG'];
const RIDE_LVL = 3; // your dragon must be this level to ride it
const iid = e => e ? String(e).split(/[:*]/)[0] : null;        // inventory entry -> item id ("a_chain:17" -> "a_chain", "potion*3" -> "potion")
// 📦 STACKING: the same items share one slot (up to 5). "potion*3" = 3 potions in one slot. Gear never stacks.
const STACK_MAX = 5;
const icount = e => { if (!e) return 0; const m = String(e).match(/\*(\d+)$/); return m ? Math.max(1, +m[1]) : 1; };
const stackable = id => { const I = ITEMS[id]; return !!I && !I.slot && !I.dur; };
const withCount = (id, n) => n > 1 ? id + '*' + n : id;
function invAdd(inv, e) { // put an entry in the bag (fills stacks first). false = no room (nothing is added)
  const id = iid(e); let n = icount(e);
  if (!stackable(id)) { const j = inv.indexOf(null); if (j < 0) return false; inv[j] = e; return true; }
  const room = inv.reduce((r, x) => r + (!x ? STACK_MAX : iid(x) === id ? STACK_MAX - icount(x) : 0), 0);
  if (room < n) return false;
  for (let i = 0; i < inv.length && n > 0; i++) if (inv[i] && iid(inv[i]) === id && icount(inv[i]) < STACK_MAX) { const c = Math.min(STACK_MAX - icount(inv[i]), n); inv[i] = withCount(id, icount(inv[i]) + c); n -= c; }
  for (let i = 0; i < inv.length && n > 0; i++) if (!inv[i]) { const c = Math.min(STACK_MAX, n); inv[i] = withCount(id, c); n -= c; }
  return true;
}
function invTake(inv, slot, n = 1) { const e = inv[slot]; if (!e) return null; const c = icount(e); inv[slot] = c > n ? withCount(iid(e), c - n) : null; return iid(e); }
function invCounts(inv) { const h = {}; inv.forEach(e => { if (e) h[iid(e)] = (h[iid(e)] || 0) + icount(e); }); return h; }
function invRemove(inv, id, n) { for (let i = 0; i < inv.length && n > 0; i++) if (inv[i] && iid(inv[i]) === id) { const c = Math.min(n, icount(inv[i])); invTake(inv, i, c); n -= c; } }
function canGive(inv, id) { return inv.includes(null) || (stackable(id) && inv.some(e => e && iid(e) === id && icount(e) < STACK_MAX)); }
const idur = e => { const p = String(e).split(':'); return p[1] != null ? +p[1] : (ITEMS[p[0]] && ITEMS[p[0]].dur) || 0; };
const BAGS = { bag_small: { name: 'Leather Backpack', icon: '🎒', price: 60, slots: 5, desc: '+5 inventory slots' },
               bag_big: { name: "Adventurer's Pack", icon: '🧳', price: 100, slots: 10, desc: '+10 inventory slots' } };
const START_SLOTS = 12, MAX_SLOTS = 25, START_GOLD = 30;
const SLOT_EVERY = 3, QUEEN_POUCH = 2; // +1 bag slot every 3 levels, +2 for every queen you beat
const GOLD_PER_KILL = [15, 30], GOLD_PER_QUEEN = 100;
const CHEST_EXTRA = ['t_net', 't_dynamite', 't_firstaid', 't_horn', 't_smoke', 't_hourglass', 'p_cloth', 'p_leather', 'b_leather', 'b_iron', 'pie', 'stew', 'w_sword', 'a_chain', 'w_spear', 'w_viper', 'a_robe', 'a_shadow', 'b_swift', 'gem', 'gem', 'ore', 'ore', 'pot_speed', 'pot_str', 'pot_res'];
const LOOT_TABLE = ['pot_speed', 'pot_str', 'pot_res', 'ore', 'gem', 'potion', 'potion', 'potion', 'mana', 'mana', 'herb', 'herb', 'bomb', 'scale', 'clover', 'elixir', 'repair', 'ticket', 'w_dagger', 'o_shield', 'a_leather'];

// ================= PET DRAGONS =================
const PETS = {
  guard:  { name: 'Guardian', tribe: 'ice', desc: '+8 max HP per level' },
  fury:   { name: 'Fury', tribe: 'sky', desc: '+1 damage +1 per level' },
  battle: { name: 'Battle', tribe: 'night', desc: 'Attacks a nearby enemy every turn (1d6 + 2×level)' },
};
const PET_NAMES = ['Ember', 'Frost', 'Shadow', 'Pebble', 'Sparky', 'Nibbles', 'Comet', 'Biscuit', 'Storm', 'Mochi'];
const PET_MAX = 5;

// ================= VILLAGE =================
// house = [x, y, roof color] (2x2 building), npc stands at x,y
const VILLAGE_NPCS = [
  { role: 'inn', name: 'Innkeeper Rosa', icon: '🛏️', shirt: '#c0392b', x: 2, y: 2, house: [1, 0, '#a0412d'], sign: 'Inn', greet: 'Welcome, heroes! Rest here — healing is free.' },
  { role: 'store', name: 'Shopkeeper Bram', icon: '🧪', shirt: '#27ae60', x: 5, y: 2, house: [5, 0, '#2e7d4f'], sign: 'General Store', greet: 'Potions, bombs, tickets… I have it all!',
    goods: ['potion', 'mana', 'herb', 'pot_speed', 'pot_str', 'pot_res', 'bomb', 't_dynamite', 't_net', 't_firstaid', 't_horn', 't_smoke', 't_hourglass', 'scale', 'clover', 'elixir', 'repair', 'tpstone', 'ticket', 'ore', 'gem'] },
  { role: 'bags', name: 'Bag Maker Wren', icon: '🎒', shirt: '#8e44ad', x: 9, y: 2, house: [9, 0, '#6b4c9a'], sign: 'Bag Maker', greet: 'Out of space? My backpacks hold more!', goods: ['bag_small', 'bag_big'] },
  { role: 'smith', name: 'Blacksmith Hilda', icon: '⚒️', shirt: '#34495e', x: 2, y: 6, house: [1, 7, '#3d6e9e'], sign: 'Blacksmith', greet: 'Weapons, armor, shields — and I fix broken armor!',
    goods: ['w_dagger', 'w_sword', 'w_spear', 'w_staff', 'w_viper', 'w_axe', 'w_harp', 'w_bow', 'a_leather', 'a_robe', 'a_chain', 'a_shadow', 'a_spike', 'a_scale', 'o_shield', 'o_tower', 'o_torch', 'o_tome', 'o_charm', 'p_cloth', 'p_leather', 'p_dragon', 'b_leather', 'b_iron', 'b_swift'], repair: true },
  { role: 'dragon', name: 'Dragon Keeper Ash', icon: '🥚', shirt: '#b9770e', x: 6, y: 6, house: [5, 7, '#b9770e'], sign: 'Dragon Nest', greet: 'Hatch a baby dragon, or let me train yours!',
    goods: ['egg_guard', 'egg_fury', 'egg_battle', 'treat'], train: true },
  { role: 'wheel', name: 'Wheel Master Zed', icon: '🎡', shirt: '#d4ac0d', x: 10, y: 6, house: [9, 7, '#d4ac0d'], sign: 'Wheel of Fortune', greet: 'Step right up! 25 gold a spin!', wheel: true },
  { role: 'trader', name: 'Trader Pip', icon: '💰', shirt: '#16a085', x: 11, y: 3, stall: [11, 2, '#16a085'], sign: 'Sell Stall', greet: 'I buy ANYTHING! Sell me your loot — fair prices!', sellAll: true },
  { role: 'chef', name: 'Chef Gus', icon: '👨‍🍳', shirt: '#ecf0f1', x: 8, y: 5, stall: [8, 6, '#c0392b'], sign: 'Kitchen', greet: 'Hungry, hero? My cooking fixes everything!', goods: ['pie', 'stew'], hire: 'gus' },
  { role: 'base', name: 'Your Base', icon: '🏠', shirt: '#d35400', x: 12, y: 5, house: [12, 6, '#d35400'], sign: 'Your Base', greet: 'Home sweet home! Your boss trophies go on the shelf — and you can buy furniture.' },
];
// 🧳 the traveling trader shows up on every map: sell your loot, buy the basics
const MERCHANT = { name: 'Trader Tibbs', icon: '🧳', shirt: '#8e5a2b', greet: 'Psst! Traveling trader here. I buy ANYTHING — and I sell the basics. No need to walk over, just shout!',
  goods: ['potion', 'mana', 'herb', 'repair', 'treat', 't_net', 't_firstaid', 't_dynamite'] };
// ❄️ FROSTHOLM has its own people, shops and layout (a round plaza around a frozen pond, log cabins)
const FROST_NPCS = [
  { role: 'inn', name: 'Elder Frida', icon: '🔥', shirt: '#2980b9', x: 1, y: 2, house: [1, 0, '#8e3b2a'], sign: 'Warm Lodge', greet: 'Come in, come in! Sit by the fire — a warm night\'s rest heals everything.' },
  { role: 'store', name: 'Ice Fisher Nils', icon: '🎣', shirt: '#16a085', x: 4, y: 2, house: [4, 0, '#2e6d8e'], sign: 'Fishing Hut', greet: 'Fresh from under the ice! Potions, gems… and Teleport Stones for long trips.',
    goods: ['potion', 'mana', 'herb', 'pot_res', 'pot_speed', 't_dynamite', 't_net', 't_firstaid', 't_horn', 't_hourglass', 'scale', 'elixir', 'repair', 'tpstone', 'ticket', 'gem', 'ore'] },
  { role: 'bags', name: 'Furrier Olga', icon: '🧶', shirt: '#a04000', x: 10, y: 2, house: [10, 0, '#6b4c9a'], sign: 'Fur & Packs', greet: 'Warm fur backpacks! They hold more AND keep your snacks from freezing.', goods: ['bag_small', 'bag_big'] },
  { role: 'smith', name: 'Blacksmith Bjorn', icon: '🔨', shirt: '#2c3e50', x: 1, y: 6, house: [1, 7, '#4a5a6a'], sign: 'Frost Forge', greet: 'My forge never goes cold! Ice blades, crystal armor — and I fix ANY gear.',
    goods: ['w_sword', 'w_axe', 'w_bow', 'w_hammer', 'w_frost', 'a_chain', 'a_shadow', 'a_spike', 'a_scale', 'a_crystal', 'o_tower', 'o_charm', 'p_dragon', 'b_iron', 'b_swift'], repair: true },
  { role: 'dragon', name: 'Sled-Dragon Inga', icon: '🛷', shirt: '#b9770e', x: 4, y: 6, house: [4, 7, '#7a5a2a'], sign: 'Dragon Stables', greet: 'My snow dragons pull sleds all day! Want an egg — or should I train your dragon?',
    goods: ['egg_guard', 'egg_fury', 'egg_battle', 'treat'], train: true },
  { role: 'wheel', name: 'Lucky Lars', icon: '🔮', shirt: '#7d3c98', x: 10, y: 6, house: [10, 7, '#5b2c6f'], sign: 'Snow Globe Wheel', greet: 'Shake the snow globe, spin the wheel! 25 gold a spin!', wheel: true },
  { role: 'trader', name: 'Fur Trader Sven', icon: '🦌', shirt: '#6e4a2a', x: 12, y: 3, stall: [12, 2, '#a04000'], sign: 'Trading Post', greet: 'I trade for anything — even old socks! Sell me your loot.', sellAll: true },
  { role: 'chef', name: 'Cocoa Mae', icon: '☕', shirt: '#e8d7b0', x: 8, y: 2, stall: [8, 1, '#c0392b'], sign: 'Cocoa Cart', greet: 'Hot cocoa! It warms you up AND thaws you out if you get frozen!', goods: ['cocoa', 'stew', 'pie'] },
  { role: 'base', name: 'Your Winter Cabin', icon: '🏠', shirt: '#d35400', x: 12, y: 5, house: [12, 6, '#d35400'], sign: 'Your Base', greet: 'Your cozy winter cabin! Same trophies, same furniture — it\'s your base, wherever you go.' },
];
const FROST_DECOR = [[6, 4, 'icepond'], [7, 4, 'icepond'], [6, 5, 'icepond'], [7, 5, 'icepond'], [13, 0, 'pine'], [7, 0, 'pine'], [13, 8, 'snowman'], [7, 8, 'pine'],
  [0, 3, 'lantern'], [0, 5, 'lantern'], [13, 1, 'lantern'], [13, 5, 'lantern'], [0, 1, 'snowman'], [12, 0, 'icestatue']];
function villageNpcsOf(M) { return M && M.npcKey === 'frost' ? FROST_NPCS : VILLAGE_NPCS; }
const WHEEL_COST = 25;
const WHEEL = [
  { label: '50 gold', color: '#f1c40f', gold: 50, w: 3 },
  { label: '2 Potions', color: '#e74c3c', items: ['potion', 'potion'], w: 3 },
  { label: 'Dragon Egg!', color: '#9b59b6', egg: true, w: 1 },
  { label: 'Nothing', color: '#7f8c8d', w: 3 },
  { label: '150 gold', color: '#f39c12', gold: 150, w: 1 },
  { label: 'Steel Sword', color: '#3498db', items: ['w_sword'], w: 1 },
  { label: 'Mana + Herb', color: '#1abc9c', items: ['mana', 'herb'], w: 2 },
  { label: 'Phoenix Elixir', color: '#e67e22', items: ['elixir'], w: 1 },
  { label: 'Repair Kit', color: '#95a5a6', items: ['repair'], w: 2 },
  { label: 'Dragon Treat', color: '#d35400', items: ['treat'], w: 2 },
];

// ---------- HERO LOOKS (chosen by the player, not the class) ----------
const LOOK_OPTS = {
  gender: [['boy', '👦 Boy'], ['girl', '👧 Girl']],
  skin: ['#ffe0c2', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#5c3a1e', '#b8e0b0', '#c9b8f0'],
  hairColor: ['#1b1b1b', '#5a3825', '#a0522d', '#e8c45c', '#f2f2f2', '#d9433b', '#3b7dd8', '#e05fb4', '#4caf50', '#8e44ad'],
  hair: [['short', 'Short'], ['spiky', 'Spiky'], ['curly', 'Curly'], ['long', 'Long'], ['ponytail', 'Ponytail'], ['pigtails', 'Pigtails'], ['bun', 'Bun'], ['mohawk', 'Mohawk'], ['bald', 'Bald']],
  outfit: ['#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#16a085', '#2980b9', '#8e44ad', '#e84393', '#34495e', '#ecf0f1', '#6d4c41', '#111111'],
  tex: [['none', 'None'], ['stripes', '〰️ Stripes'], ['spots', '🔵 Spots'], ['scales', '🐉 Scales'], ['stars', '⭐ Stars'], ['flames', '🔥 Flames'], ['checker', '🏁 Checker'], ['zigzag', '⚡ Zigzag'], ['camo', '🌿 Camo'], ['metal', '🛡️ Metal'], ['glow', '✨ Glow'], ['rainbow', '🌈 Rainbow'], ['galaxy', '🌌 Galaxy']],
  texColor: ['#ffd700', '#ffffff', '#111111', '#e74c3c', '#ff7a1a', '#2ecc71', '#3498db', '#7df9ff', '#9b59b6', '#ff6bd6'],
  hat: [['none', 'None'], ['wizard', '🧙 Wizard hat'], ['helmet', '⛑️ Helmet'], ['hood', 'Hood'], ['cap', '🧢 Cap'], ['crown', '👑 Crown'], ['bow', '🎀 Bow'], ['horns', '😈 Horns'], ['cat', '🐱 Cat ears']],
};
function defaultLook(gender) {
  return gender === 'girl' ? { gender: 'girl', skin: '#f1c27d', hairColor: '#5a3825', hair: 'ponytail', outfit: '#e84393', hat: 'none', tex: 'none', texColor: '#ffd700' }
    : { gender: 'boy', skin: '#f1c27d', hairColor: '#1b1b1b', hair: 'short', outfit: '#2980b9', hat: 'none', tex: 'none', texColor: '#ffd700' };
}
function cleanLook(l) {
  const d = defaultLook(l && l.gender === 'girl' ? 'girl' : 'boy'), out = { ...d };
  if (!l) return out;
  const ok = (k, v) => LOOK_OPTS[k].some(o => (Array.isArray(o) ? o[0] : o) === v);
  for (const k in d) if (ok(k, l[k])) out[k] = l[k];
  if (validDrawn(l.drawn)) out.drawn = l.drawn;
  if (validTex(l.texImg)) { out.texImg = l.texImg; if (l.tex === 'img') out.tex = 'img'; }
  return out;
}
// 🎨 a hero you drew yourself: a tiny 24x32 PNG picture
const DRAW_W = 24, DRAW_H = 32;
// 🎨 an uploaded texture: a tiny 32x32 PNG pattern
function validTex(d) { return typeof d === 'string' && d.length < 9000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(d); }
function validDrawn(d) { return typeof d === 'string' && d.length < 12000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(d);
}


// ---------- harder test questions (later days) ----------
const HARD_QUESTIONS = {
  Science: [
    ['What gas do plants take in from the air?', ['Oxygen', 'Carbon dioxide', 'Helium', 'Nitrogen'], 1],
    ['What is the center of an atom called?', ['Nucleus', 'Electron', 'Shell', 'Membrane'], 0],
    ['Which organ pumps blood around your body?', ['Lungs', 'Liver', 'Heart', 'Kidney'], 2],
    ['What force pulls things toward Earth?', ['Magnetism', 'Friction', 'Gravity', 'Static'], 2],
    ['What is H2O?', ['Salt', 'Water', 'Air', 'Sugar'], 1],
    ['What part of the cell holds the DNA?', ['Nucleus', 'Cell wall', 'Ribosome', 'Vacuole'], 0] ],
  'Dragon Lore': [
    ['Which tribe can breathe underwater?', ['SkyWings', 'SeaWings', 'SandWings', 'MudWings'], 1],
    ['Which tribe can change its scale colors?', ['RainWings', 'IceWings', 'NightWings', 'HiveWings'], 0],
    ['Which tribe has a poison barb on its tail?', ['MudWings', 'SilkWings', 'SandWings', 'LeafWings'], 2],
    ['Which tribe has four wings?', ['SilkWings', 'SkyWings', 'SeaWings', 'IceWings'], 0],
    ['Whose frost breath can freeze you solid?', ['RainWings', 'IceWings', 'MudWings', 'SandWings'], 1] ],
  Geography: [
    ['What is the longest river in the world?', ['Amazon', 'Nile', 'Mississippi', 'Yangtze'], 1],
    ['Which is the smallest continent?', ['Europe', 'Antarctica', 'Australia', 'South America'], 2],
    ['What is the capital of Canada?', ['Toronto', 'Vancouver', 'Montreal', 'Ottawa'], 3],
    ['Mount Everest is in which mountain range?', ['Alps', 'Andes', 'Himalayas', 'Rockies'], 2],
    ['Which ocean is the deepest?', ['Atlantic', 'Pacific', 'Indian', 'Arctic'], 1] ],
  English: [
    ['Which word is an ADVERB?', ['Quickly', 'Quick', 'Quicken', 'Quickness'], 0],
    ['What is a simile?', ['A comparison using like or as', 'A rhyme', 'A question', 'A very long word'], 0],
    ['Which is spelled correctly?', ['Recieve', 'Receive', 'Receeve', 'Riceive'], 1],
    ['What is the plural of "mouse"?', ['Mouses', 'Mice', 'Mouse', 'Meese'], 1],
    ['"Their", "there" and "they\'re" are called…', ['Synonyms', 'Antonyms', 'Homophones', 'Verbs'], 2] ],
  History: [
    ['Who was the first President of the United States?', ['Abraham Lincoln', 'George Washington', 'Thomas Jefferson', 'John Adams'], 1],
    ['Which ancient people built the pyramids of Giza?', ['Romans', 'Greeks', 'Egyptians', 'Vikings'], 2],
    ['In what year did humans first land on the Moon?', ['1959', '1969', '1979', '1989'], 1],
    ['What wall was built to protect ancient China?', ["Hadrian's Wall", 'The Great Wall', 'Berlin Wall', 'Stone Wall'], 1],
    ['Who invented the light bulb (most famously)?', ['Thomas Edison', 'Isaac Newton', 'Albert Einstein', 'Galileo'], 0] ],
};

// ---------- what students and bullies say when you talk to them ----------
const TALK = {
  studentPet: ['Whoa, is {pet} a REAL dragon?! Can I pet it?', 'What kind of dragon is {pet}? Does it breathe fire?', 'Does {pet} do homework? Asking for a friend.', 'Where did you get {pet}? I want one so bad!'],
  studentNoPet: ['Do you have a dragon? Everyone from the past rides dragons, right?', 'You came from the past? Did you see any dragons there?', 'If you had a dragon, I bet it would be the coolest one ever.'],
  bullyPet: ["Nice lizard, nerd. Bet {pet} can't even fly.", 'Hand over {pet}, or else!', 'Is {pet} supposed to be scary? HA!'],
  bullyNoPet: ["No dragon? You're even weaker than you look!", "Where's your dragon, time-traveler? Scared?", "Heard you fight dragons. You don't even HAVE one!"],
  rumorEarly: ['My cousin says something is going to ATTACK the school on Day 4…', 'Did you hear? Something big is coming on Day 4. Something with WINGS.', 'The teachers are whispering about Day 4. Nobody will say why.'],
  rumorDay4: ["It's Day 4… I saw giant wings outside the window!", 'Something is attacking TODAY! Stay away from the windows!', 'Dragons in the hallway?! I KNEW the rumors were true!'],
  rumorDay5: ['Tonight feels weird… I hear roaring from the front doors.', 'Whatever attacked yesterday is coming back. I can feel it.', "Don't fall asleep tonight. Please."],
  bullyRumor: ["Even I'm not messing around on Day 4. Something's coming.", 'Day 4, nerd. Hope your dragon friends are ready.', 'You hear the roaring at night? …Yeah, me neither.'],
};


// ---------- DIFFICULTY ----------
// hp: enemies are this many times tougher · dmg: enemy damage × · hit: enemy accuracy bonus · reward: XP & gold ×
// ================= STORY PART 2 =================
const AIR_MAX = 6; // underwater: turns of air before you start drowning
// 🤝 companions: friends who join your team (the computer plays them)
const COMPANIONS = {
  gus:     { name: 'Chef Gus', cls: 'cleric', weapon: 'w_staff', look: { gender: 'boy', skin: '#e0ac69', hairColor: '#5a3825', hair: 'short', outfit: '#ecf0f1', hat: 'none' }, price: 150,
             join: '👨‍🍳 Chef Gus takes off his apron and grabs a ladle: "I\'m coming with you! Somebody has to keep you fed AND healed!"' },
  nova:    { name: 'Nova', cls: 'ranger', weapon: 'w_dagger', look: { gender: 'girl', skin: '#8d5524', hairColor: '#e05fb4', hair: 'ponytail', outfit: '#8e44ad', hat: 'cap' },
             join: '🏹 Your school friend Nova runs up: "You\'re BACK! The bullies built a robot… I\'m helping you this time!"' },
  kestrel: { name: 'Kestrel', cls: 'fighter', weapon: 'w_sword', look: { gender: 'girl', skin: '#c68642', hairColor: '#d9433b', hair: 'long', outfit: '#6d4c41', hat: 'helmet' },
             join: '⛓️ Kestrel, a prisoner you set free, breaks her chains: "You saved me. Now I fight for YOU."' },
};
const MAX_COMPANIONS = 3;
// 📜 villager side quests
const QUESTS = {
  lostpet: { giver: 'dragon', icon: '🐣', name: 'The Lost Baby Dragon', text: 'My baby dragon Squeaky ran away! Look for it while you travel — it hides on the battle maps.', done: 'SQUEAKY! You found him! Take this egg as a thank-you!', gold: 150, item: 'egg_battle' },
  pie:     { giver: 'chef', to: 'inn', icon: '🥧', name: 'Pie Delivery', text: 'Can you bring this warm pie to Innkeeper Rosa? Don\'t eat it!', done: 'A pie from Gus? You\'re the best! Here, take some gold.', gold: 60, item: 'clover' },
  ore:     { giver: 'smith', icon: '⛏️', name: 'Iron for Hilda', text: 'Bring me 3 Iron Ore and I\'ll make you something special.', done: 'Perfect ore! Here — Swift Boots, made just for you.', gold: 80, item: 'b_swift', need: { ore: 3 } },
  escort:  { giver: 'bags', icon: '🧒', name: 'Safe Road for Pell', text: 'My little brother Pell is scared to walk home. Beat 6 dragons so the roads are safe!', count: 6, done: 'Pell made it home safe! Have a bigger backpack.', gold: 100, slots: 5 },
  gems:    { giver: 'smith', icon: '💎', name: 'Shiny Gems', text: 'Bring me 2 Magic Gems and I\'ll make you Teleport Stones!', done: 'Beautiful gems! Here are 2 Teleport Stones.', gold: 60, items: ['tpstone', 'tpstone'], need: { gem: 2 } },
  freedom: { giver: 'dragon', icon: '⛓️', name: 'Free the Dragons', text: 'Hunters are catching dragons for terrible tests! Beat 6 dragon hunters to free them.', count: 6, done: 'You saved so many dragons… thank you, hero. Take this rare egg!', gold: 200, item: 'egg_fury' },
  chests:  { giver: 'wheel', icon: '🧰', name: 'Treasure Hunter', text: 'Open 3 treasure chests out there and I\'ll give you free spins!', count: 3, done: 'A real treasure hunter! 3 free Wheel Tickets!', gold: 50, items: ['ticket', 'ticket', 'ticket'] },
};
// 🏆 trophies from bosses (each one gives everyone +3 max HP) and 🛋️ furniture for your base
const TROPHIES = {
  sea: ['🔱', 'SeaWing Queen\'s Trident'], mud: ['🟤', 'MudWing Queen\'s Mud Crown'], sky: ['🔥', 'SkyWing Queen\'s Flame'],
  timekeeper: ['⏳', 'Golden Hourglass'], bullyking: ['🥊', 'Bully King\'s Glove'], pearl: ['🐚', "Pearl's Shell"], allqueens: ['👑', 'Crown of All Queens'],
  darkstalker: ['🌑', "Darkstalker's Scroll"], crystal: ['💠', 'The Star Crystal (Story 2)'], origin: ['☀️', "Origin's Sun Scale"], legend: ['🐉', 'Ancient Dragon Horn'], ice: ['❄️', 'IceWing Queen\'s Snowflake'], grimsby: ['🎩', "Grimsby's Top Hat"], warden: ['⛓️', "Warden's Key"], leviathan: ['🐍', 'Leviathan Scale'], mecha: ['🤖', 'Robot Head'],
};
const DECOR = {
  plant:     { icon: '🪴', name: 'Plant', price: 40, hp: 3 },
  lamp:      { icon: '💡', name: 'Lamp', price: 60, mp: 3 },
  couch:     { icon: '🛋️', name: 'Comfy Couch', price: 90, hp: 5 },
  painting:  { icon: '🖼️', name: 'Painting', price: 110, mp: 5 },
  books:     { icon: '📚', name: 'Bookshelf', price: 150, mp: 8 },
  fireplace: { icon: '🔥', name: 'Fireplace', price: 170, hp: 8 },
  aquarium:  { icon: '🐠', name: 'Aquarium', price: 220, hp: 10 },
  bed:       { icon: '🛏️', name: 'Dragon Bed', price: 260, mp: 10 },
  statue:    { icon: '🗿', name: 'Dragon Statue', price: 400, hp: 15 },
};
// 🔀 story choices — they change what happens and which ending you get
const CHOICES = {
  dark: { title: '🌑 Darkstalker is beaten…', text: 'Darkstalker lies on the ground, his magic broken. "Please… spare me. I can change," he whispers.',
    opts: [{ k: 'spare', good: true, label: '🕊️ Spare him', desc: 'Let him fly away. Maybe he really can change…' },
           { k: 'finish', label: '⚔️ Take his power', desc: 'Take his scroll of animus magic: +500 gold and 800 XP. His followers will be ANGRY.' }] },
  prisoners: { title: '⛓️ You beat the Warden!', text: 'The Warden\'s keys jingle on the floor. Other prisoners rattle their cages: "Help us!" But the volcano is shaking…',
    opts: [{ k: 'free', good: true, label: '🔓 Free the prisoners', desc: 'Open every cage. A brave prisoner named Kestrel joins your team!' },
           { k: 'alone', label: '🏃 Grab the treasure and run', desc: 'Take the Warden\'s gold (+400 gold, 2 Phoenix Elixirs) and escape alone.' }] },
  crown: { title: '🌊 Prince Riptide is free!', text: 'The SeaWing prince is safe. He holds out the shining Sea Crown: "It\'s yours if you want it… but my people need it."',
    opts: [{ k: 'return', good: true, label: '🤝 Let him keep it', desc: 'The SeaWings bless your team: everyone gets +2 to ALL stats.' },
           { k: 'keep', label: '👑 Keep the Sea Crown', desc: 'Take the 👑 Sea Crown: +3 armor, +3 hit, +3 Energy damage.' }] },
};
const ENDINGS = {
  peace:  { icon: '🕊️', name: 'The Peace Ending', text: 'You spared Darkstalker, freed the prisoners and gave back the Sea Crown. Dragons and humans live together in peace — FOREVER. Everyone remembers you as the kindest hero ever.' },
  hero:   { icon: '⚔️', name: 'The Hero Ending', text: 'You made some kind choices and some tough ones. The world is safe, the bullies are beaten, and songs are sung about your adventure.' },
  shadow: { icon: '🌑', name: 'The Shadow Ending', text: 'You took every power for yourself. You are the STRONGEST hero who ever lived… but dragons whisper your name in fear. Is that a happy ending?' },
};
function endingOf(ch) { ch = ch || {}; const good = ['dark', 'prisoners', 'crown'].filter(k => (CHOICES[k].opts.find(o => o.k === ch[k]) || {}).good).length; return good >= 3 ? 'peace' : good === 0 ? 'shadow' : 'hero'; }
// ⏱️ BOSS RUSH: every boss in a row
const BOSS_RUSH = [['ship', 2], ['pond', 3], ['desert', 3], ['stronghold', 2], ['arena', 4], ['darkpeak', 2], ['volcano', 2], ['seakingdom', 2], ['school2', 2], ['lab', 2], ['skytemple', 0]];
// 🐉👑 Legendary Ancient Dragons: which one appears depends on the dragons around you
const LEGEND_DRAGON_LVL = 4, LEGEND_DRAGON_CHANCE = 0.06;
const LEGEND_BY_TRIBE = { sky: 'ancientfire', sand: 'ancientfire', ice: 'ancientice', snow: 'ancientice', crystal: 'ancientice', frostfang: 'ancientice', aurora: 'ancientice',
  sea: 'ancientsea', night: 'ancientnight', mud: 'ancientearth', rain: 'ancientearth', leaf: 'ancientearth', silk: 'ancientearth', hive: 'ancientearth' };
const RUSH_LVL = 10;
const ELITE_LVL = 5, ELITE_CHANCE = 1 / 3; // ⭐ from level 5, 1 in 3 dragons is an ELITE: 1.5× your HP, hits for 2/3 of your damage

const DIFFICULTY = {
  story:      { name: 'Story',      icon: '📖', hp: 0.5, dmg: 0.4, hit: -4, reward: 1.5, revive: true, desc: 'Just enjoy the story! Very weak enemies — and if your team falls, the gods bring you right back.' },
  noob:       { name: 'Noob',       icon: '🍼', hp: 0.6, dmg: 0.5, hit: -3, reward: 1.5, desc: 'Weak enemies, extra XP & gold. Great for learning!' },
  normal:     { name: 'Normal',     icon: '⚔️', hp: 1,   dmg: 1,   hit: 0,  reward: 1,   desc: 'The game as it was made.' },
  pro:        { name: 'Pro',        icon: '🔥', hp: 1.5, dmg: 1.4, hit: 2,  reward: 1,   desc: 'Tougher, smarter, hits harder.' },
  impossible: { name: 'Impossible', icon: '💀', hp: 2.4, dmg: 2.2, hit: 5,  reward: 0.8, desc: 'Good luck. You will need it.' },
};


// ---------- the Bully King shows up on this school day (Floor 5) ----------
const BULLY_BOSS_DAY = 3;

// ---------- ABILITIES: two lists, 8 in total, learned by leveling up ----------
const ABILITY_BOOK = {
  support: [
    { k: 'move', icon: '🚶', name: 'Walk', lvl: 1, desc: 'Walk to a blue tile.' },
    { k: 'heal', icon: '💚', name: 'Heal', lvl: 1, magic: true, desc: 'Magic: heal yourself or a friend within 4 tiles (3 MP).' },
    { k: 'bandage', icon: '🩹', name: 'Bandage', lvl: 1, desc: 'No magic: wrap your wounds and heal a little (0 MP).' },
    { k: 'dash', icon: '💨', name: 'Dash', lvl: 3, desc: 'Walk AGAIN this turn (2 MP, uses your action).' },
    { k: 'groupheal', icon: '💞', name: 'Healing Circle', lvl: 6, magic: true, desc: 'Heal EVERY friend at once (6 MP).' } ],
  attack: [
    { k: 'atk', icon: '⚔️', lvl: 1 },
    { k: 'bolt', icon: '✨', name: 'Arcane Bolt', lvl: 1, magic: true, desc: 'Magic: a glowing bolt, 2d6 + Energy, range 4 (2 MP).' },
    { k: 'ability', icon: '💥', lvl: 2 },
    { k: 'spell', icon: '🔮', lvl: 4, magic: true },
    { k: 'finisher', icon: '☄️', name: 'Finishing Blow', lvl: 8, desc: 'Your strongest move: 4d10 that hits around the target (10 MP).' } ],
};
const ALL_ABILITIES = ABILITY_BOOK.support.concat(ABILITY_BOOK.attack);
function learnLvl(k) { const a = ALL_ABILITIES.find(x => x.k === k); return a ? a.lvl : 1; }
function knows(p, k, s) { return (s && s.arena) || p.lvl >= learnLvl(k); }
function abilitySpec(p, kind) { // a spear makes close-up moves reach farther
  const sp = baseSpec(p, kind), w = sp && p.equip ? gearOf(p, 'weapon') : null;
  return w && w.reach && (sp.target || 'enemy') === 'enemy' && sp.range <= 2 ? { ...sp, range: sp.range + w.reach } : sp;
}
function baseSpec(p, kind) {
  const C = CLASSES[p.cls];
  if (kind === 'atk') return C.atk;
  if (kind === 'finisher') return { name: 'Finishing Blow', mp: 10, dice: [4, 10], range: Math.max(2, C.atk.range), aoe: 1, stat: C.atk.stat || 'str', desc: '4d10 that hits around the target' };
  if (kind === 'bolt') return { name: 'Arcane Bolt', mp: 2, dice: [2, 6], range: 4, stat: 'eng', desc: 'Magic bolt: 2d6 + Energy, range 4' };
  if (kind === 'bandage') return { name: 'Bandage', mp: 0, target: 'self', selfHeal: [1, 6], desc: 'No magic: heal 1d6 + a bit (0 MP)' };
  if (kind === 'groupheal') return { name: 'Healing Circle', mp: 6, target: 'party', partyHeal: [C.heal[0] + 1, C.heal[1]], desc: 'Heal every friend at once' };
  return C[kind];
}
function abilityName(p, a) { return a.name || (abilitySpec(p, a.k) || {}).name || a.k; }

// which list a move goes in: Attack or Support, and Magic or No magic
function abilitySlot(p, k) {
  const a = ALL_ABILITIES.find(x => x.k === k), sp = abilitySpec(p, k) || {};
  const support = k === 'move' || k === 'heal' || k === 'dash' || k === 'bandage' || k === 'groupheal' || (sp.target && sp.target !== 'enemy');
  const magic = k === 'ability' ? (sp.stat === 'eng' || !!sp.partyHeal) : !!(a && a.magic);
  return (support ? 'sup' : 'atk') + (magic ? 'Magic' : 'Phys');
}

// ================= 🧰 STORY TOOLS =================
// You have to FIND each one (walk onto it) before that area's exit opens. The whole team keeps it: it has a power that always works,
// and in the "later" areas it gives you a shortcut (1 fewer enemy to beat).
const STORY_TOOLS = {
  map:      { name: "Captain's Map", icon: '🗺️', at: ['ship', 1], later: [['desert', 2], ['seakingdom', 0]], power: 'Chests have 2× gold', fx: { chest: 2 }, why: 'You need it to find the way up to the top deck', bg: 'storm',
    say: ['Look! The captain\'s map! It shows the secret stairs to the top deck!', 'And every treasure chest is marked with an X. Double gold for us!'] },
  rope:     { name: 'Climbing Rope', icon: '🪢', at: ['desert', 1], later: [['darkpeak', 0]], power: '+1 walk distance', fx: { walk: 1 }, why: 'You need it to climb out of the canyon', bg: 'desert',
    say: ['A strong rope! Now we can climb out of this canyon.', 'Up we go! With this, we can cross any bumpy ground faster.'] },
  lantern:  { name: 'Moon Lantern', icon: '🏮', at: ['stronghold', 1], later: [['seakingdom', 1], ['frost', 1]], power: '+1 hit chance, and you can\'t be Blurred', fx: { hit: 1, noblur: 1 }, why: 'You need its light to cross the dark bridge', bg: 'night',
    say: ['It\'s glowing like a tiny moon! Now we can see where the bridge goes.', 'No more tripping in the dark. And no more missing!'] },
  prisonkey:{ name: 'Prison Key', icon: '🗝️', at: ['volcano', 0], later: [], power: '+1 damage (free dragons cheer for you!)', fx: { dmg: 1 }, why: 'You need it to unlock the prison gate', bg: 'cave',
    say: ['The guard dropped the key! Quick, unlock the cells!', 'Everyone is free! Now RUN!'] },
  keycard:  { name: 'Lab Keycard', icon: '💳', at: ['lab', 0], later: [['lab', 1]], power: '+1 magic point every turn', fx: { mpTurn: 1 }, why: 'You need it to open the lab door', bg: 'cave',
    say: ['A keycard! It says "Professor Grimsby. DO NOT LOSE."', 'Ha! He lost it. Let\'s open that door.'] },
  compass:  { name: 'Shard Compass', icon: '🧭', at: ['heaven', 0], later: [['mirror', 0], ['dream', 0]], power: '+10% XP', fx: { xp: 0.1 }, why: 'You need it to know where the crystal shards are',
    say: ['A compass that points at crystal shards! That\'s how we\'ll find all 30!', 'It\'s spinning… there! Someone big is guarding the first one.'] },
  hook:     { name: 'Grappling Hook', icon: '🪝', at: ['fairy', 0], later: [['storm', 0], ['tomb', 0]], power: '+1 walk distance', fx: { walk: 1 }, why: 'You need it to climb the castle wall',
    say: ['A grappling hook! Now we can climb the castle wall.', 'Like a real knight. Or a real sneaky thief!'] },
  spyglass: { name: 'Pirate Spyglass', icon: '🔭', at: ['pirate', 0], later: [['library', 0]], power: '+2 hit chance', fx: { hit: 2 }, why: 'You need it to spot the captain\'s hidden ship',
    say: ['With this spyglass I can see EVERYTHING! There\'s the captain\'s ship!', 'And I can see right where to hit those dragons.'] },
  helmet:   { name: 'Bubble Helmet', icon: '🤿', at: ['atlantis', 0], later: [['slime', 0]], power: '+15 max HP', fx: { hp: 15 }, why: 'You need it to breathe in the deep part of Atlantis',
    say: ['A bubble helmet! Now we can swim down to the throne room.', 'Blub blub! That means "let\'s go"!'] },
  ghostlamp:{ name: 'Ghost Lamp', icon: '🔦', at: ['ghost', 0], later: [['gemcave', 0], ['underworld', 0]], power: 'You can\'t be Blurred or Hexed', fx: { noblur: 1, nohex: 1 }, why: 'You need it to see the invisible door',
    say: ['Shine it over there… WOW! There\'s an invisible door!', 'The ghosts can\'t trick us anymore.'] },
  gear:     { name: 'Golden Gear', icon: '⚙️', at: ['clock', 0], later: [['arcade', 0]], power: '+1 magic point every turn', fx: { mpTurn: 1 }, why: 'You need it to fix the giant clock and move the bridge',
    say: ['The missing gear! Put it in the giant clock… CLICK!', 'The bridge is moving! And I feel full of energy!'] },
  jetpack:  { name: 'Moon Jetpack', icon: '🚀', at: ['moon', 0], later: [['alien', 0]], power: '+1 walk distance and +5% dodge', fx: { walk: 1, dodge: 0.05 }, why: 'You need it to fly out of the crater',
    say: ['A JETPACK! This is the best day of my life!', 'I\'m a dragon and even I want one. Blast off!'] },
  riftkey:  { name: 'Rift Key', icon: '🔑', at: ['theend', 0], later: [], power: '+2 damage', fx: { dmg: 2 }, why: 'You need it to open the last rift',
    say: ['The Rift Key. It can open and close every rift there is.', 'This is it, hero. The last world, the last rift, and then… Dr. Vex.'] },
};
for (const k in STORY_TOOLS) { const T = STORY_TOOLS[k], S = ([m, i]) => MAPS.find(M => M.key === m).stages[i]; S(T.at).needTool = k; T.later.forEach(a => { S(a).helpTool = k; }); }
function toolBonus(p, k) { return (p && p.tp && p.tp[k]) || 0; } // the team's story tool powers (set in recalc)
