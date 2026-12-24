// Turn the painted London concept frame into game art: a clean background plate plus cut-out props.
// Characters, HUD, bubble and aiming lines are erased and repainted from their surroundings (PatchMatch).
// Run from the repo root: node tools/make_london_plate.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';
import { inpaint, rasterise as maskOf } from './inpaint.mjs';

const frame = jpeg.decode(readFileSync('docs/concept/level1_london_1798055838089.jpg'), { useTArray: true });
const { width: W, height: H } = frame;

// shapes are measured on 2x zooms of the left and right halves of the frame
const L = (x, y) => [x / 2, y / 2];
const R = (x, y) => [x / 2 + 672, y / 2];
const rect = (P, x0, y0, x1, y1) => ({ poly: [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)] });
const poly = (P, ...pts) => ({ poly: pts.map(([x, y]) => P(x, y)) });
const line = (P, width, ...pts) => ({ line: pts.map(([x, y]) => P(x, y)), width: width / 2 });
const oval = (P, x, y, rx, ry) => ({ oval: [...P(x, y), rx / 2, ry / 2] });

const overlays = [
  rect(L, 66, 52, 436, 244), rect(L, 852, 62, 1344, 188), rect(R, 0, 62, 492, 188), // key pill, title plaque
  rect(R, 748, 66, 1086, 228), rect(R, 832, 236, 1000, 284), rect(R, 1112, 48, 1300, 228), // lens, hint
  rect(L, 990, 436, 1135, 545), // motion streaks
  rect(R, 24, 802, 578, 934), poly(R, [460, 915], [545, 915], [528, 978]), // speech bubble
];
const trajectory = [
  line(L, 44, [805, 722], [880, 640], [960, 578], [1040, 515], [1115, 465]),
  line(L, 44, [1225, 436], [1344, 418]),
  line(L, 40, [812, 722], [870, 692], [940, 678], [1010, 684], [1065, 712], [1110, 765], [1152, 845]),
  line(R, 40, [0, 416], [100, 412], [250, 438], [370, 488], [450, 540], [540, 620], [620, 700], [690, 800], [750, 890], [795, 965]),
];
const actors = [
  oval(L, 1178, 453, 56, 56), // ball
  poly(L, [388, 515], [560, 515], [615, 612], [802, 612], [978, 752], [978, 818], [900, 848], [838, 852], [842, 893],
    [680, 940], [418, 940], [386, 868]), // Newton and the awning
  poly(R, [466, 1000], [545, 938], [665, 938], [700, 1030], [695, 1110], [665, 1140], [660, 1310], [540, 1312], [520, 1150], [470, 1045]), // Noor
  oval(R, 843, 1055, 134, 240), rect(R, 710, 1235, 965, 1312), // portal and its glow
];

const rasterise = (shapes) => maskOf(shapes, W, H);

/** Within a corridor, mask only pixels clearly brighter than their neighbourhood: the cream dashes. */
function dashes(shapes) {
  const corridor = rasterise(shapes);
  const lum = (i) => frame.data[i * 4] * 0.3 + frame.data[i * 4 + 1] * 0.59 + frame.data[i * 4 + 2] * 0.11;
  const mask = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (!corridor[i]) continue;
    const around = [];
    for (let dy = -12; dy <= 12; dy += 3) for (let dx = -12; dx <= 12; dx += 3) around.push(lum(i + dy * W + dx) || 0);
    around.sort((a, b) => a - b);
    // cream: bright, and far bluer than the sunset sky behind it
    if (lum(i) > around[around.length >> 1] + 12 && frame.data[i * 4] > 225 && frame.data[i * 4 + 2] > 180) {
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) mask[i + dy * W + dx] = 1;
    }
  }
  return mask;
}

const rgb = new Float32Array(W * H * 3);
for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = frame.data[i * 4 + c];
const hidden = rasterise(overlays);
// the dashes are thin, so blending their neighbours inwards hides them better than copying patches
const thin = [];
dashes(trajectory).forEach((m, i) => { if (m && !hidden[i]) thin.push(i); });
for (let pass = 0; pass < 120; pass++) {
  for (const i of thin) for (let c = 0; c < 3; c++) {
    rgb[i * 3 + c] = (rgb[(i - 1) * 3 + c] + rgb[(i + 1) * 3 + c] + rgb[(i - W) * 3 + c] + rgb[(i + W) * 3 + c]) / 4;
  }
}
const clean = inpaint(rgb, W, H, hidden);
const plate = inpaint(clean, W, H, rasterise(actors));

