// Sage & Sprout — keyboard and mouse state.
// The canvas is a fixed 1280x720 logical space scaled by CSS, so every
// pointer position is mapped back into logical coordinates here. Clicks
// and key presses are queued and consumed once per frame by main.js.

import { CANVAS_W, CANVAS_H } from './config.js';

export function createInput(canvas) {
  const input = {
    mouseX: -1,
    mouseY: -1,
    mouseIn: false,
    clicks: [],   // { x, y } in logical coordinates
    keys: [],     // key strings, in order pressed
  };

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(e.clientX, e.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseIn = true;
  });
  canvas.addEventListener('mouseleave', () => { input.mouseIn = false; });
  canvas.addEventListener('mousedown', (e) => {
    const p = toLogical(e.clientX, e.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.clicks.push(p);
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys.push(e.key);
  });

  return input;
}

export function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}
