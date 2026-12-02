// Sunpatch Garden — everything the eye sees. One job: paint the state on
// the canvas, and answer "what is at this point" for the input layer.
// No rules here; the world owns those.
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, BEDS, PLOTS_PER_BED, CROPS, CROP_IDS,
  SEASONS, TOOLS, TOOL_NAMES,
} from './config.js';
import { stageOf, isReady } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

// ---- layout (single source of truth for drawing and hit-testing) ----
export const LAYOUT = {
  hud: { x: 0, y: 0, w: CANVAS_WIDTH, h: 64 },
  garden: { x: 32, y: 88, w: 840, h: 456 },
  bedH: 104, bedGap: 12, plotW: 128, plotGap: 10, plotH: 96,
  panel: { x: 888, y: 84, w: 360, h: 616 },
  tools: { x: 888, y: 84, w: 360, h: 118 },
  shop: { x: 888, y: 212, w: 360, h: 218 },
  basket: { x: 888, y: 440, w: 360, h: 108 },
  endDay: { x: 888, y: 560, w: 360, h: 56 },
  messages: { x: 888, y: 628, w: 360, h: 72 },
  gardener: { x: 120, y: 560 },
  titleStart: { x: 490, y: 520, w: 300, h: 64 },
  overRestart: { x: 490, y: 560, w: 300, h: 64 },
};

function plotRect(bed, slot) {
  const g = LAYOUT.garden;
  return {
    x: g.x + slot * (LAYOUT.plotW + LAYOUT.plotGap),
    y: g.y + bed * (LAYOUT.bedH + LAYOUT.bedGap),
    w: LAYOUT.plotW,
    h: LAYOUT.plotH,
  };
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** What lives at canvas point (x, y) while on `screen`. */
export function hitTest(screen, x, y) {
  if (screen === SCREEN_TITLE) {
    if (inRect(x, y, LAYOUT.titleStart)) return { kind: 'start' };
    return null;
  }
  if (screen === SCREEN_OVER) {
    if (inRect(x, y, LAYOUT.overRestart)) return { kind: 'restart' };
    return null;
  }
  if (screen === SCREEN_PAUSED) return { kind: 'resume' };
  // Play screen.
  if (inRect(x, y, { x: 1224, y: 12, w: 40, h: 40 })) return { kind: 'mute' };
  if (inRect(x, y, { x: 1176, y: 12, w: 40, h: 40 })) return { kind: 'pause' };
  if (inRect(x, y, LAYOUT.endDay)) return { kind: 'endday' };
  const t = LAYOUT.tools;
  for (let i = 0; i < TOOLS.length; i += 1) {
    const r = { x: t.x + (i % 2) * 182, y: t.y + 30 + Math.floor(i / 2) * 44, w: 178, h: 40 };
    if (inRect(x, y, r)) return { kind: 'tool', tool: TOOLS[i] };
  }
  const s = LAYOUT.shop;
  for (let i = 0; i < CROP_IDS.length; i += 1) {
    const rowY = s.y + 30 + i * 30;
    if (inRect(x, y, { x: s.x + 268, y: rowY, w: 88, h: 26 })) return { kind: 'buy', crop: CROP_IDS[i] };
    if (inRect(x, y, { x: s.x, y: rowY, w: 260, h: 26 })) return { kind: 'seed', crop: CROP_IDS[i] };
  }
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let slot = 0; slot < PLOTS_PER_BED; slot += 1) {
      const r = plotRect(bed, slot);
      if (inRect(x, y, r)) return { kind: 'plot', index: bed * PLOTS_PER_BED + slot };
    }
  }
  return null;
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

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700' : '400'} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'C', x, y + 1, r * 1.1, '#8a6d00', 'center', true);
}

