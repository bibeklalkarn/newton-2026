// Turn the painted CERN concept frame into game art: the empty cavern plus the double-slit wall as a prop.
// Run from the repo root: node tools/make_cern_plate.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';
import { rasterise } from './inpaint.mjs';

const frame = jpeg.decode(readFileSync('docs/concept/level5_cern_1798055872477.jpg'), { useTArray: true });
const { width: W, height: H } = frame;
const rect = (x0, y0, x1, y1) => ({ poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
const oval = (x, y, rx, ry) => ({ oval: [x, y, rx, ry] });
// wall outline measured on a 2x zoom from (560, 300)
const b = (...p) => ({ poly: p.map(([x, y]) => [560 + x / 2, 300 + y / 2]) });

const wall = b([52, 28], [492, 28], [492, 84], [404, 156], [400, 752], [318, 752], [132, 648], [132, 160], [52, 84]);
const newtonAndWaves = { poly: [[382, 450], [470, 448], [505, 480], [600, 466], [640, 500], [640, 590], [560, 580], [505, 560], [515, 610], [505, 660], [378, 660], [370, 560]] };
const beamRight = { poly: [[752, 494], [1116, 494], [1116, 548], [752, 548]] };
const railBand = rect(330, 546, 1116, 619);
const bubble = rect(180, 390, 330, 492);
const noor = { poly: [[104, 444], [160, 436], [188, 480], [182, 520], [204, 540], [192, 580], [178, 600], [182, 662], [108, 662], [98, 560], [88, 530], [104, 500]] };

const art = new Float32Array(W * H * 3);
for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) art[i * 3 + c] = frame.data[i * 4 + c];
const set = (x, y, from, sx, sy) => { for (let c = 0; c < 3; c++) art[(y * W + x) * 3 + c] = from[(sy * W + sx) * 3 + c]; };
const each = (mask, fn) => { for (let i = 0; i < W * H; i++) if (mask[i]) fn(i % W, i / W | 0); };

// take the painted camera light off again (the game sweeps its own)
for (const [apex, side] of [[232, 1], [1140, -1]]) {
  const cone = { poly: [[-4, -3], [16, -9], [222, 68], [150, 180], [138, 250], [108, 205]].map(([x, y]) => [apex + side * x, 204 + y]) };
  each(rasterise([cone], W, H), (x, y) => {
    const alpha = 0.43 * Math.max(0, 1 - Math.hypot(x - apex, y - 204) / 420);
    [255, 228, 140].forEach((light, c) => {
      art[(y * W + x) * 3 + c] = Math.max(0, (art[(y * W + x) * 3 + c] - alpha * light) / (1 - alpha));
    });
  });
}

// the slit wall is a prop: smooth the painted waves off its face (it runs vertically), then cut it out
const face = Float32Array.from(art);
for (let x = 624; x < 683; x++) {
  for (let y = 470; y < 592; y++) {
    const t = (y - 470) / 122;
    for (let c = 0; c < 3; c++) face[(y * W + x) * 3 + c] = art[(466 * W + x) * 3 + c] * (1 - t) + art[(596 * W + x) * 3 + c] * t;
  }
}

// behind the figures and the wall, the detector repeats every 45 degrees around its centre
const holes = rasterise([wall, newtonAndWaves, beamRight, railBand], W, H);
for (let n = 0; n < 3; n++) {
  const from = Uint8Array.from(holes);
  for (let i = W; i < W * (H - 1); i++) if (from[i - 1] || from[i + 1] || from[i - W] || from[i + W]) holes[i] = 1;
}
const painted = Float32Array.from(art);
const CX = 671, CY = 405;
each(holes, (x, y) => {
  if (y >= 619) return;
  // near the hub the blades are evenly spaced, so any turn will do
  const turns = Math.hypot(x - CX, y - CY) < 180 ? [45, -45, 90, -90, 135, -135, 180, 30, -30, 60, -60, 120, -120, 150, -150, 15, -15] : [45, -45, 90, -90, 135, -135, 180];
  for (const turn of turns) {
    const a = turn * Math.PI / 180, dx = x - CX, dy = y - CY;
    const sx = Math.round(CX + dx * Math.cos(a) - dy * Math.sin(a)), sy = Math.round(CY + dx * Math.sin(a) + dy * Math.cos(a));
    if (sx < 340 || sx >= 1000 || sy < 120 || sy >= 540 || holes[sy * W + sx]) continue;
    set(x, y, painted, sx, sy);
    return;
  }
});
// the hub itself: a warm glow, as in the painting's ring
for (let y = CY - 75; y <= CY + 75; y++) {
  for (let x = CX - 75; x <= CX + 75; x++) {
    const r = Math.hypot(x - CX, y - CY);
    if (r > 72) continue;
    const core = r < 44 ? [255, 246, 214] : r < 56 ? [255, 214, 140] : [52, 62, 84];
    const t = Math.min(1, (72 - r) / 8);
    for (let c = 0; c < 3; c++) art[(y * W + x) * 3 + c] += (core[c] - art[(y * W + x) * 3 + c]) * t;
  }
}
// the deck repeats sideways
each(holes, (x, y) => {
  if (y < 619) return;
  set(x, y, painted, x < 560 ? x - 148 : x + 212, y);
});

// Noor and her bubble: the pillar, scaffold and door all run vertically
const before = Float32Array.from(art);
each(rasterise([bubble], W, H), (x, y) => {
  const t = (y - 389) / 104;
  for (let c = 0; c < 3; c++) art[(y * W + x) * 3 + c] = before[(388 * W + x) * 3 + c] * (1 - t) + before[(494 * W + x) * 3 + c] * t;
});
const noorMask = rasterise([noor], W, H);
each(noorMask, (x, y) => {
  if (y < 614) set(x, y, art, x, 436);
  else {
    const t = (x - 88) / 122;
    for (let c = 0; c < 3; c++) art[(y * W + x) * 3 + c] = art[(y * W + 86) * 3 + c] * (1 - t) + art[(y * W + 212) * 3 + c] * t;
  }
});

// one clean railing across the patched stretch
const bar = (x0, y0, x1, y1, rgb) => {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) rgb.forEach((v, c) => { art[(y * W + x) * 3 + c] = v; });
};
const rail = (x0, y0, x1, y1) => { bar(x0 - 3, y0 - 3, x1 + 3, y1 + 3, [30, 30, 48]); bar(x0, y0, x1, y1, [150, 162, 180]); bar(x0, y0, x1, y0 + 2, [198, 208, 222]); };
for (let x = 336; x <= 1114; x += 97) rail(x, 553, x + 6, 620);
rail(332, 551, 1118, 557);
rail(332, 579, 1118, 583);

