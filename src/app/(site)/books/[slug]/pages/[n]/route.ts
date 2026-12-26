import { bookInfo, bookPage } from "@/lib/bookPages";
import { findBook } from "@/lib/books";
import { mask } from "@/lib/pageMask";

/* Reading, even with a lot of leafing, stays far below this. Collecting a whole book quickly does not. */
const SPAN = 10 * 60 * 1000, MOST = 220;
/** Pages sent by network address. Kept in memory only, never saved. */
const recent = new Map<string, { since: number; count: number }>();

function tooMany(address: string) {
  const now = Date.now();
  for (const [key, r] of recent) if (now - r.since > SPAN) recent.delete(key);
  const mine = recent.get(address) ?? { since: now, count: 0 };
  recent.set(address, mine);
  return ++mine.count > MOST;
}

/** One page of a book, for the reader on this site only. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string; n: string }> }) {
  const missing = () => new Response("There is no page here.", { status: 404 });
  const { slug, n } = await params;
  // Only the reader's own request counts. Opening the address, or using it on another site, does not work.
  if (request.headers.get("sec-fetch-site") !== "same-origin" || request.headers.get("sec-fetch-dest") !== "empty" || !/^[1-9]\d{0,4}$/.test(n)) return missing();
  const address = request.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
  if (tooMany(address)) return new Response("Please take a short break.", { status: 429 });

  const book = await findBook(slug);
  if (!book || Number(n) > (await bookInfo(book.source)).pages) return missing();
  const image = await bookPage(book.source, Number(n));
  return new Response(mask(new Uint8Array(image), Number(n)) as Uint8Array<ArrayBuffer>, {
    headers: { "Content-Type": "application/octet-stream", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
