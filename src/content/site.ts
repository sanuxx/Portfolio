import { asset } from "@/lib/hosting";

/** The parts of the opening that belong to the design. Everything else is edited at /admin. */
export const site = {
  /** Colours of the glass panels around the portrait, in order. */
  accents: ["#d4f05c", "#c3b2f7", "#ffb285", "#a9dcf5"],
  motto: ["Think beyond limitations", "Create with purpose"],
  /** A cutout with a transparent background. Make one with scripts/cutout.mjs. */
  portrait: { src: asset("/portrait.webp"), width: 740, height: 600, alt: "Black-and-white portrait, smiling, in a light shirt" },
};
