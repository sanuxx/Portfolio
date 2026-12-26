"use client";
import { useRef } from "react";
import type { Lesson } from "@/content/types";
import { lessonDrawings } from "@/lib/lessonVisuals";
import { useCanvas } from "@/lib/useCanvas";

const STAGE = 4.5; // seconds for each stage

/** Plays a lesson's animation on a loop. */
export function LessonPreview({ visual }: { visual: Lesson["visual"] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const font = useRef("");
  useCanvas(ref, (f) => {
    if (!visual) return;
    font.current ||= getComputedStyle(document.body).fontFamily;
    const step = f.still ? 2 : Math.floor(f.t / STAGE) % 4;
    lessonDrawings[visual]({ ...f, step, s: f.still ? 9 : f.t % STAGE, font: font.current });
  });
  return <canvas ref={ref} className="lesson-preview" aria-hidden="true" />;
}
