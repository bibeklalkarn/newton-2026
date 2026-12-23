import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/700.css';
import { setMusicLens } from './audio/musicEngine';
import { play, setVolume } from './audio/soundEngine';
import { drawBubble, Speech } from './engine/dialogue';
import { Input } from './engine/input';
import { burst, drawParticles, updateParticles } from './engine/particles';
import { GRAVITY, JUMP_SPEED, MAX_SPEED } from './engine/physics';
import { CREAM, fitCanvas, FONT, OUTLINE, roundedRectPath, shape, VIEW_H, VIEW_W } from './engine/renderer';
import { loadSave, writeSave } from './engine/save';
import { drawNewton } from './entities/newton';
import { drawNoor, NOOR_HEIGHT } from './entities/noor';
import { loadSprites } from './entities/sprite';
import { askHint, BELL, createRoom, FLOOR_Y, nearBell, PLATFORMS, updateRoom, walking, type Actor } from './game/testRoom';
import { drawHud, HUD_HITS, type Rect } from './ui/hud';
import type { LensMode, Vec2 } from './types';

const STEP = 1 / 60;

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
const room = createRoom();
const speech = new Speech();
let lens: LensMode = 'classical';
let lensMix = 0; // 0 classical, 1 modern

setVolume(save.muted ? 0 : save.volume);
speech.say('Look, Sir Isaac!', 'Ring that bell up there!');

const inside = (p: Vec2, r: Rect) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function update(dt: number): void {
  const click = input.clicked();
  const onHud = (r: Rect) => click && inside(input.pointer, r);
  if (input.pressed('lens') || onHud(HUD_HITS.lens)) {
    lens = lens === 'classical' ? 'modern' : 'classical';
    setMusicLens(lens === 'modern');
    play('pop');
  }
  if (input.pressed('mute') || onHud(HUD_HITS.mute)) {
    save.muted = !save.muted;
    setVolume(save.muted ? 0 : save.volume);
    writeSave(save);
  }
  if (input.pressed('hint') || onHud(HUD_HITS.hint)) {
    askHint(room);
    speech.say(nearBell(room) ? 'Press E to ring it!' : 'Hop up to the bell!');
    play('pop');
  }

  const interact = input.pressed('interact') && !Object.values(HUD_HITS).some(onHud);
  const controls = {
    direction: Number(input.held('right')) - Number(input.held('left')),
    jumpPressed: input.pressed('jump'),
    jumpHeld: input.held('jump'),
  };
  for (const event of updateRoom(room, controls, interact, dt)) {
    if (event.type === 'bell') {
      play('bell');
      burst(event.x, event.y, 'confetti');
      speech.say('You did it!');
    } else {
      play(event.type === 'jump' ? 'jump' : 'land');
      burst(event.x, event.y, 'dust');
    }
  }
  lensMix += ((lens === 'modern' ? 1 : 0) - lensMix) * Math.min(1, dt * 7);
  speech.update(dt);
  updateParticles(dt);
  input.endStep();
}

function drawScenery(): void {
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#F5E6C8';
  for (const [x, r] of [[160, 190], [560, 130], [1040, 240]]) {
    ctx.beginPath();
    ctx.arc(x, FLOOR_Y, r, Math.PI, 0);
    ctx.fill();
  }
  shape(ctx, roundedRectPath(-10, FLOOR_Y, VIEW_W + 20, 120, 8), '#C9A36B', 3);
  for (const p of PLATFORMS) shape(ctx, roundedRectPath(p.x, p.y, p.w, p.h, 10), '#9E6B43', 3);
}

