"use client";
import Link from "next/link";
import { useState } from "react";
import type { Film } from "@/content/films";
import { asset } from "@/lib/hosting";

const phone = "(max-width: 639px)"; // The same width as .film-screen in globals.css

// Autoplay would wait for most of the film on a slow connection. This starts with the first seconds.
const start = (video: HTMLVideoElement | null) => {
  video?.focus({ preventScroll: true });
  video?.play().catch(() => {}); // The controls are there if the browser says no
};

/** One film of "Show the Working". Nothing of it is loaded before somebody presses play. Phones get the tall one. */
export function FilmPlayer({ film, tryIt = false }: { film: Film; tryIt?: boolean }) {
  const [shape, setShape] = useState<"tall" | "wide" | null>(null);
  const file = (name: string) => asset(`/films/${film.id}/${name}`);
  return (
    <section className="film" aria-labelledby={`film-${film.id}`}>
      <div className="film-words">
        <p>Show the Working, film {Number(film.id)}</p>
        <h2 id={`film-${film.id}`}>{film.title}</h2>
        <p>{film.about}</p>
      </div>
      <div className="film-screen" data-shape={shape ?? undefined}>
        {shape ? (
          <video src={file(`${shape}.mp4`)} poster={file(`${shape}.webp`)} aria-label={film.title} controls playsInline ref={start} />
        ) : (
          <button type="button" onClick={() => setShape(matchMedia(phone).matches ? "tall" : "wide")} data-cursor>
            <picture>
              <source media={phone} srcSet={file("tall.webp")} />
              {/* eslint-disable-next-line @next/next/no-img-element -- two shapes, both already small */}
              <img src={file("wide.webp")} alt="" loading="lazy" />
            </picture>
            <span className="film-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>Play, {film.seconds} seconds with sound</span>
          </button>
        )}
      </div>
      <div className="film-more">
        {tryIt && <Link className="button" href={`/learn/${film.idea}`} data-cursor>Try it yourself <span aria-hidden="true">→</span></Link>}
        <details>
          <summary className="idea-quiet">Read the words</summary>
          {film.words.map((line) => <p key={line}>{line}</p>)}
        </details>
      </div>
    </section>
  );
}
