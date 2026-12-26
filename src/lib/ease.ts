export const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** Goes smoothly from 0 to 1 while p moves from a to b. */
export const ramp = (p: number, a: number, b: number) => {
  const k = clamp((p - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** Fades in over a to b, holds, and fades out over c to d. */
export const hold = (p: number, a: number, b: number, c: number, d: number) => ramp(p, a, b) * (1 - ramp(p, c, d));
