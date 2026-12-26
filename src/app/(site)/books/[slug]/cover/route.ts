import { bookCover } from "@/lib/bookPages";
import { findBook } from "@/lib/books";

/** The cover, for the shelf. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const book = await findBook((await params).slug);
  if (!book) return new Response("There is no book here.", { status: 404 });
  return new Response(new Uint8Array(await bookCover(book.source)), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=3600" } });
}
