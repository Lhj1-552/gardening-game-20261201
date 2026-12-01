// Sage & Sprout — the garden itself: beds, crops, water and soil,
// seasons, the economy. Every rule lives here; rendering only reads it.
//
// A tile is one bed:
//   soil: 'grass' | 'tilled'      (hoe turns grass into tilled)
//   moisture: 0..2                (days of wet left; water sets it to 2)
//   crop: null | { id, growth }   (growth counts watered days)
//   weed: boolean, pest: boolean  (block growth until cleared)
//   compost: boolean              (one extra growth step per watered day)
import { CROPS, CROP_ORDER, SEASONS, SEASON_DAYS, TUNING, GRID_COLS, GRID_ROWS } from './config.js';
import { makeRng, chance } from './rng.js';

export function tileIndex(col, row) {
  return row * GRID_COLS + col;
}

export function newTile() {
  return { soil: 'grass', moisture: 0, crop: null, weed: false, pest: false, compost: false };
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    day: 1,                 // day inside the current season, 1..14
    seasonIndex: 0,         // 0 Spring, 1 Summer, 2 Autumn
    coins: TUNING.startCoins,
    seeds: { ...TUNING.startSeeds },
    harvest: { radish: 0, tomato: 0, pumpkin: 0, sunmelon: 0 },
    compost: 1,
    tiles: [],
    totalHarvested: 0,
    totalEarned: 0,
    seasonHarvested: 0,     // crops picked this season (season-end bonus)
    seasonEarned: 0,        // coins earned this season
    lastRain: false,
    log: [],
    over: false,
    finalScore: 0,
    seasonSummary: null,    // filled when a season ends
  };
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) world.tiles.push(newTile());
  pushLog(world, 'Welcome to Sage & Sprout! Hoe a bed, plant a seed, water it.');
  return world;
}

export function seasonOf(world) {
  return SEASONS[world.seasonIndex];
}

export function seasonDay(world) {
  return world.day;
}

export function cropDef(id) {
  return CROPS[id];
}

export function growthStage(tile) {
  if (!tile.crop) return -1;
  const def = CROPS[tile.crop.id];
  const ratio = tile.crop.growth / def.daysToGrow;
  if (tile.crop.growth >= def.daysToGrow) return 3;
  if (ratio >= 0.66) return 2;
  if (ratio >= 0.33) return 1;
  return 0;
}

export function isRipe(tile) {
  return !!tile.crop && tile.crop.growth >= CROPS[tile.crop.id].daysToGrow;
}

export function sellPrice(world, cropId) {
  const def = CROPS[cropId];
  const season = seasonOf(world);
  return season.star === cropId ? def.sell * season.bonus : def.sell;
}

export function pushLog(world, text) {
  world.log.unshift(text);
  if (world.log.length > 5) world.log.length = 5;
}

// ---- player actions: each returns true when it did something ----

export function tillTile(world, index) {
  const t = world.tiles[index];
  if (!t) return false;
  if (t.weed) { t.weed = false; pushLog(world, 'Weeds cleared.'); return true; }
  if (t.soil === 'grass') { t.soil = 'tilled'; pushLog(world, 'Bed tilled — ready to plant.'); return true; }
  return false;
}

export function plantTile(world, index, cropId) {
  const t = world.tiles[index];
  if (!t || t.soil !== 'tilled' || t.crop || t.weed) return false;
  if ((world.seeds[cropId] || 0) <= 0) return false;
  world.seeds[cropId] -= 1;
  t.crop = { id: cropId, growth: 0 };
  pushLog(world, `Planted ${CROPS[cropId].name}. Water it to grow.`);
  return true;
}

export function waterTile(world, index) {
  const t = world.tiles[index];
  if (!t || t.soil !== 'tilled') return false;
  if (t.moisture >= TUNING.moistureDays) return false;
  t.moisture = TUNING.moistureDays;
  return true;
}

export function compostTile(world, index) {
  const t = world.tiles[index];
  if (!t || !t.crop || t.compost || world.compost <= 0) return false;
  world.compost -= 1;
  t.compost = true;
  pushLog(world, 'Compost added — this crop grows faster.');
  return true;
}

export function clearPest(world, index) {
  const t = world.tiles[index];
  if (!t || !t.pest) return false;
  t.pest = false;
  pushLog(world, 'Aphids shooed away.');
  return true;
}

