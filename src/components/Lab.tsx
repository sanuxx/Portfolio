"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { LabTopic } from "@/content/types";

/** Current questions, each under its own lamp. The lamps come on as you reach them. */
export function Lab({ topics }: { topics: LabTopic[] }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      root.current!.querySelectorAll("li").forEach((item) => {
        gsap.fromTo(item, { "--lamp": 0.12 }, { "--lamp": 1, ease: "power1.in", scrollTrigger: { trigger: item, start: "top 88%", end: "top 48%", scrub: 0.4 } });
      });
    });
    return () => mm.revert();
  }, [topics]);
  return (
    <section ref={root} id="lab" className="lab" aria-labelledby="lab-title">
      <h2 id="lab-title">The lab is <em>never closed.</em></h2>
      <p className="lab-intro">Questions I am working on now. Some will become projects, and some will only lead to better questions.</p>
      <ul>
        {topics.map((l) => (
          <li key={l.topic}>
            <h3>{l.topic}</h3>
            <p>{l.question}</p>
            {l.project && <Link href={`/work/${l.project}`} aria-label={`Related project for ${l.topic}`} data-cursor>Related project <span aria-hidden="true">→</span></Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}