// ---- crop art: one recognisable silhouette per crop and stage ----
function drawCrop(ctx, cropId, stage, cx, cy, size, ready, withered) {
  const crop = CROPS[cropId];
  const s = size / 2;
  if (withered) {
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 3;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + s * 0.7);
      ctx.quadraticCurveTo(cx + dx + 4, cy, cx + dx - 2, cy - s * 0.5);
      ctx.stroke();
    }
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#5a3a22';
    for (const [dx, dy] of [[-10, 4], [2, -2], [12, 6], [-2, 10]]) {
      ellipse(ctx, cx + dx, cy + dy, 3, 3);
    }
    return;
  }
  // Leaves, bigger with every stage.
  const leafR = s * (0.35 + stage * 0.16);
  ctx.fillStyle = crop.leaf;
  for (const [dx, dy] of [[-leafR * 0.7, -leafR * 0.3], [leafR * 0.7, -leafR * 0.3], [0, -leafR * 0.7]]) {
    ellipse(ctx, cx + dx, cy + dy, leafR * 0.75, leafR * 0.45);
  }
  if (stage >= 2) {
    ctx.fillStyle = crop.fruit;
    if (cropId === 'carrot') {
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy + 2);
      ctx.lineTo(cx + 9, cy + 2);
      ctx.lineTo(cx, cy + s * 0.75);
      ctx.closePath();
      ctx.fill();
    } else if (cropId === 'pumpkin') {
      ellipse(ctx, cx, cy + s * 0.25, s * 0.62, s * 0.5);
      ctx.strokeStyle = '#c96a12';
      ctx.lineWidth = 2;
      for (const dx of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.ellipse(cx + dx * 0.4, cy + s * 0.25, 6, s * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (cropId === 'lettuce' || cropId === 'kale') {
      for (const [dx, dy, r] of [[-10, 6, 11], [10, 6, 11], [0, -2, 12], [0, 10, 10]]) {
        ctx.fillStyle = cropId === 'kale' ? '#3d7a44' : crop.fruit;
        ellipse(ctx, cx + dx, cy + dy, r, r * 0.8);
      }
    } else {
      // tomato / strawberry: fruit dots on the bush
      for (const [dx, dy] of [[-12, 8], [10, 10], [0, 14], [-4, -2]]) {
        ellipse(ctx, cx + dx, cy + dy, 7, 7);
      }
      if (cropId === 'strawberry') {
        ctx.fillStyle = '#fff';
        for (const [dx, dy] of [[-12, 8], [10, 10], [0, 14]]) {
          ellipse(ctx, cx + dx, cy + dy, 1.6, 1.6);
        }
      }
    }
  }
  if (ready) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, s * 0.85, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawToolIcon(ctx, tool, x, y, size, color) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (tool === 'trowel') {
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 8);
    ctx.lineTo(x + 8, y - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 2, y - 2);
    ctx.lineTo(x + 12, y - 12);
    ctx.lineTo(x + 14, y - 4);
    ctx.closePath();
    ctx.fill();
  } else if (tool === 'seeds') {
    for (const [dx, dy] of [[-6, 4], [4, -4], [8, 6]]) ellipse(ctx, x + dx, y + dy, 4, 5);
  } else if (tool === 'can') {
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 2);
    ctx.lineTo(x + 6, y + 2);
    ctx.lineTo(x + 4, y + 10);
    ctx.lineTo(x - 8, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 2);
    ctx.lineTo(x + 12, y - 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 2);
    ctx.lineTo(x - 14, y - 6);
    ctx.stroke();
  } else {
    // harvest sickle
    ctx.beginPath();
    ctx.arc(x, y, 10, Math.PI * 0.15, Math.PI * 0.85, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 8);
    ctx.lineTo(x - 13, y + 13);
    ctx.stroke();
  }
}

function drawWeatherIcon(ctx, weather, x, y) {
  if (weather === 'sunny') {
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15);
      ctx.lineTo(x + Math.cos(a) * 20, y + Math.sin(a) * 20);
      ctx.stroke();
    }
  } else if (weather === 'cloudy') {
    ctx.fillStyle = '#e8e8e8';
    ellipse(ctx, x - 6, y + 2, 10, 7);
    ellipse(ctx, x + 6, y + 2, 11, 8);
    ellipse(ctx, x, y - 5, 10, 7);
  } else {
    ctx.fillStyle = '#b8c8d8';
    ellipse(ctx, x - 6, y - 2, 10, 7);
    ellipse(ctx, x + 6, y - 2, 11, 8);
    ctx.strokeStyle = '#6fa8dc';
    ctx.lineWidth = 2;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + 8);
      ctx.lineTo(x + dx - 2, y + 15);
      ctx.stroke();
    }
  }
}

