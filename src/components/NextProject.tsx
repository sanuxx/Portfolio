"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Project } from "@/content/types";
import { ShotPicture } from "./ShotPicture";

/** A doorway that opens as you scroll. Fully open, it is the first frame of the next page. */
export function NextProject({ project }: { project: Project }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const el = root.current!;
      const door = el.querySelector<HTMLElement>(".next-door")!;
      gsap.fromTo(door, { "--open": 0 }, { "--open": 1, ease: "power2.in", scrollTrigger: { trigger: el, start: "top 20%", end: "bottom bottom", scrub: 0.5 } });
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="next" aria-label="Next project">
      <Link href={`/work/${project.slug}`} className="next-stage" data-cursor>
        <span className="next-label">Next project</span>
        <span className="next-door" data-tone={project.tone}>
          <ShotPicture project={project} />
          <span className="walk-title">
            <strong>{project.name}</strong>
            <span className="next-go">Step through <span aria-hidden="true">→</span></span>
          </span>
        </span>
      </Link>
    </section>
  );
}
