import { About } from "@/components/About";
import { Capabilities } from "@/components/Capabilities";
import { FieldLoader } from "@/components/FieldLoader";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { Journey } from "@/components/Journey";
import { NextPage } from "@/components/NextPage";
import { Reveal } from "@/components/Reveal";
import { ScrollStory } from "@/components/ScrollStory";
import { Technology } from "@/components/Technology";
import { getAreas, getFilm, getProfile, getStory, getTechnologies } from "@/lib/content";

/** Only about the person. Projects are at /work. */
export default async function Home() {
  const [profile, story, film, areas, technologies] = await Promise.all([getProfile(), getStory(), getFilm(), getAreas(), getTechnologies()]);
  return (
    <>
      <FieldLoader facets={profile.facets} />
      <main id="main">
        <Hero profile={profile} />
        <div className="after">
          <About bio={profile.bio} />
          <Journey {...story} />
        </div>
        <Reveal film={film} />
        <div className="after">
          <Capabilities areas={areas} />
          <Technology items={technologies} />
        </div>
        <NextPage href="/work" title={["What I have", "built."]} text="That is me. Now see" />
      </main>
      <Footer profile={profile} starring={film.items.map((p) => p.name)} />
      <ScrollStory />
    </>
  );
}
