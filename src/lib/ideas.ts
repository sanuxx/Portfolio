import type { LessonVisual } from "@/content/library";
import { builds, match as matchUp, stories } from "./builds";
import { clamp, ramp } from "./ease";
import { guessAt, tower as standing, towers } from "./guesses";
import { APRICOT, asks, crowd, dot, GREY, LAVENDER, lessonDrawings, LIME, line, mix, pipe, WHITE, write } from "./lessonVisuals";
import { type Retries, retry as tryAgain, type Rule, SHOWN } from "./retries";
import { busy, type Day, drawShop, faster, fewer, levels, minutes, shop as openShop, two } from "./shop";
import type { Frame } from "./useCanvas";

/** One idea that answers to the visitor. The page shows its words and buttons, and draws it many times a second. */
export type Play = {
  /** What is happening, or what to do next. Also what a screen reader says. It can change while the picture moves. */
  say: string;
  buttons: { label: string; press: () => void }[];
  sliders?: { label: string; min: number; max: number; value: number; set: (value: number) => void }[];
  /** The point has been made, so the line to remember appears. */
  done: boolean;
  draw: (f: Frame & { font: string }) => void;
  /** A touch on the picture, in shares of its width and height */
  tap?: (x: number, y: number) => void;
};

/** Seconds since the last press. A still picture shows how things end. */
const stopwatch = () => {
  let s = 0;
  return { restart: () => void (s = 0), tick: (f: Frame) => (s = f.still ? 99 : s + f.dt) };
};

/** Requests are followed one by one, because the visitor can change the rates at any time. */
const bottleneck = (): Play => {
  const DAY = 3.6, ROWS = 6, MOST = 110;
  const names = ["Ask", "Approve", "Do"], start = [12, 4, 10], gates = [...start], shown = [...start];
  let dots: { x: number; lane: number; gate: number }[] = [], count = 0, entry = 0, ready = [0, 0, 0];
  const move = (dt: number, w: number, stops: number[], gap: number) => {
    const speed = w * 0.24;
    gates.forEach((g, i) => (shown[i] += (g - shown[i]) * Math.min(1, dt * 7)));
    entry += (dt * gates[0]) / DAY;
    while (entry >= 1) {
      entry--;
      if (dots.length < MOST) dots.push({ x: -10, lane: (((count++ * 5) % ROWS) / (ROWS - 1)) * 2 - 1, gate: 0 });
    }
    const rank = [0, 0, 0];
    ready = ready.map((r, i) => Math.min(1, r + (dt * gates[i]) / DAY));
    for (const d of dots) {
      if (d.gate > 2) {
        d.x += speed * dt;
        continue;
      }
      const end = stops[d.gate] - (rank[d.gate] / ROWS) * gap;
      d.x = Math.max(d.x, Math.min(d.x + speed * dt, end));
      if (!rank[d.gate] && d.x >= stops[d.gate] - 0.5 && ready[d.gate] >= 1) ready[d.gate++]--;
      else rank[d.gate]++;
    }
    dots = dots.filter((d) => d.x < w + 10);
  };
  let warm = false;
  const least = () => Math.min(...gates);
  return {
    get say() {
      if (least() >= 10) return `That was the one. Now ${least()} a day are finished.`;
      if (gates[1] > start[1]) return `Better: ${least()} a day are finished. Keep going.`;
      if (gates[0] > start[0]) return "More come in, the pile grows, and still only 4 a day are finished.";
      if (gates[2] > start[2]) return "Nothing changed: still 4 a day are finished.";
      return "12 requests arrive each day, but only 4 are finished. Drag to widen a part.";
    },
    buttons: [],
    get sliders() {
      return names.map((label, i) => ({ label, min: start[i], max: 24, value: gates[i], set: (v: number) => void (gates[i] = v) }));
    },
    get done() {
      return least() >= 10;
    },
    draw(f) {
      const { c, w, h, font } = f;
      const p = pipe(w, h, shown);
      // Starts with a pile, and a still picture shows a few days at once.
      for (let i = warm && !f.still ? 0 : 160; i > 0; i--) move(0.05, w, p.stops, p.r * 2.5);
      warm = true;
      move(f.dt, w, p.stops, p.r * 2.5);
      p.draw(c);
      const waiting = [0, 1, 2].map((g) => dots.filter((d) => d.gate === g && d.x < p.stops[g] - 1 && d.x > p.stops[g] - p.r * 30).length);
      dots.forEach((d) => {
        const near = d.gate < 3 && gates[d.gate] === least() && waiting[d.gate] > 5 && d.x > p.stops[d.gate] - (dots.filter((o) => o.gate === d.gate).length / ROWS + 1) * p.r * 2.5;
        dot(c, d.x, p.cy + d.lane * p.half(d.x) * 0.94, p.r, d.gate > 2 ? LIME : near ? APRICOT : LAVENDER);
      });
      names.forEach((name, i) => {
        const hue = gates[i] === least() ? APRICOT : gates[i] > start[i] ? LIME : WHITE;
        write(c, name, p.at[i] * w, p.cy + p.tall + p.size * 2.1, p.size + 2, font, hue);
        write(c, `up to ${gates[i]} a day`, p.at[i] * w, p.cy + p.tall + p.size * 3.5, p.size - 1, font, hue === WHITE ? GREY : hue);
      });
      write(c, `Finished: ${least()} a day`, w / 2, h * 0.1, p.size + 6, font, least() >= 10 ? LIME : APRICOT);
    },
  };
};

