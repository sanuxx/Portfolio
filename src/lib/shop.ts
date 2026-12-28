import { clamp, ramp } from "./ease";
import { APRICOT, dot, GREY, LIME, line, mix, WHITE, write } from "./lessonVisuals";
import type { Frame } from "./useCanvas";

/** A tea shop where a cup takes one minute on average. People come at random moments, and each cup takes a random time.
 *  come and serve are people a minute. wait is the average, in minutes, from the usual formulas (M/M/1, and M/M/2 for two counters). */
export type Day = { come: number; serve: number; counters: number; wait: number };
const alone = (come: number, serve = 1): Day => ({ come, serve, counters: 1, wait: come / serve / (serve - come) });
export const levels = [0.5, 0.8, 0.9, 0.95].map((p) => alone(p));
export const faster = alone(0.95, 1.1), fewer = alone(0.8);
export const two: Day = { come: 0.95, serve: 1, counters: 2, wait: 0.475 ** 2 / (1 - 0.475 ** 2) };
/** How much of the time each counter is busy */
export const busy = ({ come, serve, counters }: Day) => come / serve / counters;
/** People waiting, on average (Little's law) */
const usual = (d: Day) => d.come * d.wait;
export const minutes = (wait: number) => (wait < 0.95 ? `${Math.round(wait * 60)} seconds` : `${Math.round(wait)} ${Math.round(wait) === 1 ? "minute" : "minutes"}`);

/** place is the spot in the queue, from 0. At a counter, there goes from 0 to 1, and gone does when the cup is ready. */
type Person = { place: number; left: number; counter: number; there: number; gone: number; come: number };
const person = (place: number): Person => ({ place, left: 0, counter: -1, there: 0, gone: 0, come: 0 });

/** The shop, minute by minute. The queue is kept near its average, so that the picture agrees with the number. */
export function shop() {
  const RATE = 3, pause = (rate: number) => -Math.log(1 - Math.random()) / rate;
  let queue: Person[] = [], served: Person[] = [], day = levels[0], next = 0, rush = 0, settled = false;
  const step = (m: number) => {
    const goal = usual(day);
    next -= m;
    if (next <= 0) {
      next += pause(day.come);
      if (queue.length < goal * 1.4 + 2) queue.push(person(queue.length + 2));
    }
    for (const p of served) if (!p.gone && (p.left -= m) <= 0) p.gone = 0.01;
    for (let k = 0; k < day.counters; k++) {
      if (served.some((p) => p.counter === k && !p.gone) || !queue.length) continue;
      const p = queue.shift()!;
      served.push({ ...p, counter: k, left: pause(day.serve) });
    }
  };
  return {
    change(to: Day) {
      day = to;
      settled = false;
    },
    tick({ dt, still }: Frame) {
      const goal = Math.round(usual(day));
      if (still) {
        queue = Array.from({ length: goal }, (_, i) => ({ ...person(i), come: 1 }));
        served = Array.from({ length: day.counters }, (_, counter) => ({ ...person(0), counter, there: 1, come: 1 }));
        return { queue, served };
      }
      // More people come in one after the other. A queue that is too long is served at a faster pace, like a film that is sped up.
      const n = queue.length;
      if (!settled && n < goal && (rush += dt) > 0.09) {
        rush = 0;
        queue.push(person(n + 2));
      }
      if (n === goal || (goal < 2 && n < 2)) settled = true;
      const pace = !settled && n > goal ? (day.counters > 1 ? 9 : 36) : n < goal * 0.6 - 1 ? 0 : RATE;
      if (pace) for (let i = 0; i < 6; i++) step((dt * pace) / 6);
      else if (settled) settled = false;
      const ease = Math.min(1, dt * 9);
      queue.forEach((p, i) => { p.place += (i - p.place) * ease; p.come = Math.min(1, p.come + dt * 5); });
      for (const p of served) { p.there += (1 - p.there) * Math.min(1, dt * 14); p.come = Math.min(1, p.come + dt * 5); if (p.gone) p.gone += dt * 6; }
      served = served.filter((p) => p.gone < 1);
      return { queue, served };
    },
  };
}

