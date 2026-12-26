"use client";
import { filesOnly } from "@/lib/hosting";
import { useActionState, useEffect, useRef, useState } from "react";
import { starLimits } from "@/content/contact";
import type { Star } from "@/content/types";
import { type StarState, sendStar } from "@/lib/stars";
import { useCanvas } from "@/lib/useCanvas";
import { AskLink } from "./AskLink";

const WHITE = "#f3f1ea", LIME = "#c9f03a";
/** Spreads the stars evenly. A star keeps its place when new ones arrive. */
const spot = (i: number) => ({ left: `${6 + ((0.32 + i * 0.7548777) % 1) * 88}%`, top: `${6 + ((0.2 + i * 0.5698403) % 1) * 88}%` });

/** Questions as stars. The first ones are Sanuga's own, the others come from visitors. */
export function Sky({ stars }: { stars: Star[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const falling = useRef(-1);
  const [at, setAt] = useState(0);
  const [state, action, pending] = useActionState<StarState, FormData>(sendStar, {}, "/research#sky");
  const answer = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.sent) falling.current = 0;
    if (state.sent || state.error) answer.current?.focus({ preventScroll: true });
  }, [state]);

  useCanvas(canvas, ({ c, w, h, t, dt, still }) => {
    const dot = (x: number, y: number, size: number, light: number, colour = WHITE) => {
      c.globalAlpha = light;
      c.fillStyle = colour;
      c.beginPath();
      c.arc(x, y, size, 0, 7);
      c.fill();
    };
    for (let i = 0; i < Math.min(700, (w * h) / 1500); i++) {
      const x = (i * 0.7548777 + 0.1) % 1, y = (i * 0.5698403 + 0.37) % 1, big = ((i * 0.618034) % 1) ** 6;
      dot(x * w, y * h, 0.6 + big * 1.1, 0.16 + big * 0.4 + (still ? 0 : Math.max(0, Math.sin(t * 0.7 + i * 2.4)) ** 6 * 0.5), i % 9 ? WHITE : LIME);
    }
    // Dotted lines join each question to the two nearest ones, like the network on the home page.
    const list = canvas.current!.parentElement!.querySelector<HTMLElement>(".sky-stars")!;
    const places = [...list.children].map((li) => ({ x: list.offsetLeft + (li as HTMLElement).offsetLeft, y: list.offsetTop + (li as HTMLElement).offsetTop }));
    places.forEach((a, i) => {
      const near = places.map((b, j) => ({ j, far: Math.hypot(a.x - b.x, a.y - b.y) })).filter((b) => b.j !== i).sort((p, q) => p.far - q.far).slice(0, 2);
      for (const { j, far } of near) {
        const chosen = i === at || j === at, many = Math.floor(far / 9);
        for (let k = 1; k < many; k++) {
          const p = (k + (still ? 0 : (t * 0.5) % 1)) / many;
          dot(a.x + (places[j].x - a.x) * p, a.y + (places[j].y - a.y) * p, 0.9, chosen ? 0.75 : 0.28, chosen ? LIME : WHITE);
        }
      }
    });
    // A new question crosses the sky.
    if (!still && falling.current >= 0) {
      falling.current += dt / 1.8;
      const p = falling.current;
      if (p > 1) falling.current = -1;
      else for (let i = 0; i < 40; i++) {
        const q = p - i * 0.006;
        if (q > 0) dot(w * (0.95 - q * 0.75), h * (0.1 + q * 0.3), 2.6 * (1 - i / 44), (1 - i / 40) * Math.sin(Math.PI * p), LIME);
      }
    }
    c.globalAlpha = 1;
  });

  const star = stars[at];
  return (
    <section id="sky" className="sky" aria-labelledby="sky-title">
      <canvas ref={canvas} aria-hidden="true" />
      <h2 id="sky-title">Every star <em>is a question.</em></h2>
      <ul className="sky-stars">
        {stars.map((s, i) => (
          <li key={`${i}-${s.question}`} style={spot(i)}>
            <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setAt(i)}><span className="sr-only">{s.question}</span></button>
          </li>
        ))}
      </ul>
      {star && (
        <div className="sky-question" key={at}>
          <h3 aria-live="polite">{star.question}</h3>
          <p>{star.name && <span>{star.name} asks.</span>} <AskLink about={star.question}>I have a thought <span aria-hidden="true">→</span></AskLink></p>
        </div>
      )}
      {filesOnly ? null : state.sent ? (
        <p ref={answer} tabIndex={-1} role="status" className="sky-sent">Your question is on its way up. It becomes a star once I have read it.</p>
      ) : (
        <form action={action} className="sky-form">
          <label htmlFor="star-question" className="sky-label">Add your star</label>
          <input id="star-question" name="question" required minLength={8} maxLength={starLimits.question} placeholder="What do you wonder about?" defaultValue={state.values?.question} autoComplete="off" />
          <input name="name" aria-label="Your first name, if you like" maxLength={starLimits.name} placeholder="First name (optional)" defaultValue={state.values?.name} autoComplete="given-name" />
          <button className="button" disabled={pending} data-cursor>{pending ? "Sending…" : "Send it up"}</button>
          <label className="sky-agree"><input type="checkbox" name="agree" required /> You may show my question and name here.</label>
          <div className="contact-trap" aria-hidden="true"><label>Leave this empty<input name="company_website" tabIndex={-1} autoComplete="off" /></label></div>
          {state.error && <p ref={answer} tabIndex={-1} role="alert" className="contact-error">{state.error}</p>}
        </form>
      )}
    </section>
  );
}
