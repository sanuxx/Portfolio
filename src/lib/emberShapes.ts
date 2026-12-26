import { randomFrom } from "./random";

/** For each dot: place (3), brightness, where it moves while the shape opens (3), how much of it is lime. */
export const EMBER = 8;
export type Shape = Float32Array;
type Ember = [x: number, y: number, z: number, bright: number, dx?: number, dy?: number, dz?: number, cool?: number];
const TAU = Math.PI * 2;

/** One dot in nine never joins a shape. It floats around, always at the same place. */
function build(n: number, seed: number, make: (r: () => number) => Ember): Shape {
  const out = new Float32Array(n * EMBER), dust = randomFrom(5), r = randomFrom(seed);
  for (let i = 0; i < n; i++) {
    const far = 1.3 + dust() * 2.2, a = dust() * TAU, up = (dust() - 0.5) * 3, dim = dust();
    out.set(i % 9 === 0 ? [Math.cos(a) * far, up, Math.sin(a) * far, 0.12 + dim * 0.3] : (make(r) as number[]), i * EMBER);
  }
  return out;
}

/** Bring a question: a question mark, cut out of the site's own letter. */
export function questionShape(n: number, family: string): Shape {
  const paper = document.createElement("canvas"), W = (paper.width = 300), H = (paper.height = 420);
  const c = paper.getContext("2d", { willReadFrequently: true })!;
  c.font = `500 400px ${family}, Georgia, serif`;
  c.textAlign = "center";
  c.fillText("?", W / 2, 350);
  const data = c.getImageData(0, 0, W, H).data, inside: number[] = [];
  for (let i = 0; i < W * H; i++) if (data[i * 4 + 3] > 128) inside.push(i);
  if (!inside.length) return meetShape(n);
  return build(n, 11, (r) => {
    const i = inside[Math.floor(r() * inside.length)], deep = r() - 0.5;
    return [((i % W) + r() - W / 2) / 128, (H * 0.52 - Math.floor(i / W) - r()) / 128, deep * 0.42, 0.45 + r() ** 3 * 0.55];
  });
}

/** Join in: a ring that is not finished, until the missing piece arrives. */
export const joinShape = (n: number) => build(n, 23, (r) => {
  const gap = 0.23, piece = r() < 0.3, share = piece ? r() * gap : gap + r() * (1 - gap);
  const a = share * TAU + 0.05, tube = r() * TAU, R = 0.95 + Math.cos(tube) * 0.13, edge = r() ** 2;
  const x = Math.cos(a) * R, y = Math.sin(a) * R, z = Math.sin(tube) * 0.13;
  return piece ? [x + 0.62, y + 0.42, z + 0.5, 0.7 + edge * 0.3, -0.62, -0.42, -0.5, 0.9] : [x, y, z, 0.42 + edge * 0.45, 0, 0, 0, 0];
});

/** Team up: two lights that turn into one. */
export const meetShape = (n: number) => build(n, 37, (r) => {
  const arm = r() < 0.5 ? 0 : 1, s = r() ** 0.8, a = arm * Math.PI + s * 3.6 + (r() - 0.5) * 0.35, R = 0.1 + s * 1.2;
  const flat = Math.sin(a) * R, thick = (r() - 0.5) * 0.16 * (1.2 - s);
  const [x, y, z] = [Math.cos(a) * R, flat * 0.62 + thick, flat * 0.78];
  const up = r() * 2 - 1, b = r() * TAU, ball = 0.4 * Math.cbrt(r()), wide = Math.sqrt(1 - up * up) * ball;
  const [x0, y0, z0] = [(arm ? 0.85 : -0.85) + Math.cos(b) * wide, up * ball + (arm ? 0.12 : -0.12), Math.sin(b) * wide];
  return [x0, y0, z0, 0.4 + (1 - s) * 0.6, x - x0, y - y0, z - z0, arm * (0.35 + s * 0.65)];
});

/** Open for anything: a door that lets the light out. */
export const doorShape = (n: number) => {
  const c = Math.cos(-0.42), s = Math.sin(-0.42), W = 0.52, top = 1.08, floor = -1.02;
  return build(n, 53, (r) => {
    const part = r();
    let p = [0, 0, 0], d = [0, 0, 0], bright = 0.6, cool = 0;
    if (part < 0.16) { // The frame
      const side = r() * (2 * (top - floor) + 2 * W), tall = top - floor, wide = (r() - 0.5) * 0.045, deep = (r() - 0.5) * 0.09;
      p = side < tall ? [-W + wide, floor + side, deep] : side < 2 * tall ? [W + wide, floor + side - tall, deep] : [-W + side - 2 * tall, top + wide, deep];
      bright = 0.95;
    } else if (part < 0.4) { // Light in the opening
      p = [(r() - 0.5) * 2 * W, floor + r() * (top - floor), -0.05 - r() * 0.3];
      bright = 0.35 + r() ** 3 * 0.65;
    } else if (part < 0.58) { // The door itself, turning on its left side
      const u = r() * 2 * W, y = floor + r() * (top - floor), panel = Math.min(u, 2 * W - u, y - floor, top - y) < 0.05;
      p = [-W + u, y, 0.03];
      d = [u * (Math.cos(1.95) - 1), 0, u * Math.sin(1.95)];
      [bright, cool] = [panel ? 1 : 0.42, 0.8];
    } else if (part < 0.93) { // Light across the floor
      const far = r() ** 1.3, u = (r() - 0.5) * 2;
      p = [u * W, floor, 0];
      d = [u * far * 0.75 + far * 0.25, 0, far * 2.1];
      bright = 0.95 * (1 - far) ** 1.2 + 0.1;
    } else { // Sparks on their way out
      const far = r(), up = floor + r() * 1.9;
      p = [(r() - 0.5) * W, up, 0];
      d = [(r() - 0.3) * far * 1.4, far * 0.3, far * 1.8];
      bright = 0.8;
    }
    const turn = ([x, y, z]: number[]) => [x * c + z * s, y, z * c - x * s];
    const [x, y, z] = turn(p), [dx, dy, dz] = turn(d);
    return [x, y, z, bright, dx, dy, dz, cool];
  });
};