export function harvestTile(world, index) {
  const t = world.tiles[index];
  if (!t || !isRipe(t)) return false;
  const def = CROPS[t.crop.id];
  world.harvest[t.crop.id] += def.yield;
  world.totalHarvested += def.yield;
  world.seasonHarvested += def.yield;
  t.crop = null;
  t.compost = false;
  pushLog(world, `Harvested ${def.yield} ${def.name}${def.yield > 1 ? 's' : ''} — sell them at the stall!`);
  return true;
}

export function buySeed(world, cropId) {
  const def = CROPS[cropId];
  if (world.coins < def.seedCost) return false;
  world.coins -= def.seedCost;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + 1;
  pushLog(world, `Bought 1 ${def.name} seed for ${def.seedCost} coins.`);
  return true;
}

export function buyCompost(world) {
  if (world.coins < TUNING.compostCost) return false;
  world.coins -= TUNING.compostCost;
  world.compost += 1;
  pushLog(world, `Bought compost for ${TUNING.compostCost} coins.`);
  return true;
}

export function sellHarvest(world) {
  let gained = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    const n = world.harvest[id];
    if (n > 0) {
      gained += n * sellPrice(world, id);
      count += n;
      world.harvest[id] = 0;
    }
  }
  if (count === 0) return 0;
  world.coins += gained;
  world.totalEarned += gained;
  world.seasonEarned += gained;
  pushLog(world, `Sold ${count} crops for ${gained} coins.`);
  return gained;
}

// ---- the day turns over: growth, drying, weeds, pests, rain ----

export function advanceDay(world) {
  if (world.over) return { rained: false, seasonEnded: false };
  const rng = world.rng;
  const rained = chance(rng, TUNING.rainChancePerDay);
  world.lastRain = rained;

  for (const t of world.tiles) {
    if (t.crop && !t.weed && !t.pest && (t.moisture > 0 || rained)) {
      t.crop.growth += 1 + (t.compost ? TUNING.compostBoost : 0);
      const def = CROPS[t.crop.id];
      if (t.crop.growth > def.daysToGrow) t.crop.growth = def.daysToGrow;
    }
    if (rained) t.moisture = TUNING.moistureDays;
    else if (t.moisture > 0) t.moisture -= 1;
    if (t.soil === 'tilled' && !t.crop && chance(rng, TUNING.weedChancePerTilePerDay)) t.weed = true;
    if (t.crop && !t.pest && chance(rng, TUNING.pestChancePerTilePerDay)) t.pest = true;
  }

  if (rained) pushLog(world, 'Rain overnight — every bed is watered!');

  let seasonEnded = false;
  if (world.day >= SEASON_DAYS) {
    seasonEnded = endSeason(world);
  } else {
    world.day += 1;
    pushLog(world, `Day ${world.day} of ${seasonOf(world).name}.`);
  }
  return { rained, seasonEnded };
}

function endSeason(world) {
  const season = seasonOf(world);
  const bonus = world.seasonHarvested * TUNING.seasonBonusPerHarvest;
  world.coins += bonus;
  world.totalEarned += bonus;
  world.seasonSummary = {
    season: season.name,
    harvested: world.seasonHarvested,
    earned: world.seasonEarned,
    bonus,
    coins: world.coins,
  };
  pushLog(world, `${season.name} ends — season bonus +${bonus} coins!`);
  if (world.seasonIndex >= SEASONS.length - 1) {
    world.over = true;
    world.finalScore = world.coins + world.totalHarvested * 3 + world.totalEarned;
    world.seasonSummary.final = true;
    return true;
  }
  world.seasonIndex += 1;
  world.day = 1;
  world.seasonHarvested = 0;
  world.seasonEarned = 0;
  return true;
}

// ---- helpers the HUD and the staged screenshots share ----

export function ripeCount(world) {
  return world.tiles.filter(isRipe).length;
}

export function plantedCount(world) {
  return world.tiles.filter((t) => !!t.crop).length;
}

export function harvestTotal(world) {
  return CROP_ORDER.reduce((n, id) => n + world.harvest[id], 0);
}

export function seedTotal(world) {
  return CROP_ORDER.reduce((n, id) => n + (world.seeds[id] || 0), 0);
}
