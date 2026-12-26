import type { Metadata } from "next";
import { FilmPlayer } from "@/components/FilmPlayer";
import { Ideas } from "@/components/Ideas";
import { NextPage } from "@/components/NextPage";
import { films } from "@/content/films";
import { getLessons, getProfile } from "@/lib/content";

const intro = "One minute, one idea: how work, AI and computers really work, in pictures you can play with.";

// Keeps the day right for the first paint. The visitor's own calendar decides after that.
export const revalidate = 3600;
const COLOMBO = 5.5 * 3_600_000;

export const generateMetadata = async (): Promise<Metadata> => ({ title: `Learn, ${(await getProfile()).name}`, description: intro });

export default async function LearnPage() {
  const ideas = await getLessons();
  const shown = films.map((film) => <FilmPlayer key={film.id} film={film} tryIt={ideas.some((i) => i.slug === film.idea)} />);
  return (
    <main id="main" className="night">
      {ideas.length > 0
        ? <Ideas ideas={ideas} serverDay={Math.floor((Date.now() + COLOMBO) / 86_400_000)}>{shown}</Ideas>
        : <><section className="opening"><h1>One minute, <em>one idea.</em></h1><p>The first ideas are being drawn. Please look in again soon.</p></section>{shown}</>}
      <NextPage href="/research" title={["Research", "and innovation."]} text="Some questions take longer than a minute" />
    </main>
  );
}
