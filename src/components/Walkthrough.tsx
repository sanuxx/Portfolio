"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import type { Project } from "@/content/types";
import { between, frameFor } from "@/lib/camera";
import { hold, ramp } from "@/lib/ease";
import { ShotPicture } from "./ShotPicture";

/* One picture, one moving camera. It opens wide on the title, then travels to
   the part of the scene that explains each step. */
const STEP = 1.15; // screen heights of scrolling per step

export function Walkthrough({ project }: { project: Project }) {
  const root = useRef<HTMLElement>(null);
  const length = project.steps.length * STEP + 0.35;

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const el = root.current!;
      const stage = el.querySelector<HTMLElement>(".walk-stage")!;
      const picture = el.querySelector<HTMLElement>(".shot-picture")!;
      const title = el.querySelector<HTMLElement>(".walk-title")!;
      const steps = [...el.querySelectorAll<HTMLElement>(".walk-steps li")];
      const film = { at: 0 };
      let frames = [frameFor(null, 1, 1, { left: 0, top: 0, width: 1, height: 1 })];

      const measure = () => {
        const box = { left: picture.offsetLeft, top: picture.offsetTop, width: picture.offsetWidth, height: picture.offsetHeight };
        frames = [null, ...project.steps.map((s) => s.focus)].map((f) => frameFor(f, stage.clientWidth, stage.clientHeight, box));
      };
      const show = () => {
        const at = film.at * length;
        const i = Math.min(steps.length - 1, Math.floor(at / STEP));
        const { x, y, s } = between(frames[i], frames[i + 1], ramp(at / STEP - i, 0.04, 0.6));
        picture.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
        const out = ramp(at, 0.05, 0.4);
        title.style.opacity = String(1 - out);
        title.style.transform = `translateY(${out * -60}px)`;
        steps.forEach((step, n) => {
          const from = n * STEP;
          const last = n === steps.length - 1;
          step.style.opacity = String(last ? ramp(at, from + 0.4, from + 0.65) : hold(at, from + 0.4, from + 0.65, from + STEP, from + STEP + 0.25));
          step.style.transform = `translateY(${(1 - ramp(at, from + 0.4, from + 0.7)) * 40}px)`;
        });
      };
      measure();
      show();
      gsap.to(film, { at: 1, ease: "none", onUpdate: show, scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.7 } });
      const resize = new ResizeObserver(() => {
        measure();
        show();
      });
      resize.observe(stage);
      return () => {
        resize.disconnect();
        [picture, title, ...steps].forEach((e) => {
          e.style.removeProperty("transform");
          e.style.removeProperty("opacity");
        });
      };
    });
    return () => mm.revert();
  }, [project, length]);

  return (
    <section ref={root} className="walk" aria-labelledby="project-title" style={{ "--length": length } as React.CSSProperties}>
      <div className="walk-stage">
        <ShotPicture project={project} first />
        <div className="walk-title">
          <h1 id="project-title">{project.name}</h1>
          <p className="status" data-status={project.status}>{project.status}</p>
          <p className="scene-problem">{project.problem}</p>
        </div>
        <ol className="walk-steps" aria-label="How it works, in general terms">
          {project.steps.map((s) => (
            <li key={s.title}>
              <h2>{s.title}</h2>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
