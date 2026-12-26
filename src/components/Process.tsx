"use client";
import { useState } from "react";
import { processExample as example } from "@/content/process";

type Point = [number, number];

/** A smooth line through every point, in order */
function thread(points: Point[]) {
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))];
  return points.slice(1).reduce((path, end, i) => {
    const [a, b, d] = [at(i - 1), at(i), at(i + 2)];
    const pull = 0.5; // Loose enough to loop
    return `${path} C${b[0] + (end[0] - a[0]) * pull} ${b[1] + (end[1] - a[1]) * pull} ${end[0] - (d[0] - b[0]) * pull} ${end[1] - (d[1] - b[1]) * pull} ${end[0]} ${end[1]}`;
  }, `M${points[0].join(" ")}`);
}
const lines = (["wide", "tall"] as const).map((view) => ({
  view,
  before: thread(example.journey.map((i) => example.before[i][view])),
  after: `M${example.after.map((s) => s[view].join(" ")).join(" L")}`,
}));
const place = (wide: Point, tall: Point) => ({ "--x": `${wide[0]}%`, "--y": `${wide[1]}%`, "--tx": `${tall[0]}%`, "--ty": `${tall[1]}%` });

/** One process, before and after. The old steps travel into the new ones. */
export function Process() {
  const [after, setAfter] = useState(false);
  return (
    <section className="process" aria-labelledby="process-title" data-after={after || undefined}>
      <div className="process-head">
        <div>
          <h2 id="process-title">{example.title[0]} <em>{example.title[1]}</em></h2>
          <p>{example.intro}</p>
        </div>
        <div className="process-switch" role="group" aria-label="Show the process">
          <button type="button" aria-pressed={!after} onClick={() => setAfter(false)} data-cursor>Before</button>
          <button type="button" aria-pressed={after} onClick={() => setAfter(true)} data-cursor>After</button>
        </div>
      </div>
      <div className="process-map">
        {lines.map((l) => (
          <svg key={l.view} className={`process-lines process-${l.view}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path className="process-tangle" d={l.before} />
            <path className="process-flow" d={l.after} />
          </svg>
        ))}
        <ol className="process-before" aria-label="Before" aria-hidden={after}>
          {example.before.map((s, i) => {
            const goal = example.after[s.becomes];
            const [now, then] = [place(s.wide, s.tall), place(goal.wide, goal.tall)];
            return <li key={s.text} style={{ ...(after ? then : now), "--i": i } as React.CSSProperties}>{s.text}</li>;
          })}
        </ol>
        <ol className="process-after" aria-label="After" aria-hidden={!after}>
          {example.after.map((s, i) => (
            <li key={s.text} data-by={s.by} style={{ ...place(s.wide, s.tall), "--i": i } as React.CSSProperties}>
              <strong>{s.text}</strong>
              <span>{s.note}</span>
              <span className="sr-only">{s.by === "person" ? "Done by a person" : "Runs by itself"}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="process-foot">
        <p role="status">{after ? example.said.after : example.said.before}</p>
        <ul className="process-key" aria-hidden="true">
          <li data-by="person">Done by a person</li>
          <li data-by="system">Runs by itself</li>
        </ul>
        <p className="process-label">{example.label}</p>
      </div>
    </section>
  );
}