function drawBell(): void {
  const swing = Math.sin(room.time * 18) * 0.25 * Math.min(1, room.startled);
  ctx.save();
  ctx.translate(BELL.x, BELL.y - 96);
  shape(ctx, roundedRectPath(-34, -8, 68, 9, 4), '#746B86', 3);
  ctx.rotate(swing);
  shape(ctx, new Path2D('M-26 52 Q-22 46 -20 28 Q-18 6 0 6 Q18 6 20 28 Q22 46 26 52 Z'), '#F2B84B', 3);
  shape(ctx, new Path2D('M-7 54 a7 7 0 0 0 14 0 Z'), '#9E6B43', 3);
  ctx.restore();
}

/** Classical: the arc a jump would follow. Modern: a cyan grid and Newton's velocity arrow. */
function drawLens(): void {
  const n = room.newton;
  ctx.save();
  ctx.globalAlpha = 1 - lensMix;
  ctx.fillStyle = 'rgba(255,235,195,0.12)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.strokeStyle = '#9E6B43';
  ctx.lineWidth = 3;
  ctx.setLineDash([4, 12]);
  ctx.beginPath();
  for (let t = 0; t <= (2 * JUMP_SPEED) / GRAVITY; t += 0.03) {
    ctx.lineTo(n.x + n.facing * MAX_SPEED * t, n.y - 40 - JUMP_SPEED * t + (GRAVITY * t * t) / 2);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.globalAlpha = lensMix;
  ctx.fillStyle = 'rgba(0,229,255,0.07)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.strokeStyle = 'rgba(0,170,200,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_W; x += 64) { ctx.moveTo(x, 0); ctx.lineTo(x, VIEW_H); }
  for (let y = 0; y <= VIEW_H; y += 64) { ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); }
  ctx.stroke();
  const speed = Math.hypot(n.vx, n.vy);
  if (speed > 5) {
    const x = n.x + n.vx * 0.18, y = n.y - 46 + n.vy * 0.18, a = Math.atan2(n.vy, n.vx);
    ctx.strokeStyle = '#008FA8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(n.x, n.y - 46);
    ctx.lineTo(x, y);
    ctx.lineTo(x - 12 * Math.cos(a - 0.5), y - 12 * Math.sin(a - 0.5));
    ctx.moveTo(x, y);
    ctx.lineTo(x - 12 * Math.cos(a + 0.5), y - 12 * Math.sin(a + 0.5));
    ctx.stroke();
  }
  ctx.restore();
}

const pose = (a: Actor) => ({
  x: a.x, y: a.y, vy: a.vy, facing: a.facing, squash: a.squash,
  airborne: !a.grounded, walking: walking(a), time: room.time,
});

function badge(x: number, y: number, label: string): void {
  shape(ctx, roundedRectPath(x - 16, y - 16, 32, 32, 8), CREAM, 3);
  ctx.fillStyle = OUTLINE;
  ctx.font = `700 18px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 1);
}

function render(): void {
  view = fitCanvas(canvas, ctx);
  drawScenery();
  drawLens();
  drawBell();
  drawNoor(ctx, { ...pose(room.noor), pointing: room.pointing > 0 || (room.hint > 0 && !walking(room.noor)) });
  drawNewton(ctx, { ...pose(room.newton), startled: room.startled > 0 });
  drawParticles(ctx);

  if (room.hint > 0) {
    const y = BELL.y - 140 + Math.sin(room.time * 8) * 8;
    shape(ctx, new Path2D(`M${BELL.x - 16} ${y - 22} h32 l-16 26 Z`), '#FF6B57', 3);
  }
  if (nearBell(room)) badge(BELL.x + 52, BELL.y - 70, 'E');
  drawBubble(ctx, room.noor.x, room.noor.y - NOOR_HEIGHT - 10, speech.text);

  ctx.fillStyle = OUTLINE;
  ctx.font = `500 18px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('A/D move  ·  Space jump  ·  E ring  ·  Q lens  ·  H hint  ·  M mute', VIEW_W / 2, FLOOR_Y + 60);
  drawHud(ctx, { anchorKeys: save.anchorKeys, lens, muted: save.muted, time: room.time });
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
await loadSprites();
last = performance.now();
requestAnimationFrame(frame);
