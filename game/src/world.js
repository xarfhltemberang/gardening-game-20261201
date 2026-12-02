// Sunpatch Garden — the rules. One job: the garden state and every action
// a player (or a screenshot) can take on it. No drawing, no input here.
import {
  BEDS, PLOT_COUNT, DAYS_PER_SEASON, CROPS, CROP_IDS, SEASONS,
  WEATHER_TABLE, PEST_CHANCE, DRY_DAYS_TO_WITHER, PEST_DAYS_TO_DAMAGE,
  GOAL_BONUS, START_COINS, START_SEEDS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_DAY_END = 1;
export const EVENT_SEASON = 2;
export const EVENT_OVER = 4;
export const EVENT_PEST = 8;

function emptySeeds() {
  const out = {};
  for (const id of CROP_IDS) out[id] = 0;
  return out;
}

function freshPlots() {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    plots.push({
      tilled: false, crop: null, progress: 0, watered: false,
      dryDays: 0, pest: 0, pestAge: 0, withered: false,
    });
  }
  return plots;
}

export function isInSeason(cropId, seasonIndex) {
  return CROPS[cropId].seasons.includes(seasonIndex);
}

export function sellPrice(cropId, seasonIndex) {
  const crop = CROPS[cropId];
  return isInSeason(cropId, seasonIndex) ? crop.sell : Math.floor(crop.sell * 0.75);
}

export function growthRate(cropId, seasonIndex) {
  const crop = CROPS[cropId];
  const base = 1 / crop.days;
  return isInSeason(cropId, seasonIndex) ? base : base * 0.5;
}

