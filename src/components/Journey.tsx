"use client";
import Image from "next/image";
import { type CSSProperties, useEffect, useRef } from "react";
import { logoFor } from "@/content/logos";
import { growth, treeEnd, treeMoments } from "@/content/tree";
import type { Story } from "@/content/types";

/** The universe begins and a star falls to Sri Lanka as a seed. A tree grows from it, and schools,
 *  university and work are parts of its life. With reduced motion it is a plain list. */
export function Journey({ journey, beyond }: Story) {
  return (
    <>
      {journey.length > 0 && <Tree journey={journey} />}
      {beyond && (
        <section className="beyond" aria-labelledby="beyond-title">
          <h2 id="beyond-title">Away from <em>the desk.</em></h2>
          <p>{beyond}</p>
        </section>
      )}
    </>
  );
}

function Tree({ journey }: Pick<Story, "journey">) {
  const moments = treeMoments.filter((m) => m.stop < journey.length - 1);
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const section = root.current!, quiet = matchMedia("(prefers-reduced-motion: reduce)");
    let run = 0, stop: (() => void) | undefined;
    const end = () => { run++; stop?.(); stop = undefined; };
    const begin = async () => {
      const mine = ++run;
      try {
        const { startGrowing } = await import("@/lib/journey");
        const done = await startGrowing(section, stage.current!, () => mine !== run);
        if (mine === run) stop = done;
        else done();
      } catch {
        // No 3D graphics here: the plain list takes over
        if (mine === run) section.dataset.flat = "";
      }
    };
    // Loads a little before it is needed, and only then
    const watch = new IntersectionObserver((entries) => {
      const e = entries.at(-1)!; // The newest: several can arrive together
      if (!e.isIntersecting) return;
      watch.disconnect();
      begin();
    }, { rootMargin: "250% 0px" });
    const change = () => { watch.disconnect(); end(); if (!quiet.matches) watch.observe(section); };
    change();
    quiet.addEventListener("change", change);
    return () => { quiet.removeEventListener("change", change); watch.disconnect(); end(); };
  }, []);
  return (
    <section ref={root} id="journey" className="journey" style={{ "--stops": journey.length, "--intro": 4.4, "--each": 1.5 } as CSSProperties} aria-labelledby="journey-title">
      <div ref={stage} className="journey-stage">
        <p className="journey-place">Sri Lanka <span>{journey[0].when}</span></p>
        <h2 id="journey-title">The road <em>so far.</em></h2>
        <ol>
          {journey.map((j, i) => {
            const logo = logoFor(j.title);
            return (
              <li key={j.title} data-plain={!logo || undefined}>
                <div>
                  <p className="journey-when">{j.when}</p>
                  <h3>{j.title}</h3>
                  {j.text && <p>{j.text}</p>}
                  <p className="journey-growth">{growth[Math.round((i / Math.max(1, journey.length - 1)) * (growth.length - 1))]}</p>
                </div>
                {/* The name is in the heading, so the logo needs no description */}
                {logo && (
                  <span className="journey-logo">
                    <Image src={logo.src} alt="" width={logo.width} height={logo.height} unoptimized />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {moments.map((m) => <p key={m.text} className="journey-moment" data-at={m.stop + m.on} aria-hidden="true">{m.text}</p>)}
        {moments.map((m) => <p key={m.text} className="journey-light" aria-hidden="true"><span>{m.text}</span></p>)}
        <p className="journey-end" aria-hidden="true">{treeEnd.years} <em>{treeEnd.after}</em></p>
      </div>
    </section>
  );
}
