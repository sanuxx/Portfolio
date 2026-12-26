"use client";
import { useMemo, useRef, useState } from "react";
import type { Invite } from "@/content/types";
import { randomFrom } from "@/lib/random";
import { useCanvas } from "@/lib/useCanvas";
import { AskLink } from "./AskLink";

const WHITE = "#f3f1ea", LIME = "#c9f03a";
const small = (s: string) => (/^[A-Z][a-z' ]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const list = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);

/** Visitors choose what they have. Their half of the ring closes up, and the other half answers. */
export function Halves({ gifts }: { gifts: Invite["gifts"] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const glow = useRef(gifts.map(() => [0, 0]));
  const dots = useMemo(() => {
    const r = randomFrom(31);
    return gifts.map(() => [0, 1].map(() => Array.from({ length: 90 }, () => ({ along: r(), off: (r() + r() - 1) * 0.034, size: 1 + r() ** 2 * 1.2, loose: r() * 2 - 1 }))));
  }, [gifts]);
  const redraw = useCanvas(canvas, ({ c, w, h, t, dt, still }) => {
    const n = gifts.length, R = Math.min(w, h) * 0.4, x = w / 2, y = h / 2, step = Math.PI / n;
    gifts.forEach((_, i) => {
      const on = picked.includes(i) ? 1 : 0, g = glow.current[i];
      g[0] = still ? on : g[0] + (on - g[0]) * (1 - Math.exp(-dt * 7));
      g[1] = still ? on : g[1] + ((on && g[0] > 0.8 ? 1 : 0) - g[1]) * (1 - Math.exp(-dt * 5));
      [-1, 1].forEach((side, s) => {
        // Both halves run from the top to the bottom, so a pair lies opposite each other.
        const k = g[s], begin = i * step + 0.03, long = step - 0.06;
        c.fillStyle = s ? LIME : WHITE;
        for (const d of dots[i][s]) {
          // Loose until it is chosen, then the dots close up into a line.
          const a = -Math.PI / 2 + side * (begin + d.along * long), r = R * (1 + d.off * (1 - k * 0.55) + d.loose * 0.07 * (1 - k) + Math.sin(t * 0.8 + d.along * 9 + i) * 0.006);
          c.globalAlpha = 0.28 + k * 0.72;
          c.beginPath();
          c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, d.size * (0.75 + k * 0.45), 0, 7);
          c.fill();
        }
      });
      if (g[1] < 0.01) return;
      // Dots that travel between the two
      const a = (i + 0.5) * step, dx = Math.sin(a) * R * 0.95, dy = -Math.cos(a) * R;
      for (let j = 0; j < 26; j++) {
        const p = (j / 26 + t * 0.035) % 1;
        c.globalAlpha = g[1] * (0.12 + Math.abs(p - 0.5) * 1.1);
        c.fillStyle = p > 0.5 ? LIME : WHITE;
        c.beginPath();
        c.arc(x - dx + 2 * dx * p, y + dy, 1.2, 0, 7);
        c.fill();
      }
    });
    c.globalAlpha = 1;
  });
  const toggle = (i: number) => {
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
    setTimeout(redraw, 30);
  };
  const last = picked.length ? gifts[picked.at(-1)!] : null;
  const start = picked.length ? `I can bring ${list(picked.map((i) => small(gifts[i].you)))}.\n\n` : "";
  return (
    <section className="halves" aria-labelledby="halves-title">
      <div className="halves-pick">
        <h2 id="halves-title">What do <em>you bring?</em></h2>
        <ul>{gifts.map((g, i) => <li key={g.you}><button type="button" aria-pressed={picked.includes(i)} onClick={() => toggle(i)} data-cursor>{g.you}</button></li>)}</ul>
        {last && <AskLink start={start} className="button">Put us together <span aria-hidden="true">→</span></AskLink>}
      </div>
      <div className="halves-ring">
        <canvas ref={canvas} aria-hidden="true" />
        <p aria-live="polite">{last ? <><span>You: {small(last.you)}</span><b>+</b><span>Me: {last.me}</span></> : <span>Pick what you have.</span>}</p>
      </div>
    </section>
  );
}
