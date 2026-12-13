// TIDEBORN ANGLER — content tables.
// 6 fishing spots, 48 species in 5 rarity tiers, shop gear, 12 quests.
// Every species carries its own palette + body plan so the fish drawn on the
// line, on the catch card and in the almanac is recognisably itself.

export const RARITIES = [
  { name: 'Common',    color: '#b8c9c4', weight: 100, value: 1 },
  { name: 'Fine',      color: '#7fd08c', weight: 46,  value: 2.2 },
  { name: 'Rare',      color: '#5aa9e6', weight: 17,  value: 5 },
  { name: 'Epic',      color: '#b07fe8', weight: 5.5, value: 12 },
  { name: 'Legendary', color: '#ffc94d', weight: 1.4, value: 34 },
];

// body: 0 sleek, 1 deep, 2 long, 3 round, 4 flat/ray-like, 5 armoured
// pattern: stripes | spots | bands | plain | glow | saddle
function sp(name, spot, rarity, body, pattern, c1, c2, size, fight, note) {
  return { name, spot, rarity, body, pattern, c1, c2, size, fight, note };
}

export const SPECIES = [
  // Dawn Pier — the home water, sunrise gold
  sp('Ember Minnow',     0, 0, 0, 'plain',   '#e8a04c', '#fff2cf', 14, 1, 'Warm as a coal at first light.'),
  sp('Pier Perch',       0, 0, 1, 'stripes', '#7fae7a', '#2e5b3a', 26, 2, 'Lives under the third piling.'),
  sp('Sand Sole',        0, 0, 4, 'spots',   '#c9b18a', '#8a6f45', 30, 2, 'A flat shadow on flat sand.'),
  sp('Gullwing Mackerel',0, 1, 0, 'bands',   '#5f8fa8', '#dceef2', 38, 4, 'Runs with the gulls, fast and silver.'),
  sp('Copper Bream',     0, 1, 1, 'saddle',  '#c47b4a', '#6e3d20', 34, 4, 'Scales ring like small coins.'),
  sp('Lantern Sardine',  0, 2, 0, 'glow',    '#3d6f8e', '#9fe8ff', 18, 3, 'Its belly lights the harbour steps.'),
  sp('Old Net Haddock',  0, 2, 1, 'spots',   '#8d97a5', '#3c4654', 52, 6, 'Escaped every net since the pier was built.'),
  sp('Sunrise Koi',      0, 4, 3, 'saddle',  '#f2f0e6', '#e2543e', 64, 8, 'Seen only when the sun touches the water.'),

  // Mangrove Shade — green gloom, roots and mud
  sp('Mudskipper',       1, 0, 2, 'spots',   '#8a7a52', '#4c3f26', 16, 1, 'Walks the mud on its fins.'),
  sp('Root Catfish',     1, 0, 2, 'plain',   '#5c6650', '#d8dcc8', 44, 3, 'Whiskers longer than your forearm.'),
  sp('Green Archer',     1, 1, 1, 'bands',   '#6fae5f', '#1f4a2a', 24, 4, 'Spits water jets at low insects.'),
  sp('Mangrove Snapper', 1, 1, 1, 'stripes', '#a85f4c', '#f0d9c0', 40, 5, 'Teeth like a row of small saws.'),
  sp('Glass Eel',        1, 2, 2, 'glow',    '#bcd8d2', '#ffffff', 58, 5, 'You see the river through it.'),
  sp('Tidepool Goby',    1, 2, 3, 'spots',   '#4c8a7a', '#ffd98a', 15, 3, 'Guards one pool like a castle.'),
  sp('Blackwater Arapaima',1,3,2, 'saddle',  '#4a3b5c', '#c9a0e8', 118, 9, 'Breathes air; sighs at the surface.'),
  sp('Mother of Roots',  1, 4, 2, 'glow',    '#2e4a3a', '#a8ffc9', 142, 10,'The mangrove itself, swimming.'),

  // Coral Shelf — bright reef water
  sp('Clown Damsel',     2, 0, 3, 'bands',   '#f08a3c', '#ffffff', 12, 1, 'Lives in an anemone; pays no rent.'),
  sp('Blue Chromis',     2, 0, 1, 'plain',   '#3c7ae0', '#bfe0ff', 14, 1, 'A chip of the sky, fallen in.'),
  sp('Parrot Wrasse',    2, 1, 1, 'saddle',  '#3cb08a', '#f2e14c', 36, 4, 'Crushes coral; the reef is its bread.'),
  sp('Coral Grouper',    2, 1, 3, 'spots',   '#c45a6e', '#5c2434', 55, 6, 'A patient red boulder with eyes.'),
  sp('Moray Ribbon',     2, 2, 2, 'bands',   '#7a5fb0', '#f2d24c', 86, 7, 'Smiles from a crack in the reef.'),
  sp('Lionfish',         2, 2, 1, 'stripes', '#e8e0d0', '#a83c2e', 34, 5, 'Beautiful, venomous, unbothered.'),
  sp('Reef Shark Pup',   2, 3, 0, 'plain',   '#8fa5b0', '#eef4f6', 92, 9, 'Small shark, enormous confidence.'),
  sp('Prism Angelfish',  2, 4, 4, 'glow',    '#f2e6ff', '#7fe8ff', 42, 8, 'Every colour the reef ever made.'),

  // River Mouth — where fresh meets salt
  sp('River Dace',       3, 0, 0, 'plain',   '#a8b8a0', '#eef2e2', 20, 2, 'Darts like a thrown needle.'),
  sp('Brackish Mullet',  3, 0, 0, 'stripes', '#7a8a94', '#dfe8ea', 36, 3, 'Jumps for reasons of its own.'),
  sp('Silver Salmon',    3, 1, 0, 'spots',   '#c9d4d8', '#5c7a8a', 62, 6, 'Climbs waterfalls for love.'),
  sp('Estuary Pike',     3, 1, 2, 'spots',   '#5f7a4c', '#e8e4c0', 74, 7, 'A green torpedo with a grudge.'),
  sp('Golden Tench',     3, 2, 3, 'plain',   '#c9a84c', '#6e5218', 48, 5, 'Doctor fish of the old stories.'),
  sp('Storm Barbel',     3, 2, 2, 'bands',   '#6e6a5c', '#f2e8d0', 66, 6, 'Only feeds while thunder rolls.'),
  sp('King Sturgeon',    3, 3, 5, 'saddle',  '#5c665e', '#d8cfae', 164, 10,'Armoured plates older than the town.'),
  sp('The Ferryman',     3, 4, 2, 'glow',    '#33404c', '#ffe9a8', 188, 10,'Carries lost hooks back to shore.'),

  // Deep Trench — dark water, strange lights
  sp('Lanternfish',      4, 0, 3, 'glow',    '#3c4a6e', '#a8e8ff', 16, 2, 'Carries its own harbour light.'),
  sp('Hatchet Fish',     4, 0, 4, 'plain',   '#9ab0bc', '#e8f4fa', 13, 2, 'A silver axe that swims.'),
  sp('Viperfish',        4, 1, 2, 'glow',    '#4c3a5c', '#ff9ac9', 28, 5, 'Teeth too big for its mouth.'),
  sp('Gulper Eel',       4, 1, 2, 'plain',   '#3a3f52', '#8a94b8', 88, 6, 'Mostly mouth, entirely appetite.'),
  sp('Ghost Shark',      4, 2, 0, 'plain',   '#cfd8dc', '#ffffff', 96, 7, 'Pale as a rumour.'),
  sp('Angler Matriarch', 4, 2, 3, 'glow',    '#2e2a44', '#ffe97a', 54, 8, 'Her lure has ended a thousand stories.'),
  sp('Coelacanth',       4, 3, 5, 'spots',   '#3c5a6e', '#a8c9d8', 148, 9, 'A fossil that refused to retire.'),
  sp('Abyssal Leviathan',4, 4, 2, 'glow',    '#141c30', '#6ef2ff', 320, 10,'The trench has a heartbeat. This is it.'),

  // Moonlit Lagoon — night water, quiet magic
  sp('Moon Minnow',      5, 0, 0, 'glow',    '#d8e2ee', '#ffffff', 15, 1, 'Silver only under moonlight.'),
  sp('Lagoon Guppy',     5, 0, 3, 'spots',   '#7ac9b8', '#f2a8c9', 11, 1, 'A festival in fish form.'),
  sp('Night Heron Fish', 5, 1, 1, 'saddle',  '#5c6e8a', '#e8eef6', 32, 4, 'Stands still, then is elsewhere.'),
  sp('Velvet Betta',     5, 1, 1, 'bands',   '#7a3c8a', '#e87ab8', 17, 3, 'Fins like poured silk.'),
  sp('Pearl Oyster Fish',5, 2, 3, 'glow',    '#e8e0ee', '#ffd9ec', 26, 4, 'Grows a pearl where its heart is.'),
  sp('Eclipse Ray',      5, 2, 4, 'spots',   '#2c3244', '#f2e6b8', 104, 8, 'A dark moon gliding over sand.'),
  sp('Starfall Trout',   5, 3, 0, 'spots',   '#3c4a7a', '#ffe97a', 58, 8, 'Flecked with fallen stars.'),
  sp('Luna, First Tide', 5, 4, 0, 'glow',    '#eef2ff', '#b8c9ff', 126, 10,'The first fish the moon ever called.'),

  // (48 total: 8 per spot, one legendary each)
];

