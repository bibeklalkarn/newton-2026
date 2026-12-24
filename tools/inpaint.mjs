// Shared by the plate builders: shape masks and multi-scale PatchMatch inpainting.
export function rasterise(shapes, W, H) {
  const mask = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      for (const s of shapes) {
        let hit = false;
        if (s.oval) hit = ((x - s.oval[0]) / s.oval[2]) ** 2 + ((y - s.oval[1]) / s.oval[3]) ** 2 <= 1;
        else if (s.poly) {
          for (let i = 0, j = s.poly.length - 1; i < s.poly.length; j = i++) {
            const [ax, ay] = s.poly[i], [bx, by] = s.poly[j];
            if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
          }
        } else {
          for (let i = 0; i + 1 < s.line.length && !hit; i++) {
            const [ax, ay] = s.line[i], [bx, by] = s.line[i + 1];
            const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
            hit = Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t) <= s.width;
          }
        }
        if (hit) { mask[y * W + x] = 1; break; }
      }
    }
  }
  return mask;
}

let seed = 7;
const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

/** Multi-scale PatchMatch: fill masked pixels with patches copied from the rest of the picture. */
export function inpaint(rgb, w, h, mask, depth = 0) {
  const out = Float32Array.from(rgb);
  if (depth < 4) {
    const sw = w >> 1, sh = h >> 1;
    const small = new Float32Array(sw * sh * 3), smallMask = new Uint8Array(sw * sh);
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const q = [y * 2 * w + x * 2, y * 2 * w + x * 2 + 1, (y * 2 + 1) * w + x * 2, (y * 2 + 1) * w + x * 2 + 1];
        smallMask[y * sw + x] = q.some((i) => mask[i]) ? 1 : 0;
        for (let c = 0; c < 3; c++) small[(y * sw + x) * 3 + c] = q.reduce((a, i) => a + rgb[i * 3 + c], 0) / 4;
      }
    }
    const coarse = inpaint(small, sw, sh, smallMask, depth + 1);
    for (let i = 0; i < w * h; i++) {
      if (!mask[i]) continue;
      const j = Math.min(sh - 1, (i / w | 0) >> 1) * sw + Math.min(sw - 1, (i % w) >> 1);
      for (let c = 0; c < 3; c++) out[i * 3 + c] = coarse[j * 3 + c];
    }
  } else {
    // coarsest level: grow colour inwards from the rim
    const known = Uint8Array.from(mask, (m) => 1 - m);
    for (let left = true; left;) {
      left = false;
      const next = [];
      for (let i = 0; i < w * h; i++) {
        if (known[i]) continue;
        const near = [i - 1, i + 1, i - w, i + w].filter((j) => j >= 0 && j < w * h && known[j]);
        if (!near.length) { left = true; continue; }
        for (let c = 0; c < 3; c++) out[i * 3 + c] = near.reduce((a, j) => a + out[j * 3 + c], 0) / near.length;
        next.push(i);
      }
      for (const i of next) known[i] = 1;
      if (!next.length) break;
    }
  }

  const P = 3; // 7x7 patches
  const usable = new Uint8Array(w * h);
  for (let y = P; y < h - P; y++) {
    for (let x = P; x < w - P; x++) {
      let ok = 1;
      for (let dy = -P; dy <= P && ok; dy++) for (let dx = -P; dx <= P; dx++) if (mask[(y + dy) * w + x + dx]) { ok = 0; break; }
      usable[y * w + x] = ok;
    }
  }
  const sources = [];
  for (let i = 0; i < w * h; i++) if (usable[i]) sources.push(i);
  const targets = [];
  for (let y = P; y < h - P; y++) {
    for (let x = P; x < w - P; x++) {
      let touches = false;
      for (let dy = -P; dy <= P && !touches; dy += P) for (let dx = -P; dx <= P; dx += P) if (mask[(y + dy) * w + x + dx]) touches = true;
      if (touches) targets.push(y * w + x);
    }
  }
  const nnf = new Int32Array(w * h).fill(-1), cost = new Float32Array(w * h);
  const distance = (a, b, limit) => {
    // the city is built in horizontal bands, so prefer borrowing from the same height
    let d = Math.abs((a / w | 0) - (b / w | 0)) * 60 * (1 << depth);
    for (let dy = -P; dy <= P; dy++) {
      for (let dx = -P; dx <= P; dx++) {
        const i = (a + dy * w + dx) * 3, j = (b + dy * w + dx) * 3;
        d += (out[i] - out[j]) ** 2 + (out[i + 1] - out[j + 1]) ** 2 + (out[i + 2] - out[j + 2]) ** 2;
      }
      if (d >= limit) return d;
    }
    return d;
  };
  const attempt = (t, s) => {
    if (s < 0 || s >= w * h || !usable[s]) return;
    const d = distance(t, s, cost[t]);
    if (d < cost[t]) { cost[t] = d; nnf[t] = s; }
  };
  for (const t of targets) { nnf[t] = sources[rand() * sources.length | 0]; cost[t] = distance(t, nnf[t], Infinity); }

  const rounds = depth === 0 ? 3 : 6;
  for (let round = 0; round < rounds; round++) {
    for (const t of targets) cost[t] = distance(t, nnf[t], Infinity);
    for (let sweep = 0; sweep < 3; sweep++) {
      const step = sweep % 2 ? -1 : 1;
      for (let k = step > 0 ? 0 : targets.length - 1; k >= 0 && k < targets.length; k += step) {
        const t = targets[k];
        if (nnf[t - step] >= 0) attempt(t, nnf[t - step] + step);
        if (nnf[t - step * w] >= 0) attempt(t, nnf[t - step * w] + step * w);
        for (let radius = Math.max(w, h); radius >= 1; radius >>= 1) {
          const x = (nnf[t] % w) + ((rand() * 2 - 1) * radius | 0);
          const y = (nnf[t] / w | 0) + ((rand() * 2 - 1) * radius | 0);
          if (x >= 0 && x < w && y >= 0 && y < h) attempt(t, y * w + x);
        }
      }
    }
    // every overlapping patch votes, good matches far more loudly
    const sum = new Float64Array(w * h * 3), weight = new Float64Array(w * h);
    const sharp = depth === 0 && round === rounds - 1;
    for (const t of targets) {
      const v = Math.exp(-cost[t] / (49 * 3 * (sharp ? 40 : 300))) + 1e-6;
      for (let dy = -P; dy <= P; dy++) {
        for (let dx = -P; dx <= P; dx++) {
          const i = t + dy * w + dx;
          if (!mask[i]) continue;
          const j = (nnf[t] + dy * w + dx) * 3;
          const u = sharp ? v ** 4 + 1e-12 : v;
          for (let c = 0; c < 3; c++) sum[i * 3 + c] += out[j + c] * u;
          weight[i] += u;
        }
      }
    }
    for (let i = 0; i < w * h; i++) if (weight[i]) for (let c = 0; c < 3; c++) out[i * 3 + c] = sum[i * 3 + c] / weight[i];
  }
  return out;
}