// the lock starts dark: take the painted beam and sparks off the door (the game draws its own)
const lit = Float32Array.from(art);
for (let y = 492; y < 554; y++) {
  for (let x = 992; x < 1190; x++) {
    const t = (y - 492) / 62, edge = Math.min(1, (x - 991) / 8);
    for (let c = 0; c < 3; c++) art[(y * W + x) * 3 + c] += (lit[((x < 1116 ? 488 : 490) * W + x) * 3 + c] * (1 - t) + lit[((x < 1116 ? 488 : 556) * W + x) * 3 + c] * t - art[(y * W + x) * 3 + c]) * edge;
  }
}
const sparks = new Uint8Array(W * H);
for (let y = 430; y < 668; y++) {
  for (let x = 1045; x < 1300; x++) {
    const i = (y * W + x) * 3;
    if ((art[i] > 150 && art[i] - art[i + 2] > 22) || Math.hypot(x - 1204, y - 522) < 27) sparks[y * W + x] = 1;
  }
}
for (let n = 0; n < 2; n++) {
  const from = Uint8Array.from(sparks);
  for (let i = W; i < W * (H - 1); i++) if (from[i - 1] || from[i + 1] || from[i - W] || from[i + W]) sparks[i] = 1;
}
for (let pass = 0; pass < 250; pass++) {
  each(sparks, (x, y) => {
    const i = y * W + x;
    for (let c = 0; c < 3; c++) art[i * 3 + c] = (art[(i - 1) * 3 + c] + art[(i + 1) * 3 + c] + art[(i - W) * 3 + c] + art[(i + W) * 3 + c]) / 4;
  });
}
// the door is symmetrical: its clean right half covers what the glow left behind (skipping the keypad)
const door = Float32Array.from(art);
for (let y = 436; y < 628; y++) {
  for (let x = 1098; x <= 1208; x++) {
    const t = Math.min(1, (x - 1097) / 10, (y - 435) / 12, (628 - y) / 12);
    
    let sx = 2416 - x, sy = y;
    if (sx > 1246 && sy > 486 && sy < 562) { sx = 1208 + (y - 522); sy = 522 - (x - 1208); } // a quarter turn instead
    const mix = t;
    for (let c = 0; c < 3; c++) art[(y * W + x) * 3 + c] += (door[(sy * W + sx) * 3 + c] - art[(y * W + x) * 3 + c]) * mix;
  }
}

