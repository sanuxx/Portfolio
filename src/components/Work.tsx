"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Project } from "@/content/types";
import { clamp, hold, ramp } from "@/lib/ease";
import { field } from "@/lib/field";
import { stages } from "@/lib/live";
import { LiveScene } from "./LiveScene";

/* One continuous shot. Each scene opens through an object in the one before:
   the approval button, the glass bubble, the keyhole, a tile, the wheel hub.
   Lengths below are in screen heights of scrolling. */
const TITLE = 0.55;
const SCENE = 1.1;
const OPEN = 0.55;
const EXIT = 0.6;

export function Work({ projects }: { projects: Project[] }) {
  const length = TITLE + projects.length * SCENE + EXIT;
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const el = root.current!;
      const stage = el.querySelector<HTMLElement>(".work-stage")!;
      const card = el.querySelector<HTMLElement>(".work-card")!;
      const nav = el.querySelector<HTMLElement>(".scene-nav")!;
      const links = [...nav.querySelectorAll("a")];
      const scenes = [...el.querySelectorAll<HTMLElement>(".scene")].map((scene) => ({
        scene,
        view: scene.querySelector<HTMLElement>(".scene-view")!,
        text: scene.querySelector<HTMLElement>(".scene-text")!,
        live: scene.querySelector<HTMLElement>(".live"),
      }));
      const exit = el.querySelector<HTMLElement>(".work-exit")!;
      const layers = [...scenes.map((s) => s.scene), exit];
      const film = { at: 0 };
      let doors: { x: number; y: number; r: number; far: number; square: boolean }[] = [];

      /** Finds where each doorway sits on this screen. */
      const measure = () => {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        const tall = matchMedia("(orientation: portrait)").matches;
        const door = (x: number, y: number, r: number, square = false) => ({
          x, y, r, square, far: Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 4,
        });
        doors = [door(w / 2, h * (tall ? 0.38 : 0.5), 0)];
        projects.forEach((p, i) => {
          const d = tall ? p.door.tall : p.door.wide;
          const box = scenes[i].view;
          const bw = box.offsetWidth;
          const bh = box.offsetHeight;
          const ratio = tall ? 0.8 : 16 / 9;
          const iw = Math.max(bw, bh * ratio); // the picture covers its box
          const ih = iw / ratio;
          const x = (bw - iw) / 2 + d[0] * iw;
          const y = (bh - ih) / 2 + d[1] * ih;
          box.style.transformOrigin = `${x}px ${y}px`;
          doors.push(door(box.offsetLeft + x, box.offsetTop + y, d[2] * iw, p.door.square));
        });
      };

      const show = () => {
        const at = film.at * length;
        card.style.opacity = String(1 - ramp(at, TITLE + OPEN * 0.15, TITLE + OPEN * 0.6));
        card.style.scale = String(1 + ramp(at, 0, TITLE + OPEN) * 0.35);
        let current = -1;
        layers.forEach((layer, i) => {
          const start = TITLE + i * SCENE;
          const open = clamp((at - start) / OPEN);
          const next = clamp((at - start - SCENE) / OPEN);
          const seen = open > 0 && next < 1;
          if (scenes[i]?.live) stages.set(projects[i].slug, { open, next, free: 1 - ramp(at, start + SCENE * 0.8, start + SCENE) });
          layer.style.opacity = seen ? "1" : "0";
          if (!seen && scenes[i]) scenes[i].text.style.pointerEvents = "none";
          if (!seen) {
            scenes[i]?.live?.style.setProperty("--ready", "0");
            scenes[i]?.live?.removeAttribute("data-ready");
          }
          if (open > 0.5) current = Math.min(i, projects.length - 1);
          if (!seen) return;

          const { x, y, r, far, square } = doors[i];
          // The door grows at the pace the camera moves towards it.
          const size = open >= 1 ? far : r * ramp(open, 0, 0.18) + (far - r) * Math.pow(ramp(open, 0.05, 1), 2.4);
          layer.style.clipPath =
            open >= 1 ? "none"
            : square ? `inset(${y - size}px calc(100% - ${x + size}px) calc(100% - ${y + size}px) ${x - size}px round ${size * 0.34}px)`
            : `circle(${size}px at ${x}px ${y}px)`;
          if (i === projects.length) return;
          const { view, text, live } = scenes[i];
          const settle = 1.22 - 0.22 * ramp(open, 0, 1);
          view.style.transform = `scale(${settle + clamp((at - start - OPEN) / (SCENE - OPEN)) * 0.05 + Math.pow(next, 1.6) * 2.4})`;
          const words = hold(at, start + OPEN * 0.55, start + OPEN, start + SCENE, start + SCENE + OPEN * 0.35);
          text.style.opacity = String(words);
          live?.style.setProperty("--ready", String(words));
          live?.toggleAttribute("data-ready", words > 0.5);
          text.style.pointerEvents = words > 0.5 ? "auto" : "none";
          text.style.transform = `translateY(${(1 - ramp(at, start + OPEN * 0.55, start + OPEN)) * 40}px)`;
        });
        field.covered = at >= TITLE + OPEN;
        nav.style.opacity = String(hold(at, TITLE + OPEN * 0.6, TITLE + OPEN, length - EXIT, length - EXIT * 0.6));
        nav.inert = at < TITLE + OPEN * 0.6 || at > length - EXIT * 0.6;
        links.forEach((a, i) => (i === current ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      };

      measure();
      show();
      gsap.to(film, { at: 1, ease: "none", onUpdate: show, scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.6 } });
      // Steps aside once the film below has taken its place, both being black by then.
      ScrollTrigger.create({
        trigger: el, start: "top top", end: "bottom bottom",
        onLeave: () => (stage.dataset.done = ""),
        onEnterBack: () => delete stage.dataset.done,
      });
      const resize = new ResizeObserver(() => {
        measure();
        show();
      });
      resize.observe(stage);
      return () => {
        resize.disconnect();
        field.covered = false;
        delete stage.dataset.done;
        nav.inert = false;
        stages.clear();
        [card, nav, ...layers, ...scenes.flatMap((s) => [s.view, s.text])].forEach((e) => e.removeAttribute("style"));
      };
    });
    return () => mm.revert();
  }, [projects, length]);

  return (
    <section ref={root} id="work" className="work" aria-labelledby="work-title" style={{ "--length": length } as React.CSSProperties}>
      {projects.map((p, i) => (
        <span key={p.slug} id={p.slug} className="scene-anchor" style={{ "--at": TITLE + i * SCENE + OPEN + 0.15 } as React.CSSProperties} />
      ))}
      <div className="work-stage">
        <div className="work-card">
          <h1 id="work-title">Work <em>in motion.</em></h1>
          <p>Finished systems and work still taking shape. Each one is labelled for what it is.</p>
        </div>
        <ul>
          {projects.map((p, i) => (
            <li key={p.slug} className="scene" data-tone={p.tone}>
              <div className="scene-view">
                <Image className="scene-wide" src={p.image.replace(".webp", "-wide.webp")} alt={p.imageAlt} width={2880} height={1620} sizes="(orientation: portrait) 1px, max(100vw, 178vh)" quality={90} />
                <Image className="scene-tall" src={p.image} alt={p.imageAlt} width={880} height={1100} sizes="(orientation: portrait) 100vw, 1px" quality={90} />
                {p.live && <LiveScene project={p} index={i} />}
              </div>
              <div className="scene-text">
                <h2>{p.name}</h2>
                <p className="status" data-status={p.status}>{p.status}</p>
                <p className="scene-problem">{p.problem}</p>
                <p>{p.summary}</p>
                <Link
                  className="scene-link"
                  href={`/work/${p.slug}`}
                  aria-label={`Explore project: ${p.name}`}
                  data-cursor
                  // Tabbing through the projects brings each scene with it.
                  onFocus={(e) => e.target.matches(":focus-visible") && document.getElementById(p.slug)?.scrollIntoView()}
                >
                  Explore project <span aria-hidden="true">→</span>
                </Link>
                <small>{p.live ? "Illustration, not the real product" : "Illustration, not a product screenshot"}</small>
              </div>
            </li>
          ))}
        </ul>
        <div className="work-exit" aria-hidden="true" />
        <nav className="scene-nav" aria-label="Projects">
          {projects.map((p) => (
            <a key={p.slug} href={`#${p.slug}`}><span>{p.name}</span></a>
          ))}
        </nav>
      </div>
    </section>
  );
}
