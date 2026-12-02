// Sunpatch Garden — screenshot scenes behind ?shot=cover|plant|harvest|winter.
// Each scene stages a legal game state (the same fields real play produces:
// tilled beds, planted crops at the progress play gives them, coins and
// inventories a player can hold) and returns the screen to draw, so the
// frame is what the real game really looks like at that moment.
import { SCREEN_PLAY } from './render.js';

function setPlot(world, index, patch) {
  Object.assign(world.state.plots[index], patch);
}

function setMeta(world, patch) {
  Object.assign(world.state, patch);
}

/** Bed-major layout: bed b, slot s is plot index b*6+s. */
function at(bed, slot) {
  return bed * 6 + slot;
}

const SCENES = {
  // Summer mid-season: beds at every growth stage, watering can in hand.
  cover(world) {
    setMeta(world, {
      day: 8, season: 1, dayInSeason: 3, weather: 'sunny',
      coins: 186, earnedThisSeason: 132, earnedTotal: 240, seasonGoal: 250,
      tool: 'can', selectedCrop: 'tomato', waterFlash: 1,
      seeds: { carrot: 2, lettuce: 3, tomato: 4, strawberry: 2, pumpkin: 1, kale: 0 },
      harvest: { carrot: 3, lettuce: 2, tomato: 1, strawberry: 0, pumpkin: 0, kale: 0 },
      harvestedTotal: 6,
    });
    // Bed 0: carrots, sprout to growing.
    setPlot(world, at(0, 0), { tilled: true, crop: 'carrot', progress: 0.3, watered: true });
    setPlot(world, at(0, 1), { tilled: true, crop: 'carrot', progress: 0.55, watered: true });
    setPlot(world, at(0, 2), { tilled: true, crop: 'carrot', progress: 0.8, watered: false });
    setPlot(world, at(0, 3), { tilled: true, crop: 'carrot', progress: 0.45, watered: true });
    setPlot(world, at(0, 4), { tilled: true, crop: 'carrot', progress: 0.15, watered: false });
    setPlot(world, at(0, 5), { tilled: true });
    // Bed 1: tomatoes, growing to ready.
    setPlot(world, at(1, 0), { tilled: true, crop: 'tomato', progress: 0.7, watered: true });
    setPlot(world, at(1, 1), { tilled: true, crop: 'tomato', progress: 1, watered: false });
    setPlot(world, at(1, 2), { tilled: true, crop: 'tomato', progress: 0.9, watered: true });
    setPlot(world, at(1, 3), { tilled: true, crop: 'tomato', progress: 0.5, watered: false });
    setPlot(world, at(1, 4), { tilled: true, crop: 'tomato', progress: 1, watered: false });
    setPlot(world, at(1, 5), { tilled: true });
    // Bed 2: strawberries at every stage.
    setPlot(world, at(2, 0), { tilled: true, crop: 'strawberry', progress: 0.2, watered: true });
    setPlot(world, at(2, 1), { tilled: true, crop: 'strawberry', progress: 0.5, watered: true });
    setPlot(world, at(2, 2), { tilled: true, crop: 'strawberry', progress: 0.85, watered: false });
    setPlot(world, at(2, 3), { tilled: true, crop: 'strawberry', progress: 1, watered: false });
    setPlot(world, at(2, 4), { tilled: true, crop: 'strawberry', progress: 0.65, watered: true });
    setPlot(world, at(2, 5), { tilled: true });
    // Bed 3: lettuce, one ready, one tilled and empty.
    setPlot(world, at(3, 0), { tilled: true, crop: 'lettuce', progress: 1, watered: false });
    setPlot(world, at(3, 1), { tilled: true, crop: 'lettuce', progress: 0.6, watered: true });
    setPlot(world, at(3, 2), { tilled: true, crop: 'lettuce', progress: 0.35, watered: true });
    setPlot(world, at(3, 3), { tilled: true });
    setPlot(world, at(3, 4), { tilled: true, crop: 'lettuce', progress: 0.9, watered: false });
    setPlot(world, at(3, 5), { tilled: true });
  },
  // Spring day 1: fresh tilled beds, first seeds going in.
  plant(world) {
    setMeta(world, {
      day: 1, season: 0, dayInSeason: 1, weather: 'sunny',
      coins: 40, earnedThisSeason: 0, earnedTotal: 0, seasonGoal: 120,
      tool: 'trowel', selectedCrop: 'carrot',
      seeds: { carrot: 4, lettuce: 3, tomato: 2, strawberry: 0, pumpkin: 0, kale: 0 },
      harvest: { carrot: 0, lettuce: 0, tomato: 0, strawberry: 0, pumpkin: 0, kale: 0 },
      harvestedTotal: 0,
    });
    setPlot(world, at(0, 0), { tilled: true, crop: 'carrot', progress: 0.1, watered: false });
    setPlot(world, at(0, 1), { tilled: true, crop: 'carrot', progress: 0.1, watered: true });
    setPlot(world, at(0, 2), { tilled: true, crop: 'lettuce', progress: 0.3, watered: true });
    setPlot(world, at(0, 3), { tilled: true, crop: 'lettuce', progress: 0.1, watered: false });
    setPlot(world, at(0, 4), { tilled: true });
    setPlot(world, at(0, 5), { tilled: true });
    setPlot(world, at(1, 0), { tilled: true });
    setPlot(world, at(1, 1), { tilled: true });
  },
  // Autumn day 4: pumpkins and tomatoes ready, basket filling up.
  harvest(world) {
    setMeta(world, {
      day: 14, season: 2, dayInSeason: 4, weather: 'sunny',
      coins: 420, earnedThisSeason: 310, earnedTotal: 640, seasonGoal: 400,
      tool: 'harvest', selectedCrop: 'pumpkin',
      seeds: { carrot: 1, lettuce: 0, tomato: 2, strawberry: 1, pumpkin: 3, kale: 2 },
      harvest: { carrot: 6, lettuce: 4, tomato: 5, strawberry: 3, pumpkin: 2, kale: 1 },
      harvestedTotal: 21,
    });
    setPlot(world, at(0, 0), { tilled: true, crop: 'pumpkin', progress: 1, watered: false });
    setPlot(world, at(0, 1), { tilled: true, crop: 'pumpkin', progress: 1, watered: false });
    setPlot(world, at(0, 2), { tilled: true, crop: 'pumpkin', progress: 0.8, watered: true });
    setPlot(world, at(0, 3), { tilled: true, crop: 'pumpkin', progress: 0.6, watered: false });
    setPlot(world, at(0, 4), { tilled: true, crop: 'pumpkin', progress: 1, watered: false });
    setPlot(world, at(0, 5), { tilled: true });
    setPlot(world, at(1, 0), { tilled: true, crop: 'tomato', progress: 1, watered: false });
    setPlot(world, at(1, 1), { tilled: true, crop: 'tomato', progress: 1, watered: false });
    setPlot(world, at(1, 2), { tilled: true, crop: 'tomato', progress: 0.7, watered: true });
    setPlot(world, at(1, 3), { tilled: true, crop: 'kale', progress: 0.5, watered: true });
    setPlot(world, at(1, 4), { tilled: true, crop: 'kale', progress: 0.9, watered: false });
    setPlot(world, at(1, 5), { tilled: true });
    setPlot(world, at(2, 0), { tilled: true, crop: 'carrot', progress: 0.4, watered: true });
    setPlot(world, at(2, 1), { tilled: true, crop: 'carrot', progress: 1, watered: false });
    setPlot(world, at(2, 2), { tilled: true });
    setPlot(world, at(3, 0), { tilled: true, crop: 'kale', progress: 0.3, watered: false });
    setPlot(world, at(3, 1), { tilled: true });
  },
  // Winter day 2: frost-proof kale in the snow, shop still open.
  winter(world) {
    setMeta(world, {
      day: 17, season: 3, dayInSeason: 2, weather: 'cloudy',
      coins: 300, earnedThisSeason: 90, earnedTotal: 760, seasonGoal: 300,
      tool: 'can', selectedCrop: 'kale', waterFlash: 0,
      seeds: { carrot: 2, lettuce: 0, tomato: 0, strawberry: 0, pumpkin: 0, kale: 4 },
      harvest: { carrot: 8, lettuce: 5, tomato: 6, strawberry: 4, pumpkin: 3, kale: 2 },
      harvestedTotal: 28,
    });
    setPlot(world, at(0, 0), { tilled: true, crop: 'kale', progress: 0.7, watered: true });
    setPlot(world, at(0, 1), { tilled: true, crop: 'kale', progress: 1, watered: false });
    setPlot(world, at(0, 2), { tilled: true, crop: 'kale', progress: 0.4, watered: true });
    setPlot(world, at(0, 3), { tilled: true, crop: 'kale', progress: 0.9, watered: false });
    setPlot(world, at(0, 4), { tilled: true });
    setPlot(world, at(0, 5), { tilled: true });
    setPlot(world, at(1, 0), { tilled: true, crop: 'carrot', progress: 0.6, watered: false });
    setPlot(world, at(1, 1), { tilled: true, crop: 'carrot', progress: 1, watered: false });
    setPlot(world, at(1, 2), { tilled: true, crop: 'kale', progress: 0.25, watered: true });
    setPlot(world, at(1, 3), { tilled: true });
    setPlot(world, at(2, 0), { tilled: true, crop: 'kale', progress: 0.55, watered: false });
    setPlot(world, at(2, 1), { tilled: true });
  },
};

/** Stage `name` (cover|plant|harvest|winter; anything else is cover) and
 * return the screen to draw. */
export function stageShot(name, world) {
  world.reset();
  const scene = SCENES[name] || SCENES.cover;
  scene(world);
  return { screen: SCREEN_PLAY };
}