const rootcause = (): Play => {
  const clock = stopwatch();
  let step = 0, depth = 0;
  const go = (to: number) => () => {
    step = to;
    if (to === 2) depth++;
    clock.restart();
  };
  const why = () => ({ label: depth ? "Why?" : "Ask why", press: go(2) });
  return {
    get say() {
      if (step === 0) return "A report is late again. What would you do?";
      if (step === 1) return "It went out this time. But nothing underneath has changed, so the crack opens again.";
      if (step === 3) return "One change at the bottom, and everything above it is mended.";
      return ["Because the numbers came late.", "Because someone copies them by hand.", "Because two systems share no data. This is something you can change."][depth - 1];
    },
    get buttons() {
      if (step === 0) return [why(), { label: "Work late", press: go(1) }];
      if (step === 3) return [];
      return [depth < 3 ? why() : { label: "Connect the systems", press: go(3) }];
    },
    get done() {
      return step === 3;
    },
    draw(f) {
      const s = clock.tick(f);
      lessonDrawings.rootcause({ ...f, step, s: step === 1 ? Math.min(s, 4.9) : s, at: depth - 1 + clamp(s / 1.1) });
    },
  };
};

const nextword = (): Play => {
  const clock = stopwatch();
  let guess = "", sourced = false;
  return {
    get say() {
      if (sourced) return "With a source in front of it, the true word is now the likely one.";
      if (!guess) return "The capital of Australia is... which word will this AI choose?";
      if (guess === "Sydney") return "You guessed it. But the capital is Canberra, and the sentence sounds just as sure.";
      return `This AI chose Sydney, which is written about more often. ${guess === "Canberra" ? "You were right about the capital, and it was not." : "The capital is Canberra."}`;
    },
    get buttons() {
      if (sourced) return [];
      if (guess) return [{ label: "Give it a source", press: () => { sourced = true; clock.restart(); } }];
      return ["Sydney", "Canberra", "Melbourne"].map((label) => ({ label, press: () => { guess = label; clock.restart(); } }));
    },
    get done() {
      return sourced;
    },
    draw(f) {
      const s = clock.tick(f);
      const [step, from] = sourced ? [3, 0] : !guess ? [0, 0] : s < 2 ? [1, 0] : [2, 2];
      lessonDrawings.nextword({ ...f, step, s: s - from });
    },
  };
};

