"use client";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/content/types";
import { stages } from "@/lib/live";
import { preview } from "@/lib/preview";
import { type Mood, words } from "@/live/words";

let answer: boolean | undefined;
/** Checked once for all scenes, because browsers only allow a few 3D surfaces. */
export const capable = () => (answer ??= check());

/** Saves the 3D for devices that can run it well. Everyone else keeps the picture. */
function check() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (preview && new URLSearchParams(location.search).has("still")) return false; // Compare with the picture at /?still
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || nav.connection?.saveData) return false;
  if ((nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4) return false;
  if (typeof OffscreenCanvas === "undefined" || !("transferControlToOffscreen" in HTMLCanvasElement.prototype)) return false;
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(gl);
}

/** Draws a project's scene live, over its picture, with one thing to press. */
export function LiveScene({ project, index }: { project: Project; index: number }) {
  const say = words[project.live!];
  const root = useRef<HTMLDivElement>(null);
  const press = useRef<() => void>(null);
  const hover = useRef(false);
  const [live, setLive] = useState(false);
  const [mood, setMood] = useState<Mood>("waiting");

  useEffect(() => {
    if (!capable()) return;
    const el = root.current!;
    let stop: (() => void) | undefined;
    let gone = false;
    const fail = () => {
      stop?.();
      stop = undefined;
      setLive(false);
    };
    const load = async () => {
      try {
        const { mount } = await import("@/live/engine");
        if (gone) return;
        const scene = mount(el, project, index, { hover, onReady: () => setLive(true), onMood: setMood, onFail: fail });
        stop = scene.stop;
        press.current = scene.press;
      } catch {
        fail(); // The picture is still there.
      }
    };
    // After the page itself and the opening portrait.
    const wait = setTimeout(() => ("requestIdleCallback" in window ? requestIdleCallback(load, { timeout: 2500 }) : load()), 1800);
    return () => {
      gone = true;
      clearTimeout(wait);
      stop?.();
    };
  }, [project, index]);

  return (
    <div ref={root} className="live" data-live={live || undefined}>
      {live && (
        <>
          <button
            type="button"
            className="live-press"
            aria-label={say.press}
            data-cursor
            // A mouse answers on the way down. Touch waits for the tap, so scrolling never presses it.
            onPointerDown={(e) => e.pointerType === "mouse" && e.button === 0 && press.current?.()}
            onClick={(e) => (e.nativeEvent as PointerEvent).pointerType !== "mouse" && press.current?.()}
            onPointerEnter={() => (hover.current = true)}
            onPointerLeave={() => (hover.current = false)}
            onFocus={(e) => {
              if (e.target.matches(":focus-visible") && (stages.get(project.slug)?.free ?? 0) < 0.5) document.getElementById(project.slug)?.scrollIntoView();
            }}
          />
          <p className="live-note" data-mood={mood} role="status">{say[mood]}</p>
        </>
      )}
    </div>
  );
}