// ---- the gardener, holding the selected tool ----
function drawGardener(ctx, state, time, fx) {
  const g = LAYOUT.gardener;
  const bob = Math.sin(time / 500) * 2;
  const x = g.x;
  const y = g.y + bob;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, x, y + 52, 34, 8);
  // legs / overalls
  ctx.fillStyle = '#3b6ea5';
  ctx.fillRect(x - 14, y + 18, 12, 32);
  ctx.fillRect(x + 2, y + 18, 12, 32);
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(x - 15, y + 48, 14, 6);
  ctx.fillRect(x + 1, y + 48, 14, 6);
  // body
  ctx.fillStyle = '#e2574c';
  roundRect(ctx, x - 18, y - 12, 36, 34, 8);
  ctx.fill();
  // head + straw hat
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(x, y - 24, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ellipse(ctx, x, y - 32, 22, 6);
  ctx.fillRect(x - 11, y - 44, 22, 12);
  // arm holding the tool out to the right
  ctx.strokeStyle = '#e2574c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 2);
  ctx.lineTo(x + 30, y + 6);
  ctx.stroke();
  drawToolIcon(ctx, state.tool, x + 38, y + 8, 24, '#5a3a22');
  // water droplets while watering
  if (state.tool === 'can' && fx.waterFlash > 0) {
    ctx.fillStyle = 'rgba(111,168,220,0.9)';
    for (let i = 0; i < 6; i += 1) {
      const px = x + 44 + i * 5;
      const py = y + 22 + (fx.waterFlash * 30 + i * 7) % 26;
      ellipse(ctx, px, py, 2.5, 4);
    }
  }
}

// ---- screens ----
function drawHud(ctx, state) {
  const season = SEASONS[state.season];
  ctx.fillStyle = '#2c4630';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 64);
  text(ctx, 'Sunpatch Garden', 20, 24, 22, '#f5efdd', 'left', true);
  text(ctx, `Day ${state.day} of 20`, 20, 48, 13, '#b8d8a8');
  // season calendar: 4 chips with 5 day-dots each
  let cx = 330;
  for (let s = 0; s < SEASONS.length; s += 1) {
    const cur = s === state.season;
    const chip = { x: cx, y: 10, w: 118, h: 44 };
    ctx.fillStyle = cur ? SEASONS[s].accent : 'rgba(255,255,255,0.08)';
    roundRect(ctx, chip.x, chip.y, chip.w, chip.h, 8);
    ctx.fill();
    text(ctx, SEASONS[s].name, chip.x + 10, chip.y + 14, 13, cur ? '#1d2b1d' : '#dfe8d8', 'left', true);
    for (let d = 0; d < 5; d += 1) {
      const done = s < state.season || (cur && d < state.dayInSeason - 1);
      const isToday = cur && d === state.dayInSeason - 1;
      ctx.fillStyle = isToday ? '#ffd94d' : done ? '#f5efdd' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(chip.x + 14 + d * 18, chip.y + 33, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    cx += 128;
  }
  // weather
  drawWeatherIcon(ctx, state.weather, 880, 30);
  text(ctx, state.weather, 900, 30, 14, '#dfe8d8');
  // coins + goal
  drawCoin(ctx, 1000, 24, 12);
  text(ctx, `${state.coins}`, 1018, 24, 20, '#ffd94d', 'left', true);
  const goalW = 150;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 1000, 44, goalW, 10, 5);
  ctx.fill();
  const frac = Math.min(1, state.earnedThisSeason / state.seasonGoal);
  ctx.fillStyle = '#7cc46a';
  roundRect(ctx, 1000, 44, goalW * frac, 10, 5);
  ctx.fill();
  text(ctx, `Goal ${state.earnedThisSeason}/${state.seasonGoal}`, 1158, 49, 11, '#b8d8a8');
  // mute / pause
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, 1176, 12, 40, 40, 8);
  ctx.fill();
  roundRect(ctx, 1224, 12, 40, 40, 8);
  ctx.fill();
  text(ctx, 'II', 1196, 33, 14, '#f5efdd', 'center', true);
  text(ctx, state.muted ? 'X' : '♪', 1244, 33, 15, '#f5efdd', 'center', true);
}

