/* Everything on the page is one line, drawn by one moving light. Each shape is that line: points
   from start to end, with the way the surface faces there, about two units tall. */

export type ShapeName = "dot" | "book" | "pineapple" | "cup" | "voice" | "person" | "pendulum" | "wander" | "home" | "sea" | "rainbow" | "world";
/** The number of pieces in every line, so that any shape can turn into any other */
export const PIECES = 7000;

type V = [number, number, number];
const TAU = Math.PI * 2, { sin, cos, exp, abs, max, min, PI } = Math;
const smooth = (a: number, b: number, x: number) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Where the pendulum hangs, and the window of the home: its middle and half its size */
export const PIVOT = 1;
export const WINDOW = { at: [0.3, -0.36, 0.55] as V, size: [0.2, 0.2] as [number, number] };

export const RAINBOW = { y: -0.5, z: -1.4, inner: 1.04, outer: 1.46 };

class Line {
  p: V[] = [];
  n: V[] = [];
  /** Where the light leaps to another part without drawing */
  leaps = new Set<number>();
  leap() { this.leaps.add(this.p.length); }
  add(p: V, n: V = [0, 0, 0]) { this.p.push(p); this.n.push(n); }
  /** Round and round a shape, upwards. `ring` gives half width, half depth and forward shift at a height from 0 to 1. */
  wind(turns: number, y0: number, y1: number, ring: (k: number, a: number) => [number, number, number]) {
    const steps = turns * 72;
    for (let i = 0; i <= steps; i++) {
      const k = i / steps, a = k * turns * TAU, [w, d, z] = ring(k, a);
      this.add([sin(a) * w, mix(y0, y1, k), cos(a) * d + z], [sin(a), 0, cos(a)]);
    }
  }
}