/** Only the ground near the ball is known, as it is for a model in training. */
const descent = (): Play => {
  const best = 0.64, error = (x: number) => 0.1 + (x - best) ** 2 * 2.35;
  let x = 0.08, seen = [x, x], shown = x, moves = 0, last = 0;
  const done = () => Math.abs(x - best) < 0.05;
  const step = (way: number) => () => {
    const downhill = Math.sign(best - x) === way, before = error(x);
    x = Math.min(0.97, Math.max(0.03, x + way * (downhill ? Math.abs(best - x) * 0.4 : 0.07)));
    seen = [Math.min(seen[0], x), Math.max(seen[1], x)];
    last = Math.sign(error(x) - before);
    moves++;
  };
  return {
    get say() {
      if (done()) return `Good enough, after ${moves} small steps. Nobody told it where the bottom was.`;
      if (!moves) return "The higher the ball, the bigger the mistake. Which way is down?";
      return last < 0 ? "A smaller mistake. Feel the slope, and step again." : "That was uphill, so the mistake grew. Try the other way.";
    },
    get buttons() {
      return done() ? [] : [{ label: "← Step left", press: step(-1) }, { label: "Step right →", press: step(1) }];
    },
    get done() {
      return done();
    },
    draw({ c, w, h, dt, font, still }) {
      shown = still ? x : shown + (x - shown) * Math.min(1, dt * 6);
      const size = clamp(w / 640) * 6 + 14, X = (v: number) => w * (0.08 + v * 0.84), Y = (l: number) => h * (0.86 - l * 0.72);
      for (let i = 0; i < 80; i++) {
        const v = i / 80, known = done() ? 1 : 1 - ramp(Math.max(seen[0] - v, v - seen[1]), 0.07, 0.14);
        c.globalAlpha = known;
        if (known) line(c, [[X(v), Y(error(v))], [X(v + 0.0128), Y(error(v + 0.0128))]], WHITE, 3);
      }
      c.globalAlpha = 1;
      const bx = X(shown), by = Y(error(shown)), slope = 2 * (shown - best) * 2.35, hue = done() ? LIME : last > 0 ? APRICOT : LAVENDER;
      if (!done()) line(c, [[X(shown - 0.1), Y(error(shown) - slope * 0.1)], [X(shown + 0.1), Y(error(shown) + slope * 0.1)]], LIME, 2, [5, 6]);
      line(c, [[bx, by], [bx, Y(0)]], `${APRICOT}88`, 2, [4, 6]);
      dot(c, bx, by - 13, 13, hue);
      write(c, `Mistake: ${Math.round((error(shown) - 0.1) * 100)}`, w / 2, h * 0.1, size + 6, font, hue === LAVENDER ? WHITE : hue);
    },
  };
};

const retrieval = (): Play => {
  const clock = stopwatch();
  let asked = -1, answered = false;
  return {
    get say() {
      if (answered) return "The answer is written from those passages, so you can check where it came from.";
      if (asked < 0) return "Every dot is a piece of text. Ask something.";
      return `It landed near ${asks[asked].near}, although it never used that word.`;
    },
    get buttons() {
      if (answered) return [];
      if (asked >= 0) return [{ label: "Answer from these", press: () => { answered = true; clock.restart(); } }];
      return asks.map((a, i) => ({ label: a.text, press: () => { asked = i; clock.restart(); } }));
    },
    get done() {
      return answered;
    },
    draw(f) {
      const s = clock.tick(f);
      lessonDrawings.retrieval({ ...f, step: answered ? 3 : asked < 0 ? 1 : 2, s, at: Math.max(0, asked) });
    },
  };
};

const halving = (): Play => {
  const count = 31, middle = count >> 1;
  // Never the first middle one, or there would be nothing to see.
  let target = Math.floor(Math.random() * (count - 1));
  if (target >= middle) target++;
  let lo = 0, hi = count - 1, checked = -1, checks = 0, again = false;
  const fade = Array.from({ length: count }, () => 1);
  const check = (i: number) => {
    if (checked === target) return;
    again = i < lo || i > hi;
    if (again) return;
    checked = i;
    checks++;
    if (i < target) lo = i + 1;
    else if (i > target) hi = i - 1;
    else lo = hi = i;
  };
  return {
    get say() {
      if (checked === target) return checks <= 5 ? `Found in ${checks} ${checks === 1 ? "check. Lucky!" : "checks, out of 31 bars."}` : `Found in ${checks} checks. Always choosing the middle takes five at most.`;
      if (again) return "That one is already ruled out. Tap a bright bar.";
      if (checked < 0) return "31 bars, short to tall. One is the hidden one. Tap a bar to check it.";
      return `Too ${checked < target ? "short" : "tall"}. ${hi - lo + 1} ${hi === lo ? "bar is" : "bars are"} left.`;
    },
    get buttons() {
      return checked === target ? [] : [{ label: "Check the middle one", press: () => check((lo + hi) >> 1) }];
    },
    get done() {
      return checked === target;
    },
    tap: (x) => {
      const i = Math.floor(((x - 0.06) / 0.88) * count);
      if (i >= 0 && i < count) check(i);
    },
    draw({ c, w, h, dt, font, still, pointer }) {
      const size = clamp(w / 640) * 6 + 14, gap = (w * 0.88) / count, found = checked === target;
      const over = pointer && !found ? Math.floor((pointer.x - w * 0.06) / gap) : -1;
      for (let i = 0; i < count; i++) {
        const open = i >= lo && i <= hi, tall = h * (0.12 + (i / count) * 0.6);
        fade[i] = still ? (open ? 1 : 0.16) : fade[i] + ((open ? 1 : 0.16) - fade[i]) * Math.min(1, dt * 6);
        c.globalAlpha = i === checked ? 1 : fade[i];
        c.fillStyle = found && i === target ? LIME : i === checked ? APRICOT : open && i === over ? LAVENDER : WHITE;
        c.beginPath();
        c.roundRect(w * 0.06 + i * gap, h * 0.9 - tall, gap * 0.66, tall, Math.min(6, gap * 0.3));
        c.fill();
      }
      c.globalAlpha = 1;
      write(c, checks ? `${checks} ${checks === 1 ? "check" : "checks"}` : "Where is it?", w * 0.06, h * 0.1, size + 6, font, found ? LIME : WHITE, "left");
    },
  };
};

