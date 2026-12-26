"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect } from "react";
import { ramp } from "@/lib/ease";
import { field } from "@/lib/field";

/** Connects scroll position to the 3D scene and the page background:
 *  the dive into the portrait at the start, the network at the end. */
export function ScrollStory() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const page = document.documentElement;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const dark = document.querySelector<HTMLElement>(".field-dark")!;
      const parts = document.querySelectorAll<HTMLElement>(".hero-stage, .about-stage");
      gsap.to(field, {
        dive: 1,
        ease: "none",
        onUpdate: () => {
          // Only on the parts that use it, so the rest of the page is not restyled every frame.
          parts.forEach((e) => e.style.setProperty("--dive", field.dive.toFixed(4)));
          // A black layer fades in, which is far cheaper than repainting the page background.
          dark.style.opacity = ramp(field.dive, 0.3, 0.72).toFixed(4);
          field.covered = field.dive > 0.999;
          page.toggleAttribute("data-dive", field.dive > 0.3);
        },
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom bottom", scrub: 0.6 },
      });
      gsap.fromTo(field, { formation: 0 }, {
        formation: 1, ease: "none",
        scrollTrigger: { trigger: "#contact", start: "top 70%", end: "bottom bottom", scrub: 0.6 },
      });
      return () => {
        field.dive = 0;
        field.covered = false;
        parts.forEach((e) => e.style.removeProperty("--dive"));
        dark.style.removeProperty("opacity");
        page.removeAttribute("data-dive");
      };
    });
    mm.add("(prefers-reduced-motion: reduce)", () => {
      const end = { trigger: "#contact", start: "top 95%", end: "top 40%", scrub: true };
      gsap.fromTo(field, { formation: 0 }, { formation: 1, ease: "none", scrollTrigger: end });
      gsap.fromTo(page, { backgroundColor: "#faf9f7" }, { backgroundColor: "#000000", ease: "none", scrollTrigger: { ...end, trigger: "#about", start: "top 5%", end: "top top" } });
    });
    // Late font loading changes section heights.
    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => mm.revert();
  }, []);
  return null;
}
