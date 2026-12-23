import type { RigPose } from '../types';
import { ellipsePath } from '../engine/renderer';

const SHEETS = ['newton_walk', 'newton_states', 'noor_walk', 'noor_states'] as const;
export type Character = 'newton' | 'noor';

interface Frame { name: string; x: number; y: number; w: number; h: number; spriteH: number; baselineY: number }
interface SheetMeta { file: string; frames: Frame[] }
interface Meta {
  sheets: Record<(typeof SHEETS)[number], SheetMeta>;
  notes: { blinkTimingMs: number; blinkIntervalSec: [number, number] };
}

interface Loaded { img: HTMLImageElement; frame: Frame; refH: number; anchorX: number }

const WALK_FPS = 8.5;
const BOB = 2.5; // virtual px, independent of character scale

const frames = new Map<string, Loaded>();
let notes: Meta['notes'];

/** Head-and-shoulders centre of a cell, so turning or changing pose doesn't slide the body sideways. */
function findAnchor(img: HTMLImageElement, f: Frame): number {
  const canvas = document.createElement('canvas');
  canvas.width = f.w;
  canvas.height = f.h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
  const { data } = ctx.getImageData(0, 0, f.w, f.h);
  const opaque = (x: number, y: number) => data[(y * f.w + x) * 4 + 3] > 128;
  let top = 0;
  while (top < f.h - 1 && !Array.from({ length: f.w }, (_, x) => x).some((x) => opaque(x, top))) top++;
  let sum = 0;
  let count = 0;
  for (let y = top; y < top + (f.baselineY - top) * 0.4; y++) {
    for (let x = 0; x < f.w; x++) if (opaque(x, y)) { sum += x; count++; }
  }
  return count ? sum / count : f.w / 2;
}

/** Load every character sheet before the first frame. */
export async function loadSprites(): Promise<void> {
  const base = `${import.meta.env.BASE_URL}sprites/`;
  const response = await fetch(`${base}sprites.json`);
  if (!response.ok) throw new Error(`sprites.json: HTTP ${response.status}`);
  const meta: Meta = await response.json();
  notes = meta.notes;
  await Promise.all(SHEETS.map(async (sheet) => {
    const { file, frames: list } = meta.sheets[sheet];
    const img = new Image();
    img.src = base + file;
    await img.decode();
    const character = sheet.split('_')[0];
    // Sheets are drawn at different pixel scales: size each against its own first (standing) frame.
    for (const frame of list) {
      frames.set(`${character}:${frame.name}`, { img, frame, refH: list[0].spriteH, anchorX: findAnchor(img, frame) });
    }
  }));
}

const blinks = new Map<Character, number>(); // start time of the next or current blink

function blinking(character: Character, time: number): boolean {
  const [lo, hi] = notes.blinkIntervalSec;
  const length = notes.blinkTimingMs / 1000;
  let at = blinks.get(character);
  if (at === undefined || time >= at + length) {
    at = time + lo + Math.random() * (hi - lo);
    blinks.set(character, at);
  }
  return time >= at;
}

/** The frame for a grounded character that isn't reacting to anything. */
export function groundFrame(character: Character, { time, walking }: RigPose): string {
  if (walking) return `walk_${Math.floor(time * WALK_FPS) % 4}`;
  return blinking(character, time) ? 'blink' : 'idle';
}

/** Draw a frame so a standing figure is `height` units tall with its baseline at (pose.x, pose.y). */
export function drawSprite(
  ctx: CanvasRenderingContext2D, character: Character, name: string, height: number, pose: RigPose,
): void {
  const loaded = frames.get(`${character}:${name}`);
  if (!loaded) return;
  const { img, frame, refH, anchorX } = loaded;
  const { x, y, time, facing, scale = 1, lift = 0, squash = 0 } = pose;
  const k = height / refH;
  // one bounce per step, two steps per four-frame cycle
  const bob = name.startsWith('walk_') ? Math.abs(Math.sin((time * WALK_FPS * Math.PI) / 2)) * BOB : 0;

  ctx.save();
  if (!pose.airborne) {
    ctx.fillStyle = 'rgba(30,27,46,0.16)';
    ctx.fill(ellipsePath(x, y, 22 * scale, 3.5 * scale));
  }
  ctx.translate(x, y - lift - bob);
  ctx.scale(scale * facing * k * (1 - squash * 0.6), scale * k * (1 + squash));
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, -anchorX, -frame.baselineY, frame.w, frame.h);
  ctx.restore();
}
