// Sunpatch Garden — boot and the one loop. Input is read every frame, the
// world advances when the player acts or ends a day, and the renderer
// paints what is there. The game moves between four screens: title, play,
// paused and game over.
//
// ?seed=N fixes the weather and pest rolls. ?shot=cover|plant|harvest|winter
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, TOOLS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, hitTest } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const state = world.state;

let screen = SCREEN_TITLE;
const fx = { particles: [] };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(state.best));
  } catch {
    // Private mode: best score just does not persist.
  }
}

state.best = readBest();

function announce(text) {
  status.textContent = text;
}

function applyToolToPlot(index) {
  const plot = state.plots[index];
  if (!plot) return;
  if (plot.pest) {
    if (world.removePest(index)) audio.harvest();
    return;
  }
  if (state.tool === 'trowel') {
    if (world.tillPlot(index)) audio.till();
    else audio.error();
  } else if (state.tool === 'seeds') {
    if (world.plantPlot(index)) audio.plant();
    else audio.error();
  } else if (state.tool === 'can') {
    if (world.waterPlot(index)) {
      audio.water();
      state.waterFlash = 1;
    } else audio.error();
  } else if (state.tool === 'harvest') {
    if (world.harvestPlot(index)) {
      audio.harvest();
      audio.coin();
      fx.particles.push({ x: 400, y: 300, age: 0, ttl: 40 });
    } else audio.error();
  }
}

function endDay() {
  if (screen !== SCREEN_PLAY || state.over) return;
  const events = world.endDay();
  audio.day();
  if (events & EVENT_OVER) {
    screen = SCREEN_OVER;
    state.best = Math.max(state.best, state.earnedTotal);
    saveBest();
    announce(`The year is done. You earned ${state.earnedTotal} coins.`);
  } else {
    announce(`Day ${state.day}. ${state.messages[0] ?? ''}`);
  }
}

function onClick(x, y) {
  audio.unlock();
  const hit = hitTest(screen, x, y);
  if (!hit) return;
  if (screen === SCREEN_TITLE) {
    if (hit.kind === 'start') {
      screen = SCREEN_PLAY;
      announce('Gardening! Till a bed, plant seeds, water them, harvest.');
    }
    return;
  }
  if (screen === SCREEN_OVER) {
    if (hit.kind === 'restart') {
      world.reset();
      state.best = readBest();
      screen = SCREEN_PLAY;
    }
    return;
  }
  if (screen === SCREEN_PAUSED) {
    screen = SCREEN_PLAY;
    return;
  }
  switch (hit.kind) {
    case 'plot':
      applyToolToPlot(hit.index);
      break;
    case 'tool':
      state.tool = hit.tool;
      break;
    case 'seed':
      state.selectedCrop = hit.crop;
      state.tool = 'seeds';
      break;
    case 'buy':
      if (world.buySeed(hit.crop)) {
        audio.coin();
        state.selectedCrop = hit.crop;
      } else audio.error();
      break;
    case 'endday':
      endDay();
      break;
    case 'pause':
      screen = SCREEN_PAUSED;
      break;
    case 'mute':
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      break;
    default:
      break;
  }
}

function onHover(x, y) {
  if (screen !== SCREEN_PLAY) {
    state.hoverPlot = -1;
    return;
  }
  const hit = hitTest(screen, x, y);
  state.hoverPlot = hit && hit.kind === 'plot' ? hit.index : -1;
}

function onKey(key) {
  audio.unlock();
  if (key >= '1' && key <= '4') {
    state.tool = TOOLS[Number(key) - 1];
    return;
  }
  if (key === ' ') {
    if (screen === SCREEN_TITLE) screen = SCREEN_PLAY;
    else if (screen === SCREEN_PLAY) endDay();
    else if (screen === SCREEN_OVER) {
      world.reset();
      screen = SCREEN_PLAY;
    }
    return;
  }
  if (key === 'p' || key === 'P' || key === 'Escape') {
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
    else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    return;
  }
  if (key === 'm' || key === 'M') {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
  }
  if (key === 'Enter') {
    if (screen === SCREEN_TITLE) screen = SCREEN_PLAY;
    else if (screen === SCREEN_OVER) {
      world.reset();
      screen = SCREEN_PLAY;
    }
  }
}

createInput(canvas, { onClick, onHover, onKey });

// Debug handle for headless playtests (read-only view of the live state).
window.__game = { state, get screen() { return screen; } };

function loop(time) {
  if (state.waterFlash > 0) state.waterFlash = Math.max(0, state.waterFlash - 0.05);
  for (const p of fx.particles) p.age += 1;
  fx.particles = fx.particles.filter((p) => p.age < p.ttl);
  renderer.render(state, screen, time, fx);
  requestAnimationFrame(loop);
}

if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  renderer.render(state, screen, 1200, fx);
  renderer.render(state, screen, 1200, fx);
  window.__shotReady = true;
} else {
  announce('Sunpatch Garden. Press Enter or click Start Gardening.');
  requestAnimationFrame(loop);
}
