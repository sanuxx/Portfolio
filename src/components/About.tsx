"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import type { Profile } from "@/content/types";

/** The biography, lit one word at a time as you scroll. */
export function About({ bio }: { bio: Profile["bio"] }) {
  const root = useRef<HTMLElement>(null);
  const words = bio.text.split(" ");
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const spans = root.current!.querySelectorAll(".about-text span");
      gsap.fromTo(spans, { opacity: 0.16 }, {
        opacity: 1, stagger: 0.5, ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom 105%", scrub: 0.4 },
      });
    });
    return () => mm.revert();
  }, []);
  return (
    <section ref={root} id="about" className="about" aria-labelledby="about-title">
      <div className="about-stage">
        <h2 id="about-title">{bio.title[0]} <em>{bio.title[1]}</em></h2>
        <p className="about-text">{words.map((w, i) => <span key={i}>{w} </span>)}</p>
      </div>
    </section>
  );
}
