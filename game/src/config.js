// KEBUN CERIA — shared constants: the stage size, the four crops, the four
// seasons, the tools and the day length. Every other module reads from here,
// so tuning the game means editing this one file.
export const VIEW = { width: 1280, height: 720 };

// The garden: 6 beds across, 4 down. Each bed is one plot the player plants in.
export const GARDEN = {
  cols: 6,
  rows: 4,
  x: 28,
  y: 96,
  plot: 112,
  gap: 10,
};

// One real-time day lasts this long (seconds); N or the "Hari Berikutnya"
// button ends it early.
export const DAY_SECONDS = 45;
export const DAYS_PER_SEASON = 14;

// Crops: id, Indonesian name, the seasons it loves, days of watering to ripen,
// seed price, sell price, and the colours its four growth stages are drawn in.
export const CROPS = [
  {
    id: 'wortel',
    name: 'Wortel',
    emoji: '🥕',
    seasons: [0],
    seasonNames: 'Semi',
    growDays: 2,
    seedCost: 2,
    sellPrice: 6,
    leaf: '#3f9e4d',
    fruit: '#e8821e',
    ripe: '#ff9d2e',
  },
  {
    id: 'tomat',
    name: 'Tomat',
    emoji: '🍅',
    seasons: [0, 1],
    seasonNames: 'Semi–Panas',
    growDays: 3,
    seedCost: 4,
    sellPrice: 12,
    leaf: '#2f8f3a',
    fruit: '#d9382b',
    ripe: '#ff5340',
  },
  {
    id: 'stroberi',
    name: 'Stroberi',
    emoji: '🍓',
    seasons: [1, 2],
    seasonNames: 'Panas–Gugur',
    growDays: 3,
    seedCost: 6,
    sellPrice: 15,
    leaf: '#3aa655',
    fruit: '#e83e6b',
    ripe: '#ff5c8a',
  },
  {
    id: 'labu',
    name: 'Labu',
    emoji: '🎃',
    seasons: [1],
    seasonNames: 'Panas',
    growDays: 4,
    seedCost: 8,
    sellPrice: 22,
    leaf: '#2e7d32',
    fruit: '#e07b00',
    ripe: '#ffa726',
  },
];

// Seasons in order: name, sky colours, ground tint, and the label the
// calendar panel shows.
export const SEASONS = [
  { name: 'Semi', full: 'Musim Semi', skyTop: '#8ec9ee', skyBot: '#d9f0ff', ground: '#7ec850', accent: '#ff8fb3' },
  { name: 'Panas', full: 'Musim Panas', skyTop: '#5fb2f0', skyBot: '#cfeeff', ground: '#8fd14f', accent: '#ffb300' },
  { name: 'Gugur', full: 'Musim Gugur', skyTop: '#e8b06a', skyBot: '#ffe3b3', ground: '#c98f3d', accent: '#d35400' },
  { name: 'Dingin', full: 'Musim Dingin', skyTop: '#a8b8d8', skyBot: '#e8eefc', ground: '#b9c4a3', accent: '#7aa5ff' },
];

// Tools the player can hold. Seeds are tools too: picking a packet plants it.
export const TOOLS = {
  seed0: { kind: 'seed', crop: 0, key: '1', label: 'Benih Wortel' },
  seed1: { kind: 'seed', crop: 1, key: '2', label: 'Benih Tomat' },
  seed2: { kind: 'seed', crop: 2, key: '3', label: 'Benih Stroberi' },
  seed3: { kind: 'seed', crop: 3, key: '4', label: 'Benih Labu' },
  water: { kind: 'water', key: '5', label: 'Ember Siram' },
  hoe: { kind: 'hoe', key: '6', label: 'Cangkul' },
};

export const TOOL_ORDER = ['seed0', 'seed1', 'seed2', 'seed3', 'water', 'hoe'];

// Growth stages shown on a plot: 0 just sown, 1 sprout, 2 growing, 3 ripe.
export const STAGE_NAMES = ['Benih', 'Tunas', 'Tumbuh', 'Siap Panen'];
