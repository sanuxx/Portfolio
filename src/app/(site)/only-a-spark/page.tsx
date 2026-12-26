import { asset } from "@/lib/hosting";
import type { Metadata } from "next";
import { Noto_Serif_Sinhala } from "next/font/google";
import { NextPage } from "@/components/NextPage";
import { Spark } from "@/components/Spark";
import { everyday, intro, source } from "@/content/spark";
import { getProfile } from "@/lib/content";

const sinhala = Noto_Serif_Sinhala({ subsets: ["sinhala"], weight: "500", variable: "--font-sinhala", preload: false });

export const generateMetadata = async (): Promise<Metadata> => ({
  title: `Only a spark, ${(await getProfile()).name}`,
  description: "What I understood from exploring Buddhism, told by one small light in the dark.",
});

export default function SparkPage() {
  return (
    <main id="main" className={`night ${sinhala.variable}`}>
      <section className="spark-hero">
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet={asset("/spark/sunset-m.webp")} />
          <img src={asset("/spark/sunset-w.webp")} alt="A stone Buddha sitting on a lotus with closed eyes, the setting sun behind his head" fetchPriority="high" />
        </picture>
        <div><h1>Only <em>a spark.</em></h1><p>{intro}</p></div>
      </section>
      <Spark />
      <section className="spark-day" aria-labelledby="spark-day-title">
        <h2 id="spark-day-title">I use it <em>in everyday life.</em></h2>
        <p>You do not need a special day, or a special way to sit. You can look at anything like this.</p>
        <dl>{everyday.map((e) => <div key={e.when}><dt>{e.when}</dt><dd>{e.try}</dd></div>)}</dl>
      </section>
      <section className="spark-salt" aria-labelledby="spark-salt-title">
        <h2 id="spark-salt-title">Nobody can explain <em>the taste of salt.</em></h2>
        <p>You have to taste it. So please do not believe any of this because I wrote it. Look for yourself. Someone can show you the river, but everyone has to build their own boat.</p>
        <p className="spark-note">This is what I have understood so far, not the last word on Buddhism. And it is never a reason to push your feelings away. If you are grieving or going through a dark time, let yourself feel it, and let someone be with you.</p>
        <p className="spark-note">Much of it grew from reading <cite>{source.title}</cite>, a gift of Dhamma by <a href={source.href} rel="noopener">{source.by}</a>. The way it is told here is my own, and so are any mistakes.</p>
      </section>
      <NextPage href="/must-read#contact" title={["Tell me", "what you see."]} text="If this touched something in you" />
    </main>
  );
}
