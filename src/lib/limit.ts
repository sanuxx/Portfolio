import "server-only";
import { headers } from "next/headers";

export const HOUR = 60 * 60 * 1000;

/** Counts how often each network address sent something in the last hour. Kept in memory only, never saved. */
export function hourly(most: number) {
  const recent = new Map<string, number[]>();
  return async () => {
    // The last address is the one added by the server closest to the site. Earlier ones can be made up.
    const address = (await headers()).get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
    const since = Date.now() - HOUR;
    for (const [key, times] of recent) if (times[times.length - 1] < since) recent.delete(key);
    const times = (recent.get(address) ?? []).filter((t) => t > since);
    if (times.length >= most) return true;
    recent.set(address, [...times, Date.now()]);
    return false;
  };
}
