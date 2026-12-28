"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type PointerEvent, useEffect, useReducer, useRef, useState } from "react";
import type { Lesson } from "@/content/types";
import { type Play, plays } from "@/lib/ideas";
import { markSeen } from "@/lib/seen";
import { useCanvas } from "@/lib/useCanvas";

function Picture({ play, turn, onSay }: { play: Play; turn: number; onSay: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const font = useRef("");
  const said = useRef(play.say);
  const redraw = useCanvas(ref, (f) => {
    font.current ||= getComputedStyle(document.body).fontFamily;
    play.draw({ ...f, font: font.current });
    // Some pictures reach their point a while after the press.
    if (said.current !== play.say) {
      said.current = play.say;
      onSay();
    }
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new turn needs a new still picture
  useEffect(redraw, [turn]);
  return <canvas ref={ref} aria-hidden="true" />;
}

/** The picture, and what the visitor can do with it. */
function Game({ make, onDone }: { make: () => Play; onDone: (done: boolean) => void }) {
  const [play] = useState(make);
  const [turn, next] = useReducer((n: number) => n + 1, 0);
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const controls = useRef<HTMLDivElement>(null);
  const act = (move: () => void) => {
    move();
    next();
    onDone(play.done);
  };
  // A pressed button can disappear. Keyboard users then carry on from the next one.
  useEffect(() => {
    if (turn && document.activeElement === document.body) controls.current?.querySelector<HTMLElement>("button, input")?.focus({ preventScroll: true });
  }, [turn]);
  const tap = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    act(() => play.tap!((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height));
  };
  return (
    <>
      <div className="idea-picture" data-tap={(play.tap && !play.done) || undefined} onClick={play.tap ? (e) => tap(e as unknown as PointerEvent<HTMLDivElement>) : undefined}>
        <Picture play={play} turn={turn} onSay={() => { refresh(); onDone(play.done); }} />
      </div>
      <div ref={controls} className="idea-controls">
        <p role="status">{play.say}</p>
        {play.sliders && (
          <div className="idea-sliders">
            {play.sliders.map((s) => (
              <label key={s.label}>
                <span className="sr-only">{s.label}, how many a day</span>
                <input type="range" min={s.min} max={s.max} value={s.value} onChange={(e) => act(() => s.set(Number(e.target.value)))} />
              </label>
            ))}
          </div>
        )}
        {play.buttons.length > 0 && <div className="idea-buttons">{play.buttons.map((b, i) => <button key={i} type="button" className="button" onClick={() => act(b.press)}>{b.label}</button>)}</div>}
      </div>
    </>
  );
}

type Neighbour = { slug: string; title: string };

/** One idea on one screen: see it, try it, keep one line. Swipe or use the arrow keys for the next. */
export function Idea({ idea, before, next, place, today = false }: { idea: Lesson; before: Neighbour; next: Neighbour; place: string; today?: boolean }) {
  const router = useRouter();
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(!idea.visual || Boolean(idea.media));
  const ending = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const alone = before.slug === idea.slug;

  useEffect(() => {
    if (!done) return;
    markSeen(idea.slug);
    // On a phone the line to remember is below the picture. Give the ending a moment first.
    if (!idea.visual || idea.media || !matchMedia("(max-width: 899px)").matches) return;
    const wait = setTimeout(() => ending.current?.scrollIntoView({ block: "end", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }), 2200);
    return () => clearTimeout(wait);
  }, [done, idea]);

  useEffect(() => {
    if (today || alone) return;
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest("input, textarea, select, video")) return;
      if (e.key === "ArrowRight") router.push(`/learn/${next.slug}`);
      if (e.key === "ArrowLeft") router.push(`/learn/${before.slug}`);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [router, next.slug, before.slug, today, alone]);

  return (
    <section
      className="idea"
      onTouchStart={(e) => (touch.current = e.touches.length > 1 || (e.target as HTMLElement).closest("input") ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const from = touch.current, to = e.changedTouches[0];
        touch.current = null;
        if (!from || alone) return;
        const x = to.clientX - from.x, y = to.clientY - from.y;
        if (Math.abs(x) > 70 && Math.abs(x) > Math.abs(y) * 2) router.push(`/learn/${(x < 0 ? next : before).slug}`);
      }}
    >
      <div className="idea-words">
        <p className="idea-place">{place}</p>
        <h1>{idea.title}</h1>
        <p>{idea.summary}</p>
      </div>
      <div className="idea-stage">
        {idea.media ? (
          <div className="idea-picture">
            {idea.media.video ? <video src={idea.media.src} aria-label={idea.media.alt} controls muted loop playsInline />
              // eslint-disable-next-line @next/next/no-img-element -- a private upload, already sized by its author
              : <img src={idea.media.src} alt={idea.media.alt} />}
          </div>
        ) : idea.visual && <Game key={round} make={plays[idea.visual]} onDone={(now) => now && setDone(true)} />}
      </div>
      <div ref={ending} className="idea-end">
        <div role="status">
          {done && (
            <div className="idea-keep">
              {idea.takeaway && <p className="idea-line">{idea.takeaway}</p>}
              {idea.tryIt && <p><strong>Try this today.</strong> {idea.tryIt}</p>}
            </div>
          )}
        </div>
        <div className="actions">
          {!alone && <Link className="button" href={`/learn/${next.slug}`} data-cursor aria-label={`Next idea: ${next.title}`}>Next idea <span aria-hidden="true">→</span></Link>}
          {done && idea.visual && !idea.media && <button type="button" className="idea-quiet" onClick={() => { setRound(round + 1); setDone(false); }}>Play again</button>}
          {idea.pdf && <a className="idea-quiet" href={idea.pdf.href} download>Notes ({idea.pdf.size})</a>}
          {!today && <Link className="idea-quiet" href="/learn">All ideas</Link>}
        </div>
      </div>
    </section>
  );
}
