/** Air moving over the car in the wind tunnel scene. It starts as chaos and
 *  settles into clean lines. Uses the same camera as the rendered image
 *  (film.experiment in tools/illustrations/car.js), so the two line up. */
const FROM = [0.1, 1.05, 9.6];
const AT = [0.05, 0.72, 0];
const TAN = Math.tan((22 * Math.PI) / 360);
const ASPECT = 16 / 9;

type Vec = [number, number, number];
const sub = (a: number[], b: number[]) => a.map((n, i) => n - b[i]) as Vec;
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec) => a.map((n) => n / Math.hypot(...a)) as Vec;
const forward = unit(sub(AT, FROM));
const right = unit(cross(forward, [0, 1, 0]));
const up = cross(right, forward);

/** The car's upper outline, from ahead of the nose to behind the wing. */
const OUTLINE = [
  [4.6, 0.12], [3.3, 0.13], [2.8, 0.3], [2.1, 0.47], [1.5, 0.58], [0.95, 0.68], [0.55, 0.95], [0.1, 1.0], [-0.35, 1.06],
  [-0.9, 1.03], [-1.5, 0.92], [-2.1, 0.96], [-2.7, 1.13], [-3.3, 1.0], [-4.6, 0.82],
];
function outline(x: number) {
  const i = OUTLINE.findIndex(([ox]) => x >= ox);
  if (i <= 0) return OUTLINE[i === 0 ? 0 : OUTLINE.length - 1][1];
  const [x1, y1] = OUTLINE[i - 1];
  const [x2, y2] = OUTLINE[i];
  const k = (x1 - x) / (x1 - x2);
  return y1 + (y2 - y1) * k * k * (3 - 2 * k);
}

const LINES = [
  ...Array.from({ length: 17 }, (_, j) => ({ rise: j * 0.085, low: 0, z: 0, seed: j * 1.7 })),
  ...Array.from({ length: 5 }, (_, j) => ({ rise: 0, low: 0.2 + j * 0.13, z: 1.08, seed: 40 + j * 2.3 })),
];
const STEPS = 84;
const SHADES = 6;

export function drawAir(c: CanvasRenderingContext2D, width: number, height: number, time: number, chaos: number, alpha: number) {
  c.clearRect(0, 0, width, height);
  if (alpha < 0.01) return;
  const batches = Array.from({ length: SHADES }, () => new Path2D());
  for (const { rise, low, z, seed } of LINES) {
    let px = 0;
    let py = 0;
    for (let i = 0; i <= STEPS; i++) {
      const x = 4.1 - (i / STEPS) * 8.2;
      let y = low || 0.16 + rise + (outline(x) - 0.12) * Math.exp(-rise * 0.95);
      const flow = x * 1.5 + time * 2.4;
      const wobble = Math.sin(flow + seed) * 0.5 + Math.sin(flow * 2.3 + seed * 3.1) * 0.32 + Math.sin(flow * 4.1 - seed * 1.3) * 0.18;
      const wake = Math.min(1, Math.max(0, (-1.9 - x) / 2)) * 0.05;
      y = Math.max(0.03, y + wobble * (chaos * 0.42 + wake));
      const d = sub([x, y, z], FROM);
      const depth = dot(d, forward) * TAN;
      const sx = (dot(d, right) / (depth * ASPECT) / 2 + 0.5) * width;
      const sy = (0.5 - dot(d, up) / depth / 2) * height;
      if (i) {
        const pulse = 0.5 + 0.5 * Math.sin(x * 1.9 + time * 3.4 + seed * 2.1);
        const edge = Math.min(1, i / 12, (STEPS - i) / 12);
        const shade = Math.min(SHADES - 1, Math.floor((0.2 + pulse * pulse * 0.8) * edge * SHADES));
        batches[shade].moveTo(px, py);
        batches[shade].lineTo(sx, sy);
      }
      px = sx;
      py = sy;
    }
  }
  c.lineWidth = Math.max(1, width / 1100);
  c.lineCap = "round";
  batches.forEach((path, i) => {
    c.strokeStyle = `rgba(226,240,214,${(alpha * (i + 0.6)) / SHADES * 0.85})`;
    c.stroke(path);
  });
}