/** A small seed */
export const seedShape = (n: number) => build(n, 61, (r) => {
  const up = r() * 2 - 1, a = r() * TAU, R = 0.42 * r() ** 0.7, flat = Math.sqrt(1 - up * up) * R;
  return [Math.cos(a) * flat, up * R, Math.sin(a) * flat, 0.35 + (0.42 - R) * 1.4];
});

/** An open ring that holds the question, wide or tall like the screen */
export const orbitShape = (n: number, wide: number, tall: number) => build(n, 67, (r) => {
  const a = r() * TAU, off = (r() + r() + r() - 1.5) * 0.16;
  return [Math.cos(a) * (wide + off), Math.sin(a) * (tall + off), (r() - 0.5) * 0.5, 0.2 + r() ** 4 * 0.8, 0, 0, 0, a > Math.PI ? 0.7 : 0];
});

/** Two things, side by side or one above the other. They rush together when the shape opens. */
export function pairShape(n: number, family: string, one: string, two: string, tall: boolean): Shape {
  const W = 700, H = 200, half = tall ? 1.35 : 0.98;
  const inside = [one, two].map((word) => {
    const paper = document.createElement("canvas");
    [paper.width, paper.height] = [W, H];
    const c = paper.getContext("2d", { willReadFrequently: true })!;
    let size = 150;
    do c.font = `italic 500 ${size}px ${family}, Georgia, serif`;
    while (c.measureText(word).width > W - 20 && (size -= 6) > 20);
    c.textAlign = "center";
    c.fillText(word, W / 2, H / 2 + size * 0.3);
    const data = c.getImageData(0, 0, W, H).data, list: number[] = [];
    for (let i = 0; i < W * H; i++) if (data[i * 4 + 3] > 128) list.push(i);
    return list.length ? list : [Math.floor((W * H) / 2)];
  });
  const share = Math.min(0.68, Math.max(0.32, inside[0].length / (inside[0].length + inside[1].length)));
  return build(n, 73, (r) => {
    const k = r() < share ? 0 : 1, i = inside[k][Math.floor(r() * inside[k].length)], side = k ? 1 : -1;
    const x = (((i % W) + r() - W / 2) / (W / 2)) * half + (tall ? 0 : side * 1.18), y = ((H / 2 - Math.floor(i / W) - r()) / (W / 2)) * half - (tall ? side * 0.42 : 0);
    const a = r() * TAU, R = Math.sqrt(r()) * 0.3;
    return [x, y, (r() - 0.5) * 0.12, 0.55 + r() ** 3 * 0.45, Math.cos(a) * R - x, Math.sin(a) * R - y, 0, k * 0.9];
  });
}

/** Loose dots, before anything has a shape */
export const cloudShape = (n: number, wide = 3.2) => build(n, 79, (r) => {
  // Round at the edges, and thinner towards them
  const far = Math.sqrt(-2 * Math.log(1 - r() * 0.985)) * 0.5, a = r() * TAU;
  return [Math.cos(a) * far * wide, Math.sin(a) * far * 1.7, (r() - 0.5) * 1.6, 0.2 + r() ** 2 * 0.7];
});

/** The network of the home page: dots gathered in nodes, and along the lines between them */
export function networkShape(n: number): Shape {
  const pick = randomFrom(7), layers = [4, 6, 7, 6, 3].map((many, l) => Array.from({ length: many }, (_, i) => [(l - 2) * 0.56, (i - (many - 1) / 2) * 0.29, Math.sin(i * 2.4 + l) * 0.28]));
  const nodes = layers.flat(), lines = layers.slice(0, -1).flatMap((layer, l) => layer.flatMap((a) => layers[l + 1].filter(() => pick() < 0.45).map((b) => [a, b])));
  return build(n, 83, (r) => {
    if (r() < 0.36) {
      const [x, y, z] = nodes[Math.floor(r() * nodes.length)], up = r() * 2 - 1, a = r() * TAU, flat = Math.sqrt(1 - up * up) * 0.045;
      return [x + Math.cos(a) * flat, y + up * 0.045, z + Math.sin(a) * flat, 1, 0, 0, 0, 1];
    }
    const [a, b] = lines[Math.floor(r() * lines.length)], s = r(), off = () => (r() - 0.5) * 0.012;
    return [a[0] + (b[0] - a[0]) * s + off(), a[1] + (b[1] - a[1]) * s + off(), a[2] + (b[2] - a[2]) * s, 0.55, 0, 0, 0, 0.1];
  });
}
