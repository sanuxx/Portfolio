"use client";
import { asset } from "@/lib/hosting";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { type Moment, moments, opening } from "@/content/mustRead";
import { clamp, ramp } from "@/lib/ease";
import { capable } from "./LiveScene";

/** Each word is on its own, so that a sentence can arrive the way it is spoken. */
function Words({ text }: { text: string }) {
  let strong = false;
  return text.split(" ").map((word, k) => {
    if (word.startsWith("*")) strong = true;
    const Tag = strong ? "em" : "span";
    if (/\*[.,]?$/.test(word) || word.endsWith("*")) strong = false;
    return <span key={k}>{k > 0 && " "}<Tag className="must-word">{word.replaceAll("*", "")}</Tag></span>;
  });
}

function Text({ moment: { before = "", line, after = "", more = "", list = [], from } }: { moment: Moment }) {
  const words = (
    <>
      {before && <span className="must-small"><Words text={before} /> </span>}
      <span className="must-line"><Words text={line} /></span>
      {after && <span className="must-small"> <Words text={after} /></span>}
      {list.map((s) => <span key={s} className="must-item"> <Words text={s} /></span>)}
      {more && <span className="must-more"> <Words text={more} /></span>}
    </>
  );
  if (!from) return <p>{words}</p>;
  return <figure><blockquote><p>{words}</p></blockquote><figcaption>{from}</figcaption></figure>;
}

/** A walk from the lights of a town, through the dark, to the stars. Without 3D, each
 *  part simply has its photograph behind it. */
export function MustRead() {
  const root = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const light = useRef({ at: 0, held: false });
  const [held, setHeld] = useState(false);
  const hold = (on: boolean) => {
    light.current.held = on;
    setHeld(on);
  };

  useEffect(() => {
    if (!capable()) return;
    const el = root.current!, parts = [...el.querySelectorAll<HTMLElement>(".must-part")];
    const film = light.current;
    // Each word is only touched when it arrives or leaves, so long texts stay smooth.
    const words = parts.map((p) => [...p.querySelectorAll<HTMLElement>(".must-word")]), shown = parts.map(() => 0);
    let stop: (() => void) | undefined, gone = false, frame = 0;
    el.dataset.live = "";
    // Read first and write after, so the page is only laid out once.
    const read = () => {
      frame = 0;
      const h = window.innerHeight, boxes = parts.map((p) => p.getBoundingClientRect());
      film.at = boxes.slice(1).reduce((sum, b) => sum + ramp(h - b.top, h * 0.15, h * 0.95), 0);
      boxes.forEach((b, i) => {
        if (b.top > h * 1.2 || b.bottom < -h * 0.2) return;
        const style = parts[i].style;
        const spoken = clamp((h * 0.42 - b.top) / (h * 0.42 + (b.height - h) * 0.66)), upTo = Math.round(spoken * words[i].length);
        for (let k = Math.min(shown[i], upTo); k < Math.max(shown[i], upTo); k++) words[i][k].toggleAttribute("data-on", k < upTo);
        shown[i] = upTo;
        parts[i].toggleAttribute("data-told", spoken > 0.97);
        style.setProperty("--out", ramp(h - b.bottom, -h * 0.05, h * 0.42).toFixed(4));
      });
    };
    const ask = () => (frame ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    const fail = () => {
      stop?.();
      stop = undefined;
      delete el.dataset.ready; // The photographs come back.
    };
    import("@/lib/dusk").then(({ mount }) => {
      if (gone) return;
      stop = mount(sky.current!, { film, photos: [moments[0].photo, ...moments.map((m) => m.photo)], sides: [false, ...moments.map((m) => m.place === "side")], onReady: () => (el.dataset.ready = ""), onFail: fail });
    }).catch(fail);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      stop?.();
      delete el.dataset.live;
      delete el.dataset.ready;
      words.flat().forEach((w) => w.removeAttribute("data-on"));
    };
  }, []);

  const photo = (name: string | null) => (name ? { "--wide": `url(${asset(`/must-read/${name}-w.webp`)})`, "--tall": `url(${asset(`/must-read/${name}-m.webp`)})` } : {}) as CSSProperties;
  return (
    <div ref={root} className="must">
      <div ref={sky} className="must-sky" aria-hidden="true" />
      <section className="must-part must-open" style={photo(moments[0].photo)}>
        <div>
          <h1>Must <em>read.</em></h1>
          <p>{opening}</p>
        </div>
      </section>
      {moments.map((m, i) => (
        <section key={m.line} className="must-part" data-place={m.place} data-dark={m.photo ? undefined : ""} data-long={m.more || m.list ? "" : undefined} data-dots={m.photo === "stars" || undefined} style={photo(m.photo)}>
          <div>
            <Text moment={m} />
            {m.act === "hold" && (
              <button type="button" className="must-hold" data-held={held || undefined} data-cursor
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); }} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)} onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), hold(true))} onKeyUp={() => hold(false)} onBlur={() => hold(false)}>
                <span>{held ? "It stays warm because you stay" : "Press and hold, to keep it warm"}</span>
              </button>
            )}
            {m.act === "breathe" && <span className="must-breath" aria-hidden="true" />}
            {m.photo === "stars" && <span className="must-dots" aria-hidden="true">{Array.from({ length: 16 }, (_, k) => <i key={k} style={{ "--k": k / 16 } as CSSProperties} />)}</span>}
          </div>
        </section>
      ))}
    </div>
  );
}
