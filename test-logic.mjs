import { createRandom } from './game/src/random.js';
import { createWorld, isReady, stageOf } from './game/src/world.js';
import { CROPS, SEASONS } from './game/src/config.js';

let fails = 0;
const check = (name, cond) => { if (!cond) { fails++; console.log('FAIL:', name); } else console.log('ok:', name); };

// --- basic flow ---
const w = createWorld(createRandom(7));
const s = w.state;
check('starts with 40 coins', s.coins === 40);
check('starts spring day 1', s.season === 0 && s.dayInSeason === 1);
check('starts with 4 carrot seeds', s.seeds.carrot === 4);

// till + plant + water + grow carrot (2 days)
check('till plot 0', w.tillPlot(0) === true);
check('till again fails', w.tillPlot(0) === false);
check('plant carrot', w.plantPlot(0) === true);
check('seed spent', s.seeds.carrot === 3);
check('water', w.waterPlot(0) === true);
w.endDay();
check('after 1 watered day progress 0.5', Math.abs(s.plots[0].progress - 0.5) < 1e-9);
// A pest may have moved in overnight; shoo it before watering again.
if (s.plots[0].pest) w.removePest(0);
w.waterPlot(0); w.endDay();
check('carrot ready after 2 days', isReady(s.plots[0]) === true);
check('day is now 3', s.day === 3);
const coinsBefore = s.coins;
check('harvest pays 8', w.harvestPlot(0) === true && s.coins === coinsBefore + 8);
check('harvest counted', s.harvest.carrot === 1 && s.harvestedTotal === 1);
check('plot cleared but stays tilled', s.plots[0].crop === null && s.plots[0].tilled === true);

// wither: plant, never water, 2 days
w.plantPlot(1); // plot 1 not tilled -> false; till first
check('plant untilled fails', s.plots[1].crop === null);
w.tillPlot(1); w.plantPlot(1);
w.endDay(); // dry day 1
check('not withered after 1 dry day', s.plots[1].withered === false);
w.endDay(); // dry day 2
check('withered after 2 dry days', s.plots[1].withered === true);
check('clear withered', w.harvestPlot(1) === true && s.plots[1].crop === null);

// out of season: pumpkin in spring grows half speed
w.tillPlot(2); s.selectedCrop = 'pumpkin'; s.seeds.pumpkin = 2;
check('plant pumpkin spring', w.plantPlot(2) === true);
w.waterPlot(2); w.endDay();
check('pumpkin spring progress 0.125 (half rate)', Math.abs(s.plots[2].progress - 0.125) < 1e-9);

// buy seeds
const c0 = s.coins;
check('buy kale seed', w.buySeed('kale') === true && s.coins === c0 - 5 && s.seeds.kale === 1);
s.coins = 2;
check('buy fails when broke', w.buySeed('pumpkin') === false);

// --- full 20-day simulation with a simple strategy ---
const w2 = createWorld(createRandom(42));
const s2 = w2.state;
// till everything, plant a mix, water daily, harvest when ready
for (let i = 0; i < 24; i++) w2.tillPlot(i);
let days = 0;
while (!s2.over && days < 25) {
  // plant something in every empty tilled plot if seeds available
  for (let i = 0; i < 24; i++) {
    const p = s2.plots[i];
    if (p.tilled && !p.crop) {
      // pick cheapest available in-season seed
      for (const id of ['carrot','lettuce','tomato','strawberry','kale','pumpkin']) {
        if (s2.seeds[id] > 0) { s2.selectedCrop = id; if (w2.plantPlot(i)) break; }
      }
    }
  }
  // water all, remove pests, harvest ready
  for (let i = 0; i < 24; i++) {
    const p = s2.plots[i];
    if (p.pest) w2.removePest(i);
    if (p.crop && !p.withered) w2.waterPlot(i);
    if (isReady(p)) w2.harvestPlot(i);
  }
  // buy seeds with spare coins
  for (const id of ['carrot','lettuce','tomato']) {
    while (s2.coins > 30 && s2.seeds[id] < 6) w2.buySeed(id);
  }
  w2.endDay();
  days++;
}
check('game ends after 20 days', s2.over === true && s2.day === 21 && days === 20);
check('harvested a lot', s2.harvestedTotal > 20);
check('earned coins', s2.earnedTotal > 100);
console.log('sim: harvested', s2.harvestedTotal, 'earned', s2.earnedTotal, 'coins', s2.coins, 'goals met', s2.goalMet);
console.log(fails === 0 ? 'ALL LOGIC TESTS PASS' : `${fails} FAILURES`);
process.exit(fails === 0 ? 0 : 1);