function drawGarden(ctx, state, time) {
  const season = SEASONS[state.season];
  const g = LAYOUT.garden;
  // sky + grass field, down to the bottom of the screen so the gardener
  // stands on grass, not on the page background
  const grad = ctx.createLinearGradient(0, g.y - 8, 0, g.y + g.h);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(1, season.grass);
  ctx.fillStyle = grad;
  roundRect(ctx, g.x - 8, g.y - 8, g.w + 16, 700 - (g.y - 8), 14);
  ctx.fill();
  // weather, clipped to the field so drifting clouds never spill past it
  ctx.save();
  roundRect(ctx, g.x - 8, g.y - 8, g.w + 16, 700 - (g.y - 8), 14);
  ctx.clip();
  // sun / clouds / rain / snow
  if (state.weather === 'sunny') {
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(g.x + g.w - 60, g.y + 22, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.weather === 'cloudy' || state.weather === 'rainy') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    const cx = g.x + ((time / 40) % (g.w + 200)) - 100;
    ellipse(ctx, cx, g.y + 18, 46, 16);
    ellipse(ctx, cx + 40, g.y + 24, 36, 13);
  }
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(111,168,220,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      const rx = g.x + ((i * 53 + time / 12) % g.w);
      const ry = g.y + ((i * 97 + time / 6) % g.h);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 14);
      ctx.stroke();
    }
  }
  if (state.season === 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 30; i += 1) {
      const sx = g.x + ((i * 71 + time / 30) % g.w);
      const sy = g.y + ((i * 113 + time / 18) % g.h);
      ellipse(ctx, sx, sy, 2.5, 2.5);
    }
  }
  ctx.restore();
  // beds
  for (let bed = 0; bed < BEDS; bed += 1) {
    const bedY = g.y + bed * (LAYOUT.bedH + LAYOUT.bedGap);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    roundRect(ctx, g.x - 4, bedY - 4, 6 * (LAYOUT.plotW + LAYOUT.plotGap) + 4, LAYOUT.plotH + 8, 10);
    ctx.fill();
    for (let slot = 0; slot < PLOTS_PER_BED; slot += 1) {
      const r = plotRect(bed, slot);
      const plot = state.plots[bed * PLOTS_PER_BED + slot];
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      if (!plot.tilled) {
        ctx.fillStyle = season.grass;
        roundRect(ctx, r.x, r.y, r.w, r.h, 8);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        for (let i = 0; i < 5; i += 1) {
          ellipse(ctx, r.x + 16 + i * 22, r.y + 20 + (i % 3) * 26, 3, 8);
        }
      } else {
        ctx.fillStyle = plot.watered || state.weather === 'rainy' ? '#4e3018' : season.soil;
        roundRect(ctx, r.x, r.y, r.w, r.h, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.lineWidth = 2;
        for (let i = 1; i < 4; i += 1) {
          ctx.beginPath();
          ctx.moveTo(r.x + 10, r.y + (r.h / 4) * i);
          ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * i);
          ctx.stroke();
        }
        if (plot.crop) {
          drawCrop(ctx, plot.crop, stageOf(plot), cx, cy, 64, isReady(plot), plot.withered);
          if (plot.pest) {
            ctx.fillStyle = '#222';
            for (const [dx, dy] of [[-8, -10], [6, -6], [0, 8]]) ellipse(ctx, cx + dx, cy + dy, 3.5, 3.5);
            text(ctx, '!', cx + 22, cy - 26, 16, '#ff5a4e', 'center', true);
          }
          if (plot.watered) {
            ctx.fillStyle = '#6fa8dc';
            ellipse(ctx, r.x + r.w - 14, r.y + 14, 4, 6);
          }
        }
      }
      if (state.hoverPlot === bed * PLOTS_PER_BED + slot) {
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
        ctx.stroke();
      }
    }
  }
  drawGardener(ctx, state, time, { waterFlash: state.waterFlash || 0 });
}

