"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

/** Lines that drift past each other as you scroll, like thoughts with nowhere to be. */
export function Drift({ lines }: { lines: string[] }) {
  const root = useRef<HTMLUListElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      root.current!.querySelectorAll("li").forEach((li, i) => {
        const shift = i % 2 ? -7 : 7;
        gsap.fromTo(li, { xPercent: -shift }, { xPercent: shift, ease: "none", scrollTrigger: { trigger: li, start: "top bottom", end: "bottom top", scrub: 0.8 } });
        gsap.fromTo(li, { opacity: 0.12 }, { opacity: 1, ease: "none", scrollTrigger: { trigger: li, start: "top 92%", end: "top 62%", scrub: 0.5 } });
      });
    });
    return () => mm.revert();
  }, []);
  return <ul ref={root} className="drift">{lines.map((l) => <li key={l}>{l}</li>)}</ul>;
}
