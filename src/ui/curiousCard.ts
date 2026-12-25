/** The optional "Curious?" cards: one per level, three plain sentences and a small diagram. */
import { CREAM, FONT, OUTLINE } from '../engine/renderer';
import { box, circle, flat, poly, type Ctx } from '../levels/art';
import type { Rect } from './hud';

interface Card { title: string; lines: string[]; diagram: (ctx: Ctx, t: number) => void }

export const COOL: Rect = { x: 560, y: 596, w: 160, h: 54 };

function label(ctx: Ctx, value: string, x: number, y: number, size = 15, color: string = OUTLINE): void {
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function path(ctx: Ctx, color: string, width: number, points: [number, number][], dash: number[] = []): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
  ctx.restore();
}

const span = <T>(n: number, fn: (u: number) => T) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const arrow = (ctx: Ctx, x: number, y: number, dx: number, dy: number, color: string) => {
  path(ctx, color, 5, [[x, y], [x + dx, y + dy]]);
  const a = Math.atan2(dy, dx), tx = x + dx, ty = y + dy;
  poly(ctx, [tx + Math.cos(a) * 9, ty + Math.sin(a) * 9, tx + Math.cos(a + 2.4) * 10, ty + Math.sin(a + 2.4) * 10, tx + Math.cos(a - 2.4) * 10, ty + Math.sin(a - 2.4) * 10], color);
};

// diagrams are drawn in a 640 x 200 space
export const CARDS: Card[] = [
  {
    title: 'Newton’s Laws, 1687',
    lines: [
      'In 1687 Newton wrote down three laws of motion and a law of gravity.',
      'They still describe apples, bridges and bouncing balls brilliantly.',
      'They need help when things move very fast, gravity gets huge, or things get tiny.',
    ],
    diagram: (ctx, t) => {
      const y = 40 + ((t * 0.6) % 1) ** 2 * 120;
      circle(ctx, 140, y, 16, '#E84A4A', 3);
      arrow(ctx, 180, 60, 0, 90, '#2EC4B6');
      label(ctx, 'gravity', 228, 100);
      path(ctx, '#F2B84B', 4, span(40, (u): [number, number] => [330 + u * 260, 170 - Math.abs(Math.sin(u * Math.PI * 3)) * 130 * (1 - u * 0.6)]), [8, 7]);
      circle(ctx, 374, 60, 13, '#9B7BEA', 3);
      flat(ctx, 60, 182, 540, 6, OUTLINE);
    },
  },
  {
    title: 'Muons and Slow Clocks',
    lines: [
      'Muons are made high in the sky and live only about two millionths of a second.',
      'They move so fast that their clocks run slow, so many of them reach the ground.',
      'Fermilab sends neutrinos, ghostly particles, through hundreds of miles of solid rock.',
    ],
    diagram: (ctx, t) => {
      flat(ctx, 40, 178, 560, 8, '#7C9A55');
      for (const [x, speed, reach, name] of [[170, 1, 0.5, 'slow clock: fades early'], [460, 0.25, 1, 'fast muon: clock runs slow']] as const) {
        const u = (t * 0.45) % 1;
        path(ctx, 'rgba(30,27,46,0.3)', 3, [[x, 20], [x, 20 + 156 * reach]], [6, 6]);
        if (u < reach) circle(ctx, x, 20 + 156 * u, 12, '#2EC4B6', 3);
        circle(ctx, x + 70, 70, 30, CREAM, 3);
        const a = t * speed * 5 - Math.PI / 2;
        path(ctx, OUTLINE, 3, [[x + 70, 70], [x + 70 + Math.cos(a) * 22, 70 + Math.sin(a) * 22]]);
        label(ctx, name, x, 198);
      }
    },
  },
  {
    title: 'Ripples in Spacetime',
    lines: [
      'Gravitational waves are ripples that stretch and squeeze space itself.',
      'LIGO’s two 4 km laser tunnels can sense a change far smaller than a proton.',
      'In 2015 it first heard two black holes colliding, over a billion light-years away.',
    ],
    diagram: (ctx, t) => {
      const a = t * 4;
      for (const k of [0, Math.PI]) circle(ctx, 110 + Math.cos(a + k) * 34, 100 + Math.sin(a + k) * 18, 17, OUTLINE);
      for (let i = 0; i < 4; i++) {
        const r = 55 + ((t * 40 + i * 40) % 160);
        ctx.strokeStyle = `rgba(155,123,234,${1 - r / 220})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(110, 100, r, -0.7, 0.7);
        ctx.stroke();
      }
      const s = Math.sin(t * 4) * 12;
      path(ctx, '#FF6B57', 6, [[390, 160], [560 + s, 160]]);
      path(ctx, '#2EC4B6', 6, [[390, 160], [390, 30 + s]]);
      box(ctx, 374, 144, 32, 32, '#8E9AB3', 3, 6);
      box(ctx, 556 + s, 146, 12, 28, CREAM, 3, 3);
      box(ctx, 376, 22 + s, 28, 12, CREAM, 3, 3);
      label(ctx, 'one arm stretches as the other squeezes', 470, 192);
    },
  },
  {
    title: 'Colours of Light',
    lines: [
      'Light comes in packets called photons, and their energy depends on colour, not brightness.',
      'Explaining this won Einstein the Nobel Prize.',
      'Heavy galaxies bend light, and telescopes in Chile use that to study dark matter.',
    ],
    diagram: (ctx, t) => {
      for (const [y, color, waves, name] of [[55, '#E5484D', 3, 'red: low energy'], [135, '#A855F7', 8, 'violet: high energy']] as const) {
        path(ctx, color, 4, span(120, (u): [number, number] => [30 + u * 210, y + Math.sin(u * Math.PI * 2 * waves - t * 6) * 22]));
        label(ctx, name, 135, y + 40);
      }
      circle(ctx, 440, 100, 34, '#9B7BEA', 3);
      for (const side of [-1, 1]) path(ctx, '#F2B84B', 4, span(30, (u): [number, number] => [300 + u * 300, 100 + side * Math.sin(u * Math.PI) * 66]));
      circle(ctx, 300, 100, 9, '#FFD166', 3);
      box(ctx, 592, 82, 30, 36, '#8E9AB3', 3, 14);
      label(ctx, 'gravity bends the path', 450, 192);
    },
  },
  {
    title: 'Waves and the Higgs',
    lines: [
      'Sent one at a time, particles still build up stripes, as if each went through both slits.',
      'Put a detector at the slits and the stripes vanish.',
      'CERN’s 27 km collider smashes protons, and in 2012 it revealed the Higgs boson.',
    ],
    diagram: (ctx, t) => {
      circle(ctx, 70, 100, 12, '#2EC4B6', 3);
      for (const [y, h] of [[20, 52], [92, 16], [128, 52]] as const) box(ctx, 240, y, 16, h, '#8E9AB3', 3, 3);
      ctx.save();
      ctx.beginPath();
      ctx.rect(256, 0, 270, 200);
      ctx.clip();
      for (const y of [82, 118]) {
        for (let i = 0; i < 6; i++) {
          const r = 12 + ((t * 45 + i * 48) % 288);
          ctx.strokeStyle = `rgba(0,150,200,${0.8 * (1 - r / 300)})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(248, y, r, -1.2, 1.2);
          ctx.stroke();
        }
      }
      ctx.restore();
      box(ctx, 530, 14, 26, 172, OUTLINE, 0, 4);
      for (let i = -3; i <= 3; i++) flat(ctx, 533, 97 + i * 24, 20, 8 - Math.abs(i), '#FFD166');
      label(ctx, 'two slits', 248, 196);
      label(ctx, 'stripes', 592, 100);
    },
  },
  {
    title: 'The Dark Matter Puzzle',
    lines: [
      'Stars at the edges of galaxies orbit too fast for the visible matter to hold them.',
      'Something unseen adds the extra gravity, and we call it dark matter.',
      'Nobody knows what it is made of yet, so there is plenty left to discover.',
    ],
    diagram: (ctx, t) => {
      ctx.save();
      ctx.strokeStyle = '#9B7BEA';
      ctx.fillStyle = 'rgba(155,123,234,0.2)';
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 8]);
      ctx.beginPath();
      ctx.ellipse(320, 100, 230, 96, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      circle(ctx, 320, 100, 24, '#FFD166', 3);
      for (let i = 0; i < 14; i++) {
        const r = 45 + (i % 4) * 36, a = i * 2.4 + t * 1.1 * (90 / (60 + r * 0.3));
        circle(ctx, 320 + Math.cos(a) * r, 100 + Math.sin(a) * r * 0.42, 6, '#FFFFFF', 2.5);
      }
      label(ctx, 'unseen halo', 590, 40);
    },
  },
];