const draw: Record<ShapeName, (l: Line) => void> = {
  dot(l) { for (let i = 0; i <= 600; i++) { const a = (i / 600) * TAU * 6; l.add([sin(a) * 0.05, sin(a * 1.5) * 0.035, cos(a) * 0.05]); } },
  book(l) {
    const page = (x: number) => { const t = min(1, abs(x) / 1.12); return 0.27 * Math.pow(sin(PI * Math.pow(t, 0.62)), 0.9) * (1 - t * 0.25) + 0.02; };
    // The edges of the pages below, then the cover
    for (let k = 0; k < 7; k++) {
      const low = (7 - k) * 0.022, w = 1.12 + (k ? 0 : 0.06), d = 0.72 + (k ? 0 : 0.05);
      for (let i = 0; i <= 240; i++) { const q = (i / 240) * 4, s = Math.floor(q) % 4, f = q - Math.floor(q); const x = s === 0 ? mix(-w, w, f) : s === 1 ? w : s === 2 ? mix(w, -w, f) : -w, z = s === 0 ? d : s === 1 ? mix(d, -d, f) : s === 2 ? -d : mix(-d, d, f); l.add([x, page(x) - low, z]); }
    }
    // The lines on the pages
    const rows = 30;
    for (let r = 0; r <= rows; r++) for (let i = 0; i <= 120; i++) { const f = i / 120, x = (r % 2 ? 1 - f : f) * 2.24 - 1.12, z = mix(-0.72, 0.72, r / rows); l.add([x, page(x), z]); }
    // One page, turning
    for (let r = 0; r <= 14; r++) for (let i = 0; i <= 60; i++) { const f = r % 2 ? 1 - i / 60 : i / 60, a = 1.95 - f * 0.75; l.add([cos(a) * f * 1.05 - 0.02, 0.05 + sin(a) * f * 1.02, mix(0.7, -0.7, r / 14)]); }
  },
  pineapple(l) {
    const body = (y: number) => 0.52 * Math.pow(max(0, 1 - Math.pow(abs(y + 0.35) / 0.68, 2.5)), 0.5), many = 11;
    for (let i = 0; i < many * 2; i++) for (let k = 0; k <= 90; k++) {
      const up = i % 2 === 0, t = up ? k / 90 : 1 - k / 90, a = (Math.floor(i / 2) / many) * TAU + (up ? t : 2 * 0.62 - t) * 2.6 * (up ? 1 : 1), y = mix(-1.02, 0.32, t), r = body(y) * (1 + 0.025 * sin(k * 1.05));
      l.add([sin(a) * r, y, cos(a) * r], [sin(a), 0, cos(a)]);
    }
    for (let i = 0; i < 34; i++) {
      const a = i * 2.399, ring = i / 34, long = mix(0.42, 0.95, ring), lean = mix(1.15, 0.12, ring), w = 0.075;
      for (let k = 0; k <= 48; k++) {
        const back = k > 24, t = back ? (48 - k) / 24 : k / 24, out = lean * long * (t * 0.5 + t * t * 0.45), side = (back ? -1 : 1) * w * sin(PI * Math.pow(t, 0.55)) * (1 - t * 0.35);
        l.add([sin(a) * (out + 0.07) + cos(a) * side, 0.27 + long * (t - t * t * lean * 0.42), cos(a) * (out + 0.07) - sin(a) * side], [sin(a) * 0.7, 0.3, cos(a) * 0.7]);
      }
    }
  },
  cup(l) {
    l.wind(9, -0.72, -0.62, (k) => [mix(0.12, 1.02, k), mix(0.12, 1.02, k), 0]); // The saucer
    l.leap();
    l.wind(40, -0.58, 0.52, (k) => { const r = k < 0.06 ? mix(0.3, 0.34, k / 0.06) : 0.34 + 0.34 * Math.pow((k - 0.06) / 0.94, 0.55) + 0.02 * smooth(0.93, 1, k); return [r, r, 0]; });
    l.leap();
    for (let j = 0; j < 7; j++) for (let i = 0; i <= 90; i++) { const a = mix(-1.45, 1.45, j % 2 ? 1 - i / 90 : i / 90), r = 0.29 + (j - 3) * 0.014; l.add([0.58 + cos(a) * r * 1.15, 0.12 + sin(a) * r * 1.1, (j % 3 - 1) * 0.035], [1, 0, 0.6]); }
    l.leap();
    l.wind(10, 0.4, 0.42, (k) => [mix(0.64, 0.04, k), mix(0.64, 0.04, k), 0]); // The tea
  },
  voice(l) { l.wind(30, 0, 0, (k) => [mix(0.06, 1.35, k), mix(0.06, 1.35, k), 0]); },
  person(l) {
    l.wind(84, -1.12, 1.05, (k, a) => {
      const y = mix(-1.12, 1.05, k), front = cos(a), face = max(0, front), bump = (at: number, tall: number, wide: number, size: number) => size * exp(-(((y - at) / tall) ** 2)) * exp(-(((sin(a)) / wide) ** 2)) * (front > 0 ? 1 : 0);
      const shoulder = 1 - smooth(-1.05, -0.5, y), neck = 0.235 + 0.04 * smooth(-0.3, -0.5, y), t = max(-1, min(1, (y - 0.4) / 0.66));
      const head = Math.pow(max(0, 1 - Math.pow(abs(t), 2.35)), 0.5), jaw = mix(0.86, 1, smooth(-0.95, 0.05, t)), on = smooth(-0.34, -0.17, y);
      const w = mix(neck + 0.76 * Math.pow(shoulder, 0.95), 0.41 * head * jaw, on), d = mix(neck + 0.13 * shoulder, 0.49 * head * mix(0.9, 1, smooth(-0.9, 0.2, t)), on);
      const nose = bump(0.27, 0.07, 0.17, 0.135) + bump(0.39, 0.12, 0.14, 0.08), brow = bump(0.55, 0.06, 0.6, 0.04), lips = bump(0.12, 0.024, 0.3, 0.05) + bump(0.055, 0.026, 0.3, 0.05), chin = bump(-0.09, 0.07, 0.34, 0.09);
      const eyes = -0.07 * exp(-(((y - 0.45) / 0.055) ** 2)) * exp(-(((abs(sin(a)) - 0.4) / 0.16) ** 2)) * face;
      const ear = 0.035 * exp(-(((y - 0.38) / 0.11) ** 2)) * exp(-((front / 0.14) ** 2));
      const extra = (nose + brow + lips + chin + eyes) * on;
      return [w + ear * on, d + extra, on * 0.06];
    });
  },
  pendulum(l) {
    for (let i = 0; i <= 60; i++) l.add([0, mix(PIVOT, -0.5, i / 60), 0]);
    l.wind(22, -0.5, -0.98, (k) => { const r = 0.24 * Math.pow(max(0, 1 - (2 * k - 1) ** 2), 0.5); return [r, r, 0]; });
    l.leap();
    for (let i = 0; i <= 60; i++) l.add([0.012, mix(-0.5, PIVOT, i / 60), 0]);
  },
  // A walk that goes everywhere and ends where it began
  wander(l) { for (let i = 0; i <= 1400; i++) { const a = (i / 1400) * TAU; l.add([0.95 * sin(a) + 0.24 * sin(5 * a), 0.45 * sin(2 * a + 0.6) + 0.27 * cos(3 * a), 0.4 * cos(4 * a)]); } },
  home(l) {
    const wide = 0.78, deep = WINDOW.at[2], floor = -0.92, eave = 0.08, top = 0.86, rows = 46, [wx, wy] = WINDOW.at, [ww, wh] = WINDOW.size, door = { x: -0.34, w: 0.15, top: -0.3 };
    // Round the walls and up the roof, leaping over the window and the door
    for (let r = 0; r <= rows; r++) {
      const y = mix(floor, top, r / rows), roof = y > eave, w = roof ? (wide + 0.12) * (1 - (y - eave) / (top - eave)) : wide, d = deep + (roof ? 0.07 : 0);
      const holes = [abs(y - wy) < wh ? [wx - ww, wx + ww] : null, y < door.top ? [door.x - door.w, door.x + door.w] : null].filter((h) => h !== null).sort((a, b) => a[0] - b[0]);
      let x = -w;
      for (const [a, b] of [...holes, [w, w]]) { for (let i = 0; i <= 16; i++) l.add([mix(x, a, i / 16), y, d], [0, 0, 1]); if (b < w) l.leap(); x = b; }
      const side: V = roof ? [0.75, 0.6, 0] : [1, 0, 0];
      for (let i = 0; i <= 16; i++) l.add([w, y, mix(d, -d, i / 16)], side);
      for (let i = 0; i <= 16; i++) l.add([mix(w, -w, i / 16), y, -d], [0, 0, -1]);
      for (let i = 0; i <= 16; i++) l.add([-w, y, mix(-d, d, i / 16)], [-side[0], side[1], 0]);
    }
    const trace = (points: [number, number][]) => { l.leap(); points.forEach(([x, y], i) => { if (i) for (let k = 0; k <= 12; k++) l.add([mix(points[i - 1][0], x, k / 12), mix(points[i - 1][1], y, k / 12), deep + 0.01], [0, 0, 1]); }); };
    for (let k = 0; k < 2; k++) trace([[wx - ww, wy - wh], [wx + ww, wy - wh], [wx + ww, wy + wh], [wx - ww, wy + wh], [wx - ww, wy - wh]]);
    for (let k = 0; k < 2; k++) trace([[door.x - door.w, floor], [door.x - door.w, door.top], [door.x + door.w, door.top], [door.x + door.w, floor]]);
  },
  sea(l) { // It lies flat here. spark.ts moves the waves.
    const rows = 44;
    for (let r = 0; r <= rows; r++) for (let i = 0; i <= 150; i++) { const f = i / 150; l.add([(r % 2 ? 1 - f : f) * 5.6 - 2.8, -0.2, mix(-2.4, 1.3, r / rows)], [0, 0.4, 0.5]); }
  },
  rainbow(l) { // The bow stands at RAINBOW.z, and spark.ts gives it its colours
    const { y, z, inner, outer } = RAINBOW, arcs = 15, rows = 22;
    for (let r = 0; r < arcs; r++) { l.leap(); for (let i = 0; i <= 160; i++) { const a = ((r % 2 ? 160 - i : i) / 160) * PI, d = mix(inner, outer, r / (arcs - 1)); l.add([cos(a) * d, y + sin(a) * d, z]); } }
    l.leap();
    for (let r = 0; r <= rows; r++) for (let i = 0; i <= 150; i++) {
      const f = i / 150, x = (r % 2 ? 1 - f : f) * 5.2 - 2.6, q = mix(-1.1, 1.2, r / rows);
      l.add([x, y - 0.06 + 0.07 * sin(x * 1.7 + q * 1.3) + 0.04 * sin(x * 4.1 - q * 3), q], [0, 0.45, 0.4 + 0.5 * cos(x * 1.7 + q * 1.3)]);
    }
  },
  world(l) {
    const hill = (x: number, z: number) => {
      const far = smooth(0.6, -1.5, z), peak = 0.98 * exp(-Math.pow(abs(x + 0.55) / 0.42, 1.25)) * exp(-(((z + 1.25) / 0.5) ** 2));
      return peak + far * (0.24 + 0.17 * sin(x * 2.1 + 1) + 0.09 * sin(x * 4.7 + z * 3)) * exp(-(((z + 1.1) / 0.9) ** 2)) + 0.025 * sin(x * 5 + z * 9) * (1 - far) - 0.62;
    };
    for (let i = 0; i <= 26 * 60; i++) { const k = i / (26 * 60), a = k * 26 * TAU, r = 0.36 * k; l.add([0.95 + sin(a) * r, 0.62 + cos(a) * r, -2.4]); } // The sun
    l.leap();
    const rows = 46;
    for (let r = 0; r <= rows; r++) for (let i = 0; i <= 150; i++) {
      const f = i / 150, x = (r % 2 ? 1 - f : f) * 5.2 - 2.6, z = mix(-2, 1.2, r / rows), y = hill(x, z), s = (hill(x, z + 0.04) - hill(x, z - 0.04)) / 0.08;
      l.add([x, y, z], [0, 0.45, -s * 1.3]);
    }
  },
};

/** The line in pieces of the same length: x, y, z and the way it faces, for each point */
export function shapeOf(name: ShapeName) {
  const l = new Line();
  draw[name](l);
  const far = [0];
  for (let i = 1; i < l.p.length; i++) far.push(far[i - 1] + (l.leaps.has(i) ? 0 : 1) * Math.hypot(l.p[i][0] - l.p[i - 1][0], l.p[i][1] - l.p[i - 1][1], l.p[i][2] - l.p[i - 1][2]));
  const out = new Float32Array((PIECES + 1) * 6), all = far[far.length - 1];
  for (let i = 0, j = 0; i <= PIECES; i++) {
    const at = (i / PIECES) * all;
    while (j < far.length - 2 && far[j + 1] < at) j++;
    const k = (at - far[j]) / max(1e-6, far[j + 1] - far[j]);
    for (let c = 0; c < 3; c++) { out[i * 6 + c] = mix(l.p[j][c], l.p[j + 1][c], k); out[i * 6 + 3 + c] = mix(l.n[j][c], l.n[j + 1][c], k); }
  }
  return out;
}
