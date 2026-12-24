/** Draws a Level 4 room. The valley is the concept frame with its figures removed (see tools/make_atacama_plate.mjs). */
import { walking } from '../game/buddy';
import {
  atacamaSpot, atacamaTarget, BOUNCE, COLOURS, CRYSTAL, FLOOR, LENS, MIST, STEPS, SWITCH, traceRay, type Atacama,
} from '../game/atacama';
import { drawBubble } from '../engine/dialogue';
import { drawParticles } from '../engine/particles';
import { CREAM, FONT, OUTLINE } from '../engine/renderer';
import { drawNewton } from '../entities/newton';
import { drawNoor, NOOR_HEIGHT } from '../entities/noor';
import { box, circle, flat, poly, type Ctx } from './art';
import { badge, drawKey } from './londonView';

const art = {} as Record<'valley' | 'crystal' | 'orb' | 'boulder', HTMLImageElement>;

export async function loadAtacama(): Promise<void> {
  await Promise.all((['valley', 'crystal', 'orb', 'boulder'] as const).map(async (name) => {
    const img = new Image();
    img.src = `${import.meta.env.BASE_URL}atacama/${name}.${name === 'valley' ? 'jpg' : 'png'}`;
    await img.decode();
    art[name] = img;
  }));
}

const HUES = ['255,89,94', '255,146,60', '250,214,70', '74,222,128', '192,132,252']; // wheel colours
const BEAMS = [HUES[0], HUES[3], HUES[4]]; // mist, bounce, crystal

