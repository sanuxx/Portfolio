import type { Metadata } from "next";
import Link from "next/link";
import { NextPage } from "@/components/NextPage";
import type { Cover } from "@/content/library";
import { getBooks, getProfile } from "@/lib/content";
import { coverOf } from "@/lib/hosting";

const intro = "Thoughts of mine, worked out together with my AI agents and turned into books you can read here.";

export const generateMetadata = async (): Promise<Metadata> => ({ title: `Books, ${(await getProfile()).name}`, description: intro });

export default async function BooksPage() {
  const [books, { name }] = await Promise.all([getBooks(), getProfile()]);
  return (
    <main id="main" className="paper">
      <section className="opening">
        <h1>My <em>books.</em></h1>
        <p>{intro}</p>
      </section>
      <ul className="shelf">
        {books.map((b) => (
          <li key={b.slug} id={b.slug}>
            <Volume cover={b.cover} title={b.title} author={name} picture={b.readable ? coverOf(b.slug) : undefined} />
            <div className="volume-text">
              <h2>{b.title}</h2>
              {b.subtitle && <p className="volume-subtitle">{b.subtitle}</p>}
              <p>{b.about}</p>
              {b.withAI && <p className="volume-note">Written with my AI agents</p>}
              {b.readable ? (
                <Link className="button button-solid" href={`/books/${b.slug}`} data-cursor>
                  Read the book<span className="sr-only">: {b.title}</span> <span aria-hidden="true">→</span>
                </Link>
              ) : <p className="status">Coming soon</p>}
            </div>
          </li>
        ))}
        {books.length === 0 && (
          <li>
            <Volume cover="lavender" title="" author={name} />
            <div className="volume-text">
              <h2>The first page is still blank.</h2>
              <p>The first book is on its way. When it is ready, you can read it here.</p>
            </div>
          </li>
        )}
      </ul>
      <NextPage href="/learn" title={["The learning", "center."]} text="Rather see it than read it?" />
    </main>
  );
}

/** A book in 3D that opens a little when you reach for it. */
function Volume({ cover, title, author, picture }: { cover: Cover; title: string; author: string; picture?: string }) {
  return (
    <div className="volume" data-cover={cover} aria-hidden="true">
      <div className="volume-pages" />
      <div className="volume-cover">
        {/* eslint-disable-next-line @next/next/no-img-element -- made to size on the server */}
        {picture ? <img src={picture} alt="" draggable={false} /> : <><strong>{title}</strong><span>{author}</span></>}
      </div>
    </div>
  );
}
