"use client";
import { useRef } from "react";

/** Pulls its child gently towards the pointer. Mouse only; off with reduced motion. */
export function Magnetic({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  return (
    <span
      ref={ref}
      className="magnetic"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const el = ref.current!;
        const box = el.getBoundingClientRect();
        const x = (e.clientX - box.left - box.width / 2) * 0.2;
        const y = (e.clientY - box.top - box.height / 2) * 0.3;
        (el.firstElementChild as HTMLElement).style.transform = `translate(${x}px, ${y}px)`;
      }}
      onPointerLeave={() => {
        (ref.current!.firstElementChild as HTMLElement).style.transform = "";
      }}
    >
      {children}
    </span>
  );
}