const address = (): Play => {
  const clock = stopwatch();
  let step = 0;
  return {
    get say() {
      return [
        "You type example.com. Your device asks a helper, called a resolver, where that is.",
        "The resolver asks the name servers, who look after the names.",
        "Back comes a number: the address of the right computer.",
        "Now your device can go straight there and ask for the page.",
      ][step];
    },
    get buttons() {
      return step > 2 ? [] : [{ label: ["Look it up", "Bring back the number", "Visit the website"][step], press: () => { step++; clock.restart(); } }];
    },
    get done() {
      return step === 3;
    },
    draw(f) {
      lessonDrawings.address({ ...f, step, s: clock.tick(f) });
    },
  };
};

const retry = (): Play => {
  const FASTER = 2.5, clock = stopwatch();
  let rule: Rule | undefined, run: Retries | undefined, t = 0, spread = false;
  const choose = (to: Rule) => () => {
    rule = to;
    run = tryAgain(to, Math.floor(Math.random() * 1e9));
    t = 0;
    clock.restart();
  };
  const over = () => Boolean(run) && t >= (run!.end ?? SHOWN);
  return {
    get say() {
      if (!run) return "1,000 phones lost the same service. It will be back in two seconds. How should they try again?";
      if (!over()) return { fixed: "Everyone tries again every second, at the same moment.", longer: "Everyone waits one second, then two, then four, then eight.", random: "Everyone waits longer each time, but each phone picks its own moment." }[rule!];
      if (run.end) return `Everyone has an answer after ${Math.round(run.end)} seconds. The same phones, only spread out.`;
      return `After ${SHOWN} seconds, ${run.served ? `only ${run.served} have` : "nobody has"} an answer. ${rule === "fixed" ? "Each time it stands up, they knock it over." : "Fewer waves, but they still arrive together."}`;
    },
    buttons: [{ label: "Every second", press: choose("fixed") }, { label: "Longer each time", press: choose("longer") }, { label: "Longer and random", press: choose("random") }],
    get done() {
      return (spread ||= rule === "random" && over());
    },
    draw(f) {
      const s = clock.tick(f);
      t = run ? Math.min(SHOWN, s * FASTER) : 0;
      crowd(f, run, t);
    },
  };
};

const match = (): Play => {
  const clock = stopwatch();
  let story = 0, before = 0, build: number | undefined, tries = 0, tried: number[] = [];
  const right = () => build === stories[story].answer;
  const all = () => right() && story === stories.length - 1;
  const choose = (to: number) => () => {
    build = to;
    before = story;
    tried = [...tried, to];
    tries++;
    clock.restart();
  };
  const onward = () => {
    before = story++;
    build = undefined;
    tried = [];
    clock.restart();
  };
  return {
    get say() {
      return build === undefined ? stories[story].ask : stories[story].says[build];
    },
    get buttons() {
      if (all()) return [];
      if (right()) return [{ label: "Next story", press: onward }];
      return builds.flatMap((b, i) => (tried.includes(i) ? [] : [{ label: b.button, press: choose(i) }]));
    },
    get done() {
      return all();
    },
    draw(f) {
      matchUp(f, { story, before, build, found: story + (right() ? 1 : 0), tries, s: clock.tick(f) });
    },
  };
};

