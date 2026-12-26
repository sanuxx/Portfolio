import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Reader } from "@/components/Reader";
import { bookInfo } from "@/lib/bookPages";
import { findBook } from "@/lib/books";
import { getBooks, getProfile } from "@/lib/content";

type Props = { params: Promise<{ slug: string }> };

// Books added at /admin later get their page on the first visit.
export const generateStaticParams = async () => (await getBooks()).filter((b) => b.readable).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [book, { name }] = await Promise.all([findBook((await params).slug), getProfile()]);
  return book ? { title: `${book.title}, ${name}`, description: book.subtitle ?? book.about } : {};
}

export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  const book = await findBook(slug);
  if (!book) notFound();
  return (
    <main id="main" className="night reader">
      <h1 className="sr-only">{book.title}</h1>
      <Reader slug={slug} title={book.title} {...await bookInfo(book.source)} />
    </main>
  );
}