export const SPOTS = [
  { name: 'Dawn Pier',      unlock: 0,    sky: ['#ffd9a0', '#ff9e7a', '#7ab8d8'], water: ['#3f8fae', '#1d5a78', '#0d364e'],
    hill: '#5c7a6e', hill2: '#3c5a4c', sun: '#fff3cf', sunY: 0.34, blurb: 'Home water. Sunrise, gulls, easy fish.' },
  { name: 'Mangrove Shade', unlock: 120,  sky: ['#cfe8c9', '#8fc49a', '#4c7a5c'], water: ['#3f7a62', '#21503e', '#0f2e24'],
    hill: '#2e5c3e', hill2: '#1d4030', sun: '#f2ffd9', sunY: 0.22, blurb: 'Green gloom among the roots.' },
  { name: 'Coral Shelf',    unlock: 350,  sky: ['#bfeaff', '#6ec9e8', '#2e7ab8'], water: ['#2ec4c9', '#17809e', '#0a4a66'],
    hill: '#7ab8a8', hill2: '#4c8a7a', sun: '#ffffff', sunY: 0.16, blurb: 'Bright reef, brighter fish.' },
  { name: 'River Mouth',    unlock: 700,  sky: ['#f2d9b8', '#d8a878', '#7a8a9e'], water: ['#5f94a8', '#336276', '#173c4c'],
    hill: '#6e7a5c', hill2: '#4c5a3c', sun: '#ffe9c9', sunY: 0.28, blurb: 'Fresh meets salt; salmon run here.' },
  { name: 'Deep Trench',    unlock: 1400, sky: ['#2c3a5c', '#1a2744', '#0c1426'], water: ['#1d3a5c', '#10243e', '#060f1e'],
    hill: '#1a2a44', hill2: '#101c30', sun: '#d8e8ff', sunY: 0.18, blurb: 'Dark water. Strange lights below.' },
  { name: 'Moonlit Lagoon', unlock: 2400, sky: ['#3c4a7a', '#2a3460', '#161e3e'], water: ['#2e5a8a', '#1a3a63', '#0c2142'],
    hill: '#2a3a5c', hill2: '#1a2744', sun: '#f4f7ff', sunY: 0.20, blurb: 'Night water, quiet magic.' },
];

