// Sunpatch Garden — tuning and content tables. One job: every number the
// rules and the renderer share, so a balance change is one edit here.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const BEST_KEY = 'sunpatch-garden-best';

// Garden grid: 4 beds, 6 plots each.
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

// A season is 5 days; a full year is 4 seasons = 20 days.
export const DAYS_PER_SEASON = 5;

// Tools, in toolbar order. Keys 1-4 select them.
export const TOOLS = ['trowel', 'seeds', 'can', 'harvest'];
export const TOOL_NAMES = {
  trowel: 'Trowel',
  seeds: 'Seeds',
  can: 'Watering Can',
  harvest: 'Harvest',
};

// Crops: days = full days of watering needed to reach ready. seasons lists
// the season indexes (0 Spring, 1 Summer, 2 Autumn, 3 Winter) a crop likes.
// Out of season a crop still grows, at half speed, and sells for 3/4.
export const CROPS = {
  carrot: {
    name: 'Carrot', days: 2, seedCost: 3, sell: 8,
    seasons: [0, 1, 2, 3], leaf: '#3f9e4d', fruit: '#e8722a',
    blurb: 'Fast and hardy. Grows in any season.',
  },
  lettuce: {
    name: 'Lettuce', days: 2, seedCost: 4, sell: 10,
    seasons: [0, 1], leaf: '#69b455', fruit: '#8fd07a',
    blurb: 'Crisp spring leaves. Loves cool soil.',
  },
  tomato: {
    name: 'Tomato', days: 3, seedCost: 6, sell: 18,
    seasons: [1], leaf: '#2f7d3a', fruit: '#d9382b',
    blurb: 'Summer classic. Worth the wait.',
  },
  strawberry: {
    name: 'Strawberry', days: 3, seedCost: 8, sell: 22,
    seasons: [0, 1], leaf: '#2f7d3a', fruit: '#e5486a',
    blurb: 'Sweet and quick to sell. Spring and summer only.',
  },
  pumpkin: {
    name: 'Pumpkin', days: 4, seedCost: 10, sell: 35,
    seasons: [2], leaf: '#4a7d33', fruit: '#ef8f1f',
    blurb: 'Slow giant of autumn. The big payday.',
  },
  kale: {
    name: 'Kale', days: 3, seedCost: 5, sell: 16,
    seasons: [2, 3], leaf: '#2c6b34', fruit: '#4d8f57',
    blurb: 'Frost-proof leaves. The winter crop.',
  },
};
export const CROP_IDS = ['carrot', 'lettuce', 'tomato', 'strawberry', 'pumpkin', 'kale'];

export const SEASONS = [
  {
    name: 'Spring', goal: 120, sky: '#a8d8f0', grass: '#79bd63',
    soil: '#7a5230', accent: '#e88bb0',
    note: 'Cool soil, fast greens.',
  },
  {
    name: 'Summer', goal: 250, sky: '#8ec9ee', grass: '#5da84f',
    soil: '#6e4a28', accent: '#f2c14e',
    note: 'Long days. Tomatoes and berries pay.',
  },
  {
    name: 'Autumn', goal: 400, sky: '#e8b478', grass: '#a8a04e',
    soil: '#6b4423', accent: '#e07b39',
    note: 'Pumpkin season. Plant big, harvest bigger.',
  },
  {
    name: 'Winter', goal: 300, sky: '#c3d4e6', grass: '#8fae8f',
    soil: '#5f4630', accent: '#7fa8d8',
    note: 'Frost on the beds. Kale carries the year.',
  },
];

// Weather roll per day: weights out of 100.
export const WEATHER_TABLE = [
  { kind: 'sunny', weight: 55 },
  { kind: 'cloudy', weight: 30 },
  { kind: 'rainy', weight: 15 },
];

// A pest shows up on a planted plot with this chance each morning.
export const PEST_CHANCE = 0.18;
// A crop left unwatered this many days in a row withers.
export const DRY_DAYS_TO_WITHER = 2;
// A pest left alone this many mornings eats a growth stage.
export const PEST_DAYS_TO_DAMAGE = 2;
// Coins for meeting a season goal, on top of what was earned.
export const GOAL_BONUS = 25;

export const START_COINS = 40;
export const START_SEEDS = { carrot: 4, lettuce: 3, tomato: 2, strawberry: 0, pumpkin: 0, kale: 0 };
