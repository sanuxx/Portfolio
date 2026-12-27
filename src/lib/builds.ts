import { clamp, ramp } from "./ease";
import { APRICOT, dot, GREY, LAVENDER, LIME, line, mix, WHITE, write } from "./lessonVisuals";
import type { Frame } from "./useCanvas";

/** Three things to build, and the question that each one can answer */
export const builds = [
  { button: "One rough test", name: "Proof of concept", asks: "Can it work?" },
  { button: "A cardboard version", name: "Prototype", asks: "Will they understand it?" },
  { button: "A small real one", name: "Minimum viable product", asks: "Will they use it?" },
];

/** The answer is a place in builds, and says has a reply to each choice. */
export const stories = [
  {
    name: "A coconut tree",
    ask: "Beetles eat a coconut tree from the inside. Could a phone hear them? Nobody knows. What do you build?",
    answer: 0,
    says: [
      "One phone, one tree, one quiet evening. Now you will know whether it can hear them. This is a proof of concept.",
      "People like the screens you drew. But a drawing hears nothing, so you still don’t know.",
      "Months of work, and people are waiting for it. You still don’t know if a phone can hear a beetle.",
    ],
  },
  {
    name: "A ticket machine",
    ask: "A new ticket machine works well. Will someone in a hurry understand its screen? What do you build?",
    answer: 1,
    says: [
      "The test works. But you already knew that the machine works.",
      "Draw the screens on cardboard, and watch five people try to buy a ticket. This is a prototype.",
      "You would find out, but from real people missing real trains. Something smaller can tell you first.",
    ],
  },
  {
    name: "A street that shares",
    ask: "Neighbours understand your plan to share tools, and say they like it. Will they really do it? What do you build?",
    answer: 2,
    says: [
      "You can lend one drill. Nobody doubted that.",
      "They understand it, and they smile. But that is what people say, not what they do.",
      "One street, five tools, one month. Now you can see what people do. This is a minimum viable product, or MVP.",
    ],
  },
];

/** How bright a dot is at a place inside a square from -1 to 1. Nothing means no dot. */
type Shape = (x: number, y: number) => number;
const box = (x: number, y: number, w: number, h: number, r = 0.1) => Math.hypot(Math.max(0, Math.abs(x) - w + r), Math.max(0, Math.abs(y) - h + r)) <= r;

const leaves = [[0.85, 0.05, 0.5], [0.72, 0.5, 0.55], [0.34, 0.68, 0.3]].flatMap(([out, up, fall]) => [-1, 1].flatMap((way) => Array.from({ length: 26 }, (_, i) => {
  const k = i / 25;
  return { x: 0.12 + way * out * k, y: -0.36 - up * k + fall * k * k, r: 0.075 * (1 - k * 0.55) };
})));
const tree: Shape = (x, y) => {
  if (leaves.some((l) => Math.hypot(x - l.x, y - l.y) < l.r)) return 0.95;
  const k = (y + 0.36) / 1.36;
  return k > 0 && k <= 1 && Math.abs(x - mix(0.12, -0.16, k * k)) < mix(0.055, 0.1, k) ? 0.6 : 0;
};
const machine: Shape = (x, y) => {
  if (!box(x, y, 0.52, 0.98)) return 0;
  if (box(x, y + 0.42, 0.36, 0.32, 0.04)) return 0.22;
  return box(x, y - 0.34, 0.26, 0.08, 0.02) ? 0 : 0.85;
};
const street: Shape = (x, y) => {
  const own = x - Math.round(x / 0.66) * 0.66;
  if (Math.abs(x) > 0.98) return 0;
  if (y > -0.42 && y < 0) return Math.abs(own) < 0.31 * ((y + 0.42) / 0.42) ? 0.95 : 0;
  return y > 0.05 && y < 0.6 && Math.abs(own) < 0.23 && !(Math.abs(own) < 0.075 && y > 0.26) ? 0.6 : 0;
};
const rough: Shape = (x, y) => {
  const a = x * 0.98 + y * 0.17, b = y * 0.98 - x * 0.17 + 0.35;
  if (box(a, b, 0.52, 0.36, 0.03)) return box(a, b, 0.3, 0.16, 0.02) ? 0.25 : 0.95;
  return y > 0 && y < 0.95 && [-0.24, 0.2].some((at) => Math.abs(x - at - Math.sin(y * 6 + at * 4) * 0.09) < 0.045) ? 0.7 : 0;
};
const cardboard: Shape = (x, y) => (box(x, y, 0.55, 0.98, 0.12) ? (box(x, y, 0.45, 0.88, 0.06) ? 0.16 : 0.95) : 0);
const real: Shape = (x, y) => (box(x, y, 0.42, 0.74, 0.12) && Math.abs(Math.hypot(x, y - 0.12) - 0.2) > 0.05 ? 0.95 : 0);

