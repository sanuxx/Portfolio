/* Turns a portrait on a plain background into a black-and-white cutout.
   Only the background and colour change; the person is not altered.
   Usage: node scripts/cutout.mjs <input> <output.webp> <left> <top> <width> <height> */
import sharp from "sharp";

const [input, output, ...box] = process.argv.slice(2);
const [left, top, width, height] = box.map(Number);
const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const px = (x, y) => (y * W + x) * 3;

// Background colour per row, taken from the empty left side.
const back = Array.from({ length: H }, (_, y) => {
  const sum = [0, 0, 0];
  let n = 0;
  for (let yy = Math.max(0, y - 6); yy <= Math.min(H - 1, y + 6); yy++)
    for (let x = Math.round(W * 0.2); x < W * 0.36; x += 3, n++) for (let k = 0; k < 3; k++) sum[k] += data[px(x, yy) + k];
  return sum.map((s) => s / n);
});
const dist = new Float32Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = px(x, y);
  dist[y * W + x] = Math.hypot(data[i] - back[y][0], data[i + 1] - back[y][1], data[i + 2] - back[y][2]);
}

// Spread inwards from the edges, so grey areas inside the person are kept.
const LIMIT = 20;
const outside = new Uint8Array(W * H);
const queue = [];
const visit = (x, y) => {
  const i = y * W + x;
  if (x < 0 || y < 0 || x >= W || y >= H || outside[i] || dist[i] > LIMIT) return;
  outside[i] = 1;
  queue.push(i);
};
for (let x = 0; x < W; x++) visit(x, 0);
for (let y = 0; y < H * 0.98; y++) { visit(0, y); visit(W - 1, y); }
while (queue.length) {
  const i = queue.pop();
  const x = i % W, y = (i / W) | 0;
  visit(x + 1, y); visit(x - 1, y); visit(x, y + 1); visit(x, y - 1);
}

// Soft edge: average the mask, then tighten it slightly inwards.
const out = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let sum = 0, n = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const xx = x + dx, yy = y + dy;
    if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
    n++;
    sum += 1 - outside[yy * W + xx];
  }
  const a = Math.min(1, Math.max(0, (sum / n - 0.42) / 0.5));
  const i = px(x, y);
  const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
  let g = lum(data[i], data[i + 1], data[i + 2]);
  if (a > 0.05 && a < 1) g = Math.min(255, Math.max(0, (g - (1 - a) * lum(...back[y])) / a));
  const t = g / 255;
  // Skin and hair keep their natural tone; only bright cloth is held back so it shows on a pale page.
  const h = Math.min(1, Math.max(0, (t - 0.72) / 0.28));
  const v = 255 * (t - 0.13 * h * h * (3 - 2 * h));
  const o = (y * W + x) * 4;
  out[o] = out[o + 1] = out[o + 2] = v;
  out[o + 3] = a * 255;
}
await sharp(out, { raw: { width: W, height: H, channels: 4 } })
  .extract({ left, top, width, height })
  .webp({ quality: 88, alphaQuality: 95 })
  .toFile(output);
console.log(`source ${W}x${H}, wrote ${output}`);
