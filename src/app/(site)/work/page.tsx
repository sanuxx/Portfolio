import type { Metadata } from "next";
import { Lab } from "@/components/Lab";
import { NextPage } from "@/components/NextPage";
import { Process } from "@/components/Process";
import { Work } from "@/components/Work";
import { getLab, getProfile, getProjects } from "@/lib/content";

export const generateMetadata = async (): Promise<Metadata> => ({
  title: `Work, ${(await getProfile()).name}`,
  description: "An overall picture of the systems I have built and the ones still taking shape.",
});

export default async function WorkPage() {
  const [projects, topics] = await Promise.all([getProjects(), getLab()]);
  return (
    <main id="main" className="night">
      <Work projects={projects} />
      <div className="after">
        <Process />
        {topics.length > 0 && <Lab topics={topics} />}
      </div>
      <NextPage href="/life" title={["Life", "beyond work."]} text="Enough about work" />
    </main>
  );
}
