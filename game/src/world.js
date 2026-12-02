// The garden's rules and state, with no drawing and no browser in it:
// beds and their soil, the five crops, seeds and coins, days and seasons,
// weeds, and the overnight step that grows everything. The caller drives it
// one action at a time (plant, water, compost, harvest, endDay) and reads
// back what happened as events, so the screens and the screenshot staging
// share exactly the same rules as play.

import {
  COMPOST_COST, COMPOST_GAIN, CROPS, FERTILITY_HARVEST_COST, FERTILITY_PLANT_COST,
  FERTILITY_REST_PER_NIGHT, FERTILITY_START, FERTILITY_TIRED, GOAL_COINS,
  GRID, MOISTURE_FULL, MOISTURE_MIN, MOISTURE_PER_NIGHT, OFF_SEASON_GROWTH,
  OVERIPE_LIMIT, SEASON_BONUS, SEASON_DAYS, SEASONS, START_COINS, WEED_CHANCE,
  YEAR_DAYS,
} from './config.js';

export const TOOL_HAND = 'hand';
export const TOOL_CAN = 'can';
export const TOOL_COMPOST = 'compost';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_COMPOST = 8;
export const EVENT_WEED = 16;
export const EVENT_DAY = 32;
export const EVENT_YEAR_END = 64;
export const EVENT_DENIED = 128;

export function cropById(id) {
  for (const crop of CROPS) if (crop.id === id) return crop;
  return null;
}

/** Which season a day falls in (days are 1-based). */
export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / SEASON_DAYS))];
}

/** 0-based day inside the current season. */
export function dayInSeason(day) {
  return (day - 1) % SEASON_DAYS;
}

