"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import type { Item } from "@/content/types";
import { hold, ramp } from "@/lib/ease";
import { field } from "@/lib/field";

const STEP = 0.75; // screen heights of scrolling per area

/** The areas of work. The particles behind the text take a new shape for each. */
export function Capabilities({ areas }: { areas: Item[] }) {
  const root = useRef<HTMLElement>(null);
  const length = areas.length * STEP;
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const el = root.current!;
      const items = [...el.querySelectorAll<HTMLElement>("li")];
      const film = { at: 0 };
      const show = () => {
        const at = film.at * length;
        let shape = 0;
        items.forEach((item, i) => {
          const from = i * STEP;
          if (i) shape += ramp(at, from - 0.22, from + 0.22);
          const seen = hold(at, i ? from : -1, i ? from + 0.2 : -0.5, i === items.length - 1 ? 99 : from + STEP - 0.2, i === items.length - 1 ? 100 : from + STEP);
          item.style.opacity = String(seen);
          item.style.transform = `translateY(${i ? (1 - ramp(at, from, from + 0.25)) * 36 : 0}px)`;
        });
        field.shape = shape;
        // The tangle is seen first, and then becomes a process.
        field.order = ramp(at, 4 * STEP + 0.02, 4 * STEP + 0.42);
      };
      show();
      gsap.to(film, { at: 1, ease: "none", onUpdate: show, scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.6 } });
      gsap.timeline({ scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 25%", scrub: 0.6 } })
        .fromTo(field, { areas: 0 }, { areas: 1, duration: 0.17, ease: "none" })
        .to(field, { areas: 0, duration: 0.15, ease: "none" }, 0.85);
      return () => {
        field.areas = 0;
        field.shape = 0;
        field.order = 0;
        items.forEach((i) => i.removeAttribute("style"));
      };
    });
    return () => mm.revert();
  }, [length]);
  return (
    <section ref={root} className="areas" aria-labelledby="areas-title" style={{ "--length": length } as React.CSSProperties}>
      <div className="areas-stage">
        <h2 id="areas-title">Where ideas <em>become capability.</em></h2>
        <ul>
          {areas.map((c) => (
            <li key={c.name}>
              <h3>{c.name}</h3>
              <p>{c.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
