"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { BookInfo } from "@/lib/bookPages";
import { pageOf } from "@/lib/hosting";
import { mask } from "@/lib/pageMask";
import { openBook, type OpenBook } from "@/lib/pageTurn";

/** A soft rustle, made here instead of being downloaded. */
function rustle(audio: AudioContext) {
  const length = 0.42, noise = audio.createBuffer(1, audio.sampleRate * length, audio.sampleRate), data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const p = i / data.length;
    data[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * p) ** 2 * (0.55 + 0.45 * Math.sin(p * 41 + Math.sin(p * 97) * 2));
  }
  const source = audio.createBufferSource(), band = audio.createBiquadFilter(), volume = audio.createGain();
  source.buffer = noise;
  band.type = "bandpass";
  band.Q.value = 0.6;
  band.frequency.setValueAtTime(1500, audio.currentTime);
  band.frequency.linearRampToValueAtTime(3800, audio.currentTime + length);
  volume.gain.value = 0.16;
  source.connect(band).connect(volume).connect(audio.destination);
  source.start();
}

/** Reads a book on the site. It cannot be selected, saved or printed, and it hides when the window is left. */
export function Reader({ slug, title, pages, ratio, chapters }: { slug: string; title: string } & BookInfo) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const book = useRef<OpenBook | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const [page, setPage] = useState(1);
  const [slide, setSlide] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [full, setFull] = useState(false);
  const [idle, setIdle] = useState(false);
  const switched = useRef(0); // When full screen last changed
  const [sound, setSound] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [problem, setProblem] = useState("");
  const [help, setHelp] = useState(true);
  const fullKey = useRef(() => {});
  const closed = useRef(false);

  useEffect(() => {
    const key = `book-${slug}`;
    let start = 1;
    try {
      start = Math.min(pages, Math.max(1, Number(localStorage.getItem(key)) || 1));
    } catch {} // Storage can be switched off
    const leave = new AbortController();
    let last = 0;
    const load = async (n: number) => {
      const answer = await fetch(pageOf(slug, n), { signal: leave.signal });
      if (!answer.ok) {
        setProblem(answer.status === 429 ? "You are leafing very fast. Take a short break, and the pages come back in a few minutes." : "This page did not load. Please turn back and try again.");
        throw new Error(`Page ${n}: ${answer.status}`);
      }
      setProblem("");
      return createImageBitmap(new Blob([mask(new Uint8Array(await answer.arrayBuffer()), n) as Uint8Array<ArrayBuffer>], { type: "image/webp" }));
    };
    const opened = openBook(canvas.current!, {
      pages, ratio, start, load,
      onPage: (n) => {
        setPage(n);
        if (last && last !== n) setHelp(false);
        last = n;
        try {
          localStorage.setItem(key, String(n));
        } catch {}
      },
      onZoom: setZoom,
      onTurn: () => audio.current && rustle(audio.current),
    });
    book.current = opened;
    return () => {
      leave.abort();
      opened.close();
    };
  }, [slug, pages, ratio]);

  const toggleFull = () => {
    const room = canvas.current!.closest<HTMLElement>(".reader")!;
    switched.current = performance.now();
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (!full) room.requestFullscreen?.().catch(() => {});
    // iPhones have no full screen for pages. There the book covers the site instead.
    setFull(!full);
  };
  useEffect(() => {
    const change = () => {
      switched.current = performance.now();
      setFull(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  useEffect(() => {
    canvas.current!.closest(".reader")!.toggleAttribute("data-full", full);
    if (!full) return;
    // The controls leave the page while nobody uses them.
    let wait = 0;
    const stir = () => {
      setIdle(false);
      clearTimeout(wait);
      wait = window.setTimeout(() => setIdle(true), 2500);
    };
    stir();
    const signs = ["pointermove", "pointerdown", "keydown"];
    for (const type of signs) window.addEventListener(type, stir);
    return () => {
      clearTimeout(wait);
      setIdle(false);
      for (const type of signs) window.removeEventListener(type, stir);
    };
  }, [full]);

  // Screenshot tools usually take the focus from the page, or start with a known key. Phones tell a page nothing.
  // The book then stays closed until the reader opens it again.
  useEffect(() => {
    let wait = 0;
    const hide = () => setHidden(true);
    const blur = () => {
      const since = performance.now() - switched.current;
      if (since > 800) return hide();
      // Going to full screen can take the focus for a moment.
      wait = window.setTimeout(() => !document.hasFocus() && hide(), 800 - since);
    };
    const change = () => document.hidden && hide();
    const key = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen" || e.metaKey || (e.ctrlKey && e.shiftKey)) hide();
      if (e.key === "F11") {
        e.preventDefault();
        return fullKey.current();
      }
      if (e.key === "Escape" && !document.fullscreenElement) return setFull(false);
      if ((e.ctrlKey || e.metaKey) && ["s", "p", "c", "u"].includes(e.key.toLowerCase())) return e.preventDefault();
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input, select")) return;
      if (closed.current) return;
      const move = { f: () => fullKey.current(), "+": () => book.current?.larger(), "=": () => book.current?.larger(), "-": () => book.current?.smaller(), ArrowDown: () => book.current?.slide(0.25), ArrowUp: () => book.current?.slide(-0.25), ArrowRight: () => book.current?.next(), PageDown: () => book.current?.next(), ArrowLeft: () => book.current?.back(), PageUp: () => book.current?.back(), Home: () => book.current?.goTo(1), End: () => book.current?.goTo(pages) }[e.key];
      if (!move) return;
      e.preventDefault();
      move();
    };
    const lift = (e: KeyboardEvent) => e.key === "PrintScreen" && hide();
    const no = (e: Event) => e.preventDefault();
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", change);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", lift);
    for (const type of ["contextmenu", "copy", "cut", "dragstart"]) document.addEventListener(type, no);
    return () => {
      clearTimeout(wait);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", change);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", lift);
      for (const type of ["contextmenu", "copy", "cut", "dragstart"]) document.removeEventListener(type, no);
    };
  }, [pages]);

  // Lets the key handler above see the newest values.
  useEffect(() => {
    fullKey.current = toggleFull;
    closed.current = hidden;
  });

  // The hint goes away by itself, so it does not lie over the text.
  useEffect(() => {
    const wait = setTimeout(() => setHelp(false), 5000);
    return () => clearTimeout(wait);
  }, []);

  // The slider moves freely, and the book follows once it rests.
  useEffect(() => {
    if (slide === null) return;
    const wait = setTimeout(() => {
      book.current?.goTo(slide);
      setSlide(null);
    }, 350);
    return () => clearTimeout(wait);
  }, [slide]);

  const toggleSound = () => {
    if (sound) {
      void audio.current?.close();
      audio.current = null;
    } else rustle((audio.current = new AudioContext()));
    setSound(!sound);
  };
  const here = slide ?? page;
  const chapter = chapters.findLastIndex((c) => c.page <= here + (slide === null && here > 1 ? 1 : 0));
  return (
    <>
      <div className="reader-table" data-hidden={hidden || undefined}>
        <canvas ref={canvas} data-zoomed={zoom > 1 || undefined} role="img" aria-label={`${title}, open at page ${page} of ${pages}. The pages are pictures.`} />
        {hidden && (
          <button type="button" autoFocus className="reader-open" onClick={(e) => !(e.metaKey || e.ctrlKey || e.shiftKey) && setHidden(false)}>
            <span className="reader-note">The book has closed itself.<br />Click here to read on.</span>
          </button>
        )}
        {!hidden && problem && <p className="reader-note" role="alert">{problem}</p>}
        {!hidden && !problem && help && !full && zoom === 1 && <p className="reader-help">Drag a page to turn it, or tap its side.</p>}
      </div>
      <div className="reader-bar" data-idle={(full && idle) || undefined}>
        <Link href="/books" className="reader-tool">← <span>Books</span></Link>
        {chapters.length > 0 && (
          <select aria-label="Chapter" value={chapter} onChange={(e) => book.current?.goTo(chapters[Number(e.target.value)].page)}>
            {chapter < 0 && <option value={-1}>Chapters</option>}
            {chapters.map((c, i) => <option key={i} value={i}>{c.title}</option>)}
          </select>
        )}
        <div className="reader-pages">
          <button type="button" className="reader-tool" aria-label="Page back" onClick={() => book.current?.back()}>←</button>
          <input type="range" aria-label="Page" min={1} max={pages} value={here} onChange={(e) => setSlide(Number(e.target.value))} />
          <button type="button" className="reader-tool" aria-label="Next page" onClick={() => book.current?.next()}>→</button>
        </div>
        <output>{here} / {pages}</output>
        <div className="reader-size">
          <button type="button" className="reader-tool" aria-label="Smaller" disabled={zoom === 1} onClick={() => book.current?.smaller()}>−</button>
          <span>{Math.round(zoom * 100)}%</span>
          <button type="button" className="reader-tool" aria-label="Larger" disabled={zoom >= 5} onClick={() => book.current?.larger()}>+</button>
        </div>
        <button type="button" className="reader-tool" aria-pressed={sound} aria-label="Page sound" onClick={toggleSound}>♪ <span>Sound {sound ? "on" : "off"}</span></button>
        <button type="button" className="reader-tool reader-full" aria-label={full ? "Leave full screen" : "Full screen"} onClick={toggleFull}>
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={full ? "M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" : "M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4"} /></svg>
          <span>{full ? "Leave full screen" : "Full screen"}</span>
        </button>
      </div>
      <p className="reader-print">This book can only be read on the website.</p>
    </>
  );
}
