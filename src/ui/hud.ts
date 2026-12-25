import type { LensMode } from '../types';
import {
  CREAM, FONT, OUTLINE, VIEW_H, VIEW_W, circlePath, ellipsePath,
  polyPath, roundedRectPath, shape, stroke,
} from '../engine/renderer';

type Ctx = CanvasRenderingContext2D;

export interface HudState {
  anchorKeys: number;
  lens: LensMode;
  muted: boolean;
  time: number;
}

export interface Rect { x: number; y: number; w: number; h: number }

export const HUD_HITS: { lens: Rect; hint: Rect; mute: Rect; quit: Rect } = {
  quit: { x: 24, y: VIEW_H - 64, w: 104, h: 40 },
  lens: { x: VIEW_W - 262, y: 24, w: 166, h: 60 },
  hint: { x: VIEW_W - 84, y: 24, w: 60, h: 60 },
  mute: { x: VIEW_W - 64, y: VIEW_H - 64, w: 40, h: 40 },
};

const gold = '#F2B84B';
const cyan = '#63EDFF';
const coral = '#FF6B57';
const keyColors = [gold, cyan, '#B590FF', coral];

function panel(ctx: Ctx, r: Rect, radius: number, color: string): void {
  shape(ctx, roundedRectPath(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3, radius), color);
}

function label(ctx: Ctx, text: string, x: number, y: number, size: number): void {
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.fillStyle = OUTLINE;
  ctx.fillText(text, x, y);
}

function drawKeys(ctx: Ctx, state: HudState): void {
  panel(ctx, { x: 24, y: 24, w: 222, h: 54 }, 27, CREAM);
  shape(ctx, polyPath([[40, 47], [47, 37], [58, 37], [65, 47], [52, 65]]), gold);
  shape(ctx, polyPath([[47, 39], [52, 39], [49, 47], [53, 60], [42, 47]]), '#FFE6A7', 0);
  const count = Math.max(0, Math.min(5, Math.floor(state.anchorKeys)));
  label(ctx, `${count}/5`, 93, 51, 23);
  for (let i = 0; i < 5; i++) {
    const x = 136 + i * 22;
    const dot = circlePath(x, 51, 7);
    if (i >= count) {
      shape(ctx, dot, '#33304A', 2);
      continue;
    }
    ctx.save();
    ctx.shadowColor = keyColors[i] ?? '#F58ACC';
    ctx.shadowBlur = 5 + 2 * Math.sin(state.time * 2);
    if (i === 4) {
      const rainbow = ctx.createLinearGradient(x - 7, 54, x + 7, 48);
      keyColors.forEach((color, j) => rainbow.addColorStop(j / 3, color));
      ctx.fillStyle = rainbow;
    } else {
      ctx.fillStyle = keyColors[i];
    }
    ctx.fill(dot);
    ctx.restore();
    stroke(ctx, dot, 2);
  }
}

function drawLens(ctx: Ctx, lens: LensMode): void {
  const r = HUD_HITS.lens;
  panel(ctx, r, 30, CREAM);
  ctx.save();
  ctx.translate(r.x + r.w / 2, r.y + 25);
  const modern = lens === 'modern';
  shape(ctx, roundedRectPath(-48, -16, 96, 32, 16), '#49445A', 2);
  shape(ctx, roundedRectPath(modern ? 1 : -46, -14, 45, 28, 14),
    modern ? '#126679' : '#FFDEA1', 0);
  const feather = new Path2D('M-33 8 Q-35 -7 -14 -11 Q-14 2 -26 7 Z');
  shape(ctx, feather, '#F3C47A', 1.5);
  stroke(ctx, new Path2D('M-36 11 L-19 -6'), 1.8);
  ctx.save();
  ctx.shadowColor = cyan;
  ctx.shadowBlur = modern ? 6 : 2;
  stroke(ctx, new Path2D('M14 -8 H34 V8 H14 Z M21 -8 V8 M27 -8 V8 M14 0 H34'), 1.5, cyan);
  ctx.restore();
  label(ctx, 'LENS [Q]', 0, 25, 13);
  ctx.restore();
}

function drawHint(ctx: Ctx): void {
  const r = HUD_HITS.hint;
  panel(ctx, r, 16, '#C8EAE3');
  ctx.save();
  ctx.translate(r.x + 27, r.y + 22);
  ctx.save();
  ctx.scale(0.75, 0.75);
  const hair = '#2E2228';
  shape(ctx, ellipsePath(-13, 0, 6, 10, 0.35), hair, 2);
  shape(ctx, ellipsePath(0, 2, 13, 15), '#B67B56', 2);
  shape(ctx, new Path2D('M-13 2 Q-17 -14 -2 -14 Q13 -16 14 -1 Q6 -2 2 -7 Q-2 -1 -13 2 Z'), hair, 2);
  shape(ctx, circlePath(-4, 3, 1.3), OUTLINE, 0);
  shape(ctx, circlePath(5, 3, 1.3), OUTLINE, 0);
  stroke(ctx, new Path2D('M-3 8 Q1 13 6 7'), 1.7);
  shape(ctx, new Path2D('M-10 13 Q0 19 10 12 L13 18 L8 20 Q-1 24 -12 18 Z'), coral, 2);
  shape(ctx, circlePath(21, -10, 9), gold, 2);
  label(ctx, '?', 21, -10, 14);
  ctx.restore();
  label(ctx, '[H]', 3, 27, 12);
  ctx.restore();
}

/** Back to the chapters map. Shown in every level, cutscenes included. */
export function drawQuit(ctx: Ctx, hover: boolean): void {
  const r = HUD_HITS.quit;
  ctx.save();
  panel(ctx, r, 13, hover ? '#FFE6A7' : CREAM);
  stroke(ctx, new Path2D(`M${r.x + 17} ${r.y + 13} l14 14 M${r.x + 31} ${r.y + 13} l-14 14`), 3.5, coral);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  label(ctx, 'QUIT', r.x + 68, r.y + 21, 18);
  ctx.restore();
}

export function drawHud(ctx: Ctx, state: HudState): void {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawKeys(ctx, state);
  drawLens(ctx, state.lens);
  drawHint(ctx);
  const r = HUD_HITS.mute;
  panel(ctx, r, 13, CREAM);
  ctx.translate(r.x + 20, r.y + 20);
  shape(ctx, new Path2D('M-12 -4 H-7 L0 -10 V10 L-7 4 H-12 Z'), '#746B86', 2);
  const marks = state.muted ? 'M5 -4 L12 4 M12 -4 L5 4' : 'M4 -4 Q8 0 4 4 M8 -8 Q16 0 8 8';
  stroke(ctx, new Path2D(marks), 2.4);
  ctx.restore();
}
