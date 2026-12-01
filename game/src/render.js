// Sage & Sprout — every pixel the player sees: the garden beds, the
// crops at each stage of growth, the watering can in hand, the seed and
// harvest inventory, the season calendar, and the overlays. It also owns
// the screen layout, so main.js hit-tests clicks against the same rects
// this file draws.
import {
  CANVAS_W, CANVAS_H, GRID_COLS, GRID_ROWS, GRID_X, GRID_Y, TILE, TILE_GAP,
  CROPS, CROP_ORDER, TOOLS, SEASONS, SEASON_DAYS, PALETTE,
} from './config.js';
import {
  seasonOf, growthStage, isRipe, sellPrice, ripeCount, plantedCount,
  harvestTotal, seedTotal, tileIndex,
} from './world.js';
import { inRect } from './input.js';

// ---- layout: one source of truth for drawing and click testing ----
export function layout() {
  const leftX = 16, leftW = 208;
  let y = 104;
  const tools = {};
  for (const id of ['hoe', 'water', 'seeds', 'harvest']) {
    tools[id] = { x: leftX, y, w: leftW, h: 46 };
    y += 52;
  }
  y += 22; // seeds header space
  const seeds = {};
  for (const id of CROP_ORDER) {
    seeds[id] = { x: leftX, y, w: leftW, h: 40 };
    y += 44;
  }
  y += 22; // harvest header space
  const harvest = {};
  for (const id of CROP_ORDER) {
    harvest[id] = { x: leftX, y, w: leftW, h: 30 };
    y += 32;
  }
  const sellAll = { x: leftX, y: y + 4, w: leftW, h: 34 };

  const rightX = 1004, rightW = 260;
  let ry = 284; // market rows sit under the MARKET header
  const shop = {};
  for (const id of CROP_ORDER) {
    shop[id] = { x: rightX + 12, y: ry, w: rightW - 24, h: 36 };
    ry += 40;
  }
  const buyCompost = { x: rightX + 12, y: ry + 4, w: rightW - 24, h: 34 };

  return {
    tools, seeds, harvest, sellAll, shop, buyCompost,
    endDay: { x: 248, y: 648, w: 220, h: 52 },
    mute: { x: 1180, y: 12, w: 40, h: 40 },
    pause: { x: 1132, y: 12, w: 40, h: 40 },
    titleStart: { x: 490, y: 540, w: 300, h: 56 },
    summaryNext: { x: 490, y: 520, w: 300, h: 56 },
    restart: { x: 490, y: 520, w: 300, h: 56 },
  };
}

export function tileAt(x, y) {
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const tx = GRID_X + col * (TILE + TILE_GAP);
      const ty = GRID_Y + row * (TILE + TILE_GAP);
      if (x >= tx && x < tx + TILE && y >= ty && y < ty + TILE) return tileIndex(col, row);
    }
  }
  return -1;
}

export function tileRect(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    x: GRID_X + col * (TILE + TILE_GAP),
    y: GRID_Y + row * (TILE + TILE_GAP),
    w: TILE, h: TILE,
  };
}

// ---- small drawing helpers ----

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- crops: recognisable at every stage, drawn in code ----

