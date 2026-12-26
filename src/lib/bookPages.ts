import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import type { PDFDocumentProxy } from "pdfjs-dist";
import sharp from "sharp";

/* Turns an uploaded PDF into pictures of its pages, one at a time and only once. The PDF itself never leaves the
 * server. The pictures are kept in data/book-pages and can be made again, so they need no backup. */
export type PageSource = { id: number; version: string; file: string; mark: string };
export type BookInfo = { pages: number; ratio: number; chapters: { title: string; page: number }[] };

const WIDTH = 1500;
const library = path.join(/* turbopackIgnore: true */ process.cwd(), "node_modules/pdfjs-dist");
const shelf = () => path.join(path.dirname(path.resolve(/* turbopackIgnore: true */ process.env.FILES_DIR || "data/files")), "book-pages");
const folderOf = (s: PageSource) => path.join(shelf(), `${s.id}-${s.version}`);

let open: { key: string; doc: Promise<PDFDocumentProxy>; idle?: NodeJS.Timeout } | null = null;
/** A PDF stays open for a minute after its last page was made. */
function pdf(s: PageSource) {
  const key = folderOf(s);
  if (open?.key !== key) {
    const doc = (async () => {
      const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
      const folder = (name: string) => `${path.join(library, name).replaceAll("\\", "/")}/`;
      return getDocument({ data: new Uint8Array(await readFile(s.file)), standardFontDataUrl: folder("standard_fonts"), cMapUrl: folder("cmaps"), cMapPacked: true, wasmUrl: folder("wasm"), verbosity: 0 }).promise;
    })();
    open = { key, doc };
    doc.catch(() => (open = null));
  }
  const now = open!;
  clearTimeout(now.idle);
  now.idle = setTimeout(() => {
    if (open === now) open = null;
    void now.doc.then((d) => d.loadingTask.destroy()).catch(() => {});
  }, 60_000);
  now.idle.unref();
  return now.doc;
}

/** One piece of work at a time, so that a busy reader cannot slow the whole site down. */
let line: Promise<unknown> = Promise.resolve();
const inLine = <T>(work: () => Promise<T>) => {
  const mine = line.then(work, work);
  line = mine.catch(() => {});
  return mine;
};

/** Written under another name first, so a half-finished file is never served. */
async function save(file: string, data: Buffer | string) {
  await mkdir(path.dirname(file), { recursive: true });
  const partial = `${file}.${process.pid}.partial`;
  await writeFile(partial, data);
  await rename(partial, file);
}

export async function bookInfo(s: PageSource): Promise<BookInfo> {
  const file = path.join(folderOf(s), "info.json");
  if (existsSync(file)) return JSON.parse(await readFile(file, "utf8"));
  return inLine(async () => {
    if (existsSync(file)) return JSON.parse(await readFile(file, "utf8"));
    const doc = await pdf(s);
    const { width, height } = (await doc.getPage(1)).getViewport({ scale: 1 });
    const chapters: BookInfo["chapters"] = [];
    for (const item of (await doc.getOutline()) ?? []) {
      const to = typeof item.dest === "string" ? await doc.getDestination(item.dest) : item.dest;
      if (to?.[0]) chapters.push({ title: item.title.trim(), page: (await doc.getPageIndex(to[0])) + 1 });
    }
    if (!chapters.length) chapters.push(...(await printedContents(doc)));
    const info = { pages: doc.numPages, ratio: width / height, chapters };
    // Pictures of an earlier version of this file are no longer needed.
    for (const old of await readdir(shelf()).catch(() => [])) if (old.startsWith(`${s.id}-`) && path.join(shelf(), old) !== folderOf(s)) await rm(path.join(shelf(), old), { recursive: true, force: true });
    await save(file, JSON.stringify(info));
    return info;
  });
}

/** Without bookmarks in the PDF, the printed contents page is read: lines that end in a page number at the right. */
async function printedContents(doc: PDFDocumentProxy) {
  const found: BookInfo["chapters"] = [];
  for (let n = 1; n <= Math.min(10, doc.numPages); n++) {
    const page = await doc.getPage(n);
    const { width } = page.getViewport({ scale: 1 });
    const words = (await page.getTextContent()).items.flatMap((i) => ("str" in i && i.str.trim() ? [{ text: i.str.trim(), x: i.transform[4], y: Math.round(i.transform[5]) }] : []));
    if (!words.some((i) => /^contents$/i.test(i.text))) continue;
    const lines = Map.groupBy(words, (i) => i.y);
    for (const [, line] of [...lines].sort(([a], [b]) => b - a)) {
      line.sort((a, b) => a.x - b.x);
      const to = line.at(-1)!;
      if (line.length < 2 || to.x < width * 0.6 || !/^\d+$/.test(to.text) || Number(to.text) === n || Number(to.text) > doc.numPages) continue;
      const first = /^\d+$/.test(line[0].text) ? `${line[0].text}. ` : "";
      const title = line.slice(first ? 1 : 0, -1).map((i) => i.text).join(" ").replace(/[ .\u2026]+$/, "");
      if (title) found.push({ title: first + title, page: Number(to.text) });
    }
  }
  // Only a list that goes forward through the book is a list of chapters.
  return found.length > 2 && found.every((c, i) => !i || c.page >= found[i - 1].page) ? found : [];
}

/** The first page in a small size, for the shelf. */
export async function bookCover(s: PageSource): Promise<Buffer> {
  const file = path.join(folderOf(s), "cover.webp");
  if (existsSync(file)) return readFile(file);
  const image = await sharp(await bookPage(s, 1)).resize(640).webp({ quality: 82 }).toBuffer();
  await save(file, image);
  return image;
}

export async function bookPage(s: PageSource, n: number): Promise<Buffer> {
  const file = path.join(folderOf(s), `${n}.webp`);
  if (existsSync(file)) return readFile(file);
  return inLine(async () => {
    if (existsSync(file)) return readFile(file);
    const page = await (await pdf(s)).getPage(n);
    const viewport = page.getViewport({ scale: WIDTH / page.getViewport({ scale: 1 }).width });
    const canvas = createCanvas(Math.round(viewport.width), Math.round(viewport.height));
    const c = canvas.getContext("2d");
    await page.render({ canvas: canvas as never, canvasContext: c as never, viewport }).promise;
    page.cleanup();
    stamp(c as never, canvas.width, canvas.height, s.mark);
    const image = await sharp(canvas.data(), { raw: { width: canvas.width, height: canvas.height, channels: 4 } }).removeAlpha().webp({ quality: 80 }).toBuffer();
    await save(file, image);
    return image;
  });
}

/** The author's name, faintly across the page. It stays in any picture somebody takes. */
function stamp(c: CanvasRenderingContext2D, w: number, h: number, mark: string) {
  if (!GlobalFonts.has("Mark")) GlobalFonts.registerFromPath(path.join(library, "standard_fonts/LiberationSans-Regular.ttf"), "Mark");
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.font = `${Math.round(w * 0.03)}px Mark`;
  c.textAlign = "center";
  c.fillStyle = "rgba(128,128,128,0.13)";
  for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) {
    c.save();
    c.translate(w * (0.27 + x * 0.46), h * (0.14 + y * 0.24 + x * 0.12));
    c.rotate(-0.5);
    c.fillText(mark, 0, 0);
    c.restore();
  }
}