export function createWorld(random) {
  const beds = [];
  for (let index = 0; index < GRID.cols * GRID.rows; index += 1) {
    beds.push({
      crop: null, growth: 0, moisture: MOISTURE_FULL,
      fertility: FERTILITY_START, weed: false, overripe: 0,
    });
  }

  const state = {
    beds,
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    planted: 0,
    watered: 0,
    // Seeds on hand; the gardener starts with a small packet of each.
    seeds: { radish: 3, lettuce: 2, tomato: 1, pumpkin: 0, starflower: 0 },
    // The basket holds harvested units until the day ends, when they sell.
    basket: { radish: 0, lettuce: 0, tomato: 0, pumpkin: 0, starflower: 0 },
    tool: TOOL_HAND,
    seed: 'radish',
    goal: GOAL_COINS,
    yearOver: false,
    // The last night's report lines, for the day-end panel.
    report: [],
  };

  function bedAt(col, row) {
    if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return null;
    return beds[row * GRID.cols + col];
  }

  function isFavoured(crop, day) {
    return crop.seasons.includes(seasonOf(day));
  }

  function sellPrice(crop, day) {
    return Math.round(crop.sell * (isFavoured(crop, day) ? 1 + SEASON_BONUS : 1));
  }

  function reset() {
    for (const bed of beds) {
      bed.crop = null;
      bed.growth = 0;
      bed.moisture = MOISTURE_FULL;
      bed.fertility = FERTILITY_START;
      bed.weed = false;
      bed.overripe = 0;
    }
    state.day = 1;
    state.coins = START_COINS;
    state.earned = 0;
    state.harvested = 0;
    state.planted = 0;
    state.watered = 0;
    state.seeds = { radish: 3, lettuce: 2, tomato: 1, pumpkin: 0, starflower: 0 };
    state.basket = { radish: 0, lettuce: 0, tomato: 0, pumpkin: 0, starflower: 0 };
    state.tool = TOOL_HAND;
    state.seed = 'radish';
    state.yearOver = false;
    state.report = [];
  }

  /** Plant the selected seed in a bed. Returns an event flag. */
  function plant(bed) {
    if (bed === null || bed.crop !== null || bed.weed) return EVENT_DENIED;
    const crop = cropById(state.seed);
    if (crop === null || state.seeds[crop.id] <= 0) return EVENT_DENIED;
    state.seeds[crop.id] -= 1;
    bed.crop = crop.id;
    bed.growth = 0;
    bed.overripe = 0;
    bed.fertility = Math.max(0, bed.fertility - FERTILITY_PLANT_COST);
    state.planted += 1;
    return EVENT_PLANT;
  }

  /** Water a bed: its moisture is full, and it carries across nights. */
  function water(bed) {
    if (bed === null || bed.crop === null) return EVENT_DENIED;
    bed.moisture = MOISTURE_FULL;
    state.watered += 1;
    return EVENT_WATER;
  }

  /** Clear a weed, or harvest a ripe crop, with the hand. */
  function tend(bed) {
    if (bed === null) return EVENT_DENIED;
    if (bed.weed) {
      bed.weed = false;
      return EVENT_WEED;
    }
    if (bed.crop === null || bed.growth < 1) return EVENT_DENIED;
    const crop = cropById(bed.crop);
    state.basket[crop.id] += 1;
    state.harvested += 1;
    bed.crop = null;
    bed.growth = 0;
    bed.overripe = 0;
    bed.fertility = Math.max(0, bed.fertility - FERTILITY_HARVEST_COST);
    return EVENT_HARVEST;
  }

  /** Feed a bed with compost: tired soil grows again. */
  function compost(bed) {
    if (bed === null || state.coins < COMPOST_COST) return EVENT_DENIED;
    if (bed.fertility >= 100) return EVENT_DENIED;
    state.coins -= COMPOST_COST;
    bed.fertility = Math.min(100, bed.fertility + COMPOST_GAIN);
    return EVENT_COMPOST;
  }

  /** Buy one seed of a crop, if the coins cover it. */
  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (crop === null || state.coins < crop.seed) return EVENT_DENIED;
    state.coins -= crop.seed;
    state.seeds[cropId] += 1;
    state.seed = cropId;
    return EVENT_PLANT;
  }

  function basketCount() {
    let total = 0;
    for (const crop of CROPS) total += state.basket[crop.id];
    return total;
  }

  function basketValue(day) {
    let total = 0;
    for (const crop of CROPS) total += state.basket[crop.id] * sellPrice(crop, day);
    return total;
  }

  /**
   * End the day: sell the basket, then grow every bed overnight. A crop
   * drinks moisture to grow; dry soil stalls it, tired soil halves it, and
   * the wrong season halves it again. Empty beds rest their soil, and a few
   * sprout weeds. Ripe crops left standing wilt after OVERIPE_LIMIT nights.
   */
  function endDay() {
    const lines = [];
    const sold = basketValue(state.day);
    if (sold > 0) {
      const parts = [];
      for (const crop of CROPS) {
        if (state.basket[crop.id] > 0) parts.push(`${state.basket[crop.id]} ${crop.name}`);
      }
      lines.push(`Sold ${parts.join(', ')} for ${sold} coins.`);
      state.coins += sold;
      state.earned += sold;
      for (const crop of CROPS) state.basket[crop.id] = 0;
    }

    let grew = 0;
    let thirsty = 0;
    let wilted = 0;
    let weeds = 0;
    for (const bed of beds) {
      if (bed.crop !== null) {
        const crop = cropById(bed.crop);
        if (bed.growth >= 1) {
          bed.overripe += 1;
          if (bed.overripe > OVERIPE_LIMIT) {
            lines.push(`A ${crop.name} wilted, left too long.`);
            bed.crop = null;
            bed.growth = 0;
            bed.overripe = 0;
            wilted += 1;
          }
          continue;
        }
        if (bed.moisture < MOISTURE_MIN) {
          thirsty += 1;
          continue;
        }
        let rate = 1 / crop.days;
        if (!isFavoured(crop, state.day)) rate *= OFF_SEASON_GROWTH;
        if (bed.fertility < FERTILITY_TIRED) rate *= 0.5;
        bed.growth = Math.min(1, bed.growth + rate);
        bed.moisture = Math.max(0, bed.moisture - MOISTURE_PER_NIGHT);
        if (bed.growth >= 1) lines.push(`A ${crop.name} is ripe and ready.`);
        grew += 1;
      } else {
        bed.fertility = Math.min(100, bed.fertility + FERTILITY_REST_PER_NIGHT);
        if (!bed.weed && random() < WEED_CHANCE) {
          bed.weed = true;
          weeds += 1;
        }
      }
    }
    if (grew > 0) lines.unshift(`${grew} crop${grew > 1 ? 's' : ''} grew overnight.`);
    if (thirsty > 0) lines.push(`${thirsty} crop${thirsty > 1 ? 's are' : ' is'} thirsty — water before night.`);
    if (weeds > 0) lines.push(`${weeds} weed${weeds > 1 ? 's' : ''} sprouted in empty beds.`);
    if (wilted === 0 && lines.length === 0) lines.push('A quiet night in the hollow.');

    state.day += 1;
    state.report = lines;
    if (state.day > YEAR_DAYS) {
      state.yearOver = true;
      return EVENT_DAY | EVENT_YEAR_END;
    }
    return EVENT_DAY;
  }

  reset();
  return {
    state, reset, plant, water, tend, compost, buySeed, endDay,
    bedAt, cropById, isFavoured, sellPrice, basketCount, basketValue,
    seasonOf, dayInSeason,
  };
}