function drawCrop(ctx, cropId, stage, cx, baseY, s) {
  const def = CROPS[cropId];
  const leafC = def.leaf;
  const fruitC = def.fruit;
  if (stage === 0) {
    leaf(ctx, cx - 4 * s, baseY - 6 * s, 14 * s, -0.7, def.sprout);
    leaf(ctx, cx + 4 * s, baseY - 6 * s, 14 * s, -2.4, def.sprout);
    return;
  }
  // stem
  ctx.strokeStyle = leafC;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - 26 * s);
  ctx.stroke();
  leaf(ctx, cx - 6 * s, baseY - 14 * s, 18 * s, -0.8, leafC);
  leaf(ctx, cx + 6 * s, baseY - 18 * s, 18 * s, -2.3, leafC);
  if (stage === 1) return;
  leaf(ctx, cx - 8 * s, baseY - 26 * s, 20 * s, -0.9, leafC);
  leaf(ctx, cx + 8 * s, baseY - 30 * s, 20 * s, -2.2, leafC);
  if (stage === 2) {
    // buds: small pale dots where fruit will come
    ctx.fillStyle = '#fff3c4';
    for (const [dx, dy] of [[-10, -30], [10, -34], [0, -40]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // stage 3: the fruit itself, different for every crop
  if (cropId === 'radish') {
    ctx.fillStyle = fruitC;
    ctx.beginPath();
    ctx.arc(cx, baseY - 8 * s, 13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx - 4 * s, baseY - 11 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, cx, baseY - 22 * s, 22 * s, -1.2, leafC);
    leaf(ctx, cx, baseY - 22 * s, 22 * s, -1.9, leafC);
  } else if (cropId === 'tomato') {
    ctx.fillStyle = fruitC;
    for (const [dx, dy, r] of [[-11, -26, 8], [9, -32, 9], [0, -18, 7]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx + (dx - 2) * s, baseY + (dy - 2) * s, 2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fruitC;
    }
  } else if (cropId === 'pumpkin') {
    ctx.fillStyle = fruitC;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 12 * s, 20 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d96f0e';
    ctx.lineWidth = 2 * s;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, baseY - 12 * s, 5 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = leafC;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 26 * s);
    ctx.quadraticCurveTo(cx + 4 * s, baseY - 34 * s, cx + 10 * s, baseY - 32 * s);
    ctx.stroke();
  } else if (cropId === 'sunmelon') {
    ctx.fillStyle = fruitC;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 12 * s, 17 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f8f3e';
    ctx.lineWidth = 2.5 * s;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * s, baseY - 24 * s);
      ctx.quadraticCurveTo(cx + dx * s, baseY - 12 * s, cx + dx * s, baseY - 1 * s);
      ctx.stroke();
    }
  }
}

function drawWeed(ctx, cx, baseY, s) {
  ctx.strokeStyle = '#4c7a2e';
  ctx.lineWidth = 2.5 * s;
  for (const [dx, h, a] of [[-12, 22, -0.5], [0, 28, 0.1], [12, 20, 0.6]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * s, baseY);
    ctx.quadraticCurveTo(cx + dx * s + a * 20 * s, baseY - h * 0.6 * s, cx + dx * s + a * 30 * s, baseY - h * s);
    ctx.stroke();
  }
}