const tower = (): Play => {
  const clock = stopwatch();
  let story = 0, held: number[] = [], broken = false, weeks = 0, finished = false;
  const start = (which: number) => () => {
    story = which;
    held = [];
    broken = false;
    weeks = 0;
    clock.restart();
  };
  const test = (k: number) => {
    if (broken || held.includes(k)) return;
    weeks++;
    broken = k === towers[story].wrong;
    if (!broken) held = [...held, k];
    else if (story === towers.length - 1) finished = true;
    clock.restart();
  };
  return {
    get say() {
      const { ask, guesses, wrong, found } = towers[story];
      if (broken) {
        if (weeks === 1) return `Found in one week. ${found}`;
        const lost = held.filter((k) => k > wrong).length;
        return `“${guesses[wrong][0]}” was the wrong one. It took ${weeks} weeks to find out${lost ? `, and ${lost === 1 ? "one guess you had tested" : `${lost} guesses you had tested`} fell with it.` : "."}`;
      }
      if (!weeks) return ask;
      return `“${guesses[held.at(-1)!][0]}” holds. ${held.at(-1)! > wrong ? "But does everything below it?" : "What stands on it could still be wrong."}`;
    },
    get buttons() {
      if (!broken) return towers[story].guesses.map(([label], k) => ({ label, press: () => test(k), k })).filter(({ k }) => !held.includes(k)).reverse();
      const again = weeks > 1 ? [{ label: "Try another order", press: start(story) }] : [];
      return story < towers.length - 1 ? [{ label: "Next tower", press: start(story + 1) }, ...again] : again;
    },
    get done() {
      return finished;
    },
    tap: (_, y) => {
      const k = guessAt(y);
      if (k >= 0 && k < towers[story].guesses.length) test(k);
    },
    draw(f) {
      standing(f, { story, held, broken, weeks, s: clock.tick(f) });
    },
  };
};

const shop = (): Play => {
  const people = openShop();
  let day: Day = levels[0], tried: Day[] = [], reach = 0, at = { busy: busy(day), wait: day.wait };
  const go = (to: Day) => () => {
    day = to;
    if (!levels.includes(to)) tried = [...tried, to];
    people.change(to);
  };
  const says = new Map([
    [levels[0], "One person serves tea, busy half of the time. People wait 1 minute on average. Let more people in."],
    [levels[1], "80% busy, and the wait is 4 minutes. Still fine?"],
    [levels[2], "90% busy. Only a few more people, and the wait has more than doubled."],
    [levels[3], "95% busy. Five points more, and the wait doubled again. What would you do?"],
    [two, "The same people, and the queue is gone. Each counter is free half of the time, and that free time is what keeps the wait short."],
    [faster, `Only 10% faster, and the wait falls from 19 minutes to about ${Math.round(faster.wait)}. Near the edge, a little room does a lot.`],
    [fewer, `About one person in six gets no tea. For everyone else, the wait falls to ${minutes(fewer.wait)}.`],
  ]);
  const ways: [string, Day][] = [["Open a second counter", two], ["Serve 10% faster", faster], ["Let fewer people in", fewer]];
  return {
    get say() {
      return says.get(day)!;
    },
    get buttons() {
      const level = levels.indexOf(day);
      if (level >= 0 && level < levels.length - 1) return [{ label: "Let more people in", press: go(levels[level + 1]) }];
      return ways.filter(([, to]) => !tried.includes(to)).map(([label, to]) => ({ label, press: go(to) }));
    },
    get done() {
      return tried.length > 0;
    },
    draw(f) {
      const k = f.still ? 1 : Math.min(1, f.dt * 3.5), p = busy(day), far = Math.max(reach, levels.includes(day) ? p : 0);
      reach = mix(reach, far, k);
      at = { busy: mix(at.busy, p, k), wait: mix(at.wait, day.wait, k) };
      // While more people come in, the point stays on the line.
      if (levels.includes(day)) at = { busy: at.busy, wait: at.busy / (1 - at.busy) };
      drawShop(f, people.tick(f), { day, reach: levels.includes(day) ? at.busy : reach, at });
    },
  };
};

export const plays: Record<LessonVisual, () => Play> = { descent, retrieval, halving, address, bottleneck, rootcause, nextword, retry, match, tower, shop };
