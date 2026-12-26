"use client";
import gsap from "gsap";
import { useEffect, useRef } from "react";

/** A ring that trails the normal cursor and opens over [data-cursor] targets.
 *  The system cursor stays visible, so nothing is lost if this fails. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const mm = gsap.matchMedia();
    mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const x = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3" });
      const y = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3" });
      const move = (e: PointerEvent) => {
        x(e.clientX);
        y(e.clientY);
        const target = (e.target as Element | null)?.closest?.("[data-cursor]");
        el.dataset.state = target ? "open" : "idle";
      };
      const leave = () => (el.dataset.state = "off");
      window.addEventListener("pointermove", move, { passive: true });
      document.documentElement.addEventListener("pointerleave", leave);
      return () => {
        window.removeEventListener("pointermove", move);
        document.documentElement.removeEventListener("pointerleave", leave);
      };
    });
    return () => mm.revert();
  }, []);
  return <div ref={ref} className="cursor" data-state="off" aria-hidden="true"><i /></div>;
}