function text(ctx: Ctx, value: string, x: number, y: number, size: number): void {
  ctx.fillStyle = OUTLINE;
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

/** A glowing line of one colour with a white-hot core. */
function glow(ctx: Ctx, rgb: string, width: number, points: readonly number[], alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.shadowColor = `rgb(${rgb})`;
  ctx.shadowBlur = 18;
  for (const [color, w] of [[`rgba(${rgb},0.9)`, width], ['rgba(255,255,255,0.85)', width * 0.3]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.stroke();
  }
  ctx.restore();
}

function twinkles(ctx: Ctx, time: number): void {
  for (let i = 0; i < 16; i++) {
    const x = (i * 337 + 90) % 1280, y = 120 + ((i * 151) % 150);
    const s = 2 + 3 * Math.max(0, Math.sin(time * 1.6 + i * 2.3));
    poly(ctx, [x, y - s * 2, x + s / 2, y - s / 2, x + s * 2, y, x + s / 2, y + s / 2, x, y + s * 2, x - s / 2, y + s / 2, x - s * 2, y, x - s / 2, y - s / 2], 'rgba(255,224,102,0.7)');
  }
}

function switchRoom(ctx: Ctx, l: Atacama): void {
  const { wheel, slider, box: cell } = SWITCH;
  const hue = HUES[l.colour];
  const lit = 0.35 + 0.65 * l.brightness;
  // floodlight into the prism, and the chosen colour out of it into the switch box
  glow(ctx, HUES[0], 14, [154, 340, wheel.x, wheel.y], lit);
  glow(ctx, hue, 20, [wheel.x + 26, wheel.y - 6, 572, 443], lit);
  // the colour selector on the wheel
  for (let i = 0; i < 5; i++) {
    const x = wheel.x - 76 + i * 38, on = i === l.colour;
    circle(ctx, x, 398, on ? 15 : 10, `rgb(${HUES[i]})`, on ? 3.5 : 2);
  }
  box(ctx, wheel.x - 50, 418, 100, 24, CREAM, 2.5, 9);
  text(ctx, COLOURS[l.colour], wheel.x, 431, 16);
  // electron marbles asleep, rattling, hopping or bursting out
  for (let i = 0; i < 7; i++) {
    let x = cell.x - 36 + i * 12, y = cell.y + 40 - (i % 2) * 8;
    if (l.colour === 1 || l.colour === 2) x += Math.sin(l.time * 40 + i * 9) * l.colour;
    if (l.colour === 3) y -= Math.abs(Math.sin(l.time * 3 + i)) * 26;
    if (l.colour === 4) {
      const t = (l.time * 1.6 + i / 7) % 1;
      x = cell.x + Math.sin(i * 7.3) * 44 * t;
      y = cell.y + 40 - Math.sin(t * Math.PI) * (80 + 40 * l.brightness);
    }
    circle(ctx, x, y, 7, '#7CC7FF', 2);
    circle(ctx, x - 2, y - 2, 2, '#FFFFFF');
    if (l.colour === 0) text(ctx, 'z', x + 7, y - 10 - (i % 3) * 3, 10);
  }
  // the latch bar on the observatory door
  const open = Math.min(1, l.solved / 0.8);
  if (open > 0) {
    flat(ctx, 6, 462, 46, 126, '#1C1830');
    ctx.save();
    ctx.shadowColor = '#FFE066';
    ctx.shadowBlur = 30;
    flat(ctx, 12, 470, 34 * open, 112, 'rgba(255,224,102,0.85)');
    ctx.restore();
    box(ctx, 6 - 30 * open, 462, 46, 126, '#8E93A8', 3.5, 8);
  }
  box(ctx, 30, 450, 60, 24, open ? '#BFF5C8' : '#FFB4A8', 2.5, 8);
  text(ctx, open ? 'OPEN' : 'SHUT', 60, 462, 14);
  // the brightness slider
  box(ctx, slider.x - 24, slider.y - 40, slider.w + 48, 66, CREAM, 3, 12);
  text(ctx, `Brightness ${Math.round(l.brightness * 100)}%`, slider.x + slider.w / 2, slider.y - 22, 16);
  box(ctx, slider.x, slider.y, slider.w, 12, '#D9CDB8', 2, 6);
  box(ctx, slider.x, slider.y, Math.max(12, slider.w * l.brightness), 12, `rgb(${hue})`, 0, 6);
  circle(ctx, slider.x + slider.w * l.brightness, slider.y + 6, 13, '#FFFFFF', 3.5);
}

function dustDevil(ctx: Ctx, x: number, y: number, time: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const w = 9 + i * 5, yy = y - 8 - i * 12, a = time * 9 + i;
    ctx.strokeStyle = i % 2 ? 'rgba(200,109,68,0.85)' : 'rgba(255,205,160,0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(time * 5 + i) * 4, yy, w, w * 0.3, 0, a, a + 4.6);
    ctx.stroke();
  }
  ctx.restore();
}

/** An emitter mirror on a post, for the side of the canyon that has none in the painting. */
function emitter(ctx: Ctx, x: number, y: number, rgb: string, label: string): void {
  box(ctx, x - 6, y - 56, 12, 56, '#8E93A8', 3, 3);
  circle(ctx, x, y - 72, 22, '#E0A84B', 3.5);
  circle(ctx, x, y - 72, 14, `rgb(${rgb})`, 2);
  box(ctx, x - 34, y - 130, 68, 24, CREAM, 2.5, 9);
  text(ctx, label, x, y - 117, 14);
}

function stepsRoom(ctx: Ctx, l: Atacama): void {
  const [left, right] = STEPS.mirrors;
  emitter(ctx, left.x, left.y, BEAMS[l.beams[0]], 'E');
  box(ctx, right.x - 34, right.y - 182, 68, 24, CREAM, 2.5, 9);
  text(ctx, 'R', right.x, right.y - 169, 14);
  circle(ctx, right.x, right.y - 75, 20, `rgba(${BEAMS[l.beams[1]]},0.75)`);
  for (let i = 0; i < 2; i++) {
    const s = STEPS.step[i], mode = l.beams[i], rgb = BEAMS[mode];
    const m = i ? { x: right.x, y: right.y - 75 } : { x: left.x, y: left.y - 72 };
    glow(ctx, rgb, 7, [m.x, m.y, s.x + s.w / 2, s.y + 22], 0.75);
    const cx = s.x + s.w / 2;
    if (mode === CRYSTAL) {
      ctx.save();
      ctx.shadowColor = `rgb(${rgb})`;
      ctx.shadowBlur = 22;
      ctx.drawImage(art.crystal, s.x - 2, s.y - 10, s.w + 4, 68);
      ctx.restore();
    } else if (mode === BOUNCE) {
      // a springy bar of green light
      const sag = Math.sin(l.time * 8 + i) * 3;
      ctx.save();
      ctx.strokeStyle = `rgb(${rgb})`;
      ctx.shadowColor = `rgb(${rgb})`;
      ctx.shadowBlur = 20;
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x + 6, s.y + 6);
      ctx.quadraticCurveTo(cx, s.y + 6 + sag * 3, s.x + s.w - 6, s.y + 6);
      ctx.stroke();
      ctx.restore();
      for (const dx of [-24, 0, 24]) poly(ctx, [cx + dx - 7, s.y + 34, cx + dx, s.y + 22 + sag, cx + dx + 7, s.y + 34], `rgba(${rgb},0.9)`);
    } else {
      for (let k = 0; k < 9; k++) {
        const x = s.x + 8 + ((k * 31 + l.time * 26) % (s.w - 16));
        circle(ctx, x, s.y + 10 + Math.sin(l.time * 2 + k) * 9, 11 + (k % 3) * 3, `rgba(${rgb},0.3)`);
      }
    }
  }
  // the curtain of light on the ledge
  const { door, ledge } = STEPS, mode = l.beams[2], rgb = BEAMS[mode];
  box(ctx, door.x - 22, door.top - 18, 44, 22, '#8E93A8', 3, 6);
  if (mode === MIST) {
    for (let k = 0; k < 14; k++) {
      const y = door.top + 8 + ((k * 43 + l.time * 30) % (ledge.y - door.top - 16));
      circle(ctx, door.x + Math.sin(l.time * 2 + k) * 8, y, 9 + (k % 3) * 2, `rgba(${rgb},0.36)`);
    }
  } else {
    glow(ctx, rgb, mode === CRYSTAL ? 24 : 14 + Math.sin(l.time * 10) * 5, [door.x, door.top + 8, door.x, ledge.y - 6], 0.9);
    if (mode === CRYSTAL) {
      for (let y = door.top + 20; y < ledge.y - 20; y += 34) poly(ctx, [door.x - 13, y, door.x, y - 14, door.x + 13, y, door.x, y + 14], 'rgba(235,215,255,0.9)', 2);
    }
  }
  for (const d of l.devils) dustDevil(ctx, d.x, d.y, l.time + d.min);
}