export const RODS = [
  { name: 'Bamboo Rod',    price: 0,    power: 1.0, zone: 0.30, blurb: 'Grandfather\'s. Still true.' },
  { name: 'Harbour Rod',   price: 180,  power: 1.25, zone: 0.34, blurb: 'Stiffer spine, kinder reel.' },
  { name: 'Tidecaller Rod',price: 650,  power: 1.55, zone: 0.38, blurb: 'Hums when legends near.' },
  { name: 'Leviathan Rod', price: 1800, power: 1.95, zone: 0.43, blurb: 'Built for the trench heartbeat.' },
];
export const LURES = [
  { name: 'Bread Crust',   price: 0,    rare: 1.0,  bite: 1.0,  blurb: 'Honest bait.' },
  { name: 'Silver Spoon',  price: 150,  rare: 1.35, bite: 1.15, blurb: 'Flashes like a fleeing fry.' },
  { name: 'Glow Shrimp',   price: 520,  rare: 1.8,  bite: 1.3,  blurb: 'Shines in dark water.' },
  { name: 'Moon Pearl Lure',price: 1500, rare: 2.6,  bite: 1.5,  blurb: 'Legends mistake it for the moon.' },
];
export const LINES = [
  { name: 'Hemp Line',     price: 0,    strength: 1.0, blurb: 'Snaps if you bully it.' },
  { name: 'Silk Line',     price: 220,  strength: 1.4, blurb: 'Forgives a hard surge.' },
  { name: 'Dragonhair Line',price: 900, strength: 2.0, blurb: 'Nearly unbreakable.' },
];

export const QUESTS = [
  { id: 'q1',  text: 'Catch 5 fish',            goal: 5,   kind: 'catch',  reward: 60 },
  { id: 'q2',  text: 'Release 3 fish to the Tide', goal: 3, kind: 'release', reward: 80 },
  { id: 'q3',  text: 'Land a Fine fish or better', goal: 1, kind: 'fine',   reward: 90 },
  { id: 'q4',  text: 'Earn 300 coins from catches', goal: 300, kind: 'earn', reward: 120 },
  { id: 'q5',  text: 'Catch 15 fish',           goal: 15,  kind: 'catch',  reward: 180 },
  { id: 'q6',  text: 'Land a Rare fish or better', goal: 1, kind: 'rare',   reward: 220 },
  { id: 'q7',  text: 'Release 10 fish to the Tide', goal: 10, kind: 'release', reward: 260 },
  { id: 'q8',  text: 'Fill 12 almanac slots',   goal: 12,  kind: 'species', reward: 320 },
  { id: 'q9',  text: 'Land an Epic fish or better', goal: 1, kind: 'epic',  reward: 450 },
  { id: 'q10', text: 'Catch 40 fish',           goal: 40,  kind: 'catch',  reward: 550 },
  { id: 'q11', text: 'Fill 24 almanac slots',   goal: 24,  kind: 'species', reward: 800 },
  { id: 'q12', text: 'Land a Legendary fish',   goal: 1,   kind: 'legend', reward: 1500 },
];

export const WEATHERS = [
  { name: 'Clear',  bite: 1.0,  rare: 1.0 },
  { name: 'Breeze', bite: 1.15, rare: 1.1 },
  { name: 'Rain',   bite: 1.3,  rare: 1.25 },
  { name: 'Fog',    bite: 0.9,  rare: 1.45 },
];
