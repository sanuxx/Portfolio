import type { LessonVisual } from "@/content/library";
import { match as matchUp } from "./builds";
import { clamp, ramp } from "./ease";
import { tower as standing } from "./guesses";
import { randomFrom } from "./random";
import { BREAKS, PHONES, type Retries, retry as tryAgain, SHOWN, SLOT } from "./retries";
import { preview } from "./shop";
import type { Frame } from "./useCanvas";

/** step is the current stage, 0 to 3, and s the seconds since it began. at is how deep, or which question, when the visitor decides. */
type Draw = (f: Frame & { step: number; s: number; font: string; at?: number }) => void;

export const LIME = "#d4f05c", LAVENDER = "#c3b2f7", APRICOT = "#ffb285", SKY = "#a9dcf5", WHITE = "#faf9f7", GREY = "#8f8c85";
const TAU = Math.PI * 2;
type C = CanvasRenderingContext2D;
export const dot = (c: C, x: number, y: number, r: number, fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
export const line = (c: C, points: number[][], stroke: string, width = 2, dash: number[] = []) => {
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.setLineDash(dash);
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.stroke();
  c.setLineDash([]);
};
export const write = (c: C, text: string, x: number, y: number, size: number, font: string, fill = WHITE, align: CanvasTextAlign = "center") => {
  c.font = `500 ${size}px ${font}`;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = fill;
  c.fillText(text, x, y);
};
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Gradient descent on a simple curve. Each move is a fixed share of the slope, so the moves get shorter. */
const descent: Draw = ({ c, w, h, step, s, font }) => {
  const best = 0.64, start = 0.08;
  const loss = (x: number) => 0.1 + (x - best) ** 2 * 2.35;
  const X = (x: number) => w * (0.08 + x * 0.84), Y = (l: number) => h * (0.86 - l * 0.72);
  const at = (n: number) => best + (start - best) * 0.66 ** n;
  const size = clamp(w / 640) * 6 + 13;
  const curve = Array.from({ length: 81 }, (_, i) => [X(i / 80), Y(loss(i / 80))]);
  line(c, [[X(0), h * 0.9], [X(1), h * 0.9]], "#ffffff40", 1.5);
  write(c, "the model's setting", X(0.5), h * 0.95, size, font, GREY);
  line(c, curve, WHITE, 3);
  write(c, "error", X(0) + 4, h * 0.06, size, font, GREY, "left");

  const n = step < 2 ? 0 : step === 2 ? ramp(s, 1, 2) : 1 + Math.min(9, s / 0.7);
  const whole = Math.floor(n), x = mix(at(whole), at(whole + 1), ramp(n - whole, 0, 1));
  for (let i = 0; i <= whole && step > 1; i++) dot(c, X(at(i)), Y(loss(at(i))), 5, `${LAVENDER}99`);
  if (step === 1) {
    const k = ramp(s, 0, 0.9);
    const low = Y(loss(best));
    line(c, [[X(best), low], [X(start), low]], `${APRICOT}88`, 1.5, [5, 6]);
    line(c, [[X(start), Y(loss(start))], [X(start), mix(Y(loss(start)), low, k)]], APRICOT, 4);
    if (k > 0.8) write(c, "how wrong it is", X(start) + 14, mix(Y(loss(start)), low, 0.84), size + 1, font, APRICOT, "left");
  }
  if (step === 2) {
    const slope = 2 * (x - best) * 2.35;
    const k = 0.13;
    line(c, [[X(x - k), Y(loss(x) - slope * k)], [X(x + k), Y(loss(x) + slope * k)]], LIME, 2.5);
    write(c, "downhill is this way", X(x) + 28, Y(loss(x)) - 18, size + 1, font, LIME, "left");
  }
  dot(c, X(x), Y(loss(x)) - 13, 13, step === 3 && n > 7 ? LIME : LAVENDER);
  if (step === 0) write(c, "first guess", X(start) + 24, Y(loss(start)) - 14, size + 1, font, WHITE, "left");
  if (step === 3 && n > 7) write(c, "good enough", X(best), Y(loss(best)) - 48, size + 3, font, LIME);
};

/** Questions, and where they land on the map. None of them uses the name of its group. */
export const asks = [
  { text: "I can't log in", near: "Passwords", x: 0.52, y: 0.69 },
  { text: "Where is my parcel?", near: "Delivery", x: 0.7, y: 0.3 },
  { text: "I want my money back", near: "Refunds", x: 0.29, y: 0.29 },
];

/** Passages as points on a map of meaning, and the ones nearest to a question. */
const retrieval = (() => {
  const rnd = randomFrom(31);
  const groups = [{ name: "Refunds", x: 0.26, y: 0.3, hue: APRICOT }, { name: "Delivery", x: 0.72, y: 0.28, hue: SKY }, { name: "Passwords", x: 0.5, y: 0.72, hue: LAVENDER }];
  const points = Array.from({ length: 54 }, (_, i) => {
    const g = i % 3, a = rnd() * TAU, r = 0.035 + Math.sqrt(rnd()) * 0.13;
    return { g, x: groups[g].x + Math.cos(a) * r, y: groups[g].y + Math.sin(a) * r * 1.1, from: [0.1 + ((i * 7) % 9) * 0.1, 0.14 + Math.floor(((i * 7) % 54) / 9) * 0.145] };
  });
  const nearestTo = asks.map((ask) => points.map((p, i) => ({ i, d: Math.hypot(p.x - ask.x, p.y - ask.y) })).sort((a, b) => a.d - b.d).slice(0, 4).map((p) => p.i));
  const draw: Draw = ({ c, w, h, step, s, t, font, at = 0 }) => {
    const ask = asks[at], nearest = nearestTo[at];
    const size = clamp(w / 640) * 5 + 14;
    const settle = step === 0 ? 0 : step === 1 ? ramp(s, 0, 1.6) : 1;
    const asked = step < 2 ? 0 : step === 2 ? ramp(s, 0, 0.8) : 1;
    const found = step < 2 ? 0 : step === 2 ? ramp(s, 0.8, 1.8) : 1;
    const answer = step < 3 ? 0 : ramp(s, 0, 1.2);
    const P = (p: (typeof points)[number], i: number) => [mix(p.from[0], p.x, settle) * w, (mix(p.from[1], p.y, settle) + Math.sin(t * 0.8 + i) * 0.004) * h];
    const q = [ask.x * w, mix(1.05, ask.y, asked) * h];
    groups.forEach((g) => {
      c.globalAlpha = settle * (1 - answer);
      write(c, g.name, g.x * w, (g.y - 0.21) * h, size + 2, font, g.hue);
    });
    c.globalAlpha = 1;
    if (found) {
      c.globalAlpha = 1 - answer;
      c.strokeStyle = LIME;
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(q[0], q[1], found * Math.min(w, h) * 0.09, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
    }
    points.forEach((p, i) => {
      const [x, y] = P(p, i);
      const rank = nearest.indexOf(i);
      if (rank < 0) {
        c.globalAlpha = 1 - Math.max(found * 0.65, answer * 0.85);
        dot(c, x, y, 5.5, mixHue(settle, groups[p.g].hue));
        c.globalAlpha = 1;
        return;
      }
      // The found passages travel into the answer.
      const tx = w * 0.5 - Math.min(w * 0.36, 190), ty = h * (0.34 + rank * 0.09);
      const px = mix(x, tx, answer), py = mix(y, ty, answer);
      if (found && !answer) line(c, [q, [mix(q[0], x, found), mix(q[1], y, found)]], LIME, 2);
      dot(c, px, py, 5.5 + found * 3, found > 0.5 ? LIME : mixHue(settle, groups[p.g].hue));
      if (answer > 0.6) line(c, [[px + 20, py], [px + 20 + ((answer - 0.6) / 0.4) * Math.min(w * 0.62, 340) * [0.95, 0.8, 1, 0.55][rank], py]], WHITE, 5);
    });
    if (asked) {
      dot(c, q[0], q[1], 9 * (1 - answer), WHITE);
      if (step === 2) write(c, ask.text, q[0], q[1] + Math.min(w, h) * 0.14, size + 2, font, WHITE);
      if (answer > 0.5) write(c, "An answer with its sources", w / 2, h * 0.2, size + 6, font, LIME);
    }
  };
  return draw;
})();
const mixHue = (k: number, hue: string) => (k > 0.5 ? hue : "#b9b6af");

/** Binary search over 31 sorted bars. */
const halving = (() => {
  const target = 22, count = 31;
  const checks: { lo: number; hi: number; mid: number }[] = [];
  for (let lo = 0, hi = count - 1; ;) {
    const mid = (lo + hi) >> 1;
    checks.push({ lo, hi, mid });
    if (mid === target) break;
    if (mid < target) lo = mid + 1;
    else hi = mid - 1;
  }
  const draw: Draw = ({ c, w, h, step, s, font }) => {
    const size = clamp(w / 640) * 6 + 14;
    const beat = step === 0 ? -1 : step === 1 ? (s < 0.4 ? -1 : 0) : step === 2 ? Math.min(checks.length - 1, 1 + Math.floor(s / 1.1)) : checks.length - 1;
    const now = checks[Math.max(0, beat)];
    // After a check, the wrong half goes dark a moment later.
    const settled = step === 1 ? s > 1.3 : step === 2 ? (s % 1.1 > 0.55 || beat === checks.length - 1) : step === 3;
    const next = checks[beat + 1] ?? now;
    const range = beat < 0 ? { lo: 0, hi: count - 1 } : settled ? next : now;
    const gap = (w * 0.88) / count;
    for (let i = 0; i < count; i++) {
      const x = w * 0.06 + i * gap, tall = h * (0.1 + (i / count) * 0.5);
      const inside = i >= range.lo && i <= range.hi;
      const done = beat === checks.length - 1 && i === target;
      c.globalAlpha = inside || i === now.mid ? 1 : 0.17;
      c.fillStyle = done ? LIME : beat >= 0 && i === now.mid ? APRICOT : i === target ? LAVENDER : WHITE;
      c.beginPath();
      c.roundRect(x, h * 0.8 - tall, gap * 0.66, tall, Math.min(6, gap * 0.3));
      c.fill();
    }
    c.globalAlpha = 1;
    const tx = w * 0.06 + (target + 0.33) * gap;
    write(c, "looking for this one", Math.min(tx, w - size * 5), h * 0.87, size, font, LAVENDER);
    if (beat >= 0) write(c, beat === checks.length - 1 ? `Found in ${checks.length} checks` : `Check ${beat + 1}: too small or too big?`.replace("too small or too big?", now.mid < target ? "too small" : "too big"), w / 2, h * 0.09, size + 6, font, beat === checks.length - 1 ? LIME : APRICOT);
    else write(c, "31 things, in order", w / 2, h * 0.09, size + 6, font);
  };
  return draw;
})();

/** Looking up a name, and then visiting the address it stands for. */
const address: Draw = ({ c, w, h, step, s, t, font, still }) => {
  const size = clamp(w / 640) * 5 + 14;
  const you = [0.17, 0.68], helper = [0.36, 0.26], names = [0.8, 0.22], site = [0.82, 0.7];
  const px = (p: number[]) => [p[0] * w, p[1] * h];
  const r = Math.min(w, h) * 0.075;
  const road = (a: number[], b: number[], on: boolean, hue: string) => line(c, [px(a), px(b)], on ? hue : "#ffffff30", on ? 3 : 1.5, on ? [] : [4, 7]);
  road(you, helper, step === 0 || step === 2, APRICOT);
  road(helper, names, step === 1, LAVENDER);
  road(you, site, step === 3, LIME);
  // A message that travels there and back
  const send = (a: number[], b: number[], hue: string, from = 0, back = true) => {
    const k = still ? 0.55 : ((s - from) / 2.4) % 1;
    if (s < from && !still) return;
    const way = back ? (k < 0.5 ? ramp(k, 0, 0.46) : 1 - ramp(k, 0.54, 1)) : ramp(k, 0, 0.8);
    const [x1, y1] = px(a), [x2, y2] = px(b);
    dot(c, mix(x1, x2, way), mix(y1, y2, way), 9, hue);
  };
  if (step === 0) send(you, helper, APRICOT, 0, false);
  if (step === 1) send(helper, names, LAVENDER);
  if (step === 2) send(helper, you, APRICOT, 0, false);
  if (step === 3) send(you, site, LIME);
  const node = (p: number[], name: string, on: boolean, hue: string) => {
    const [x, y] = px(p);
    dot(c, x, y, r * (on ? 1.06 + (still ? 0 : Math.sin(t * 3) * 0.03) : 1), on ? hue : "#2a2a28");
    c.strokeStyle = on ? hue : "#ffffff66";
    c.lineWidth = 1.5;
    c.stroke();
    write(c, name, x, y + r + size * 1.1, size, font, WHITE);
  };
  node(you, "Your device", step !== 1, step === 3 ? LIME : APRICOT);
  node(helper, "Resolver", step < 3, step === 1 ? LAVENDER : APRICOT);
  node(names, "Name servers", step === 1, LAVENDER);
  node(site, "The website", step === 3, LIME);
  const said = ["Where is example.com?", "Who knows this name?", "It is at 203.0.113.7", "Hello. One page, please."][step];
  write(c, said, w / 2, h * 0.93, size + 6, font, [APRICOT, LAVENDER, APRICOT, LIME][step]);
};

/** A pipe with three gates. Each gate is as open as the number it can pass in a day, up to 24. */
export const pipe = (w: number, h: number, gates: number[]) => {
  const at = [0.17, 0.52, 0.83], size = clamp(w / 640) * 5 + 14;
  const cy = h * 0.47, tall = Math.min(h * 0.2, w * 0.17), r = clamp(w / 700) * 2.5 + 3.5, neck = w * 0.05;
  const half = (x: number) => at.reduce((least, a, i) => Math.min(least, mix(tall * mix(0.14, 0.9, gates[i] / 24), tall, ramp(Math.abs(x - a * w), neck * 0.25, neck))), tall);
  const draw = (c: C) => {
    const top: number[][] = [], bottom: number[][] = [];
    for (let i = 0; i <= 160; i++) {
      const x = (i / 160) * w;
      top.push([x, cy - half(x) - r - 3]);
      bottom.push([x, cy + half(x) + r + 3]);
    }
    c.fillStyle = "#ffffff0a";
    c.beginPath();
    [...top, ...bottom.toReversed()].forEach(([x, y]) => c.lineTo(x, y));
    c.fill();
    line(c, top, "#ffffff80", 2);
    line(c, bottom, "#ffffff80", 2);
  };
  return { at, size, cy, tall, r, half, draw, stops: at.map((a) => a * w - neck) };
};

/** Requests passing three gates. Every position follows from the rates per day, so the pile and the
 *  finished count are what would really happen. */
const bottleneck = (() => {
  const DAY = 3.6, ROWS = 6; // Seconds in a day, and dots side by side in the pile
  // What each gate can pass in a day, and how many requests arrive
  const days = [{ gates: [12, 4, 10], arrive: 4 }, { gates: [12, 4, 10], arrive: 12 }, { gates: [24, 4, 10], arrive: 24 }, { gates: [12, 12, 10], arrive: 12 }];
  const names = ["Ask", "Approve", "Do"];
  const draw: Draw = ({ c, w, h, step, s, font }) => {
    const { gates, arrive } = days[step], before = days[Math.max(0, step - 1)].gates;
    const { at, size, cy, tall, r, half, stops, draw: drawPipe } = pipe(w, h, gates.map((g, i) => mix(before[i], g, ramp(s, 0, 0.8))));
    // The slowest gate is where the pile is.
    const slow = gates.indexOf(Math.min(...gates)), stuck = arrive > gates[slow];

    drawPipe(c);

    // When request n reaches each gate, and where it waits until its turn
    const speed = w * 0.24, clock = s + 4.5;
    const rates = gates.map((_, i) => Math.min(arrive, ...gates.slice(0, i + 1)) / DAY);
    const travel = stops.map((x, i) => (x - (i ? stops[i - 1] : -20)) / speed);
    const lead = travel.map((_, i) => travel.slice(0, i + 1).reduce((a, b) => a + b, 0));
    const first = Math.max(0, Math.floor((clock - lead[2] - (w - stops[2]) / speed) * rates[2]) - 1);
    for (let n = first; n < first + 420 && n / (arrive / DAY) < clock; n++) {
      const turn = rates.map((rate, i) => lead[i] + n / rate);
      const gate = turn.findIndex((x) => clock < x);
      let x: number, waiting = false;
      if (gate < 0) x = stops[2] + (clock - turn[2]) * speed;
      else {
        const moving = gate ? stops[gate - 1] + (clock - turn[gate - 1]) * speed : -20 + (clock - n / (arrive / DAY)) * speed;
        const queued = stops[gate] - ((turn[gate] - clock) * rates[gate] / ROWS) * r * 2.5;
        x = Math.min(moving, queued);
        waiting = queued < moving;
      }
      if (x < -r || x > w + r) continue;
      const lane = (((n * 5) % ROWS) / (ROWS - 1)) * 2 - 1;
      dot(c, x, cy + lane * half(x) * 0.94, r, gate < 0 ? LIME : waiting ? APRICOT : LAVENDER);
    }

    names.forEach((name, i) => {
      const narrow = stuck && i === slow;
      const changed = step > 1 && gates[i] !== before[i] && gates[i] > before[i];
      const hue = narrow ? APRICOT : changed ? LIME : WHITE;
      write(c, name, at[i] * w, cy + tall + size * 2.1, size + 2, font, hue);
      write(c, `up to ${gates[i]} a day`, at[i] * w, cy + tall + size * 3.5, size - 1, font, narrow || changed ? hue : GREY);
    });
    write(c, `Finished: ${Math.min(arrive, ...gates)} a day`, w / 2, h * 0.1, size + 6, font, step === 3 ? LIME : stuck ? APRICOT : WHITE);
  };
  return draw;
})();

/** A crack at the surface, and the questions that lead down to where it starts. */
const rootcause = (() => {
  const rnd = randomFrom(12);
  const levels = [0.2, 0.42, 0.63, 0.85];
  const found = ["The report is late", "The numbers came late", "They are copied by hand", "Two systems share no data"];
  const FROM = levels[0], TO = levels[3];
  // Across in shares of the width, down in shares of the height
  const crack = Array.from({ length: 41 }, (_, i) => [0.2 + Math.sin(i * 0.33) * 0.02 + (i ? (rnd() - 0.5) * 0.035 : 0), mix(FROM, TO, i / 40)]);
  const twigs = Array.from({ length: 11 }, (_, i) => {
    const start = 2 + Math.floor(i * 3.3), side = i % 2 ? 1 : -1;
    let [x, y] = crack[start];
    return { y, points: [[x, y], ...Array.from({ length: 3 + Math.floor(rnd() * 3) }, () => [(x += side * (0.008 + rnd() * 0.013)), (y += 0.006 + rnd() * 0.02)])] };
  });
  const layers = levels.slice(1).map((y, i) => ({ y: y - 0.105, phase: i * 2.1 }));
  const draw: Draw = ({ c, w, h, step, s, t, font, still, at }) => {
    const size = Math.min(clamp(w / 640) * 7 + 14, w * 0.045); // The longest line has to fit on a phone
    const P = ([x, y]: number[]) => [x * w, y * h];
    const depth = step < 2 ? 0 : step === 2 ? (at ?? clamp(s / 3.6) * 3) : 3;
    // Eases into each level and rests there for a moment.
    const level = Math.min(3, Math.floor(depth) + ramp(depth % 1, 0.1, 0.75));
    const deep = mix(levels[Math.floor(level)], levels[Math.min(3, Math.floor(level) + 1)], level % 1);
    const mended = step < 3 ? 0 : ramp(s, 0.7, 2.8);
    const healed = mix(TO, FROM, mended);
    // The quick fix covers the top, and then it opens again.
    const patch = step !== 1 ? 0 : still ? 1 : ramp(s % 5, 0.3, 1.1) * (1 - ramp(s % 5, 2.8, 3.4));

    const ground = c.createLinearGradient(0, h * FROM, 0, h);
    ground.addColorStop(0, "#2b2823");
    ground.addColorStop(1, "#151514");
    c.fillStyle = ground;
    c.fillRect(0, h * FROM, w, h * (1 - FROM));
    layers.forEach(({ y, phase }) => line(c, Array.from({ length: 41 }, (_, i) => [(i / 40) * w, (y + Math.sin(i * 0.23 + phase) * 0.008) * h]), "#ffffff17", 1.5));
    line(c, [[0, h * FROM], [w, h * FROM]], "#ffffff90", 2);

    // The part of the crack that has been followed is lit. The rest is only a hint.
    const trace = (points: number[][], y: number, width: number) => {
      const lit = y <= deep + 0.001 && step > 1, cured = step === 3 && y >= healed;
      line(c, points.map(P), cured ? LIME : lit || y < FROM + 0.07 ? APRICOT : "#4a4742", cured ? width * 0.6 : width);
    };
    twigs.forEach((twig) => {
      c.globalAlpha = step === 3 && twig.y >= healed ? 0.25 : 0.8;
      trace(twig.points, twig.y, 1.5);
    });
    c.globalAlpha = 1;
    c.lineCap = "round";
    crack.slice(1).forEach((p, i) => trace([crack[i], p], crack[i][1], mix(5, 2.5, i / 40)));
    if (patch) line(c, [[w * 0.12, h * FROM], [w * mix(0.12, 0.28, patch), h * FROM]], WHITE, 9);
    c.lineCap = "butt";

    // A small light goes down with the questions, and comes back up with the repair.
    if (step > 1) {
      const y = step === 2 ? deep : healed;
      const p = crack[Math.round(((y - FROM) / (TO - FROM)) * 40)];
      const [x] = P(p), hue = step === 2 ? "255,178,133" : "212,240,92", radius = Math.min(w, h) * (0.15 + (still ? 0 : Math.sin(t * 2.4) * 0.01));
      const glow = c.createRadialGradient(x, y * h, 0, x, y * h, radius);
      glow.addColorStop(0, `rgba(${hue},0.6)`);
      glow.addColorStop(1, `rgba(${hue},0)`);
      c.fillStyle = glow;
      c.fillRect(x - radius, y * h - radius, radius * 2, radius * 2);
      dot(c, x, y * h, 6, WHITE);
    }

    const left = w * 0.31;
    found.forEach((text, i) => {
      const here = i === 0 ? 1 : clamp((level - i + 0.3) / 0.3);
      if (!here) return;
      const cured = step === 3 && healed <= levels[i] + 0.01;
      c.globalAlpha = here;
      const says = cured ? ["The report is on time", "The numbers arrive on time", "Nobody has to copy them", "Connect the two systems"][i] : text;
      const y = i ? levels[i] * h : (FROM - 0.075) * h;
      if (i && !(cured && i === 3)) write(c, cured ? "so" : "why?", left, y - size * 1.25, size - 1, font, cured ? GREY : APRICOT, "left");
      write(c, i === 0 && patch > 0.5 ? "Everyone works late" : says, left, y, size + 2, font, cured ? LIME : WHITE, "left");
    });
    c.globalAlpha = 1;
  };
  return draw;
})();

/** Choosing the next word by how likely it is, first without a source and then with one. The chances are made up. */
const nextword: Draw = ({ c, w, h, step, s, t, font, still }) => {
  const size = clamp(w / 640) * 7 + 14, big = Math.min(w * 0.052, h * 0.075, 34);
  const said = ["The", "capital", "of", "Australia", "is"];
  const words = [{ name: "Sydney", alone: 46, sourced: 2 }, { name: "Canberra", alone: 38, sourced: 96 }, { name: "Melbourne", alone: 11, sourced: 1 }, { name: "another word", alone: 5, sourced: 1 }];
  const left = w * 0.08, wide = w * 0.84, y = h * (step === 3 ? mix(0.2, 0.31, ramp(s, 0, 0.8)) : 0.2);
  const shift = step === 3 ? ramp(s, 1, 2.2) : 0;
  const picked = step === 2 ? ramp(s, 0.3, 0.9) : step === 3 ? ramp(s, 2.4, 3) : 0;
  const winner = step === 3 ? 1 : 0;

  if (step === 3) {
    c.globalAlpha = ramp(s, 0.2, 0.9);
    c.fillStyle = "#ffffff14";
    c.beginPath();
    c.roundRect(left, h * 0.08, wide, size * 2.6, 12);
    c.fill();
    write(c, "Source: the capital is Canberra", left + size, h * 0.08 + size * 1.3, size, font, SKY, "left");
    c.globalAlpha = 1;
  }

  let x = left;
  c.font = `500 ${big}px ${font}`;
  const space = c.measureText(" ").width;
  said.forEach((word, i) => {
    c.globalAlpha = step === 0 ? ramp(s, 0.2 + i * 0.6, 0.5 + i * 0.6) : 1;
    write(c, word, x, y, big, font, WHITE, "left");
    if (c.globalAlpha > 0) c.globalAlpha = 1;
    x += c.measureText(word).width + space;
  });
  c.globalAlpha = 1;
  if (picked) {
    c.globalAlpha = picked;
    write(c, `${words[winner].name}.`, x, y + (1 - picked) * 14, big, font, winner ? LIME : APRICOT, "left");
    c.globalAlpha = 1;
  } else {
    // The place where the next word will go
    const seen = step === 0 ? Math.min(said.length, Math.max(0, Math.ceil((s - 0.2) / 0.6))) : said.length;
    let end = left;
    said.slice(0, seen).forEach((word) => (end += c.measureText(word).width + space));
    c.globalAlpha = still ? 1 : 0.55 + Math.sin(t * 5) * 0.45;
    c.fillStyle = LAVENDER;
    c.fillRect(end, y - big * 0.55, 3, big * 1.1);
    c.globalAlpha = 1;
  }
  if (step === 0) {
    c.globalAlpha = ramp(s, 3.2, 3.8);
    write(c, "What comes next?", left, h * 0.42, size + 4, font, LAVENDER, "left");
    c.globalAlpha = 1;
    return;
  }

  const row = h * 0.115, from = h * (step === 3 ? 0.47 : 0.42), names = size * 6.6, room = wide - names - size * 3.2;
  words.forEach((word, i) => {
    const chance = mix(word.alone, word.sourced, shift), grow = step === 1 ? ramp(s, 0.2 + i * 0.2, 1 + i * 0.2) : 1;
    const ry = from + i * row, chosen = picked > 0 && i === winner;
    const hue = chosen ? (winner ? LIME : APRICOT) : LAVENDER;
    c.globalAlpha = picked && !chosen && !(step === 2 && i === 1) ? 0.45 : 1;
    write(c, word.name, left, ry, size, font, chosen ? hue : WHITE, "left");
    c.fillStyle = hue;
    c.beginPath();
    c.roundRect(left + names, ry - row * 0.22, Math.max(4, (chance / 100) * room * grow), row * 0.44, 5);
    c.fill();
    write(c, `${Math.round(chance * grow)}%`, left + names + Math.max(4, (chance / 100) * room * grow) + 10, ry, size, font, chosen ? hue : WHITE, "left");
    c.globalAlpha = 1;
  });
  const note = step === 1 ? "chance of coming next (made-up numbers)" : step === 2 ? "Most likely, but not true" : "Now likely, and true";
  c.globalAlpha = step === 1 ? 1 : step === 2 ? ramp(s, 1.2, 1.8) : ramp(s, 3, 3.6);
  write(c, note, left, h * 0.92, size + (step === 1 ? 0 : 5), font, step === 1 ? GREY : step === 2 ? APRICOT : LIME, "left");
  c.globalAlpha = 1;
};

/** Every phone as a dot, and below them how many call in each moment. t is the time in the story. */
export const crowd = ({ c, w, h, font }: Pick<Frame, "c" | "w" | "h"> & { font: string }, run: Retries | undefined, t: number) => {
  const size = clamp(w / 640) * 6 + 13, across = 50, rows = PHONES / across;
  const left = w * 0.06, wide = w * 0.88, top = h * 0.17, gap = wide / across, tall = (h * 0.42) / rows, r = Math.min(gap, tall) * 0.36;
  let served = 0;
  for (let i = 0; i < PHONES; i++) {
    const last = run?.calls[i].findLast((l) => l.at <= t), x = left + ((i % across) + 0.5) * gap, y = top + (Math.floor(i / across) + 0.5) * tall;
    if (last?.ok) served++;
    // A refused phone lights up for a moment, and then waits.
    const flash = last && !last.ok ? 1 - clamp((t - last.at) / 0.45) : 0;
    c.globalAlpha = last?.ok ? 1 : 0.4 + flash * 0.6;
    dot(c, x, y, r * (1 + flash * 0.25), last?.ok ? LIME : flash ? APRICOT : LAVENDER);
  }
  c.globalAlpha = 1;
  const isDown = !run || run.down.some(([a, b]) => t >= a && t < b);
  write(c, `${served.toLocaleString("en")} of ${PHONES.toLocaleString("en")} answered`, left, h * 0.08, size + 3, font, served === PHONES ? LIME : WHITE, "left");
  write(c, isDown ? "Service down" : "Service up", left + wide, h * 0.08, size + 1, font, isDown ? APRICOT : LIME, "right");

  const floor = h * 0.9, high = h * 0.22, X = (s: number) => left + (s / SHOWN) * wide, limit = floor - (BREAKS / PHONES) * high;
  for (const [a, b] of run?.down ?? []) {
    if (a >= t) continue;
    c.fillStyle = `${APRICOT}26`;
    c.fillRect(X(a), floor - high, X(Math.min(b, t, SHOWN)) - X(a), high);
  }
  run?.slots.forEach(({ called, answered }, i) => {
    if (!called || i * SLOT > t) return;
    const up = (n: number) => (n / PHONES) * high, bar = Math.max(1.5, (wide / run.slots.length) * 0.8);
    c.fillStyle = APRICOT;
    c.fillRect(X(i * SLOT), floor - up(called), bar, up(called));
    c.fillStyle = LIME;
    c.fillRect(X(i * SLOT), floor - up(answered), bar, up(answered));
  });
  line(c, [[left, limit], [left + wide, limit]], "#ffffff66", 1, [4, 5]);
  line(c, [[left, floor], [left + wide, floor]], "#ffffff40", 1.5);
  write(c, "dashed line: too many calls at once", left, h * 0.95, size - 1, font, GREY, "left");
  write(c, `${Math.min(t, SHOWN).toFixed(0)} s`, left + wide, h * 0.95, size - 1, font, GREY, "right");
};

const retry = (() => {
  const runs: Partial<Record<number, Retries>> = {};
  return (({ step, s, ...f }) => {
    if (step) runs[step] ??= tryAgain((["fixed", "longer", "random"] as const)[step - 1], 3);
    crowd(f, runs[step], s * 4.6);
  }) satisfies Draw as Draw;
})();

/** One story, and then each story with the build that answers it */
const match: Draw = ({ step, s, ...f }) => {
  const story = Math.max(0, step - 1);
  matchUp(f, { story, before: Math.max(0, story - 1), build: step ? story : undefined, found: step, s });
};

/** Testing from the top, until the bottom gives way */
const tower: Draw = ({ step, s, ...f }) => standing(f, { story: 0, held: [4, 3].slice(0, step), broken: step === 3, weeks: step, s });

/** More people come in, and the queue grows faster than the crowd. */
const shop: Draw = ({ step, s, ...f }) => preview(f, step, s);

export const lessonDrawings: Record<LessonVisual, Draw> = { descent, retrieval, halving, address, bottleneck, rootcause, nextword, retry, match, tower, shop };
