// Sage & Sprout — the staged screenshot scenes.
// Each scene is built by playing the real game: the same till / plant /
// water / advanceDay calls a player makes, driven by the seeded RNG, so
// every screenshot is a genuine render of the rules, not a mock-up.
//
//   ?shot=start  title screen over a fresh garden
//   ?shot=play   mid-season garden, beds at several growth stages, HUD full
//   ?shot=water  watering can in hand over a bed, droplets in the air
//   ?shot=end    season-end summary with harvest totals
import { CROPS, CROP_ORDER } from './config.js';
import {
  createWorld, tillTile, plantTile, waterTile, compostTile,
  advanceDay, harvestTile, buySeed, sellHarvest, clearPest, tileIndex,
} from './world.js';

function tillRow(world, row, cols) {
  for (const c of cols) tillTile(world, tileIndex(c, row));
}

// A weed on a bed stops a planting, so staging clears it first with the
// hoe — the same action a player would take.
function plantRow(world, row, cropId, cols) {
  for (const c of cols) {
    const idx = tileIndex(c, row);
    if (world.tiles[idx].weed) tillTile(world, idx);
    if ((world.seeds[cropId] || 0) <= 0) buySeed(world, cropId);
    plantTile(world, idx, cropId);
  }
}

// Aphids block a day of growth, so staging shooes them off planted beds
// after each night — again the player's own action, not a shortcut.
function clearPests(world) {
  world.tiles.forEach((t, i) => { if (t.pest) clearPest(world, i); });
}

function waterRow(world, row, cols) {
  for (const c of cols) waterTile(world, tileIndex(c, row));
}

function waterAllPlanted(world) {
  world.tiles.forEach((t, i) => { if (t.crop) waterTile(world, i); });
}

// A garden with crops at several stages: radishes almost ripe, tomatoes
// half-grown, a pumpkin just sprouted, a sunmelon in bud — the result of
// six real days of play.
export function stagePlay(world) {
  world.coins = 128;
  tillRow(world, 0, [0, 1, 2, 3, 4, 5]);
  tillRow(world, 1, [0, 1, 2, 3, 4, 5]);
  tillRow(world, 2, [0, 1, 2, 3]);
  tillRow(world, 3, [0, 1, 2]);
  // Day 1: radishes and tomatoes go in.
  plantRow(world, 0, 'radish', [0, 1, 2]);
  plantRow(world, 1, 'tomato', [0, 1, 2, 3]);
  waterAllPlanted(world);
  advanceDay(world);
  clearPests(world);
  // Day 2: a pumpkin and the first sunmelon join.
  plantRow(world, 2, 'pumpkin', [0, 1]);
  plantRow(world, 3, 'sunmelon', [0]);
  waterAllPlanted(world);
  advanceDay(world);
  clearPests(world);
  // Days 3-5: keep everything watered; compost the sunmelon.
  compostTile(world, tileIndex(0, 3));
  for (let d = 0; d < 3; d++) {
    waterAllPlanted(world);
    advanceDay(world);
    clearPests(world);
  }
  // Day 6: pick what ripened for real, so the harvest inventory is
  // earned stock, not staged numbers — then plant one more radish row,
  // freshly sprouted, for the stage spread.
  harvestTile(world, tileIndex(0, 0));
  harvestTile(world, tileIndex(1, 0));
  harvestTile(world, tileIndex(0, 1));
  plantRow(world, 0, 'radish', [3, 4, 5]);
  waterRow(world, 0, [3, 4, 5]);
  // Restock the seed pouch so the inventory reads as a working garden.
  buySeed(world, 'radish');
  buySeed(world, 'radish');
  buySeed(world, 'tomato');
  return world;
}

export function stageWater(world) {
  stagePlay(world);
  // The player is mid-watering: the can is the active tool and the bed
  // under it is freshly wet. (main.js picks the water tool for this shot.)
  waterRow(world, 1, [1]);
  return world;
}

export function stageEnd(world) {
  stagePlay(world);
  // Play out the rest of Spring honestly: water, harvest what ripens,
  // sell it, and let the days run to the season's end.
  for (let d = 0; d < 9 && !world.seasonSummary; d++) {
    waterAllPlanted(world);
    world.tiles.forEach((t, i) => { if (t.crop) harvestTile(world, i); });
    if (d % 3 === 2) sellHarvest(world);
    advanceDay(world);
    clearPests(world);
  }
  return world;
}

export function stageShot(name, seed) {
  const world = createWorld(seed);
  if (name === 'play') return stagePlay(world);
  if (name === 'water') return stageWater(world);
  if (name === 'end') return stageEnd(world);
  return world; // 'start': a fresh garden under the title screen
}

export function shotUi(name) {
  if (name === 'start') return { mode: 'title', tool: 'water', selectedSeed: 'radish' };
  if (name === 'water') return { mode: 'playing', tool: 'water', selectedSeed: 'tomato' };
  if (name === 'end') return { mode: 'summary', tool: 'harvest', selectedSeed: 'radish' };
  return { mode: 'playing', tool: 'water', selectedSeed: 'radish' };
}
