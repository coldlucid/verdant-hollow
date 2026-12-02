// Keyboard and pointer input. One-shot presses (start, end day, pause,
// tool and seed keys) are queued as bit flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice.
// Pointer clicks and hovers are reported in field coordinates.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_TOOL_HAND = 8;
export const ACTION_TOOL_CAN = 16;
export const ACTION_TOOL_COMPOST = 32;
export const ACTION_SEED_1 = 64;
export const ACTION_SEED_2 = 128;
export const ACTION_SEED_3 = 256;
export const ACTION_SEED_4 = 512;
export const ACTION_SEED_5 = 1024;
export const ACTION_MUTE = 2048;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SEED_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'];
const SEED_ACTIONS = [ACTION_SEED_1, ACTION_SEED_2, ACTION_SEED_3, ACTION_SEED_4, ACTION_SEED_5];

export function createInput(target, toField) {
  let actions = 0;
  let click = null;
  let hover = null;
  let shift = false;

  function fieldPoint(event) {
    return toField(event.clientX, event.clientY);
  }

  window.addEventListener('keydown', (event) => {
    shift = event.shiftKey;
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyN' || event.code === 'KeyE') {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (event.code === 'KeyH') {
      if (!event.repeat) actions |= ACTION_TOOL_HAND;
    } else if (event.code === 'KeyC') {
      if (!event.repeat) actions |= ACTION_TOOL_CAN;
    } else if (event.code === 'KeyB') {
      if (!event.repeat) actions |= ACTION_TOOL_COMPOST;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (SEED_KEYS.includes(event.code)) {
      if (!event.repeat) actions |= SEED_ACTIONS[SEED_KEYS.indexOf(event.code)];
    } else {
      return;
    }
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    shift = event.shiftKey;
  });

  target.addEventListener('pointerdown', (event) => {
    click = { ...fieldPoint(event), shift: event.shiftKey };
  });
  target.addEventListener('pointermove', (event) => {
    hover = fieldPoint(event);
  });
  target.addEventListener('pointerleave', () => {
    hover = null;
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last pointer click in field coordinates, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** The current pointer position in field coordinates, or null. */
    hover() {
      return hover;
    },
    /** Whether Shift was held for the last key or click. */
    shiftHeld() {
      return shift;
    },
  };
}
