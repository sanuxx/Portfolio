"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";
import { pigments, technologyGroups } from "@/content/about";
import type { Technology as Item } from "@/content/types";
import type { Film } from "@/ink/engine";
import { capable } from "./LiveScene";

/** Technology as an artist's medium. Each group is a pigment that falls into dark
 *  water and gathers into words. Without 3D, the words are simply set in colour. */
export function Technology({ items }: { items: Item[] }) {
  const groups = technologyGroups.filter((g) => items.some((t) => t.group === g));
  const [group, setGroup] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const root = useRef<HTMLElement>(null);
  const water = useRef<HTMLDivElement>(null);
  const film = useRef<Film>({ at: 0, group: null });
  const names = items.map((t) => `${t.name}/${t.group}`).join("|");

  // Decided at once, because it changes the length of the page.
  useEffect(() => setLive(capable()), []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.refresh();
    if (!live) return;
    const el = root.current!;
    const tween = gsap.fromTo(film.current, { at: 0 }, { at: 1, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.6 } });
    let stop: (() => void) | undefined;
    let gone = false;
    const fail = () => {
      if (gone) return;
      setReady(false);
      setLive(false); // The coloured words are still there.
    };
    const near = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      try {
        const { mount } = await import("@/ink/engine");
        if (gone) return;
        const words = [...el.querySelectorAll<HTMLElement>("[data-word]")].map((w) => ({ el: w, group: Number(w.dataset.pigment) }));
        stop = mount(water.current!, { film: film.current, words, pigments: groups.map((g) => pigments[g]), onReady: () => setReady(true), onFail: fail });
      } catch {
        fail();
      }
    }, { rootMargin: "150% 0px" });
    near.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      stop?.();
      tween.scrollTrigger?.kill();
      tween.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- names stands for items and groups
  }, [live, names]);

  const choose = (g: string) => {
    const next = group === g ? null : g;
    film.current.group = next === null ? null : groups.findIndex((x) => x === next);
    setGroup(next);
  };
  /** Keyboard visitors are taken to where the words can be read. */
  const reach = (e: React.FocusEvent<HTMLElement>) => {
    if (!live || !e.target.matches(":focus-visible") || (film.current.at > 0.5 && film.current.at < 0.88)) return;
    const el = root.current!;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (el.offsetHeight - window.innerHeight) * 0.68 });
  };

  return (
    <section ref={root} className="tech" aria-labelledby="tech-title" data-live={live || undefined} data-ready={ready || undefined}>
      <div className="tech-stage">
        <div ref={water} className="tech-water" aria-hidden="true" />
        <h2 id="tech-title">Technology is <em>the medium.</em></h2>
        <div className="tech-groups" role="group" aria-label="Highlight a group">
          {groups.map((g) => (
            <button key={g} type="button" aria-pressed={group === g} style={{ "--pigment": pigments[g] } as React.CSSProperties} onClick={() => choose(g)} onFocus={reach} data-cursor>{g}</button>
          ))}
        </div>
        <ul className="tech-words">
          {items.map((t) => {
            const i = groups.findIndex((g) => g === t.group);
            return (
              <li key={t.name} data-word={i < 0 ? undefined : t.name} data-pigment={i} data-dim={group !== null && t.group !== group} style={{ "--pigment": i < 0 ? undefined : pigments[groups[i]] } as React.CSSProperties}>
                {t.name}<span className="sr-only">, {t.group}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