/** Growth stage 0-3 from progress (0..1); 3 is mature, ready at progress 1. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.progress >= 1) return 3;
  return Math.min(3, Math.floor(plot.progress * 4));
}

export function isReady(plot) {
  return plot.crop !== null && !plot.withered && plot.progress >= 1;
}

export function createWorld(random) {
  const state = {
    day: 1, season: 0, dayInSeason: 1, weather: 'sunny',
    coins: START_COINS, earnedThisSeason: 0, earnedTotal: 0,
    seasonGoal: SEASONS[0].goal, goalMet: [false, false, false, false],
    seeds: { ...START_SEEDS }, harvest: emptySeeds(), harvestedTotal: 0,
    tool: 'trowel', selectedCrop: 'carrot',
    plots: freshPlots(), messages: [], over: false, best: 0,
    hoverPlot: -1, waterFlash: 0, muted: false,
  };

  function say(text) {
    state.messages.unshift(text);
    if (state.messages.length > 4) state.messages.length = 4;
  }

  function rollWeather() {
    let roll = random.next() * 100;
    for (const entry of WEATHER_TABLE) {
      roll -= entry.weight;
      if (roll <= 0) return entry.kind;
    }
    return 'sunny';
  }

  function reset() {
    state.day = 1;
    state.season = 0;
    state.dayInSeason = 1;
    state.weather = 'sunny';
    state.coins = START_COINS;
    state.earnedThisSeason = 0;
    state.earnedTotal = 0;
    state.seasonGoal = SEASONS[0].goal;
    state.goalMet = [false, false, false, false];
    state.seeds = { ...START_SEEDS };
    state.harvest = emptySeeds();
    state.harvestedTotal = 0;
    state.tool = 'trowel';
    state.selectedCrop = 'carrot';
    state.plots = freshPlots();
    state.messages = [];
    state.over = false;
    state.hoverPlot = -1;
    state.waterFlash = 0;
  }

  function tillPlot(index) {
    const plot = state.plots[index];
    if (!plot || plot.tilled) return false;
    plot.tilled = true;
    return true;
  }

  function plantPlot(index) {
    const plot = state.plots[index];
    const cropId = state.selectedCrop;
    if (!plot || !plot.tilled || plot.crop) return false;
    if (state.seeds[cropId] <= 0) {
      say(`No ${CROPS[cropId].name} seeds left — buy more in the shop.`);
      return false;
    }
    state.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.progress = 0;
    plot.watered = false;
    plot.dryDays = 0;
    plot.pest = 0;
    plot.pestAge = 0;
    plot.withered = false;
    if (!isInSeason(cropId, state.season)) {
      say(`${CROPS[cropId].name} is out of season — it grows slowly and sells for less.`);
    }
    return true;
  }

  function waterPlot(index) {
    const plot = state.plots[index];
    if (!plot || !plot.crop || plot.withered || plot.watered) return false;
    plot.watered = true;
    return true;
  }

  function harvestPlot(index) {
    const plot = state.plots[index];
    if (!plot || !plot.crop) return false;
    if (plot.withered) {
      plot.crop = null;
      plot.progress = 0;
      plot.withered = false;
      plot.dryDays = 0;
      say('Cleared a withered plant.');
      return true;
    }
    if (!isReady(plot)) return false;
    const price = sellPrice(plot.crop, state.season);
    state.coins += price;
    state.earnedThisSeason += price;
    state.earnedTotal += price;
    state.harvest[plot.crop] += 1;
    state.harvestedTotal += 1;
    say(`Harvested ${CROPS[plot.crop].name} for ${price} coins.`);
    plot.crop = null;
    plot.progress = 0;
    plot.watered = false;
    plot.dryDays = 0;
    return true;
  }

  function removePest(index) {
    const plot = state.plots[index];
    if (!plot || !plot.pest) return false;
    plot.pest = 0;
    plot.pestAge = 0;
    say('Shooed the aphids away.');
    return true;
  }

  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (!crop) return false;
    if (state.coins < crop.seedCost) {
      say(`Not enough coins for ${crop.name} seeds (${crop.seedCost}).`);
      return false;
    }
    state.coins -= crop.seedCost;
    state.seeds[cropId] += 1;
    return true;
  }

  function endDay() {
    if (state.over) return EVENT_NONE;
    let events = EVENT_DAY_END;
    const raining = state.weather === 'rainy';
    for (const plot of state.plots) {
      if (!plot.crop || plot.withered) continue;
      if (plot.pest) {
        plot.pestAge += 1;
        if (plot.pestAge >= PEST_DAYS_TO_DAMAGE) {
          plot.progress = Math.max(0, plot.progress - 0.25);
          plot.pestAge = 0;
          say('Aphids ate a growth stage off a plant!');
        }
        continue;
      }
      if (plot.watered || raining) {
        plot.progress += growthRate(plot.crop, state.season);
        plot.dryDays = 0;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= DRY_DAYS_TO_WITHER) {
          plot.withered = true;
          say('A plant withered from thirst.');
        }
      }
      plot.watered = false;
    }
    state.day += 1;
    state.dayInSeason += 1;
    if (state.dayInSeason > DAYS_PER_SEASON) {
      const finished = state.season;
      if (state.earnedThisSeason >= state.seasonGoal) {
        state.goalMet[finished] = true;
        state.coins += GOAL_BONUS;
        say(`${SEASONS[finished].name} goal met! +${GOAL_BONUS} bonus coins.`);
      } else {
        say(`${SEASONS[finished].name} goal missed (${state.earnedThisSeason}/${state.seasonGoal}).`);
      }
      state.season += 1;
      state.dayInSeason = 1;
      state.earnedThisSeason = 0;
      events |= EVENT_SEASON;
      if (state.season >= SEASONS.length) {
        state.over = true;
        events |= EVENT_OVER;
        return events;
      }
      state.seasonGoal = SEASONS[state.season].goal;
      say(`${SEASONS[state.season].name} begins. ${SEASONS[state.season].note}`);
    }
    state.weather = rollWeather();
    if (random.next() < PEST_CHANCE) {
      const planted = state.plots.filter((p) => p.crop && !p.withered && !p.pest);
      if (planted.length > 0) {
        const target = planted[Math.floor(random.next() * planted.length)];
        target.pest = 1;
        target.pestAge = 0;
        say('Aphids appeared on a plant! Click them to shoo them away.');
        events |= EVENT_PEST;
      }
    }
    return events;
  }

  return {
    state,
    reset,
    tillPlot,
    plantPlot,
    waterPlot,
    harvestPlot,
    removePest,
    buySeed,
    endDay,
    say,
  };
}
