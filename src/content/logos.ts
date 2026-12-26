import { asset } from "@/lib/hosting";

/** Logos beside the stops of the journey, found by a word in the stop's title. All are light, for the dark page. */
const logos = [
  { match: /\boki\b/i, src: asset("/logos/oki-light.webp"), width: 222, height: 320 },
  { match: /\blyceum\b/i, src: asset("/logos/lyceum-light.webp"), width: 480, height: 96 },
  { match: /\bsliit\b/i, src: asset("/logos/sliit-light.webp"), width: 468, height: 159 },
  { match: /\bearrow\b/i, src: asset("/logos/earrow.webp"), width: 480, height: 111 },
];

export const logoFor = (title: string) => logos.find((l) => l.match.test(title));
