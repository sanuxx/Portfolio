import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { openFile } from "@/lib/files";

/** Gives a visitor an uploaded file, but only while something visible on the site uses it. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const missing = () => new Response("There is no file here.", { status: 404 });
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) return missing();
  const file = await openFile(Number(id));
  const info = file && (await stat(file.path).catch(() => null));
  if (!file || !info) return missing();

  const name = encodeURIComponent(file.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  const headers = new Headers({
    "Content-Type": file.type,
    "Content-Disposition": `${file.type === "application/pdf" ? "attachment" : "inline"}; filename*=UTF-8''${name}`,
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-cache",
  });
  // Videos are asked for in parts.
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  const part = Boolean(range && (range[1] || range[2]));
  let start = 0, end = info.size - 1;
  if (range && part) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else start = Math.max(0, info.size - Number(range[2]));
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
    headers.set("Content-Range", `bytes ${start}-${end}/${info.size}`);
  }
  headers.set("Content-Length", String(end - start + 1));
  return new Response(Readable.toWeb(createReadStream(file.path, { start, end })) as ReadableStream, { status: part ? 206 : 200, headers });
}
