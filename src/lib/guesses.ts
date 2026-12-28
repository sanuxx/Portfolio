import { clamp, ramp } from "./ease";
import { APRICOT, dot, GREY, LIME, mix, WHITE, write } from "./lessonVisuals";
import { randomFrom } from "./random";
import type { Frame } from "./useCanvas";

/** Two ideas, each a tower of guesses from the bottom to the top. sure is out of 10, and one guess is wrong. */
export const towers = [
  {
    ask: "An app for sharing leftover dinner stands on five guesses, and one is wrong. Each test takes a week. Which do you test first?",
    guesses: [["Neighbours will eat it", 3], ["They will come back", 4], ["Someone will pay", 4], ["We can build it", 9], ["It works in every city", 2]] as [string, number][],
    wrong: 0,
    found: "Nothing was built on it yet, so nothing else fell.",
  },
  {
    ask: "Now an app that shows parents where the school bus is. One guess is wrong again. Look at how sure you are, too.",
    guesses: [["Parents want to know", 9], ["Drivers will share it", 3], ["Phones have a signal", 6], ["Schools will pay", 4], ["Every school joins", 2]] as [string, number][],
    wrong: 1,
    found: "The bottom guess was almost certain, so the one above it was the one to test.",
  },
];

const ACROSS = 28, DOWN = 5, FLOOR = 0.86, TALL = 0.13, LEFT = 0.06, WIDE = 0.64;
const loose = (() => {
  const r = randomFrom(6);
  return Array.from({ length: ACROSS * DOWN * 5 }, () => ({ late: r(), x: r() - 0.5, heap: r() }));
})();
/** Which guess is at this height of the picture? */
export const guessAt = (y: number) => Math.floor((FLOOR - y) / TALL);

/** s is the time since the last choice. held has the guesses that passed a test, and the last of them is the newest. */
export const tower = ({ c, w, h, font }: Pick<Frame, "c" | "w" | "h"> & { font: string }, { story, held, broken, weeks, s }: { story: number; held: number[]; broken: boolean; weeks: number; s: number }) => {
  const { guesses, wrong } = towers[story], size = clamp(w / 640) * 6 + 13, left = w * LEFT, wide = w * WIDE, tall = h * TALL, floor = h * FLOOR, gx = wide / ACROSS, gy = (tall * 0.94) / DOWN, r = Math.min(gx, gy) * 0.34, fresh = !weeks;
  guesses.forEach(([text, sure], k) => {
    const falls = broken && k >= wrong, top = floor - (k + 1) * tall, came = fresh ? ramp(s, k * 0.18, k * 0.18 + 0.35) : 1, drop = (1 - came) * -h * 0.12;
    const good = held.includes(k) ? (k === held.at(-1) && !broken ? ramp(s, 0.1, 0.5) : 1) : 0, bad = falls && k === wrong ? ramp(s, 0, 0.35) : 0, begins = 0.55 + (k - wrong) * 0.07;
    for (let i = 0; i < ACROSS * DOWN; i++) {
      const col = i % ACROSS, row = Math.floor(i / ACROSS), edge = !col || !row || col === ACROSS - 1 || row === DOWN - 1, me = loose[k * ACROSS * DOWN + i];
      let x = left + (col + 0.5) * gx, y = top + (row + 0.5) * gy + drop, alpha = came * (edge ? 0.95 : 0.1);
      const t = falls ? Math.max(0, s - begins - me.late * 0.3) : 0;
      if (t) {
        const under = floor - wrong * tall - r - me.heap * tall * 0.5;
        x += me.x * w * 0.08 * clamp(t * 1.4);
        y = Math.min(Math.max(y, under), y + h * 1.7 * t * t);
        alpha = mix(alpha, 0.4, clamp(t * 2));
      }
      const hue = bad > 0.5 ? APRICOT : good > 0.5 ? LIME : WHITE;
      c.globalAlpha = alpha;
      dot(c, x, y, r, hue);
    }
    c.globalAlpha = came * (falls ? 1 - ramp(s, begins - 0.1, begins + 0.2) : 1);
    write(c, text, left + wide / 2, top + tall * 0.48 + drop, size, font);
    // How sure we are: this many dots of ten
    for (let i = 0; i < 10; i++) {
      const full = i < sure;
      c.globalAlpha = came * (full ? 1 : 0.35) * (falls ? 0.35 : 1);
      dot(c, w * 0.85 + ((i % 5) - 2) * size * 0.62, top + tall * 0.48 + (i < 5 ? -0.32 : 0.32) * size, full ? size * 0.22 : size * 0.1, WHITE);
    }
    c.globalAlpha = 1;
  });
  write(c, `${weeks} ${weeks === 1 ? "week" : "weeks"} spent`, left, h * 0.09, size + 2, font, broken ? (weeks === 1 ? LIME : APRICOT) : WHITE, "left");
  write(c, "How sure?", w * 0.85, h * 0.15, size - 1, font, GREY);
};
