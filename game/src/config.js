// Sage & Sprout — tuning, crops, seasons and palette.
// One file holds every number the game balances on, so a tune never
// means hunting through the render or world code.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const GRID_X = 248;
export const GRID_Y = 96;
export const TILE = 118;
export const TILE_GAP = 8;

export const SEASON_DAYS = 14;
export const SEASONS = [
  { id: 'spring', name: 'Spring', star: 'tomato', sky: '#bfe8c9', grass: '#7cbf6a', bonus: 2 },
  { id: 'summer', name: 'Summer', star: 'sunmelon', sky: '#ffe9a8', grass: '#69b455', bonus: 2 },
  { id: 'autumn', name: 'Autumn', star: 'pumpkin', sky: '#f6c98f', grass: '#a8a04e', bonus: 2 },
];

// A crop pays off on its own schedule. daysToGrow is the number of
// watered days it needs; sell is the base coin price of one harvest.
// starSeason is the season whose calendar doubles its sell price.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', daysToGrow: 2, seedCost: 3, sell: 8,
    starSeason: null, yield: 2,
    sprout: '#7ed07e', leaf: '#3f9e4d', fruit: '#e14b5a',
    blurb: 'Fast and cheap. Two watered days and it is ready.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', daysToGrow: 4, seedCost: 7, sell: 18,
    starSeason: 'spring', yield: 2,
    sprout: '#86d186', leaf: '#2f8f3e', fruit: '#e0392f',
    blurb: 'Spring star crop: sells double in Spring.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', daysToGrow: 6, seedCost: 14, sell: 35,
    starSeason: 'autumn', yield: 1,
    sprout: '#8fd18a', leaf: '#2c7a34', fruit: '#f08c1e',
    blurb: 'Slow and heavy. Autumn star crop: sells double in Autumn.',
  },
  sunmelon: {
    id: 'sunmelon', name: 'Sunmelon', daysToGrow: 5, seedCost: 25, sell: 60,
    starSeason: 'summer', yield: 1,
    sprout: '#9ad67f', leaf: '#2f8f3e', fruit: '#f5c542',
    blurb: 'Summer star crop: sells double in Summer. Worth the wait.',
  },
};

export const CROP_ORDER = ['radish', 'tomato', 'pumpkin', 'sunmelon'];

export const TOOLS = {
  hoe: { id: 'hoe', name: 'Hoe', key: '1', blurb: 'Till grass, clear weeds' },
  water: { id: 'water', name: 'Watering Can', key: '2', blurb: 'Water a tilled bed' },
  seeds: { id: 'seeds', name: 'Seeds', key: '3', blurb: 'Plant the chosen seed' },
  harvest: { id: 'harvest', name: 'Basket', key: '4', blurb: 'Harvest ripe crops' },
};

export const TUNING = {
  startCoins: 60,
  startSeeds: { radish: 3, tomato: 2, pumpkin: 0, sunmelon: 0 },
  compostCost: 5,
  weedChancePerTilePerDay: 0.07,
  pestChancePerTilePerDay: 0.04,
  rainChancePerDay: 0.25,
  // Moisture: a watered tile stays wet for this many days.
  moistureDays: 2,
  // A composted tile grows one extra stage-step per watered day.
  compostBoost: 1,
  // Season-end bonus: coins per crop harvested during the season.
  seasonBonusPerHarvest: 2,
};

export const PALETTE = {
  sky: '#cfeecf',
  panel: '#fff8e7',
  panelEdge: '#c9a86a',
  ink: '#2c3a26',
  softInk: '#5d6b52',
  accent: '#3f9e4d',
  accentDark: '#2c7a34',
  gold: '#e8a91c',
  soilDry: '#8a5a33',
  soilWet: '#5f3d22',
  soilTilled: '#a06a3c',
  grass: '#7cbf6a',
  grassDark: '#5da24e',
  water: '#4aa8e0',
  danger: '#d84a35',
};