function drawPest(ctx, cx, baseY, s) {
  ctx.fillStyle = '#3a2a1a';
  for (const [dx, dy] of [[-8, -8], [6, -14], [2, -4]]) {
    ctx.beginPath();
    ctx.arc(cx + dx * s, baseY + dy * s, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The watering can, drawn in hand at the cursor (and big in the tool list).
export function drawWateringCan(ctx, x, y, s, droplets) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // body
  ctx.fillStyle = '#4a90c2';
  ctx.beginPath();
  ctx.moveTo(-14, -8);
  ctx.lineTo(10, -8);
  ctx.lineTo(14, 14);
  ctx.lineTo(-10, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a78a8';
  ctx.fillRect(-14, -8, 24, 5);
  // spout
  ctx.strokeStyle = '#4a90c2';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, 2);
  ctx.lineTo(26, -6);
  ctx.stroke();
  // rose head
  ctx.fillStyle = '#6fb3dd';
  ctx.beginPath();
  ctx.arc(28, -8, 5, 0, Math.PI * 2);
  ctx.fill();
  // handle
  ctx.strokeStyle = '#2f6a94';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-4, -2, 12, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();
  if (droplets) {
    ctx.fillStyle = PALETTE.water;
    for (const d of droplets) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawToolIcon(ctx, toolId, x, y, s) {
  if (toolId === 'hoe') {
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(x - 8 * s, y + 10 * s);
    ctx.lineTo(x + 8 * s, y - 10 * s);
    ctx.stroke();
    ctx.fillStyle = '#b9c4cc';
    ctx.beginPath();
    ctx.moveTo(x + 8 * s, y - 10 * s);
    ctx.lineTo(x + 16 * s, y - 2 * s);
    ctx.lineTo(x + 10 * s, y + 2 * s);
    ctx.closePath();
    ctx.fill();
  } else if (toolId === 'water') {
    drawWateringCan(ctx, x, y, 0.8 * s, null);
  } else if (toolId === 'seeds') {
    ctx.fillStyle = '#e8a91c';
    for (const [dx, dy] of [[-6, -4], [5, -6], [0, 5]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * s, y + dy * s, 4 * s, 6 * s, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // basket
    ctx.fillStyle = '#b07a3e';
    ctx.beginPath();
    ctx.moveTo(x - 12 * s, y - 2 * s);
    ctx.lineTo(x + 12 * s, y - 2 * s);
    ctx.lineTo(x + 8 * s, y + 10 * s);
    ctx.lineTo(x - 8 * s, y + 10 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a5a2a';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.arc(x, y - 2 * s, 9 * s, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#e0392f';
    ctx.beginPath();
    ctx.arc(x - 4 * s, y - 5 * s, 4 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f9e4d';
    ctx.beginPath();
    ctx.arc(x + 5 * s, y - 5 * s, 4 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- the main draw ----

export function drawGame(ctx, world, ui) {
  const L = layout();
  const season = seasonOf(world);
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // sky + lawn
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 64, CANVAS_W, CANVAS_H - 64);
  // lawn texture: soft darker tufts
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let i = 0; i < 40; i++) {
    const px = ((i * 173) % 1240) + 20;
    const py = 90 + ((i * 97) % 560);
    ctx.beginPath();
    ctx.arc(px, py, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTopBar(ctx, world, ui, L);
  drawLeftPanel(ctx, world, ui, L);
  drawGarden(ctx, world, ui);
  drawRightPanel(ctx, world, ui, L);
  drawBottomStrip(ctx, world, ui, L);

  if (ui.mode === 'title') drawTitle(ctx, world, ui, L);
  if (ui.mode === 'summary' && world.seasonSummary) drawSummary(ctx, world, ui, L);
  if (world.over && ui.mode === 'playing') drawFinal(ctx, world, ui, L);
  if (ui.paused && ui.mode === 'playing') {
    ctx.fillStyle = 'rgba(20,30,15,0.55)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    text(ctx, 'Paused', CANVAS_W / 2, CANVAS_H / 2 - 10, 44, '#fff', 'center', true);
    text(ctx, 'Press P to keep gardening', CANVAS_W / 2, CANVAS_H / 2 + 34, 18, '#fff', 'center');
  }

  // watering can in hand: follows the cursor whenever the can is picked
  if (ui.tool === 'water' && ui.mouseIn && ui.mode === 'playing' && !ui.paused) {
    const drops = [];
    const hover = tileAt(ui.mouseX, ui.mouseY);
    if (hover >= 0 && world.tiles[hover].soil === 'tilled') {
      const r = tileRect(hover);
      for (let i = 0; i < 5; i++) {
        const t = (ui.time * 0.9 + i * 0.2) % 1;
        drops.push({
          x: r.x + 18 + i * 16 + Math.sin(t * 9 + i) * 3,
          y: r.y + 30 + t * 60,
          r: 2.5 + t * 1.5,
        });
      }
    }
    drawWateringCan(ctx, ui.mouseX, ui.mouseY - 6, 1.15, drops);
  }
}

function drawTopBar(ctx, world, ui, L) {
  ctx.fillStyle = '#2c3a26';
  ctx.fillRect(0, 0, CANVAS_W, 64);
  text(ctx, '🌱 Sage & Sprout', 20, 33, 26, '#f5e9c8', 'left', true);

  // season calendar: the season name, day pips and a progress bar
  const season = seasonOf(world);
  const calX = 330, calY = 10, calW = 560, calH = 44;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, calX, calY, calW, calH, 10);
  ctx.fill();
  text(ctx, `${season.name} · Day ${world.day} / ${SEASON_DAYS}`, calX + 14, calY + 15, 15, '#ffe9a8', 'left', true);
  // 14 day pips, kept clear of the season dots at the bar's right end
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const px = calX + 14 + (d - 1) * ((calW - 28 - 104) / SEASON_DAYS) + 4;
    const py = calY + 32;
    ctx.fillStyle = d < world.day ? '#ffd76a' : d === world.day ? '#fff' : 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(px, py, d === world.day ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // season dots: Spring / Summer / Autumn
  SEASONS.forEach((s, i) => {
    const sx = calX + calW - 96 + i * 30;
    ctx.fillStyle = i === world.seasonIndex ? '#ffd76a' : 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(sx, calY + 14, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, s.name[0], sx, calY + 15, 10, '#2c3a26', 'center', true);
  });

  // coins
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(940, 32, 13, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '¢', 940, 33, 15, '#8a5a00', 'center', true);
  text(ctx, String(world.coins), 960, 33, 22, '#fff', 'left', true);

  // rain + ripe indicators
  if (world.lastRain) text(ctx, '🌧 rained last night', 1010, 20, 12, '#bfe3ff', 'left');
  const ripe = ripeCount(world);
  if (ripe > 0) text(ctx, `🍅 ${ripe} ripe!`, 1010, 42, 12, '#ffb3a0', 'left');

  // pause + mute buttons
  for (const [rect, label, active] of [
    [L.pause, ui.paused ? '▶' : '❚❚', false],
    [L.mute, ui.muted ? '🔇' : '🔊', false],
  ]) {
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 16, '#fff', 'center');
  }
}

function drawLeftPanel(ctx, world, ui, L) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 8, 72, 224, 640, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  text(ctx, 'TOOLS  ·  keys 1–4', 16, 90, 13, PALETTE.softInk, 'left', true);
  for (const id of ['hoe', 'water', 'seeds', 'harvest']) {
    const r = L.tools[id];
    const selected = ui.tool === id;
    ctx.fillStyle = selected ? '#dcefd2' : '#f3ead2';
    roundRect(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.accentDark : '#d8c49a';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawToolIcon(ctx, id, r.x + 24, r.y + r.h / 2, 1);
    text(ctx, TOOLS[id].name, r.x + 48, r.y + 16, 15, PALETTE.ink, 'left', true);
    text(ctx, TOOLS[id].blurb, r.x + 48, r.y + 33, 11, PALETTE.softInk, 'left');
    text(ctx, TOOLS[id].key, r.x + r.w - 14, r.y + 14, 12, PALETTE.softInk, 'right', true);
  }

  // seed inventory (headers sit in the gaps layout() leaves above the rows)
  text(ctx, 'SEED INVENTORY', 16, L.seeds.radish.y - 11, 13, PALETTE.softInk, 'left', true);
  for (const id of CROP_ORDER) {
    const r = L.seeds[id];
    const def = CROPS[id];
    const selected = ui.tool === 'seeds' && ui.selectedSeed === id;
    const owned = world.seeds[id] || 0;
    ctx.fillStyle = selected ? '#ffe9a8' : owned > 0 ? '#fff' : '#f0e6d0';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : '#d8c49a';
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    drawCrop(ctx, id, 3, r.x + 22, r.y + r.h - 6, 0.55);
    text(ctx, def.name, r.x + 42, r.y + 13, 14, PALETTE.ink, 'left', true);
    text(ctx, `${def.daysToGrow}d · sells ${sellPrice(world, id)}¢`, r.x + 42, r.y + 29, 11, PALETTE.softInk, 'left');
    text(ctx, `× ${owned}`, r.x + r.w - 10, r.y + 20, 16, owned > 0 ? PALETTE.ink : '#b09a78', 'right', true);
  }

  // harvest inventory
  text(ctx, 'HARVEST INVENTORY', 16, L.harvest.radish.y - 11, 13, PALETTE.softInk, 'left', true);
  for (const id of CROP_ORDER) {
    const r = L.harvest[id];
    const def = CROPS[id];
    const n = world.harvest[id];
    ctx.fillStyle = n > 0 ? '#eef7e6' : '#f5efdd';
    roundRect(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    text(ctx, `${def.name}`, r.x + 10, r.y + 15, 13, PALETTE.ink, 'left');
    text(ctx, `${sellPrice(world, id)}¢ each`, r.x + 92, r.y + 15, 11, PALETTE.softInk, 'left');
    text(ctx, `× ${n}`, r.x + r.w - 10, r.y + 15, 14, n > 0 ? PALETTE.accentDark : '#b09a78', 'right', true);
  }
  const s = L.sellAll;
  const total = harvestTotal(world);
  ctx.fillStyle = total > 0 ? PALETTE.gold : '#d8c49a';
  roundRect(ctx, s.x, s.y, s.w, s.h, 9);
  ctx.fill();
  text(ctx, total > 0 ? `Sell all harvest (${total})` : 'Sell all harvest', s.x + s.w / 2, s.y + s.h / 2, 14, total > 0 ? '#4a3200' : '#8a7a5a', 'center', true);
}

function drawGarden(ctx, world, ui) {
  const hover = ui.mouseIn && ui.mode === 'playing' ? tileAt(ui.mouseX, ui.mouseY) : -1;
  for (let i = 0; i < world.tiles.length; i++) {
    const t = world.tiles[i];
    const r = tileRect(i);
    const cx = r.x + r.w / 2;
    // soil
    let soil = PALETTE.grass;
    if (t.soil === 'tilled') soil = t.moisture > 0 ? PALETTE.soilWet : PALETTE.soilTilled;
    ctx.fillStyle = soil;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    if (t.soil === 'grass') {
      // grass blades
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      for (let b = 0; b < 4; b++) {
        const bx = r.x + 20 + b * 26;
        ctx.beginPath();
        ctx.moveTo(bx, r.y + r.h - 14);
        ctx.lineTo(bx + 4, r.y + r.h - 26);
        ctx.stroke();
      }
    } else {
      // furrows
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 3;
      for (let f = 1; f <= 3; f++) {
        ctx.beginPath();
        ctx.moveTo(r.x + 10, r.y + f * 28);
        ctx.lineTo(r.x + r.w - 10, r.y + f * 28);
        ctx.stroke();
      }
      if (t.moisture > 0) {
        ctx.fillStyle = 'rgba(74,168,224,0.35)';
        roundRect(ctx, r.x + 6, r.y + r.h - 22, r.w - 12, 14, 7);
        ctx.fill();
        text(ctx, '💧 wet', r.x + r.w / 2, r.y + r.h - 14, 11, '#dff2ff', 'center', true);
      }
    }
    if (t.crop) {
      const stage = growthStage(t);
      drawCrop(ctx, t.crop.id, stage, cx, r.y + r.h - 18, 1.15);
      if (isRipe(t)) {
        ctx.fillStyle = 'rgba(255,215,106,0.95)';
        roundRect(ctx, r.x + 8, r.y + 6, 62, 20, 10);
        ctx.fill();
        text(ctx, '✓ RIPE', r.x + 39, r.y + 17, 12, '#4a3200', 'center', true);
      } else {
        const def = CROPS[t.crop.id];
        text(ctx, `${t.crop.growth}/${def.daysToGrow}d`, r.x + r.w - 8, r.y + 16, 11, 'rgba(255,255,255,0.9)', 'right', true);
      }
    }
    if (t.weed) drawWeed(ctx, cx, r.y + r.h - 10, 1);
    if (t.pest) drawPest(ctx, cx, r.y + 30, 1);
    if (t.compost && t.crop) {
      ctx.fillStyle = '#7a4a21';
      ctx.beginPath();
      ctx.arc(r.x + r.w - 14, r.y + r.h - 14, 8, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, 'C', r.x + r.w - 14, r.y + r.h - 13, 11, '#fff', 'center', true);
    }
    // hover highlight + tool hint
    if (i === hover) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
      ctx.stroke();
      const hint = ui.tool === 'hoe' ? (t.weed ? 'Clear weeds' : t.soil === 'grass' ? 'Till' : '—')
        : ui.tool === 'water' ? (t.soil === 'tilled' ? 'Water' : 'Till first')
        : ui.tool === 'seeds' ? (t.soil === 'tilled' && !t.crop ? `Plant ${CROPS[ui.selectedSeed].name}` : '—')
        : isRipe(t) ? 'Harvest!' : 'Not ripe yet';
      text(ctx, hint, cx, r.y - 8, 12, '#fff', 'center', true);
    }
  }
  // garden label
  text(ctx, `Your garden — ${plantedCount(world)} planted · ${ripeCount(world)} ripe`, GRID_X, 86, 13, '#2c3a26', 'left', true);
}

function drawRightPanel(ctx, world, ui, L) {
  const x = 1004, w = 260;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, 72, w, 640, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  const season = seasonOf(world);
  text(ctx, 'SEASON', x + 14, 92, 13, PALETTE.softInk, 'left', true);
  text(ctx, season.name, x + 14, 118, 26, PALETTE.ink, 'left', true);
  text(ctx, `Day ${world.day} of ${SEASON_DAYS}`, x + 14, 142, 14, PALETTE.softInk, 'left');
  // progress bar
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, x + 14, 156, w - 28, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, x + 14, 156, (w - 28) * (world.day / SEASON_DAYS), 12, 6);
  ctx.fill();

  // star crop of the season
  const star = CROPS[season.star];
  ctx.fillStyle = '#fff3c4';
  roundRect(ctx, x + 14, 180, w - 28, 64, 10);
  ctx.fill();
  drawCrop(ctx, season.star, 3, x + 40, 232, 0.7);
  text(ctx, '★ Season star', x + 66, 200, 13, '#8a5a00', 'left', true);
  text(ctx, `${star.name} sells ×${season.bonus}`, x + 66, 220, 14, PALETTE.ink, 'left', true);
  text(ctx, `(${sellPrice(world, season.star)}¢ each this season)`, x + 66, 236, 11, PALETTE.softInk, 'left');

  // market
  text(ctx, 'MARKET — buy seeds', x + 14, 272, 13, PALETTE.softInk, 'left', true);
  for (const id of CROP_ORDER) {
    const r = L.shop[id];
    const def = CROPS[id];
    const afford = world.coins >= def.seedCost;
    ctx.fillStyle = afford ? '#eef7e6' : '#f5efdd';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#d8c49a';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawCrop(ctx, id, 0, r.x + 16, r.y + r.h - 8, 0.6);
    text(ctx, `${def.name} seed`, r.x + 32, r.y + 18, 13, PALETTE.ink, 'left');
    text(ctx, `${def.seedCost}¢`, r.x + r.w - 10, r.y + 18, 13, afford ? PALETTE.accentDark : '#b09a78', 'right', true);
  }
  const bc = L.buyCompost;
  ctx.fillStyle = world.coins >= 5 ? '#eef7e6' : '#f5efdd';
  roundRect(ctx, bc.x, bc.y, bc.w, bc.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#d8c49a';
  ctx.stroke();
  text(ctx, `Compost ×${world.compost} — buy 5¢`, bc.x + bc.w / 2, bc.y + 17, 13, PALETTE.ink, 'center');

  // garden log
  text(ctx, 'GARDEN LOG', x + 14, 500, 13, PALETTE.softInk, 'left', true);
  ctx.fillStyle = '#f3ead2';
  roundRect(ctx, x + 14, 512, w - 28, 130, 10);
  ctx.fill();
  world.log.slice(0, 5).forEach((line, i) => {
    text(ctx, line, x + 22, 530 + i * 26, 12, i === 0 ? PALETTE.ink : PALETTE.softInk, 'left');
  });

  // season totals
  text(ctx, `This season: ${world.seasonHarvested} harvested · ${world.seasonEarned}¢ earned`, x + 14, 672, 12, PALETTE.softInk, 'left');
  text(ctx, `All time: ${world.totalHarvested} harvested · ${world.totalEarned}¢ earned`, x + 14, 692, 12, PALETTE.softInk, 'left');
}

function drawBottomStrip(ctx, world, ui, L) {
  // selected tool readout + end day button
  const r = L.endDay;
  ctx.fillStyle = world.over ? '#9a8a6a' : PALETTE.accentDark;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  text(ctx, world.over ? 'Season over' : '🌙  End Day  (Space)', r.x + r.w / 2, r.y + r.h / 2, 18, '#fff', 'center', true);

  const tool = TOOLS[ui.tool];
  const seedNote = ui.tool === 'seeds' ? ` — planting ${CROPS[ui.selectedSeed].name} (click a seed to change)` : '';
  text(ctx, `Tool: ${tool.name} · ${tool.blurb}${seedNote}`, 480, 668, 14, '#2c3a26', 'left');
  text(ctx, 'Click a bed to use the tool · Space ends the day · R restart · M mute · P pause', 480, 692, 12, '#4a5a40', 'left');
  if (ui.toast) {
    text(ctx, ui.toast, 480, 636, 14, '#2c3a26', 'left', true);
  }
}

function drawTitle(ctx, world, ui, L) {
  ctx.fillStyle = 'rgba(24,40,18,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 340, 110, 600, 470, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🌱', 640, 175, 52, PALETTE.ink, 'center');
  text(ctx, 'Sage & Sprout', 640, 225, 44, PALETTE.ink, 'center', true);
  text(ctx, 'A quiet little gardening game', 640, 262, 18, PALETTE.softInk, 'center');
  const lines = [
    'Hoe the beds, plant seeds, water them every day,',
    'and harvest before the season turns. Each crop pays',
    'off on its own schedule — and each season rewards',
    'one star crop with double coins.',
    '',
    'Radish 2 days · Tomato 4 · Sunmelon 5 · Pumpkin 6',
    'Spring ★ Tomato · Summer ★ Sunmelon · Autumn ★ Pumpkin',
    '',
    'Mouse: pick tools & click beds   ·   1–4: tools',
    'Space: end the day   ·   R: restart   ·   M: mute',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 300 + i * 24, 15, i >= 8 ? PALETTE.accentDark : PALETTE.ink, 'center', i >= 8));
  const b = L.titleStart;
  ctx.fillStyle = PALETTE.accentDark;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, 'Start gardening  (Enter)', b.x + b.w / 2, b.y + b.h / 2, 19, '#fff', 'center', true);
}

function drawSummary(ctx, world, ui, L) {
  const s = world.seasonSummary;
  ctx.fillStyle = 'rgba(24,40,18,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 380, 140, 520, 380, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, s.final ? '🏆  The year is done!' : `🍂  ${s.season} has ended`, 640, 190, 32, PALETTE.ink, 'center', true);
  const rows = [
    [`Crops harvested this season`, `${s.harvested}`],
    [`Coins earned this season`, `${s.earned}¢`],
    [`Season bonus (${s.harvested} × 2¢)`, `+${s.bonus}¢`],
    [`Coins in your purse`, `${s.coins}¢`],
  ];
  if (s.final) rows.push(['Final score', `${world.finalScore}`]);
  rows.forEach(([label, value], i) => {
    const y = 240 + i * 36;
    text(ctx, label, 430, y, 16, PALETTE.ink, 'left');
    text(ctx, value, 850, y, 16, PALETTE.accentDark, 'right', true);
  });
  const b = L.summaryNext;
  ctx.fillStyle = PALETTE.accentDark;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, s.final ? 'Play again  (R)' : `Begin ${SEASONS[world.seasonIndex].name}  (Enter)`, b.x + b.w / 2, b.y + b.h / 2, 18, '#fff', 'center', true);
}

function drawFinal(ctx, world, ui, L) {
  // shown when the last season ended while still in 'playing' (safety net)
  ctx.fillStyle = 'rgba(24,40,18,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  text(ctx, '🏆  The year is done!', CANVAS_W / 2, 300, 40, '#fff', 'center', true);
  text(ctx, `Final score ${world.finalScore} · ${world.totalHarvested} crops · ${world.totalEarned}¢ earned`, CANVAS_W / 2, 350, 20, '#fff', 'center');
  text(ctx, 'Press R to play again', CANVAS_W / 2, 390, 18, '#ffe9a8', 'center');
}
