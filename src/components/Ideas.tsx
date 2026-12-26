"use client";
import Link from "next/link";
import { type ReactNode, useSyncExternalStore } from "react";
import { lessonGroups } from "@/content/library";
import type { Lesson } from "@/content/types";
import { useSeen } from "@/lib/seen";
import { Idea } from "./Idea";
import { LessonPreview } from "./LessonPreview";

// The visitor's own calendar day. Read once, so an idea never changes while somebody is playing with it.
let day: number | undefined;
const localDay = () => (day ??= Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000));
const never = () => () => {};

/** Today's idea, what comes between (the films), and then all the other ideas. */
export function Ideas({ ideas, serverDay, children }: { ideas: Lesson[]; serverDay: number; children?: ReactNode }) {
  const today = useSyncExternalStore(never, localDay, () => serverDay) % ideas.length;
  const seen = useSeen();
  const at = (i: number) => ideas[(today + i + ideas.length) % ideas.length];
  return (
    <>
      <Idea key={at(0).slug} idea={at(0)} before={at(-1)} next={at(1)} place="One minute, one idea. Here is today’s." today />
      {children}
      {ideas.length > 1 && (
        <section className="ideas" aria-labelledby="more">
          <h2 id="more">Another <em>minute?</em></h2>
          <ul>
            {ideas.filter((i) => i !== at(0)).map((i) => (
              <li key={i.slug}>
                <LessonPreview visual={i.visual} />
                <h3><Link href={`/learn/${i.slug}`} data-cursor>{i.title}</Link></h3>
                <p>{lessonGroups.find((g) => g.value === i.group)?.label}{seen.includes(i.slug) && <span className="ideas-seen">Seen</span>}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