// a plain steel hub where the glow was
for (let y = 480; y < 566; y++) {
  for (let x = 1166; x < 1252; x++) {
    const r = Math.hypot(x - 1208, y - 522);
    if (r > 37) continue;
    const rgb = r > 33.5 || (r > 15 && r <= 18) ? [38, 42, 60] : r > 18 ? (y < 522 ? [170, 183, 204] : [142, 155, 178]) : y < 517 ? [192, 203, 220] : [150, 163, 185];
    rgb.forEach((v, c) => { art[(y * W + x) * 3 + c] = v; });
  }
}

// behind the title and buttons: sky in the skylight, ribs copied from further along the roof
const soft = Float32Array.from(art);
function clone(x0, y0, x1, y1, dx) {
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const t = Math.min(1, Math.min(x - x0 + 1, x1 - x, y1 - y) / 14);
      for (let c = 0; c < 3; c++) art[(y * W + x) * 3 + c] += (soft[(y * W + x + dx) * 3 + c] - art[(y * W + x) * 3 + c]) * t;
    }
  }
}
clone(18, 0, 246, 142, 232);
clone(1030, 0, 1212, 184, -178);
clone(1204, 0, 1326, 132, -360);
clone(462, 0, 510, 64, -130);
clone(832, 0, 882, 64, 130);
for (let y = 0; y < 60; y++) {
  for (let x = 502; x < 842; x++) {
    const t = y / 60, edge = Math.min(1, (60 - y) / 8, (x - 501) / 6, (842 - x) / 6);
    [150 + 60 * t, 196 + 40 * t, 232 + 20 * t].forEach((v, c) => { art[(y * W + x) * 3 + c] += (v - art[(y * W + x) * 3 + c]) * edge; });
  }
}

mkdirSync('public/cern', { recursive: true });
const data = Buffer.alloc(W * H * 4, 255);
for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.round(art[i * 3 + c]);
writeFileSync('public/cern/cavern.jpg', jpeg.encode({ data, width: W, height: H }, 92).data);

const m = rasterise([wall], W, H);
const x0 = 586, y0 = 314, png = new PNG({ width: 806 - x0, height: 677 - y0 });
for (let y = y0; y < 677; y++) {
  for (let x = x0; x < 806; x++) {
    const i = y * W + x, o = ((y - y0) * png.width + x - x0) * 4;
    for (let c = 0; c < 3; c++) png.data[o + c] = Math.round(face[i * 3 + c]);
    png.data[o + 3] = m[i] ? ([i - 1, i + 1, i - W, i + W].every((j) => m[j]) ? 255 : 140) : 0;
  }
}
writeFileSync('public/cern/wall.png', PNG.sync.write(png));