function wrap(ctx: Ctx, value: string, width: number): string[] {
  const lines = [''];
  for (const word of value.split(' ')) {
    const next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
    if (ctx.measureText(next).width <= width) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  return lines;
}

/** Card `number` (1-6) over a dimmed screen. The "Cool!" button is drawn by the caller. */
export function drawCard(ctx: Ctx, number: number, time: number): void {
  const card = CARDS[number - 1];
  flat(ctx, 0, 0, 1280, 720, 'rgba(30,27,46,0.7)');
  box(ctx, 260, 50, 760, 620, CREAM, 5, 26);
  label(ctx, 'CURIOUS?', 640, 84, 16, '#13877C');
  label(ctx, card.title, 640, 116, 32);
  box(ctx, 300, 144, 680, 224, '#E4F1F0', 3, 16);
  ctx.save();
  ctx.translate(320, 154);
  card.diagram(ctx, time);
  ctx.restore();
  ctx.fillStyle = OUTLINE;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let y = 398;
  for (const sentence of card.lines) {
    ctx.font = `500 20px ${FONT}`;
    for (const line of wrap(ctx, sentence, 660)) {
      ctx.fillText(line, 640, y);
      y += 27;
    }
    y += 12;
  }
}

/** The magnifying-glass button that opens a card. */
export function drawMagnifier(ctx: Ctx, r: Rect, hover: boolean, unread: boolean, time: number): void {
  const x = r.x + r.w / 2, y = r.y + r.h / 2;
  const s = unread ? 1 + Math.sin(time * 5) * 0.08 : 1;
  circle(ctx, x, y, 19 * s, hover ? '#FFE6A7' : unread ? '#FFD166' : CREAM, 3);
  path(ctx, OUTLINE, 4, [[x + 3, y + 3], [x + 10, y + 10]]);
  circle(ctx, x - 3, y - 3, 8, '#BFFBFF', 3);
}
