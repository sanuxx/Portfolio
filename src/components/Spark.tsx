"use client";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { type Beat, beats, start } from "@/content/spark";
import { clamp, ramp } from "@/lib/ease";
import { capable } from "./LiveScene";

const strong = (text: string) => text.split("*").map((t, i) => (i % 2 ? <em key={i}>{t}</em> : t));

/** One light draws everything in the dark. Without WebGL or with reduced motion, the words stand alone. */
export function Spark() {
  const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);
  const film = useRef({ at: 0, held: false, breath: 0 });
  const [held, setHeld] = useState(false);
  const [breath, setBreath] = useState(0), timers = useRef<number[]>([]); // 1 in, 2 out, 3 done
  const breathe = () => {
    if (breath === 1 || breath === 2) return;
    film.current.breath = performance.now();
    setBreath(1);
    timers.current = [window.setTimeout(() => setBreath(2), 4000), window.setTimeout(() => setBreath(3), 10000)]; // As BREATH in lib/spark.ts
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const hold = (on: boolean) => { film.current.held = on; setHeld(on); };

  useEffect(() => {
    if (!capable()) return;
    const el = root.current!, parts = [...el.querySelectorAll<HTMLElement>(".spark-part")], state = film.current;
    let stop: (() => void) | null = null, gone = false, frame = 0;
    const read = () => {
      frame = 0;
      const h = window.innerHeight, tops = parts.map((p) => p.getBoundingClientRect().top);
      state.at = tops.slice(1).reduce((sum, t) => sum + clamp((h - t) / h), 0);
      parts.forEach((p, i) => {
        const away = state.at - i, show = away < 0 ? ramp(away, -0.42, -0.1) : 1 - ramp(away, 0.1, 0.4);
        p.style.setProperty("--show", show.toFixed(3));
        p.style.setProperty("--move", (-away * 7).toFixed(2));
        p.toggleAttribute("data-hidden", show < 0.02);
      });
      const n = Math.floor(state.at), dawn = (k: number) => beats[Math.min(k, beats.length) - 1]?.dawn ?? 0;
      el.style.setProperty("--dawn", (dawn(n) + (dawn(n + 1) - dawn(n)) * ramp(state.at - n, 0.2, 0.9)).toFixed(3));
    };
    const ask = () => (frame ||= requestAnimationFrame(read));
    import("@/lib/spark").then(({ mount }) => {
      if (gone) return;
      el.dataset.live = "";
      read();
      stop = mount(stage.current!, beats, state);
      if (!stop) { delete el.dataset.live; return; }
      window.addEventListener("scroll", ask, { passive: true });
      window.addEventListener("resize", ask);
    }).catch(() => delete el.dataset.live);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      stop?.();
      delete el.dataset.live;
    };
  }, []);

  const words = (b: Beat) => (
    <>
      {b.before && <p className="spark-small">{b.before}</p>}
      {b.line && <p className="spark-line" lang={b.sinhala ? "si" : undefined}>{strong(b.line)}</p>}
      {b.from && <p className="spark-from">{b.from}</p>}
      {b.list?.map((s) => <p key={s} className="spark-item">{s}</p>)}
      {b.more && <p className="spark-small">{b.more}</p>}
      {b.hold && (
        <button type="button" className="spark-hold" data-held={held || undefined} data-cursor
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); }} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)} onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), hold(true))} onKeyUp={() => hold(false)} onBlur={() => hold(false)}>
          {held ? "Only a spark" : "Hold to look slowly"}
        </button>
      )}
      {b.breathe && (
        <button type="button" className="spark-hold spark-breathe" data-breath={breath} data-cursor onClick={breathe}>
          <span aria-live="polite">{["Breathe", "Breathe in", "Breathe out", "Once more"][breath]}</span>
        </button>
      )}
    </>
  );
  return (
    <div ref={root} className="spark">
      <div ref={stage} className="spark-stage" aria-hidden="true" />
      <section className="spark-part spark-open"><div><p className="spark-line">{strong(start)}</p></div></section>
      {beats.map((b, i) => (
        <section key={i} className="spark-part" data-silent={!b.line || undefined} data-sinhala={b.sinhala}>
          <div>
            {b.around && <div className="spark-around" aria-hidden="true">{b.around.map((s, k) => <span key={s} style={{ "--k": k } as CSSProperties}>{s}</span>)}</div>}
            {words(b)}
          </div>
        </section>
      ))}
    </div>
  );
}
