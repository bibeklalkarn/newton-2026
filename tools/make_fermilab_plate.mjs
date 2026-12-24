// Turn the painted Fermilab concept frame into game art: the window view, a ceiling strip and a floor strip
// that the game scrolls, and the rock cave that ends the track. HUD and characters are painted out.
// Run from the repo root: node tools/make_fermilab_plate.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';
import { inpaint, rasterise } from './inpaint.mjs';

const frame = jpeg.decode(readFileSync('docs/concept/level2_fermilab_1798055849821.jpg'), { useTArray: true });
const { width: W, height: H } = frame;
const rect = (x0, y0, x1, y1) => ({ poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
const poly = (...pts) => ({ poly: pts });
const oval = (x, y, rx, ry) => ({ oval: [x, y, rx, ry] });

const rgb = new Float32Array(W * H * 3);
for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = frame.data[i * 4 + c];
const fill = (source, shapes) => inpaint(source, W, H, rasterise(shapes, W, H));

/** The sunset, meadow and floor run in horizontal bands: blend each row straight across the hole. */
function acrossRows(source, shapes) {
  const mask = rasterise(shapes, W, H);
  const out = Float32Array.from(source);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!mask[y * W + x]) continue;
      let end = x;
      while (end < W - 1 && mask[y * W + end]) end++;
      const a = y * W + Math.max(0, x - 1), b = y * W + end;
      for (let k = x; k < end; k++) {
        const t = (k - x + 1) / (end - x + 1);
        for (let c = 0; c < 3; c++) out[(y * W + k) * 3 + c] = source[a * 3 + c] * (1 - t) + source[b * 3 + c] * t;
      }
      x = end;
    }
  }
  return out;
}

// window view: stopwatch, speech bubble, Newton and his speed streaks
const window_ = acrossRows(rgb, [
  oval(512, 312, 58, 68),
  rect(574, 322, 852, 398), poly([594, 390], [644, 390], [602, 424]),
  poly([455, 376], [560, 376], [612, 440], [612, 640], [385, 640], [385, 500], [440, 450]),
  rect(222, 434, 612, 640), rect(390, 396, 612, 434),
]);
// the rib that ran behind the speech bubble: carry its cross-section straight down
for (let y = 318; y < 430; y++) {
  for (let x = 644; x < 672; x++) for (let c = 0; c < 3; c++) window_[(y * W + x) * 3 + c] = rgb[(314 * W + x) * 3 + c];
}
// give the blended meadow its grass and bushes back, borrowed from further along
for (let y = 440; y < 506; y++) {
  const fade = Math.min(1, (y - 440) / 14);
  for (let x = 398; x < 622; x++) {
    const edge = Math.min(fade, (x - 398) / 24, (622 - x) / 24);
    for (let c = 0; c < 3; c++) window_[(y * W + x) * 3 + c] += (window_[(y * W + 690 + ((x - 398) % 320 < 160 ? (x - 398) % 160 : 159 - ((x - 398) % 160))) * 3 + c] - window_[(y * W + x) * 3 + c]) * edge;
  }
}
const floor = acrossRows(rgb, [rect(826, 590, 944, 646)]);
// ceiling: the timer tab
const ceiling = acrossRows(rgb, [rect(590, 0, 766, 52)]);
// cave: lens and hint buttons
const rock = fill(rgb, [rect(1032, 30, 1194, 142), rect(1100, 112, 1166, 140), rect(1214, 12, 1340, 124)]);

// right of x=900 the frame has Noor, the hologram grid and the cave: mirror clean window over it
const view = Float32Array.from(window_);
for (let y = 0; y < H; y++) {
  for (let x = 900; x < W; x++) for (let c = 0; c < 3; c++) view[(y * W + x) * 3 + c] = view[(y * W + 1799 - x) * 3 + c];
}

mkdirSync('public/fermilab', { recursive: true });
function save(name, source, x0, y0, w, h, shape) {
  const mask = shape && rasterise([shape], W, H);
  const data = Buffer.alloc(w * h * 4, 255);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y0 + y) * W + x0 + x, o = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) data[o + c] = Math.round(source[i * 3 + c]);
      if (mask) data[o + 3] = mask[i] ? 255 : 0;
    }
  }
  if (mask) {
    const png = new PNG({ width: w, height: h });
    data.copy(png.data);
    writeFileSync(`public/fermilab/${name}.png`, PNG.sync.write(png));
  } else writeFileSync(`public/fermilab/${name}.jpg`, jpeg.encode({ data, width: w, height: h }, 92).data);
}

save('view', view, 0, 0, W, H);
save('ceiling', ceiling, 478, 0, 497, 205);
save('floor', floor, 812, 500, 164, H - 500);
// outline measured on a 2x zoom of the right edge of the frame
const R = (x, y) => [x / 2 + 980, y / 2];
save('cave', rock, 980, 0, W - 980, H, poly(...[
  [0, 0], [728, 0], [728, 1512], [285, 1512], [270, 1435], [420, 1350], [555, 1265], [573, 1250], [340, 1195], [165, 1155],
  [200, 1110], [260, 1000], [285, 900], [262, 760], [280, 620], [300, 500], [290, 380], [230, 300], [110, 235], [0, 75],
].map(([x, y]) => R(x, y))));
