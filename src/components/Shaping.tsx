"use client";
import { useEffect, useRef } from "react";
import { lightEmbers } from "@/lib/embers";
import { cloudShape, networkShape } from "@/lib/emberShapes";

/** Loose dots beside the form. They become a network while the visitor writes. */
export function Shaping() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!, count = innerWidth < 700 ? 5000 : 10000;
    let written = 0, scene: ReturnType<typeof lightEmbers> = null;
    const read = () => {
      const field = document.querySelector<HTMLTextAreaElement>("#contact-message");
      written = field ? Math.min(1, field.value.trim().length / 70) : 1; // The form is gone once the message is sent.
      return 0.5 + written * 0.4;
    };
    try {
      scene = lightEmbers(el, [cloudShape(count, 1.5), networkShape(count)], read, {
        layout: (w, h) => (w < 960 ? { x: w / 2, y: h * 0.56, unit: Math.min(w * 0.34, h * 0.36) } : { x: w * 0.76, y: h * 0.5, unit: Math.min(h * 0.34, w * 0.165) }),
        pace: 3,
      });
    } catch (error) {
      console.warn("The dots could not be drawn.", error);
    }
    const typed = () => scene?.refresh();
    document.addEventListener("input", typed);
    return () => {
      document.removeEventListener("input", typed);
      scene?.close();
    };
  }, []);
  return <canvas ref={canvas} className="shaping" aria-hidden="true" />;
}
