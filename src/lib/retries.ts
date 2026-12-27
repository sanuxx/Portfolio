import { randomFrom } from "./random";

/** 1,000 phones that lost the same service, and three ways to try again. The same model as in film 003:
 *  the service works in slots of a tenth of a second, answers up to CAPACITY calls in a slot and refuses the rest.
 *  More than BREAKS in one slot knocks it over, and then it needs RESTART seconds to stand up. */
export const PHONES = 1000, SHOWN = 20, SLOT = 0.1, BREAKS = 300;
const CAPACITY = 50, RESTART = 2, OUTAGE = 2, LONGEST = 8;

/** Seconds to wait after the nth failure */
const rules = {
  fixed: () => 1,
  longer: (n: number) => Math.min(LONGEST, 2 ** (n - 1)),
  random: (n: number, r: () => number) => r() * Math.min(LONGEST, 2 ** (n - 1)),
};
export type Rule = keyof typeof rules;

export type Retries = {
  /** For each phone: when it called, and whether it was answered */
  calls: { at: number; ok: boolean }[][];
  /** For each slot: how many called, and how many were answered */
  slots: { called: number; answered: number }[];
  /** From when to when the service was down */
  down: [number, number][];
  served: number;
  /** When the last phone was answered, if that happened within the time shown */
  end: number | null;
};

export function retry(rule: Rule, seed: number): Retries {
  const r = randomFrom(seed), count = Math.round(SHOWN / SLOT);
  const due: { who: number; at: number }[][] = Array.from({ length: count }, () => []);
  const calls: Retries["calls"] = Array.from({ length: PHONES }, () => []), slots: Retries["slots"] = [], down: Retries["down"] = [[0, OUTAGE]];
  // No two networks are equally fast: up to 30 ms apart, each time.
  const plan = (who: number, from: number) => {
    const at = from + r() * 0.03, slot = Math.floor(at / SLOT + 1e-9);
    if (slot < count) due[slot].push({ who, at });
  };
  for (let i = 0; i < PHONES; i++) plan(i, 0);
  let upFrom = Math.round(OUTAGE / SLOT), served = 0, end: number | null = null;
  for (let slot = 0; slot < count; slot++) {
    const now = due[slot].sort((a, b) => a.at - b.at), up = slot >= upFrom, broke = up && now.length > BREAKS;
    if (broke) {
      upFrom = slot + 1 + Math.round(RESTART / SLOT);
      down.push([slot * SLOT, upFrom * SLOT]);
    }
    const answered = up && !broke ? Math.min(CAPACITY, now.length) : 0;
    slots.push({ called: now.length, answered });
    now.forEach(({ who, at }, i) => {
      const ok = i < answered;
      calls[who].push({ at, ok });
      if (!ok) plan(who, Math.max(at + rules[rule](calls[who].length, r), (slot + 1) * SLOT));
      else if (++served === PHONES) end = at;
    });
  }
  return { calls, slots, down, served, end };
}