// Where a figure hid regular architecture, copy a matching strip of the painting instead.
const covered = rasterise([...actors, rect(R, 24, 802, 578, 978)]);
for (let n = 0; n < 2; n++) {
  const grown = Uint8Array.from(covered);
  for (let i = W; i < W * (H - 1); i++) if (covered[i - 1] || covered[i + 1] || covered[i - W] || covered[i + W]) grown[i] = 1;
  covered.set(grown);
}
/** Fill the covered part of [x0..x1, y0..y1] by ping-pong tiling the source strip [sx0..sx1]. */
function stamp(x0, y0, x1, y1, sx0, sx1, mirror = true) {
  const from = Float32Array.from(plate), span = sx1 - sx0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (!covered[y * W + x]) continue;
      const k = (x - x0) % (span * 2);
      const i = y * W + sx0 + (!mirror ? k % span : k < span ? k : span * 2 - 1 - k);
      for (let c = 0; c < 3; c++) plate[(y * W + x) * 3 + c] = from[i * 3 + c];
    }
  }
}
/** Same, repeating rows [sy0..sy1] downwards: for towers, which are regular vertically. */
function stampDown(x0, y0, x1, y1, sy0, sy1) {
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (!covered[y * W + x]) continue;
      const i = (sy0 + ((y - y0) % (sy1 - sy0))) * W + x;
      for (let c = 0; c < 3; c++) plate[(y * W + x) * 3 + c] = plate[i * 3 + c];
    }
  }
}
/** The railing repeats; find its period in a clean window and continue it. */
function railing(x0, x1, y0, y1, sx0, window) {
  let period = 24, best = Infinity;
  for (let p = 18; p <= 46; p++) {
    let d = 0;
    for (let y = y0 + 14; y < y1; y++) for (let x = sx0; x < sx0 + window; x++) d += Math.abs(plate[(y * W + x) * 3] - plate[(y * W + x + p) * 3]);
    if (d < best) { best = d; period = p; }
  }
  const from = Float32Array.from(plate);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (!covered[y * W + x]) continue;
      const i = y * W + sx0 + ((((x - sx0) % period) + period) % period);
      for (let c = 0; c < 3; c++) plate[(y * W + x) * 3 + c] = from[i * 3 + c];
    }
  }
  console.log('railing period', period);
}

// left roof, behind Newton and the awning
stamp(190, 250, 362, 374, 132, 192);          // Parliament
stamp(431, 296, 500, 374, 500, 590);          // Portcullis House and trees
stampDown(362, 290, 431, 374, 258, 292);      // Big Ben's shaft
railing(190, 446, 372, 431, 156, 14);
stamp(150, 431, 447, 480, 164, 192, false);   // terrace floor and stone edge
stamp(447, 320, 500, 520, 500, 560);
// right roof, behind the bubble, Noor and the portal
stamp(682, 398, 1170, 492, 476, 586);         // slate roofs
stamp(900, 492, 1178, 554, 650, 786);         // brick house fronts
stamp(900, 554, 1178, 626, 827, 843);          // parapet
stamp(900, 626, 1180, 672, 850, 905, false);  // deck

mkdirSync('public/london', { recursive: true });
function saveJpg(name, pixels) {
  const data = Buffer.alloc(W * H * 4, 255);
  for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.round(pixels[i * 3 + c]);
  writeFileSync(`public/london/${name}.jpg`, jpeg.encode({ data, width: W, height: H }, 92).data);
}
/** Cut a soft-edged prop out of the cleaned frame. */
function cut(name, source, shape, feather) {
  const mask = rasterise([shape]);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let i = 0; i < W * H; i++) if (mask[i]) {
    x0 = Math.min(x0, i % W); x1 = Math.max(x1, i % W); y0 = Math.min(y0, i / W | 0); y1 = Math.max(y1, i / W | 0);
  }
  const png = new PNG({ width: x1 - x0 + 1, height: y1 - y0 + 1 });
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      let inside = 0, total = 0;
      for (let dy = -feather; dy <= feather; dy++) for (let dx = -feather; dx <= feather; dx++) { total++; inside += mask[(y + dy) * W + x + dx] ?? 0; }
      const i = y * W + x, o = ((y - y0) * png.width + x - x0) * 4;
      for (let c = 0; c < 3; c++) png.data[o + c] = Math.round(source[i * 3 + c]);
      png.data[o + 3] = mask[i] ? Math.round((inside / total) * 255) : 0;
    }
  }
  writeFileSync(`public/london/${name}.png`, PNG.sync.write(png));
  console.log(name, 'at', x0, y0, png.width, png.height);
}

saveJpg('plate', plate);
cut('portal', clean, oval(R, 843, 1055, 132, 238), 7);
cut('ball', clean, oval(L, 1178, 453, 49, 49), 1);
cut('awning', clean, poly(L, [612, 645], [792, 636], [968, 755], [968, 792], [946, 812], [918, 800], [890, 826], [858, 816],
  [828, 843], [798, 832], [794, 800], [704, 718], [640, 692]), 1);
