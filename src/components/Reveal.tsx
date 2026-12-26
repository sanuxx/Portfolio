"use client";
import { asset } from "@/lib/hosting";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Film } from "@/content/types";
import { drawAir } from "@/lib/airflow";
import { clamp, hold, ramp } from "@/lib/ease";

/** Each shot was rendered once per light, so the lights can be mixed live. */
const SHOTS = [
  { id: "question", lights: ["edge", "side", "top"], label: "A thin line of light traces a racing car in the dark" },
  { id: "experiment", lights: ["edge", "top", "front"], label: "The same car from the side, with air flowing over it" },
  { id: "engineer", lights: ["edge", "top", "key"], label: "The finished racing car, fully lit" },
];

export function Reveal({ film: { items, closingLine } }: { film: Film }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const el = root.current!;
    const air = el.querySelector<HTMLCanvasElement>(".air")!;
    const noise = el.querySelector<HTMLCanvasElement>(".static")!;
    const airPen = air.getContext("2d")!;
    const noisePen = noise.getContext("2d")!;
    const set = (name: string, value: number) => el.style.setProperty(name, value.toFixed(4));
    const film = { p: 0 };

    const show = () => {
      const p = film.p;
      set("--bars", ramp(p, 0, 0.06));
      set("--static", hold(p, 0, 0.025, 0.06, 0.15));
      set("--title", hold(p, 0.005, 0.03, 0.13, 0.17));

      // Question: one line of light, then a lamp that travels along the car
      const q = 1 - ramp(p, 0.39, 0.42);
      set("--question-edge", ramp(p, 0.16, 0.23) * q);
      set("--question-side", hold(p, 0.23, 0.26, 0.37, 0.4));
      set("--question-top", ramp(p, 0.33, 0.38) * 0.45 * q);
      set("--sweep", ramp(p, 0.23, 0.38));
      // Experiment: the tunnel lights come up while the air settles
      const x = 1 - ramp(p, 0.68, 0.71);
      set("--experiment-edge", ramp(p, 0.43, 0.47) * x);
      set("--experiment-top", ramp(p, 0.49, 0.55) * x);
      set("--experiment-front", ramp(p, 0.56, 0.64) * x);
      // Engineer: everything on
      set("--engineer-edge", ramp(p, 0.72, 0.76));
      set("--engineer-top", ramp(p, 0.77, 0.79) * 0.55 + ramp(p, 0.805, 0.82) * 0.45);
      set("--engineer-key", ramp(p, 0.83, 0.9));

      [[0.16, 0.42], [0.43, 0.71], [0.72, 1]].forEach(([a, b], i) => set(`--move-${i}`, clamp((p - a) / (b - a))));
      set("--act-0", hold(p, 0.19, 0.22, 0.37, 0.4));
      set("--act-1", hold(p, 0.46, 0.49, 0.66, 0.69));
      set("--act-2", ramp(p, 0.76, 0.8));
      set("--end", ramp(p, 0.92, 0.96));
    };

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      show();
      gsap.to(film, { p: 1, ease: "none", onUpdate: show, scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.8 } });

      const grain = noisePen.createImageData(noise.width, noise.height);
      let last = 0;
      let near = false;
      const watch = new IntersectionObserver((entries) => (near = entries.at(-1)!.isIntersecting));
      watch.observe(el);
      const tick = (time: number) => {
        if (!near) return;
        const p = film.p;
        if (p > 0.4 && p < 0.75) {
          const w = Math.round(air.clientWidth * Math.min(devicePixelRatio, 1.5));
          if (air.width !== w) {
            air.width = w;
            air.height = Math.round((w * 9) / 16);
          }
          drawAir(airPen, air.width, air.height, time, 1 - ramp(p, 0.47, 0.64), hold(p, 0.43, 0.47, 0.67, 0.7));
        }
        // Soft grey grain at a slow rate, so it never strobes.
        if (p < 0.16 && time - last > 0.09) {
          last = time;
          for (let i = 0; i < grain.data.length; i += 4) {
            grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = 40 + Math.random() * 90;
            grain.data[i + 3] = 255;
          }
          noisePen.putImageData(grain, 0, 0);
        }
      };
      gsap.ticker.add(tick);
      return () => {
        gsap.ticker.remove(tick);
        watch.disconnect();
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="reveal" aria-labelledby="reveal-title">
      <div className="reveal-stage">
        <canvas className="static" width={480} height={270} aria-hidden="true" />
        <h2 id="reveal-title">Principles <em>over noise.</em></h2>
        <ol>
          {items.map((p, i) => {
            const shot = SHOTS[i];
            return (
              <li key={p.name} style={{ "--act": `var(--act-${i}, 1)`, "--move": `var(--move-${i}, 0.5)` } as React.CSSProperties}>
                <div className="shot" role="img" aria-label={shot.label}>
                  {shot.lights.map((light) => (
                    <Image
                      key={light}
                      className={`light light-${light}`}
                      src={asset(`/film/${shot.id}-${light}.webp`)}
                      alt=""
                      width={1600}
                      height={900}
                      sizes="(orientation: portrait) 120vh, max(100vw, 178vh)"
                      quality={90}
                      style={{ opacity: `var(--${shot.id}-${light}, 1)` }}
                    />
                  ))}
                  {shot.id === "experiment" && <canvas className="air" />}
                </div>
                <div className="act">
                  <h3>{p.name}</h3>
                  <p>{p.text}</p>
                  {i === 2 && <p className="closing">{closingLine}</p>}
                </div>
              </li>
            );
          })}
        </ol>
        <div className="bars" aria-hidden="true" />
      </div>
    </section>
  );
}
