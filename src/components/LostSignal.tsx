"use client";
import gsap from "gsap";
import Link from "next/link";
import { useEffect } from "react";
import { field } from "@/lib/field";

/** The scattered network pulls itself together when you reach for the way home. */
export function LostSignal() {
  useEffect(() => {
    field.formation = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.42;
    return () => {
      gsap.killTweensOf(field);
      field.formation = 0;
    };
  }, []);
  const gather = (formation: number) => () => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.to(field, { formation, duration: 1.4, ease: "power2.inOut", overwrite: true });
  };
  return (
    <Link className="button" href="/" data-cursor onPointerEnter={gather(1)} onFocus={gather(1)} onPointerLeave={gather(0.42)} onBlur={gather(0.42)}>
      Find the way home <span aria-hidden="true">→</span>
    </Link>
  );
}
