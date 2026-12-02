// The screenshot scenes behind ?shot=start|plant|grow|harvest. Each one
// plays the real rules forward from a fresh world with a fixed script —
// planting, watering, ending days — so the frame is what a real garden
// looks like at that point, and the same seed always gives the same frame.
import { CROPS } from './config.js';
import { TOOL_CAN, TOOL_HAND } from './world.js';
import {
  SCREEN_OVER, SCREEN_PLAY, SCREEN_REPORT, SCREEN_TITLE,
} from './render.js';

/** Plant a crop in a bed by index, buying the seed if the packet is empty. */
function plantBed(world, index, cropId) {
  const state = world.state;
  const bed = state.beds[index];
  if (bed.weed) world.tend(bed);
  if (state.seeds[cropId] <= 0) state.seeds[cropId] = 3;
  state.seed = cropId;
  world.plant(bed);
}

/** Water every bed that holds a crop. */
function waterAll(world) {
  for (const bed of world.state.beds) {
    if (bed.crop !== null) world.water(bed);
  }
}

/** The first days of a garden: slow crops first, quick crops a day later. */
function tendGarden(world) {
  const state = world.state;
  state.seeds = { radish: 6, lettuce: 6, tomato: 6, pumpkin: 6, starflower: 6 };
  plantBed(world, 2, 'tomato');
  plantBed(world, 3, 'pumpkin');
  plantBed(world, 4, 'starflower');
  plantBed(world, 6, 'tomato');
  waterAll(world);
  world.endDay();
  // Day 2: the quick crops join, so the beds ripen on different days.
  waterAll(world);
  plantBed(world, 0, 'radish');
  plantBed(world, 1, 'lettuce');
  plantBed(world, 5, 'radish');
  plantBed(world, 7, 'lettuce');
  plantBed(world, 8, 'pumpkin');
  world.endDay();
  // Day 3: water the thirsty, let the slow crops catch up.
  waterAll(world);
  world.endDay();
}

/**
 * Set `world` to the named scene and return the screen to draw over it, the
 * best score to show, and the bed the gardener stands by.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'plant') {
    state.seeds = { radish: 6, lettuce: 6, tomato: 6, pumpkin: 6, starflower: 6 };
    plantBed(world, 0, 'radish');
    plantBed(world, 1, 'lettuce');
    plantBed(world, 2, 'tomato');
    plantBed(world, 5, 'pumpkin');
    waterAll(world);
    state.tool = TOOL_CAN;
    state.seed = 'starflower';
    return { screen: SCREEN_PLAY, best: 0, hoverBed: { col: 2, row: 0, index: 2 } };
  }
  if (name === 'grow') {
    tendGarden(world);
    // A weed in an empty bed, and one tired bed, for the story of the soil.
    state.beds[10].weed = true;
    state.beds[9].fertility = 30;
    state.tool = TOOL_HAND;
    state.seed = 'tomato';
    return { screen: SCREEN_PLAY, best: 74, hoverBed: { col: 1, row: 1, index: 5 } };
  }
  if (name === 'harvest') {
    tendGarden(world);
    // One more watered night so the slow crops ripen too, then a big
    // harvest sold at dusk: the day-end report over the garden.
    waterAll(world);
    world.endDay();
    for (const bed of state.beds) {
      if (bed.crop !== null && bed.growth >= 1) world.tend(bed);
    }
    world.endDay();
    return { screen: SCREEN_REPORT, best: 148, hoverBed: null };
  }
  if (name === 'end') {
    // A full year, played out: replant the quick crop as beds free up.
    tendGarden(world);
    for (let day = 0; day < 16; day += 1) {
      waterAll(world);
      for (const bed of state.beds) {
        if (bed.crop !== null && bed.growth >= 1) world.tend(bed);
      }
      for (let i = 0; i < state.beds.length; i += 1) {
        const bed = state.beds[i];
        if (bed.crop === null && !bed.weed) plantBed(world, i, 'radish');
      }
      if (world.endDay() & 64) break;
    }
    state.tool = TOOL_HAND;
    return { screen: SCREEN_OVER, best: state.earned, hoverBed: null };
  }
  // start: a fresh morning, empty beds, the year's first seeds.
  return { screen: SCREEN_TITLE, best: 0, hoverBed: null };
}

export { CROPS };