function drawPanel(ctx, state) {
  const p = LAYOUT.panel;
  ctx.fillStyle = '#f5efdd';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fill();
  // tools
  text(ctx, 'Tools  (keys 1-4)', p.x + 12, p.y + 16, 14, '#5a4a33', 'left', true);
  const t = LAYOUT.tools;
  for (let i = 0; i < TOOLS.length; i += 1) {
    const tool = TOOLS[i];
    const r = { x: t.x + (i % 2) * 182, y: t.y + 30 + Math.floor(i / 2) * 44, w: 178, h: 40 };
    const sel = state.tool === tool;
    ctx.fillStyle = sel ? '#2c4630' : '#e8dfc8';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    drawToolIcon(ctx, tool, r.x + 20, r.y + 20, 20, sel ? '#ffd94d' : '#5a4a33');
    text(ctx, TOOL_NAMES[tool], r.x + 38, r.y + 20, 14, sel ? '#f5efdd' : '#3a3226', 'left', true);
    text(ctx, `${i + 1}`, r.x + r.w - 12, r.y + 12, 11, sel ? '#b8d8a8' : '#8a7a5a', 'center');
  }
  // seed shop
  const s = LAYOUT.shop;
  text(ctx, 'Seed Shop — click a row to plant it, + to buy', s.x + 12, s.y + 14, 13, '#5a4a33', 'left', true);
  for (let i = 0; i < CROP_IDS.length; i += 1) {
    const id = CROP_IDS[i];
    const crop = CROPS[id];
    const rowY = s.y + 30 + i * 30;
    const sel = state.selectedCrop === id;
    if (sel) {
      ctx.fillStyle = '#dcecc8';
      roundRect(ctx, s.x + 4, rowY - 2, 352, 28, 6);
      ctx.fill();
    }
    drawCrop(ctx, id, 2, s.x + 22, rowY + 11, 26, false, false);
    text(ctx, crop.name, s.x + 40, rowY + 12, 14, '#3a3226', 'left', true);
    const inSeason = crop.seasons.includes(state.season);
    text(ctx, inSeason ? 'in season' : 'off-season', s.x + 130, rowY + 12, 11, inSeason ? '#3f7d33' : '#a05a2c');
    text(ctx, `×${state.seeds[id]}`, s.x + 208, rowY + 12, 14, '#3a3226', 'center', true);
    const afford = state.coins >= crop.seedCost;
    ctx.fillStyle = afford ? '#2c4630' : '#b8b0a0';
    roundRect(ctx, s.x + 268, rowY, 88, 26, 6);
    ctx.fill();
    drawCoin(ctx, s.x + 282, rowY + 13, 7);
    text(ctx, `${crop.seedCost}  +`, s.x + 294, rowY + 13, 13, '#f5efdd', 'left', true);
  }
  // harvest basket
  const b = LAYOUT.basket;
  text(ctx, 'Harvest Basket', b.x + 12, b.y + 14, 14, '#5a4a33', 'left', true);
  text(ctx, `${state.harvestedTotal} picked · ${state.earnedTotal} coins earned`, b.x + 150, b.y + 14, 12, '#8a7a5a');
  for (let i = 0; i < CROP_IDS.length; i += 1) {
    const id = CROP_IDS[i];
    const bx = b.x + 12 + (i % 3) * 118;
    const by = b.y + 34 + Math.floor(i / 3) * 34;
    drawCrop(ctx, id, 3, bx + 12, by + 12, 22, false, false);
    text(ctx, `${CROPS[id].name} ×${state.harvest[id]}`, bx + 28, by + 12, 13, '#3a3226', 'left');
  }
  // end day
  const e = LAYOUT.endDay;
  ctx.fillStyle = '#e2574c';
  roundRect(ctx, e.x, e.y, e.w, e.h, 10);
  ctx.fill();
  text(ctx, `End Day ${state.dayInSeason}  →  ${state.dayInSeason >= 5 ? 'next season' : 'tomorrow'}   (Space)`, e.x + e.w / 2, e.y + e.h / 2, 17, '#fff', 'center', true);
  // messages
  const m = LAYOUT.messages;
  for (let i = 0; i < state.messages.length; i += 1) {
    text(ctx, state.messages[i], m.x + 4, m.y + 12 + i * 18, 12, '#6a5a43');
  }
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = '#a8d8f0';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#79bd63';
  ctx.fillRect(0, 480, CANVAS_WIDTH, 240);
  // decorative garden rows
  for (let bed = 0; bed < 3; bed += 1) {
    ctx.fillStyle = '#7a5230';
    roundRect(ctx, 140, 500 + bed * 70, 1000, 52, 10);
    ctx.fill();
    for (let i = 0; i < 6; i += 1) {
      drawCrop(ctx, CROP_IDS[(bed * 2 + i) % CROP_IDS.length], 2 + (i % 2), 220 + i * 150, 526 + bed * 70, 44, false, false);
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, 290, 60, 700, 150, 18);
  ctx.fill();
  text(ctx, 'Sunpatch Garden', 640, 118, 56, '#2c4630', 'center', true);
  text(ctx, 'Till, plant, water and harvest through four seasons.', 640, 168, 20, '#5a7a4a', 'center');
  text(ctx, 'Carrots in 2 days, pumpkins in 4 — plant what the season rewards.', 640, 196, 15, '#6a5a43', 'center');
  const b = LAYOUT.titleStart;
  ctx.fillStyle = '#e2574c';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, 'Start Gardening', b.x + b.w / 2, b.y + b.h / 2, 24, '#fff', 'center', true);
  text(ctx, 'Click a bed to till it · Keys 1-4 switch tools · Space ends the day', 640, 620, 15, '#2c4630', 'center');
  if (state.best > 0) text(ctx, `Best garden: ${state.best} coins`, 640, 648, 15, '#2c4630', 'center', true);
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(20,30,20,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#f5efdd';
  roundRect(ctx, 340, 110, 600, 400, 18);
  ctx.fill();
  text(ctx, 'The year is done!', 640, 160, 36, '#2c4630', 'center', true);
  text(ctx, `You earned ${state.earnedTotal} coins and picked ${state.harvestedTotal} crops.`, 640, 210, 18, '#5a4a33', 'center');
  let y = 250;
  for (let s = 0; s < SEASONS.length; s += 1) {
    const mark = state.goalMet[s] ? '✓ goal met' : '✗ goal missed';
    text(ctx, `${SEASONS[s].name}: ${mark} (goal ${SEASONS[s].goal})`, 640, y, 16, state.goalMet[s] ? '#3f7d33' : '#a05a2c', 'center');
    y += 30;
  }
  const b = LAYOUT.overRestart;
  ctx.fillStyle = '#e2574c';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, 'Garden Again', b.x + b.w / 2, b.y + b.h / 2, 22, '#fff', 'center', true);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function render(state, screen, time, fx) {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, state, time);
      return;
    }
    drawHud(ctx, state);
    drawGarden(ctx, state, time);
    drawPanel(ctx, state);
    if (fx) {
      // floating harvest sparkles
      for (const p of fx.particles) {
        ctx.fillStyle = `rgba(255,217,77,${Math.max(0, 1 - p.age / p.ttl)})`;
        ellipse(ctx, p.x, p.y - p.age * 0.6, 4, 4);
      }
    }
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(20,30,20,0.6)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      text(ctx, 'Paused', 640, 340, 44, '#f5efdd', 'center', true);
      text(ctx, 'Click or press P to keep gardening', 640, 390, 18, '#dfe8d8', 'center');
    }
    if (screen === SCREEN_OVER) drawOver(ctx, state);
  }
  return { render };
}
