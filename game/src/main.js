// Sage & Sprout — boot and game loop.
// Reads ?seed=N and ?shot=start|play|water|end from the URL, builds the
// world, then runs the loop: consume queued input, act on it, draw.
// The live game state is exposed as window.SAGE so a playtest can read it.
import { CANVAS_W, CANVAS_H, CROPS, CROP_ORDER, TOOLS } from './config.js';
import { createWorld, advanceDay, tillTile, plantTile, waterTile, compostTile, clearPest, harvestTile, buySeed, buyCompost, sellHarvest, seasonOf } from './world.js';
import { createInput, inRect } from './input.js';
import { drawGame, layout, tileAt, tileRect } from './render.js';
import { stageShot, shotUi } from './shots.js';
import { sfx, unlockAudio, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot') || '';

let world;
let ui;
if (shot && ['start', 'play', 'water', 'end'].includes(shot)) {
  world = stageShot(shot, seed);
  ui = { ...shotUi(shot), mouseX: -1, mouseY: -1, mouseIn: false, paused: false, muted: false, toast: '', time: 0 };
  if (shot === 'water') {
    // Park the watering can over a tilled bed so the droplets show.
    const r = tileRect(7);
    ui.mouseX = r.x + r.w / 2;
    ui.mouseY = r.y + r.h / 2;
    ui.mouseIn = true;
    ui.stagedMouse = true; // keep the staged cursor until the player moves
  }
} else {
  world = createWorld(seed);
  ui = { mode: 'title', tool: 'water', selectedSeed: 'radish', mouseX: -1, mouseY: -1, mouseIn: false, paused: false, muted: false, toast: '', time: 0 };
}

const input = createInput(canvas);
window.SAGE = { world, ui, version: 1 };

function setToast(msg) {
  ui.toast = msg;
  window.clearTimeout(ui._toastTimer);
  ui._toastTimer = window.setTimeout(() => { ui.toast = ''; }, 2600);
}

function useToolOnTile(index) {
  const t = world.tiles[index];
  if (!t) return;
  if (ui.tool === 'hoe') {
    if (t.pest) { if (clearPest(world, index)) sfx.weed(); return; }
    if (tillTile(world, index)) sfx.till();
    else sfx.error();
  } else if (ui.tool === 'water') {
    if (waterTile(world, index)) sfx.water();
    else sfx.error();
  } else if (ui.tool === 'seeds') {
    if (plantTile(world, index, ui.selectedSeed)) sfx.plant();
    else { sfx.error(); setToast('That bed is not ready — till it first, or pick a seed you own.'); }
  } else if (ui.tool === 'harvest') {
    if (harvestTile(world, index)) sfx.harvest();
    else { sfx.error(); setToast('Nothing ripe on that bed yet.'); }
  }
}

function endDay() {
  if (world.over) return;
  const { rained, seasonEnded } = advanceDay(world);
  if (rained) sfx.rain();
  if (seasonEnded) {
    sfx.seasonEnd();
    ui.mode = 'summary';
  } else {
    sfx.newDay();
    setToast(rained ? 'A new day — rain watered every bed!' : 'A new day dawns over the garden.');
  }
}

function restart() {
  world = createWorld(seed);
  ui.mode = 'title';
  ui.tool = 'water';
  ui.selectedSeed = 'radish';
  ui.paused = false;
  window.SAGE.world = world;
  setToast('A fresh garden, a fresh year.');
}

function handleClick(x, y) {
  unlockAudio();
  const L = layout();
  if (ui.mode === 'title') {
    if (inRect(x, y, L.titleStart)) { ui.mode = 'playing'; sfx.click(); }
    return;
  }
  if (ui.mode === 'summary') {
    if (inRect(x, y, L.summaryNext)) {
      if (world.over) restart();
      else { ui.mode = 'playing'; sfx.click(); }
    }
    return;
  }
  if (world.over) return;
  if (inRect(x, y, L.mute)) { ui.muted = toggleMute(); return; }
  if (inRect(x, y, L.pause)) { ui.paused = !ui.paused; sfx.click(); return; }
  if (inRect(x, y, L.endDay)) { endDay(); return; }
  for (const id of ['hoe', 'water', 'seeds', 'harvest']) {
    if (inRect(x, y, L.tools[id])) {
      ui.tool = id;
      sfx.click();
      return;
    }
  }
  for (const id of CROP_ORDER) {
    if (inRect(x, y, L.seeds[id])) {
      ui.selectedSeed = id;
      ui.tool = 'seeds';
      sfx.click();
      return;
    }
  }
  if (inRect(x, y, L.sellAll)) {
    const gained = sellHarvest(world);
    if (gained > 0) sfx.coin();
    else { sfx.error(); setToast('Nothing to sell yet — harvest a ripe crop first.'); }
    return;
  }
  for (const id of CROP_ORDER) {
    if (inRect(x, y, L.shop[id])) {
      if (buySeed(world, id)) sfx.coin();
      else { sfx.error(); setToast(`Not enough coins for a ${CROPS[id].name} seed.`); }
      return;
    }
  }
  if (inRect(x, y, L.buyCompost)) {
    if (buyCompost(world)) sfx.coin();
    else { sfx.error(); setToast('Not enough coins for compost.'); }
    return;
  }
  const tile = tileAt(x, y);
  if (tile >= 0) useToolOnTile(tile);
}

function handleKey(key) {
  unlockAudio();
  if (key === 'm' || key === 'M') { ui.muted = toggleMute(); return; }
  if (key === 'p' || key === 'P') {
    if (ui.mode === 'playing') { ui.paused = !ui.paused; sfx.click(); }
    return;
  }
  if (key === 'r' || key === 'R') { restart(); return; }
  if (ui.mode === 'title') {
    if (key === 'Enter' || key === ' ') { ui.mode = 'playing'; sfx.click(); }
    return;
  }
  if (ui.mode === 'summary') {
    if (key === 'Enter' || key === ' ') {
      if (world.over) restart();
      else ui.mode = 'playing';
      sfx.click();
    }
    return;
  }
  if (ui.paused || world.over) return;
  if (key >= '1' && key <= '4') {
    ui.tool = ['hoe', 'water', 'seeds', 'harvest'][Number(key) - 1];
    sfx.click();
    return;
  }
  if (key === ' ' || key === 'Enter') { endDay(); return; }
  if (key === 'c' || key === 'C') {
    // Compost the bed under the cursor, for keyboard-only players.
    const tile = tileAt(ui.mouseX, ui.mouseY);
    if (tile >= 0 && compostTile(world, tile)) sfx.plant();
    return;
  }
}

function frame(now) {
  ui.time = now / 1000;
  if (input.mouseIn) {
    ui.mouseX = input.mouseX;
    ui.mouseY = input.mouseY;
    ui.mouseIn = true;
    ui.stagedMouse = false;
  } else if (!ui.stagedMouse) {
    ui.mouseIn = false;
  }
  ui.muted = isMuted();
  for (const c of input.clicks.splice(0)) handleClick(c.x, c.y);
  for (const k of input.keys.splice(0)) handleKey(k);
  drawGame(ctx, world, ui);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
