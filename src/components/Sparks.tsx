"use client";
import { useEffect, useRef, useState } from "react";
import type { Invite } from "@/content/types";
import { lightEmbers } from "@/lib/embers";
import { orbitShape, pairShape, seedShape } from "@/lib/emberShapes";
import { AskLink } from "./AskLink";

/** Two everyday things collide, and leave a question behind. */
export function Sparks({ sparks }: { sparks: Invite["sparks"] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof lightEmbers>>(null);
  const target = useRef(0);
  const waits = useRef<number[]>([]);
  const queue = useRef<number[]>([]);
  const make = useRef({ count: 0, family: "", tall: false });
  const [now, setNow] = useState<number | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let gone = false;
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-newsreader") || "Georgia";
    const light = () => {
      if (gone) return;
      scene.current?.close();
      const el = canvas.current!, tall = el.clientHeight > el.clientWidth, count = innerWidth < 700 ? 8000 : 16000;
      make.current = { count, family, tall };
      try {
        scene.current = lightEmbers(el, [seedShape(count), seedShape(count), orbitShape(count, tall ? 1.42 : 2.35, tall ? 1.35 : 0.8)], () => target.current, {
          layout: (w, h) => ({ x: w / 2, y: h * 0.47, unit: h > w ? Math.min(w * 0.31, h * 0.2) : Math.min(h * 0.31, w * 0.19) }),
          open: [0.02, 0.34],
          pace: 3.4,
        });
      } catch (error) {
        console.warn("The sparks could not be drawn.", error);
      }
    };
    document.fonts.load(`italic 500 40px ${family}`).then(light, light);
    // Turning a phone changes how the words are placed.
    const turned = matchMedia("(orientation: portrait)");
    turned.addEventListener("change", light);
    const running = waits.current;
    return () => {
      gone = true;
      turned.removeEventListener("change", light);
      running.forEach(clearTimeout);
      scene.current?.close();
      scene.current = null;
    };
  }, []);

  const strike = () => {
    // Every spark is seen once before one comes back.
    if (!queue.current.length) queue.current = sparks.map((_, i) => i).filter((i) => i !== now || sparks.length === 1).sort(() => Math.random() - 0.5);
    const next = queue.current.pop()!, { count, family, tall } = make.current;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    waits.current.forEach(clearTimeout);
    waits.current.length = 0;
    setNow(next);
    setShown(false);
    if (!scene.current || calm) {
      target.current = 2;
      scene.current?.refresh();
      return setShown(true);
    }
    scene.current.change(1, pairShape(count, family, sparks[next].one, sparks[next].two, tall));
    target.current = 0.98;
    waits.current.push(window.setTimeout(() => (target.current = 2), 2500), window.setTimeout(() => setShown(true), 3500));
  };

  const spark = now === null ? null : sparks[now];
  return (
    <section className="sparks" aria-labelledby="sparks-title">
      <canvas ref={canvas} aria-hidden="true" />
      <h2 id="sparks-title">Need a <em>spark?</em></h2>
      <div className="spark-question" aria-live="polite" data-shown={shown || undefined}>
        {spark && shown && <><p>{spark.one} + {spark.two}</p><h3>{spark.question}</h3></>}
      </div>
      <div className="spark-tools">
        <button type="button" className="button" onClick={strike} data-cursor>{spark ? "Strike again" : "Strike one"}</button>
        {spark && shown && <AskLink about={spark.question} className="button spark-take">Take this one <span aria-hidden="true">→</span></AskLink>}
      </div>
    </section>
  );
}