const N = 420;
type Spot = { x: number; y: number; r: number; alpha: number };
/** An even grid with at most N dots in the shape. The rest hide in the middle. */
const fill = (shape: Shape): Spot[] => {
  const at = (gap: number) => {
    const spots: Spot[] = [], reach = Math.ceil(1 / gap);
    for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
      const alpha = shape(i * gap, j * gap);
      if (alpha) spots.push({ x: i * gap, y: j * gap, r: gap * 0.36, alpha });
    }
    return spots;
  };
  let low = 0.02, high = 0.4;
  for (let k = 0; k < 18; k++) {
    const middle = (low + high) / 2;
    if (at(middle).length > N) low = middle;
    else high = middle;
  }
  const spots = at(high);
  return Array.from({ length: N }, (_, i) => spots[i] ?? { x: 0, y: 0, r: 0, alpha: 0 });
};
let filled: { scenes: Spot[][]; things: Spot[][] } | undefined;

/** The story on the left, what was built on the right, and between them the question. s is the time since the last choice. */
export const match = ({ c, w, h, t, font, still }: Pick<Frame, "c" | "w" | "h" | "t" | "still"> & { font: string }, { story, before = story, build, found, tries, s }: { story: number; before?: number; build?: number; found: number; tries?: number; s: number }) => {
  filled ??= { scenes: [tree, machine, street].map(fill), things: [rough, cardboard, real].map(fill) };
  const size = clamp(w / 640) * 6 + 13, unit = Math.min(h * 0.27, w * 0.17), cy = h * 0.53, left = w * 0.23, right = w * 0.77, floor = cy + unit + size * 1.9;
  const old = filled.scenes[before], now = filled.scenes[story], wait = before === story ? 0 : 1.2;
  for (let i = 0; i < N; i++) {
    const k = before === story ? 1 : ramp(s, (i / N) * 0.4, (i / N) * 0.4 + 0.7), a = old[i], b = now[i];
    c.globalAlpha = mix(a.alpha, b.alpha, k);
    dot(c, left + mix(a.x, b.x, k) * unit, cy + mix(a.y, b.y, k) * unit, mix(a.r, b.r, k) * unit, WHITE);
  }
  c.globalAlpha = 1;
  write(c, stories[story].name, left, floor, size, font);

  const fits = build === stories[story].answer, told = build === undefined ? 0 : ramp(s, wait + 1.3, wait + 1.7), hue = fits ? LIME : APRICOT;
  if (build === undefined) {
    c.globalAlpha = 0.6;
    for (let i = 0; i < 24; i++) dot(c, right + ((i % 12) - 5.5) * unit * 0.13, cy + unit * (0.9 + Math.floor(i / 12) * 0.12), unit * 0.035, LAVENDER);
    c.globalAlpha = 1;
    write(c, "Nothing built yet", right, floor, size, font, GREY);
  } else {
    // It is built from the ground up.
    filled.things[build].forEach((d, i) => {
      const late = wait + (1 - i / N) * 0.6, k = ramp(s, late, late + 0.6);
      c.globalAlpha = d.alpha * k;
      dot(c, right + mix(((i * 37) % 100) / 50 - 1, d.x, k) * unit, cy + mix(1, d.y, k) * unit, d.r * unit, LAVENDER);
    });
    c.globalAlpha = ramp(s, wait + 0.4, wait + 0.9);
    const { name } = builds[build], cut = name.lastIndexOf(" ");
    // The longest name needs two lines on a phone.
    (w < 480 && name.length > 20 ? [name.slice(0, cut), name.slice(cut + 1)] : [name]).forEach((text, i) => write(c, text, right, floor + i * size * 1.25, size, font, told > 0.5 && fits ? LIME : WHITE));
    c.globalAlpha = 1;
  }

  /* The question in the middle is answered, or it stays. */
  const mid = w / 2, r = Math.min(unit * 0.32, w * 0.055);
  if (told && fits) {
    for (const way of [-1, 1]) for (let i = 0; i < 3; i++) {
      const k = (i / 3 + (still ? 0 : t * 0.5)) % 1;
      c.globalAlpha = told * Math.sin(k * Math.PI);
      dot(c, mid + way * mix(r * 1.3, w * 0.12, 1 - k), cy, 2.6, LIME);
    }
    c.globalAlpha = 1;
  }
  c.strokeStyle = told ? hue : GREY;
  c.lineWidth = 2;
  c.setLineDash(told && fits ? [] : [4, 5]);
  c.beginPath();
  c.arc(mid, cy, r, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);
  if (told && fits) {
    c.globalAlpha = told;
    line(c, [[mid - r * 0.42, cy + r * 0.02], [mid - r * 0.1, cy + r * 0.34], [mid + r * 0.45, cy - r * 0.32]], LIME, 3);
    write(c, builds[build!].asks, mid, h * 0.2, size + 1, font, LIME);
    c.globalAlpha = 1;
  } else write(c, "?", mid, cy + 1, r * 1.2, font, told ? hue : WHITE);

  if (tries === undefined) return;
  write(c, `${found} of ${stories.length} answered`, w * 0.06, h * 0.08, size + 1, font, found === stories.length ? LIME : WHITE, "left");
  write(c, `${tries} built`, w * 0.94, h * 0.08, size + 1, font, GREY, "right");
};
