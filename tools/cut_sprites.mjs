// Cut Newton and Noor out of the concept style sheet. Run from the repo root: node tools/cut_sprites.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const sheet = jpeg.decode(readFileSync('docs/concept/newton_noor_style_1798055819509.jpg'), { useTArray: true });

// [x0, y0, x1, y1] on the 1344x756 sheet, excluding captions
const POSES = {
  newton_idle: [66, 220, 272, 634],
  newton_run: [270, 245, 430, 442],
  newton_surprised: [265, 470, 430, 667],
  noor_idle: [495, 245, 680, 634],
  noor_point: [678, 244, 852, 442],
  noor_think: [685, 475, 850, 668],
};

// Background gaps fully enclosed by the figure (elbows, neck), as points on the trimmed sprite.
const HOLES = {
  newton_idle: [[38, 183], [138, 207], [178, 113]],
  newton_surprised: [[32, 81]],
  noor_idle: [[50, 182], [61, 106]],
  noor_point: [[88, 61], [39, 95]],
};

for (const [name, [x0, y0, x1, y1]] of Object.entries(POSES)) {
  const w = x1 - x0;
  const h = y1 - y0;
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    const from = ((y + y0) * sheet.width + x0) * 4;
    out.data.set(sheet.data.subarray(from, from + w * 4), y * w * 4);
  }

  const near = (i) => [i - 1, i + 1, i - w, i + w].filter((j) => j >= 0 && j < w * h && Math.abs((j % w) - (i % w)) <= 1);
  // panel cream and the soft ground shadow are light and nearly neutral
  const isBackground = (i) => {
    const rgb = out.data.subarray(i * 4, i * 4 + 3);
    const min = Math.min(...rgb);
    return min > 170 && Math.max(...rgb) - min < 45;
  };

  // flood the background inwards from the crop border
  const bg = new Uint8Array(w * h);
  const queue = [];
  const visit = (i) => {
    if (!bg[i] && isBackground(i)) {
      bg[i] = 1;
      queue.push(i);
    }
  };
  for (let x = 0; x < w; x++) { visit(x); visit((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { visit(y * w); visit(y * w + w - 1); }
  while (queue.length) near(queue.pop()).forEach(visit);

  // clear the background, and stray specks left over from neighbouring art
  const seen = new Uint8Array(w * h);
  let left = w, top = h, right = 0, bottom = 0;
  for (let start = 0; start < w * h; start++) {
    if (bg[start]) { out.data[start * 4 + 3] = 0; continue; }
    if (seen[start]) continue;
    seen[start] = 1;
    const part = [start];
    for (let n = 0; n < part.length; n++) {
      for (const j of near(part[n])) {
        if (!bg[j] && !seen[j]) { seen[j] = 1; part.push(j); }
      }
    }
    for (const i of part) {
      if (part.length < 15) { out.data[i * 4 + 3] = 0; continue; }
      left = Math.min(left, i % w); right = Math.max(right, i % w);
      top = Math.min(top, Math.floor(i / w)); bottom = Math.max(bottom, Math.floor(i / w));
    }
  }

  const trimmed = new PNG({ width: right - left + 1, height: bottom - top + 1 });
  PNG.bitblt(out, trimmed, left, top, trimmed.width, trimmed.height, 0, 0);
  for (const [hx, hy] of HOLES[name] ?? []) {
    const { width, height, data } = trimmed;
    const stack = [hy * width + hx];
    while (stack.length) {
      const i = stack.pop();
      if (i < 0 || i >= width * height || !data[i * 4 + 3]) continue;
      const [r, g, b] = data.subarray(i * 4, i * 4 + 3);
      if (Math.min(r, g, b) < 205 || r - b > 30) continue;
      data[i * 4 + 3] = 0;
      stack.push(i - 1, i + 1, i - width, i + width);
    }
  }

  writeFileSync(`public/sprites/${name}.png`, PNG.sync.write(trimmed));
  console.log(name, trimmed.width, trimmed.height);
}

// contact sheet on green, for checking the cut-outs by eye
const names = Object.keys(POSES);
const imgs = names.map((n) => PNG.sync.read(readFileSync(`public/sprites/${n}.png`)));
if (process.argv[2]) {
  const W = imgs.reduce((a, i) => a + i.width * 2 + 20, 20);
  const H = Math.max(...imgs.map((i) => i.height * 2)) + 40;
  const c = new PNG({ width: W, height: H });
  for (let i = 0; i < W * H; i++) c.data.set([60, 200, 90, 255], i * 4);
  let ox = 20;
  for (const img of imgs) {
    for (let y = 0; y < img.height * 2; y++) {
      for (let x = 0; x < img.width * 2; x++) {
        const s = (Math.floor(y / 2) * img.width + Math.floor(x / 2)) * 4;
        if (img.data[s + 3]) c.data.set(img.data.subarray(s, s + 4), ((y + 20) * W + x + ox) * 4);
      }
    }
    ox += img.width * 2 + 20;
  }
  writeFileSync(process.argv[2], PNG.sync.write(c));
}
