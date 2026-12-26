import type { Metadata } from "next";
import { Drift } from "@/components/Drift";
import { HobbyScene } from "@/components/HobbyScene";
import { NextPage } from "@/components/NextPage";
import { getLife, getProfile } from "@/lib/content";

export const generateMetadata = async (): Promise<Metadata> => ({
  title: `Life, ${(await getProfile()).name}`,
  description: "Hobbies, and what I do when I am doing nothing.",
});

export default async function LifePage() {
  const { hobbies, idle } = await getLife();
  return (
    <main id="main">
      <section className="opening">
        <h1>Life <em>beyond work.</em></h1>
        <p>The things I love, and what happens when I have nothing to do.</p>
      </section>
      {hobbies.map((h) => (
        <section key={h.name} className="hobby" data-scene={h.scene} aria-label={h.name}>
          <HobbyScene scene={h.scene} />
          <div>
            <h2>{h.name}</h2>
            <p>{h.text}</p>
          </div>
        </section>
      ))}
      {idle.length > 0 && (
        <section className="idle" aria-labelledby="idle-title">
          <h2 id="idle-title">When I am <em>doing nothing.</em></h2>
          <Drift lines={idle} />
        </section>
      )}
      <NextPage href="/books" title={["My", "books."]} text="Some of those thoughts become" />
    </main>
  );
}