function lensRoom(ctx: Ctx, l: Atacama): void {
  const { star, dish, rock, dome } = LENS;
  // the sky the galaxies may roam, with stars that swim around them
  ctx.save();
  ctx.strokeStyle = 'rgba(196,181,253,0.45)';
  ctx.setLineDash([10, 12]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(dome.x, dome.y, dome.rx, dome.ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 90; i++) {
    let x = dome.x + Math.sin(i * 12.9) * dome.rx * 0.95, y = dome.y + Math.cos(i * 7.3) * dome.ry * 0.9;
    for (const o of l.orbs) {
      const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy) || 1;
      const push = (2600 / Math.max(45, d)) * Math.exp(-d / 160);
      x += (dx / d) * push;
      y += (dy / d) * push;
    }
    circle(ctx, x, y, 1.2 + (i % 3) * 0.6, 'rgba(255,247,214,0.85)');
  }
  const ray = traceRay(l.orbs);
  const points = ray.points.flatMap((p) => [p.x, p.y]);
  glow(ctx, '255,224,102', 7, points);
  // sparks running along the ray
  for (let i = 0; i < 5; i++) {
    const p = ray.points[Math.floor(((l.time * 0.5 + i / 5) % 1) * (ray.points.length - 1))];
    circle(ctx, p.x, p.y, 4, '#FFFFFF');
  }
  const s = 14 + Math.sin(l.time * 5) * 2;
  poly(ctx, [star.x, star.y - s * 2, star.x + s / 2, star.y - s / 2, star.x + s * 2, star.y, star.x + s / 2, star.y + s / 2,
    star.x, star.y + s * 2, star.x - s / 2, star.y + s / 2, star.x - s * 2, star.y, star.x - s / 2, star.y - s / 2], '#FFF3B0', 2.5);
  ctx.save();
  ctx.translate(rock.x, rock.y + Math.sin(l.time * 1.5) * 3);
  ctx.rotate(Math.sin(l.time * 0.7) * 0.12);
  ctx.drawImage(art.boulder, -rock.r - 6, -rock.r + 4, rock.r * 2 + 12, rock.r * 2 - 8);
  ctx.restore();
  // the collector dish lights as it catches the ray
  if (ray.hit === 'dish') {
    ctx.save();
    ctx.shadowColor = '#FFE066';
    ctx.shadowBlur = 45;
    circle(ctx, dish.x, dish.y, 22 + Math.sin(l.time * 9) * 4 + Math.min(1, l.focus) * 8, 'rgba(255,240,170,0.9)');
    ctx.restore();
  }
  l.orbs.forEach((o, i) => {
    const y = o.y + Math.sin(l.time * 2.4 + i * 3) * 4, size = l.held === i ? 84 : 72;
    ctx.save();
    ctx.shadowColor = '#C084FC';
    ctx.shadowBlur = 30;
    ctx.drawImage(art.orb, o.x - size / 2, y - size / 2, size, size * 0.92);
    ctx.restore();
  });
  if (l.solved) drawKey(ctx, dish.x - 60, Math.min(FLOOR - 80, dish.y + l.solved * 90), 1.6, '#FFE066');
}