type People = { queue: Person[]; served: Person[] };
/** reach is how far the line has been drawn, and at the point on it: how busy, and the minutes of waiting. */
export const drawShop = ({ c, w, h, font }: Pick<Frame, "c" | "w" | "h"> & { font: string }, { queue, served }: People, { day, reach, at }: { day: Day; reach: number; at: { busy: number; wait: number } }) => {
  const size = clamp(w / 640) * 6 + 13, left = w * 0.06, right = w * 0.94, gap = size * 1.36, r = gap * 0.34, bw = size * 2.9, bh = size * 2, top = h * 0.19, from = left + bw + gap, each = Math.floor((right - from - r) / gap) + 1, calm = day.wait < 2, hot = day.wait > 10, hue = hot ? APRICOT : calm && day.counters > 1 ? LIME : WHITE;
  const spot = (place: number) => {
    const col = place % each, row = Math.floor(place / each), turn = Math.max(0, col - (each - 1));
    return [from + Math.min(col, each - 1) * gap * (1 - turn), top + bh / 2 + (row + turn) * gap * 1.12];
  };
  write(c, `Average wait: ${minutes(day.wait)}`, left, h * 0.08, size + 6, font, hue, "left");
  for (let k = 0; k < day.counters; k++) {
    c.strokeStyle = LIME;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(left, top + k * bh * 1.25, bw, bh, 8);
    c.stroke();
  }
  for (const p of queue) {
    const [x, y] = spot(Math.max(0, p.place));
    c.globalAlpha = p.come;
    dot(c, x, y, r, WHITE);
  }
  for (const p of served) {
    const [x, y] = spot(0);
    c.globalAlpha = p.come * (1 - clamp(p.gone));
    dot(c, mix(x, left + bw / 2, p.there), mix(y, top + bh / 2 + p.counter * bh * 1.25, p.there) - p.gone * bh * 0.4, r * mix(1, 1.25, p.there), p.there > 0.5 ? LIME : WHITE);
  }
  c.globalAlpha = 1;

  // Waiting against how busy
  const TOP = 21, gx = left + size * 1.6, gy = h * 0.55, gw = right - gx - size, gh = h * 0.33, X = (p: number) => gx + p * gw, Y = (m: number) => gy + gh - (m / TOP) * gh;
  line(c, [[gx, gy], [gx, gy + gh], [gx + gw, gy + gh]], "#ffffff50", 1.5);
  for (const m of [10, 20]) {
    line(c, [[gx, Y(m)], [gx + gw, Y(m)]], "#ffffff1c", 1);
    write(c, `${m}`, gx - size * 0.5, Y(m), size - 2, font, GREY, "right");
  }
  write(c, "Minutes of waiting", gx, gy - size * 1.1, size - 1, font, GREY, "left");
  for (const p of [0, 0.5, 1]) write(c, `${p * 100}%`, X(p), gy + gh + size * 1.1, size - 1, font, GREY);
  write(c, "How busy", X(0.25), gy + gh + size * 1.1, size - 1, font, GREY);
  line(c, Array.from({ length: 101 }, (_, i) => { const p = (i / 100) * reach; return [X(p), Y(p / (1 - p))]; }), day.counters > 1 ? "#faf9f766" : WHITE, 3);
  const px = X(at.busy), py = Y(at.wait);
  dot(c, px, py, r * 1.3, hot ? APRICOT : LIME);
  write(c, `${Math.round(busy(day) * 100)}% ${day.counters > 1 ? "each" : "busy"}`, px - size, py - size * 1.2, size + 1, font, hot ? APRICOT : LIME, "right");
};

/** The small picture on the Learn page: each step lets more people in. */
export const preview = (f: Frame & { font: string }, step: number, s: number) => {
  const day = levels[step], before = levels[Math.max(0, step - 1)], k = step ? ramp(s, 0, 1) : 1, n = Math.round(usual(day)), had = step ? Math.round(usual(before)) : 0, p = mix(busy(before), busy(day), k);
  const queue = Array.from({ length: n }, (_, i) => ({ ...person(i), come: i < had ? 1 : ramp(s, (i - had) * 0.08, (i - had) * 0.08 + 0.25) }));
  drawShop(f, { queue, served: [{ ...person(0), counter: 0, there: 1, come: 1 }] }, { day, reach: p, at: { busy: p, wait: p / (1 - p) } });
};
