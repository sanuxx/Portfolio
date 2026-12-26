import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FilmPlayer } from "@/components/FilmPlayer";
import { Idea } from "@/components/Idea";
import { films } from "@/content/films";
import { getLessons, getProfile } from "@/lib/content";

type Props = { params: Promise<{ slug: string }> };

// Ideas added at /admin later get their page on the first visit.
export const generateStaticParams = async () => (await getLessons()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [ideas, { name }] = await Promise.all([getLessons(), getProfile()]);
  const idea = ideas.find((l) => l.slug === slug);
  return idea ? { title: `${idea.title}, ${name}`, description: idea.summary } : {};
}

export default async function IdeaPage({ params }: Props) {
  const { slug } = await params;
  const ideas = await getLessons();
  const index = ideas.findIndex((l) => l.slug === slug);
  if (index < 0) notFound();
  const at = (i: number) => ideas[(i + ideas.length) % ideas.length];
  return (
    <main id="main" className="night">
      <Idea key={slug} idea={at(index)} before={at(index - 1)} next={at(index + 1)} place={`Idea ${index + 1} of ${ideas.length}`} />
      {films.filter((f) => f.idea === slug).map((f) => <FilmPlayer key={f.id} film={f} />)}
    </main>
  );
}