export function drawAtacama(ctx: Ctx, l: Atacama, speech: string, modern: number): void {
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(art.valley, 0, 0, 1280, 720);
  twinkles(ctx, l.time);

  if (modern > 0.01) {
    ctx.save();
    ctx.globalAlpha = modern;
    flat(ctx, 0, 0, 1280, 720, 'rgba(0,229,255,0.07)');
    // the modern lens shows light as a wave: redder is longer
    const wavelength = l.room === 'switch' ? 46 - l.colour * 7 : 24;
    ctx.strokeStyle = 'rgba(120,240,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 340; x <= 940; x += 4) ctx[x === 340 ? 'moveTo' : 'lineTo'](x, 110 + Math.sin((x / wavelength - l.time * 2) * Math.PI * 2) * 18);
    ctx.stroke();
    ctx.restore();
  }

  if (l.room === 'switch') switchRoom(ctx, l);
  else if (l.room === 'steps') stepsRoom(ctx, l);
  else lensRoom(ctx, l);

  const n = l.newton;
  drawNoor(ctx, {
    x: l.noor.x, y: l.noor.y, facing: -1, time: l.time, airborne: false, walking: false,
    pointing: l.pointing > 0 || l.hint > 0 || l.solved > 0,
  });
  drawNewton(ctx, {
    x: n.x, y: n.y, vy: n.vy, facing: n.facing, squash: n.squash, time: l.time,
    airborne: !n.grounded, walking: walking(n), startled: l.startled > 0,
  });
  drawParticles(ctx);

  if (l.hint > 0) {
    const t = atacamaTarget(l);
    const ty = t.y - 26 + Math.sin(l.time * 8) * 7;
    poly(ctx, [t.x - 16, ty - 24, t.x + 16, ty - 24, t.x, ty + 2], '#FF6B57', 3);
  }
  const s = atacamaSpot(l);
  if (s) badge(ctx, s.x, s.y, s.label);
  if (speech.startsWith('N: ')) drawBubble(ctx, n.x, n.y - 160, speech.slice(3));
  else drawBubble(ctx, Math.max(120, Math.min(1160, l.noor.x)), l.noor.y - NOOR_HEIGHT - 4, speech);
}
