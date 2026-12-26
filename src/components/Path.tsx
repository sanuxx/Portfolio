"use client";
import { useRef } from "react";
import type { Invite } from "@/content/types";
import { clamp } from "@/lib/ease";
import { randomFrom } from "@/lib/random";
import { useCanvas } from "@/lib/useCanvas";

const WAVE = 1.15 * Math.PI * 2;
/** Where the line is, as shares of the drawing: s runs from 0 to 1. */
const wide = (s: number) => [s, 0.4 + Math.sin(s * WAVE) * 0.16];
const tall = (s: number) => [0.14 + Math.sin(s * WAVE) * 0.06, s];

const WHITE = "#f3f1ea", LIME = "#c9f03a", r = randomFrom(17), bell = () => r() + r() + r() - 1.5;
const thread = Array.from({ length: 900 }, () => ({ s: r(), x: bell(), y: bell(), size: 0.7 + r() ** 2 * 1.1, lime: r() < 0.2 }));

/** A loose thread straightens into the steps while you scroll. */
export function Path({ steps }: { steps: Invite["steps"] }) {
  const root = useRef<HTMLOListElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const head = useRef(0);
  const at = (i: number) => (i + 0.4) / steps.length;
  useCanvas(canvas, ({ c, w, h, t, dt, still }) => {
    const box = canvas.current!.getBoundingClientRect(), way = w < 760 ? tall : wide;
    const to = still ? 1 : clamp((innerHeight * 0.82 - box.top) / (box.height * 0.45 + innerHeight * 0.3));
    head.current = still ? 1 : head.current + (to - head.current) * (1 - Math.exp(-dt * 5));
    const p = head.current;
    const dot = (x: number, y: number, size: number, light: number, colour: string) => {
      c.globalAlpha = light;
      c.fillStyle = colour;
      c.beginPath();
      c.arc(x, y, size, 0, 7);
      c.fill();
    };
    // A loose thread that becomes a clear line where the visitor has been
    for (const d of thread) {
      const [x, y] = way(d.s), clear = clamp((p - d.s) * 9), far = (1 - clear) * Math.min(w, h) * 0.13;
      dot(x * w + d.x * far + Math.sin(t * 0.7 + d.s * 40) * far * 0.12, y * h + d.y * far + Math.cos(t * 0.6 + d.s * 50) * far * 0.12, d.size, 0.3 + clear * 0.65, d.lime ? LIME : WHITE);
    }
    steps.forEach((_, i) => {
      const lit = p >= at(i), [x, y] = way(at(i));
      root.current!.children[i].toggleAttribute("data-lit", lit);
      c.globalAlpha = 1;
      c.fillStyle = "#000";
      c.beginPath();
      c.arc(x * w, y * h, 13, 0, 7);
      c.fill();
      dot(x * w, y * h, lit ? 7 : 4, lit ? 1 : 0.5, lit ? LIME : WHITE);
    });
    c.globalAlpha = 1;
  });
  return (
    <section className="path" aria-labelledby="path-title">
      <h2 id="path-title">Then <em>what?</em></h2>
      <div className="path-room">
        <canvas ref={canvas} aria-hidden="true" />
        <ol ref={root}>
          {steps.map((s, i) => {
            const [x, y] = wide(at(i)), [px, py] = tall(at(i)), share = (n: number) => `${(n * 100).toFixed(2)}%`;
            return <li key={s.title} style={{ "--x": share(x), "--y": share(y), "--px": share(px), "--py": share(py) } as React.CSSProperties}><h3>{s.title}</h3><p>{s.text}</p></li>;
          })}
        </ol>
      </div>
    </section>
  );
}
