// Drawing only: the garden's state and the current screen in, pixels out.
// The 1280x720 field is scaled to fit the window and centred. Beds are the
// hero: soil that darkens when wet, plants drawn in four growth stages with
// a shape of their own per crop, weeds, wilting, and the gardener standing
// by the bed under the mouse with the chosen tool in hand.
import {
  CROPS, FIELD, FONT, GRID, OVERIPE_LIMIT, PALETTE, SEASON_DAYS, SEASONS,
} from './config.js';
import { dayInSeason, seasonOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_REPORT = 'report';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const HUD_H = 64;
const TOOL_H = 108;
const TOOL_Y = FIELD.height - TOOL_H - 8;

/**
 * What a click in field coordinates hits in the toolbar: a tool, a seed
 * card, or the End Day button. Geometry matches drawToolbar exactly.
 */
export function toolbarHit(x, y) {
  if (y < TOOL_Y + 14 || y > TOOL_Y + 94) return null;
  const tools = ['hand', 'can', 'compost'];
  for (let i = 0; i < tools.length; i += 1) {
    const tx = 36 + i * 140;
    if (x >= tx && x < tx + 128) return { kind: 'tool', id: tools[i] };
  }
  for (let i = 0; i < CROPS.length; i += 1) {
    const sx = 464 + i * 128;
    if (x >= sx && x < sx + 120) return { kind: 'seed', index: i };
  }
  if (x >= FIELD.width - 150 && x < FIELD.width - 32) return { kind: 'end' };
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    ctx.font = fonts.get(size);
    ctx.fillStyle = color;
    ctx.textAlign = align ?? 'left';
    ctx.textBaseline = baseline ?? 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function plain(value, x, y, size, color, align, baseline) {
    if (!fonts.has(-size)) fonts.set(-size, `${size}px ${FONT}`);
    ctx.font = fonts.get(-size);
    ctx.fillStyle = color;
    ctx.textAlign = align ?? 'left';
    ctx.textBaseline = baseline ?? 'alphabetic';
    ctx.fillText(value, x, y);
  }

  /** Pixel position of a bed's top-left corner. */
  function bedXY(col, row) {
    return {
      x: GRID.x + col * (GRID.w + GRID.gapX),
      y: GRID.y + row * (GRID.h + GRID.gapY),
    };
  }

  function bedAtPoint(px, py) {
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.cols; col += 1) {
        const p = bedXY(col, row);
        if (px >= p.x && px < p.x + GRID.w && py >= p.y && py < p.y + GRID.h) {
          return { col, row, index: row * GRID.cols + col };
        }
      }
    }
    return null;
  }

  function drawSky() {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // A low sun and drifting clouds, the hollow's own morning.
    ctx.fillStyle = '#f6c453';
    ctx.beginPath();
    ctx.arc(1120, 58, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [cx, cy, s] of [[180, 52, 1], [520, 40, 0.7], [860, 66, 0.85]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grass and the terracotta path the beds sit on.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, HUD_H, FIELD.width, FIELD.height - HUD_H);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i += 1) {
      const gx = (i * 173) % FIELD.width;
      const gy = HUD_H + 8 + ((i * 97) % (FIELD.height - HUD_H - 16));
      ctx.fillRect(gx, gy, 3, 7);
    }
    ctx.fillStyle = PALETTE.path;
    roundRect(ctx, GRID.x - 24, GRID.y - 20, GRID.cols * GRID.w + (GRID.cols - 1) * GRID.gapX + 48,
      GRID.rows * GRID.h + (GRID.rows - 1) * GRID.gapY + 40, 18);
    ctx.fill();
  }

  function drawPlant(crop, growth, cx, baseY, scale, wilted) {
    const leaf = wilted ? PALETTE.wilt : crop.leaf;
    const fruit = wilted ? '#b09a7a' : crop.fruit;
    const sprout = wilted ? PALETTE.wilt : crop.sprout;
    ctx.lineCap = 'round';
    if (growth < 0.3) {
      // Sprout: a short stem with two small leaves.
      ctx.strokeStyle = sprout;
      ctx.lineWidth = 4 * scale;
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx, baseY - 12 * scale);
      ctx.stroke();
      ctx.fillStyle = sprout;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + side * 10 * scale, baseY - 13 * scale, 10 * scale, 5 * scale,
          side * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    const h = (growth < 0.7 ? 26 : 40) * scale;
    const droop = wilted ? 10 * scale : 0;
    // Stem.
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 5 * scale;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + droop, baseY - h * 0.6, cx + droop * 2, baseY - h);
    ctx.stroke();
    // Leaves.
    ctx.fillStyle = leaf;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + side * 14 * scale, baseY - h * 0.55 + droop, 13 * scale, 6 * scale,
        side * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (growth < 1) {
      // Bud: a small unopened head.
      ctx.fillStyle = sprout;
      ctx.beginPath();
      ctx.arc(cx + droop * 2, baseY - h - 4 * scale, 6 * scale, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    // Ripe: each crop shows its own harvest.
    const topY = baseY - h;
    if (crop.id === 'radish') {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.arc(cx, baseY - 8 * scale, 13 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx - 4 * scale, baseY - 12 * scale, 4 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'lettuce') {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.arc(cx, baseY - 10 * scale, 15 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = leaf;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.arc(cx, baseY - 10 * scale, 9 * scale, 0, Math.PI * 2);
      ctx.stroke();
    } else if (crop.id === 'tomato') {
      for (const [dx, dy] of [[-10, -6], [10, -10], [0, -18]]) {
        ctx.fillStyle = fruit;
        ctx.beginPath();
        ctx.arc(cx + dx * scale, topY + dy * scale + h * 0.4, 8 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.id === 'pumpkin') {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 12 * scale, 20 * scale, 14 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c96f16';
      ctx.lineWidth = 2 * scale;
      for (const dx of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.ellipse(cx + dx * scale, baseY - 12 * scale, 4 * scale, 13 * scale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // Starflower: five purple petals around a gold heart.
      ctx.fillStyle = fruit;
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 11 * scale, topY + Math.sin(a) * 11 * scale,
          8 * scale, 5 * scale, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f6c453';
      ctx.beginPath();
      ctx.arc(cx, topY, 5 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBed(bed, col, row, hovered) {
    const p = bedXY(col, row);
    const wet = bed.moisture >= 40;
    ctx.fillStyle = bed.fertility < 40 ? '#8a6a4a' : (wet ? PALETTE.bedWet : PALETTE.bedDry);
    roundRect(ctx, p.x, p.y, GRID.w, GRID.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.bedEdge;
    ctx.lineWidth = hovered ? 4 : 2;
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 3; f += 1) {
      const fy = p.y + (GRID.h / 4) * f;
      ctx.beginPath();
      ctx.moveTo(p.x + 10, fy);
      ctx.lineTo(p.x + GRID.w - 10, fy);
      ctx.stroke();
    }
    const cx = p.x + GRID.w / 2;
    const baseY = p.y + GRID.h - 22;
    if (bed.weed) {
      ctx.strokeStyle = PALETTE.weed;
      ctx.lineWidth = 4;
      for (const [dx, h] of [[-40, 26], [-14, 34], [12, 28], [38, 32]]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx, baseY);
        ctx.quadraticCurveTo(cx + dx + 6, baseY - h * 0.6, cx + dx + 12, baseY - h);
        ctx.stroke();
      }
      plain('weed — clear it', cx, p.y + 20, 14, '#e8f0d8', 'center');
      return;
    }
    if (bed.crop !== null) {
      const crop = CROPS.find((c) => c.id === bed.crop);
      // A ripe crop only droops on its last night before wilting.
      const wilting = bed.growth >= 1 && bed.overripe >= OVERIPE_LIMIT;
      drawPlant(crop, bed.growth, cx, baseY, 1, wilting);
      if (bed.growth >= 1) {
        ctx.fillStyle = wilting ? '#8a7355' : PALETTE.gold;
        roundRect(ctx, p.x + GRID.w - 74, p.y + 8, 66, 22, 10);
        ctx.fill();
        plain(wilting ? 'WILTING' : 'RIPE!', p.x + GRID.w - 41, p.y + 24, 13, '#fff', 'center');
      } else if (bed.moisture < 40) {
        // Thirsty: a blue drop begs for the can.
        ctx.fillStyle = PALETTE.water;
        ctx.beginPath();
        ctx.arc(p.x + 20, p.y + 20, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(p.x + 20, p.y + 6);
        ctx.lineTo(p.x + 14, p.y + 18);
        ctx.lineTo(p.x + 26, p.y + 18);
        ctx.closePath();
        ctx.fill();
        plain('thirsty', p.x + 34, p.y + 25, 13, '#bfe3f5', 'left');
      }
      // Growth dots: four stages, filled as it grows.
      for (let d = 0; d < 4; d += 1) {
        ctx.fillStyle = bed.growth * 4 > d ? crop.fruit : 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(p.x + 18 + d * 14, p.y + GRID.h - 12, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      plain('empty bed', cx, p.y + GRID.h / 2 + 5, 15, 'rgba(255,255,255,0.55)', 'center');
      if (bed.fertility < 40) {
        plain('tired soil — compost it', cx, p.y + GRID.h - 12, 13, '#f3d9a4', 'center');
      }
    }
    if (hovered) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      roundRect(ctx, p.x + 3, p.y + 3, GRID.w - 6, GRID.h - 6, 10);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  /** The gardener, standing by a bed with the chosen tool in hand. */
  function drawGardener(state, hover) {
    const anchor = hover !== null
      ? bedXY(hover.col, hover.row)
      : { x: GRID.x - 24, y: GRID.y + GRID.h * 2 + GRID.gapY * 2 };
    const x = anchor.x - 34;
    const y = anchor.y + GRID.h - 8;
    // Straw hat.
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(x, y - 52, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9b45a';
    ctx.beginPath();
    ctx.arc(x, y - 54, 11, Math.PI, 0);
    ctx.fill();
    // Head and overalls.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(x, y - 40, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a7d8c';
    roundRect(ctx, x - 11, y - 32, 22, 32, 6);
    ctx.fill();
    if (state.tool === 'can') {
      // The watering can, tipped toward the bed.
      ctx.fillStyle = '#5b8c3e';
      roundRect(ctx, x + 8, y - 26, 22, 14, 4);
      ctx.fill();
      ctx.strokeStyle = '#5b8c3e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 28, y - 20);
      ctx.lineTo(x + 40, y - 30);
      ctx.stroke();
      ctx.fillStyle = PALETTE.water;
      for (let d = 0; d < 3; d += 1) {
        ctx.beginPath();
        ctx.arc(x + 42 + d * 4, y - 26 + d * 6, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (state.tool === 'compost') {
      ctx.fillStyle = '#7a5a34';
      roundRect(ctx, x + 8, y - 28, 18, 16, 3);
      ctx.fill();
      ctx.fillStyle = '#5b8c3e';
      ctx.beginPath();
      ctx.arc(x + 17, y - 30, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHud(state, screen) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, HUD_H);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, HUD_H - 3, FIELD.width, 3);
    text('Verdant Hollow', 24, 40, 26, PALETTE.ink, 'left');
    // Season calendar: the season's name and its five days.
    const season = seasonOf(state.day);
    const inSeason = dayInSeason(state.day);
    const next = SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length];
    text(`${season} · Day ${state.day} / 20`, 300, 28, 18, PALETTE.ink, 'left');
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      ctx.fillStyle = d < inSeason ? PALETTE.gold : (d === inSeason ? PALETTE.water : '#e3d3ae');
      ctx.beginPath();
      ctx.arc(308 + d * 26, 48, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    plain(`next: ${next}`, 452, 52, 14, PALETTE.muted, 'left');
    // Coins, basket and the year's goal.
    text(`🪙 ${state.coins}`, 640, 40, 24, PALETTE.ink, 'left');
    const basketN = state.basket.radish + state.basket.lettuce + state.basket.tomato
      + state.basket.pumpkin + state.basket.starflower;
    plain(`basket ${basketN} · sells at dusk`, 760, 40, 16, PALETTE.muted, 'left');
    const goalW = 190;
    const gx = FIELD.width - goalW - 24;
    plain(`Year goal ${Math.min(state.earned, state.goal)} / ${state.goal}`, gx, 26, 14, PALETTE.muted, 'left');
    ctx.fillStyle = '#e3d3ae';
    roundRect(ctx, gx, 32, goalW, 12, 6);
    ctx.fill();
    ctx.fillStyle = state.earned >= state.goal ? PALETTE.good : PALETTE.gold;
    roundRect(ctx, gx, 32, goalW * Math.min(1, state.earned / state.goal), 12, 6);
    ctx.fill();
    if (screen === SCREEN_REPORT) {
      plain('Night fell — press Space for the new day', FIELD.width / 2, HUD_H + 22, 15, '#fff', 'center');
    }
  }

  function drawToolbar(state, hoverTool) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 16, TOOL_Y, FIELD.width - 32, TOOL_H, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    const tools = [
      { id: 'hand', label: 'Hand', sub: 'harvest · weed', key: 'H' },
      { id: 'can', label: 'Watering Can', sub: 'water a bed', key: 'C' },
      { id: 'compost', label: 'Compost', sub: `feed soil · ${6} coins`, key: 'B' },
    ];
    let tx = 36;
    for (const tool of tools) {
      const active = state.tool === tool.id;
      ctx.fillStyle = active ? '#e8d9ae' : '#fbf3dd';
      roundRect(ctx, tx, TOOL_Y + 14, 128, 80, 10);
      ctx.fill();
      ctx.strokeStyle = active ? PALETTE.gold : '#d9c49a';
      ctx.lineWidth = active ? 3 : 1;
      ctx.stroke();
      text(tool.label, tx + 64, TOOL_Y + 40, 15, PALETTE.ink, 'center');
      plain(tool.sub, tx + 64, TOOL_Y + 62, 12, PALETTE.muted, 'center');
      plain(`[${tool.key}]`, tx + 64, TOOL_Y + 82, 12, PALETTE.muted, 'center');
      tx += 140;
    }
    // Seed cards: click to select, click the + to buy one more.
    let sx = tx + 8;
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const owned = state.seeds[crop.id];
      const selected = state.tool === 'seed' && state.seed === crop.id;
      const favoured = crop.seasons.includes(seasonOf(state.day));
      ctx.fillStyle = selected ? '#e8d9ae' : '#fbf3dd';
      roundRect(ctx, sx, TOOL_Y + 14, 120, 80, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.gold : '#d9c49a';
      ctx.lineWidth = selected ? 3 : 1;
      ctx.stroke();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(sx + 20, TOOL_Y + 34, 8, 0, Math.PI * 2);
      ctx.fill();
      text(crop.name, sx + 34, TOOL_Y + 39, 13, PALETTE.ink, 'left');
      plain(`${owned} seed${owned === 1 ? '' : 's'} · $${crop.seed} each`, sx + 12, TOOL_Y + 60, 12, PALETTE.muted, 'left');
      plain(favoured ? `★ loves ${seasonOf(state.day)}` : `${crop.days}d · sells $${crop.sell}`,
        sx + 12, TOOL_Y + 80, 12, favoured ? PALETTE.good : PALETTE.muted, 'left');
      sx += 128;
    }
    // End Day button.
    const bx = FIELD.width - 150;
    ctx.fillStyle = '#2e7d32';
    roundRect(ctx, bx, TOOL_Y + 14, 118, 80, 10);
    ctx.fill();
    text('End Day', bx + 59, TOOL_Y + 48, 17, '#fff', 'center');
    plain('[Space]', bx + 59, TOOL_Y + 72, 12, '#d8ecd8', 'center');
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const height = 150 + lines.length * 32;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    ctx.fillStyle = 'rgba(40,30,16,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, width, height, 16);
    ctx.fill();
    ctx.strokeStyle = accent ?? PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(title, FIELD.width / 2, y + 62, 34, PALETTE.ink, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      plain(lines[i], FIELD.width / 2, y + 108 + i * 32, 17, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 18, PALETTE.good, 'center');
  }

  /** Paint one frame: sky, beds, gardener, HUD, toolbar, then any panel. */
  function draw(state, screen, best, viewState) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#f7ead0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky();
    const hover = viewState.hoverBed;
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.cols; col += 1) {
        const index = row * GRID.cols + col;
        drawBed(state.beds[index], col, row, hover !== null && hover.index === index);
      }
    }
    drawGardener(state, hover);
    drawHud(state, screen);
    drawToolbar(state, viewState.hoverTool);
    if (screen === SCREEN_TITLE) {
      drawPanel('Verdant Hollow', [
        'Twelve beds, five crops, four seasons, one year.',
        'Plant in the season a crop loves, keep the soil wet and fed,',
        'and harvest before the ripe ones wilt. Click a bed to tend it.',
      ], 'Press Space or click to begin', PALETTE.gold);
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P to keep gardening', PALETTE.water);
    } else if (screen === SCREEN_REPORT) {
      const lines = state.report.length > 0 ? state.report : ['A quiet night in the hollow.'];
      drawPanel(`Night ${state.day - 1} — ${seasonOf(Math.max(1, state.day - 1))}`, lines,
        'Press Space for the new day', PALETTE.water);
    } else if (screen === SCREEN_OVER) {
      const won = state.earned >= state.goal;
      const lines = [
        `You earned ${state.earned} coins in 20 days — ${won ? 'goal reached!' : `goal was ${state.goal}.`}`,
        `${state.harvested} crops harvested · ${state.planted} planted · ${state.watered} watered.`,
        `Best harvest so far: ${best} coins.`,
      ];
      drawPanel(won ? 'A Year Well Grown' : 'The Year Is Done', lines,
        'Press Space to garden another year', won ? PALETTE.good : PALETTE.gold);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    bedAtPoint,
    /** Convert a client point to field coordinates. */
    toField(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left - view.x / (window.devicePixelRatio || 1)) / (view.scale / (window.devicePixelRatio || 1)),
        y: (clientY - rect.top - view.y / (window.devicePixelRatio || 1)) / (view.scale / (window.devicePixelRatio || 1)),
      };
    },
  };
}
