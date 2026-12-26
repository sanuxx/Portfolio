import { useSyncExternalStore } from "react";

/* Which ideas this visitor has finished. Kept only in their own browser, and never sent anywhere. */
const KEY = "ideas-seen", CHANGED = "ideas-seen-changed";
const read = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return ""; // Storage can be switched off
  }
};
const subscribe = (tell: () => void) => {
  window.addEventListener("storage", tell);
  window.addEventListener(CHANGED, tell);
  return () => {
    window.removeEventListener("storage", tell);
    window.removeEventListener(CHANGED, tell);
  };
};

export const useSeen = () => useSyncExternalStore(subscribe, read, () => "").split(" ");

export function markSeen(slug: string) {
  const seen = read().split(" ").filter(Boolean);
  if (seen.includes(slug)) return;
  try {
    localStorage.setItem(KEY, [...seen, slug].join(" "));
    window.dispatchEvent(new Event(CHANGED));
  } catch {
    // The mark is only a convenience.
  }
}
