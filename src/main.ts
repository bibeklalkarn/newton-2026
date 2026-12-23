import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/700.css';
import { CREAM, ellipsePath, fitCanvas, FONT, OUTLINE, VIEW_H, VIEW_W } from './engine/renderer';
import { drawBubble } from './engine/dialogue';
import { Input } from './engine/input';
import { loadSave, writeSave } from './engine/save';
import { drawNewton } from './entities/newton';
import { drawNoor } from './entities/noor';
import { drawHud, HUD_HITS, type Rect } from './ui/hud';
import type { LensMode, Vec2 } from './types';

const STEP = 1 / 60;
const RIG_SCALE = 3.5;
const FLOOR_Y = 610;

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d')!;
let view = fitCanvas(canvas, ctx);

const input = new Input(canvas, (clientX, clientY) => {
  const box = canvas.getBoundingClientRect();
  return {
    x: (clientX - box.left - view.offsetX) / view.scale,
    y: (clientY - box.top - view.offsetY) / view.scale,
  };
});
const save = loadSave();
let lens: LensMode = 'classical';
let time = 0;

const inside = (p: Vec2, r: Rect) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function update(dt: number): void {
  time += dt;
  const click = input.clicked();
  if (input.pressed('lens') || (click && inside(input.pointer, HUD_HITS.lens))) {
    lens = lens === 'classical' ? 'modern' : 'classical';
  }
  if (input.pressed('mute') || (click && inside(input.pointer, HUD_HITS.mute))) {
    save.muted = !save.muted;
    writeSave(save);
  }
  input.endStep();
}

function render(): void {
  view = fitCanvas(canvas, ctx);
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Soft stage for the characters
  ctx.fillStyle = '#F5E6C8';
  ctx.fill(ellipsePath(VIEW_W / 2, FLOOR_Y + 6, 420, 46));

  drawNewton(ctx, { x: 470, y: FLOOR_Y, time, facing: 1, scale: RIG_SCALE });
  drawNoor(ctx, { x: 810, y: FLOOR_Y, time: time + 1.3, facing: -1, scale: RIG_SCALE });
  drawBubble(ctx, 810, FLOOR_Y - 86 * RIG_SCALE - 6, 'Look, Sir Isaac!');

  ctx.fillStyle = OUTLINE;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText('Sir Isaac Newton', 470, FLOOR_Y + 80);
  ctx.fillText('Noor', 810, FLOOR_Y + 80);

  drawHud(ctx, { anchorKeys: save.anchorKeys, lens, muted: save.muted, time });
}

let last = performance.now();
let acc = 0;
function frame(now: number): void {
  acc += Math.min((now - last) / 1000, 0.05);
  last = now;
  while (acc >= STEP) {
    update(STEP);
    acc -= STEP;
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
