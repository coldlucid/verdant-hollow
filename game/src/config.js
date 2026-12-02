// Verdant Hollow — every tuning number and colour in one place.
// The garden is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds. */
export const STEP = 1 / 60;

/** Days in a season, seasons in a year, and the day the year ends on. */
export const SEASON_DAYS = 5;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const YEAR_DAYS = 20;

/** Coins the gardener starts with, and the year's harvest goal. */
export const START_COINS = 30;
export const GOAL_COINS = 300;

/** A bed's moisture after watering, and what one night of growth drinks. */
export const MOISTURE_FULL = 100;
export const MOISTURE_PER_NIGHT = 40;
/** Below this moisture a crop cannot drink and does not grow overnight. */
export const MOISTURE_MIN = 40;

/** Soil fertility: what planting and harvesting cost, and when soil is tired. */
export const FERTILITY_START = 80;
export const FERTILITY_PLANT_COST = 10;
export const FERTILITY_HARVEST_COST = 10;
export const FERTILITY_TIRED = 40;
export const FERTILITY_REST_PER_NIGHT = 12;
export const COMPOST_COST = 6;
export const COMPOST_GAIN = 45;

/** Nights past maturity before a ripe crop wilts and is lost. */
export const OVERIPE_LIMIT = 2;
/** Chance an empty bed sprouts a weed overnight. */
export const WEED_CHANCE = 0.15;

/** Growth speed outside a crop's favoured season, and the harvest bonus inside it. */
export const OFF_SEASON_GROWTH = 0.5;
export const SEASON_BONUS = 0.5;

/**
 * The five crops. days: nights to maturity at full speed. seed: what one
 * seed costs. sell: coins one harvested unit brings. seasons: the seasons
 * the crop favours (fast growth, +50% sale price). Every crop is an original
 * name and its own palette, drawn in stages by render.js.
 */
export const CROPS = [
  {
    id: 'radish', name: 'Ember Radish', days: 1, seed: 3, sell: 8,
    seasons: ['Spring', 'Autumn'],
    leaf: '#3f9e4d', fruit: '#d94f3d', sprout: '#7cc46a',
  },
  {
    id: 'lettuce', name: 'Moon Lettuce', days: 1, seed: 4, sell: 10,
    seasons: ['Spring'],
    leaf: '#8fc25a', fruit: '#cfe8a0', sprout: '#a8d97e',
  },
  {
    id: 'tomato', name: 'Sun Tomato', days: 2, seed: 6, sell: 18,
    seasons: ['Summer'],
    leaf: '#2f7d3a', fruit: '#e8542f', sprout: '#6db85a',
  },
  {
    id: 'pumpkin', name: 'Dusk Pumpkin', days: 3, seed: 10, sell: 32,
    seasons: ['Autumn'],
    leaf: '#3c7a35', fruit: '#e8912d', sprout: '#79b657',
  },
  {
    id: 'starflower', name: 'Starflower', days: 3, seed: 12, sell: 40,
    seasons: ['Summer'],
    leaf: '#4a7d8c', fruit: '#b678e8', sprout: '#8fc7d4',
  },
];

/** The garden grid: 4 beds across, 3 down. */
export const GRID = { cols: 4, rows: 3, x: 176, y: 128, w: 232, h: 128, gapX: 16, gapY: 18 };

/** The gardener's palette: sage beds, terracotta paths, cream morning sky. */
export const PALETTE = {
  skyTop: '#f7ead0',
  skyBottom: '#f3d9a4',
  grass: '#8fbf6f',
  grassDark: '#7aa95c',
  path: '#d9b380',
  bedDry: '#a9805a',
  bedWet: '#6e4a2f',
  bedEdge: '#5d3d24',
  panel: '#fff8e7',
  panelEdge: '#c9a86a',
  ink: '#3a2c1c',
  muted: '#8a7355',
  gold: '#e8a91c',
  water: '#4aa8d8',
  weed: '#5b8c3e',
  wilt: '#9a8a6a',
  danger: '#c0392b',
  good: '#2e7d32',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'verdant-hollow.best';
