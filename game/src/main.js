// Boot and the one loop: input is read every frame, the garden is drawn
// every frame, and the world only changes when the gardener acts or a day
// ends. The game moves between five screens: title, play, day report,
// paused and year end.
//
// ?seed=N fixes the weeds and the overnight luck. ?shot=start|plant|grow|
// harvest|end (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, CROPS } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_COMPOST, EVENT_DENIED, EVENT_HARVEST, EVENT_PLANT,
  EVENT_WATER, EVENT_WEED, EVENT_YEAR_END, TOOL_CAN, TOOL_COMPOST,
  TOOL_HAND, createWorld,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE,
  ACTION_SEED_1, ACTION_SEED_2, ACTION_SEED_3, ACTION_SEED_4, ACTION_SEED_5,
  ACTION_TOOL_CAN, ACTION_TOOL_COMPOST, ACTION_TOOL_HAND, createInput,
} from './input.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_REPORT, SCREEN_TITLE,
  createRenderer, toolbarHit,
} from './render.js';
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

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { hoverBed: scene.hoverBed ?? null });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toField(x, y));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();
  let elapsed = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startYear() {
    world.reset();
    screen = SCREEN_PLAY;
    announce('Day 1 of Spring. Plant something, water it, and end the day.');
  }

  function endYear() {
    screen = SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    announce(`The year is done. You earned ${world.state.earned} coins. Best ${best}.`);
  }

  function endDay() {
    const events = world.endDay();
    if (events & EVENT_YEAR_END) endYear();
    else {
      screen = SCREEN_REPORT;
      audio.coin();
      announce(world.state.report.join(' '));
    }
  }

  function actOnBed(bed) {
    const state = world.state;
    let events = EVENT_DENIED;
    if (state.tool === 'seed') events = world.plant(bed);
    else if (state.tool === TOOL_CAN) events = world.water(bed);
    else if (state.tool === TOOL_COMPOST) events = world.compost(bed);
    else events = world.tend(bed);
    if (events & EVENT_PLANT) audio.plant();
    else if (events & EVENT_WATER) audio.water();
    else if (events & EVENT_HARVEST) audio.harvest();
    else if (events & EVENT_COMPOST) audio.compost();
    else if (events & EVENT_WEED) audio.weed();
    else if (events & EVENT_DENIED) audio.denied();
    return events;
  }

  function handleClick(point) {
    const state = world.state;
    if (screen === SCREEN_TITLE) {
      startYear();
      return;
    }
    if (screen === SCREEN_OVER) {
      startYear();
      return;
    }
    if (screen === SCREEN_REPORT) {
      screen = SCREEN_PLAY;
      audio.dawn();
      announce(`Day ${state.day}.`);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const hit = toolbarHit(point.x, point.y);
    if (hit !== null) {
      if (hit.kind === 'tool') {
        state.tool = hit.id;
        return;
      }
      if (hit.kind === 'seed') {
        const crop = CROPS[hit.index];
        if (point.shift || state.seeds[crop.id] <= 0) {
          if (world.buySeed(crop.id) & EVENT_PLANT) audio.coin();
          else audio.denied();
        } else {
          state.seed = crop.id;
          state.tool = 'seed';
        }
        return;
      }
      if (hit.kind === 'end') {
        endDay();
        return;
      }
    }
    const bedPoint = renderer.bedAtPoint(point.x, point.y);
    if (bedPoint !== null) actOnBed(state.beds[bedPoint.index]);
  }

  function handleActions() {
    const actions = input.takeActions();
    const state = world.state;
    if (actions & ACTION_MUTE) audio.toggleMute();
    if (actions & ACTION_TOOL_HAND) state.tool = TOOL_HAND;
    if (actions & ACTION_TOOL_CAN) state.tool = TOOL_CAN;
    if (actions & ACTION_TOOL_COMPOST) state.tool = TOOL_COMPOST;
    for (let i = 0; i < 5; i += 1) {
      const flag = [ACTION_SEED_1, ACTION_SEED_2, ACTION_SEED_3, ACTION_SEED_4, ACTION_SEED_5][i];
      if (actions & flag) {
        const crop = CROPS[i];
        if (input.shiftHeld()) {
          if (world.buySeed(crop.id) & EVENT_PLANT) audio.coin();
          else audio.denied();
        } else {
          state.seed = crop.id;
          state.tool = 'seed';
        }
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (actions & (ACTION_CONFIRM | ACTION_END_DAY)) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startYear();
      else if (screen === SCREEN_REPORT) {
        screen = SCREEN_PLAY;
        audio.dawn();
        announce(`Day ${state.day}.`);
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      } else if (actions & ACTION_END_DAY) {
        endDay();
      } else if (actions & ACTION_CONFIRM) {
        // Space on the garden does nothing; clicks tend the beds.
      }
    }
    const click = input.takeClick();
    if (click !== null) handleClick(click);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    elapsed += Math.min((now - last) / 1000, 0.25);
    last = now;
    handleActions();
    const hover = input.hover();
    const hoverBed = hover !== null && screen === SCREEN_PLAY
      ? renderer.bedAtPoint(hover.x, hover.y)
      : null;
    renderer.draw(world.state, screen, best, { hoverBed });
  }

  announce('Verdant Hollow. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
