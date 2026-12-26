"use client";
import { useEffect, useRef } from "react";
import { ramp } from "@/lib/ease";
import { lightEmbers } from "@/lib/embers";
import { cloudShape, doorShape, joinShape, meetShape, questionShape } from "@/lib/emberShapes";
import { AskLink } from "./AskLink";

/** Ways to work together. "start" is how the visitor's message begins. */
const invitations = [
  { title: ["Bring me", "your question."], action: "Ask it", start: "My question: ", shape: questionShape },
  { title: ["Already on it?", "I\u2019ll join you."], action: "Show me your project", start: "I am working on: ", shape: joinShape },
  { title: ["Nothing yet?", "Let\u2019s start one."], action: "Team up with me", start: "Let\u2019s team up and start: ", shape: meetShape },
  { title: ["Open for", "anything."], action: "Tell me anything", start: "", shape: doorShape },
];

/** The opening and the invitations. Loose dots gather into each one as you scroll. */
export function Embers({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const parts = [...root.current!.querySelectorAll<HTMLElement>("[data-part]")], words = parts.map((p) => p.firstElementChild as HTMLElement);
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-newsreader") || "Georgia";
    const place = () => {
      const box = parts[0].getBoundingClientRect(), p = -box.top / box.height;
      words.forEach((el, i) => (el.style.opacity = el.matches(":focus-within") ? "1" : String(1 - ramp(Math.abs(p - i), 0.38, 0.56))));
      return p;
    };
    let scene: ReturnType<typeof lightEmbers> = null, gone = false;
    const start = () => {
      if (gone || scene) return;
      const n = innerWidth < 700 ? 7000 : 14000;
      try {
        scene = lightEmbers(canvas.current!, [cloudShape(n), ...invitations.map((i) => i.shape(n, family))], place);
      } catch (error) {
        console.warn("The dots could not be drawn.", error);
      }
    };
    document.fonts.load(`500 40px ${family}`).then(start, start);
    return () => {
      gone = true;
      scene?.close();
    };
  }, []);
  return (
    <section ref={root} className="embers">
      <div className="embers-sky"><canvas ref={canvas} aria-hidden="true" /></div>
      <div className="embers-part embers-opening" data-part><div>{children}</div></div>
      <h2 className="sr-only">Ways to work with me</h2>
      {invitations.map((i) => (
        <div key={i.action} className="embers-part" data-part>
          <div>
            <h3>{i.title[0]} <em>{i.title[1]}</em></h3>
            <AskLink start={i.start} className="button">{i.action} <span aria-hidden="true">→</span></AskLink>
          </div>
        </div>
      ))}
    </section>
  );
}
