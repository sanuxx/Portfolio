import { filesOnly } from "@/lib/hosting";
import type { Metadata } from "next";
import { AskLink } from "@/components/AskLink";
import { ContactForm } from "@/components/ContactForm";
import { Embers } from "@/components/Embers";
import { Halves } from "@/components/Halves";
import { NextPage } from "@/components/NextPage";
import { Path } from "@/components/Path";
import { Shaping } from "@/components/Shaping";
import { Sky } from "@/components/Sky";
import { Sparks } from "@/components/Sparks";
import { researchSteps as steps } from "@/content/library";
import type { Paper } from "@/content/types";
import { getInvite, getLab, getProfile, getResearch, getStars } from "@/lib/content";

const intro = "An open invitation to do research and make new things together. Bring a question, let me join your project, or team up with me and start one.";

export const generateMetadata = async (): Promise<Metadata> => ({ title: `Research and Innovation, ${(await getProfile()).name}`, description: intro });

/** Research and innovations look the same. Only the names of their steps differ. */
function Entries({ list }: { list: Paper[] }) {
  return (
    <ul>
      {list.map((r) => {
        const kind = r.kind, now = steps.findIndex((s) => s.value === r.status);
        return (
          <li key={r.slug} id={r.slug}>
            <div className="paper-head">
              <h3>{r.title}</h3>
              <p className="sr-only">Status: {steps[now][kind]}</p>
              <ol className="stages" aria-hidden="true">
                {steps.map((s, i) => <li key={s.value} data-done={i <= now || undefined} data-now={i === now || undefined}>{s[kind]}</li>)}
              </ol>
              {r.people && <p className="paper-people">With {r.people}</p>}
            </div>
            <div className="paper-body">
              <p className="papers-question">{r.question}</p>
              <details>
                <summary data-cursor>Look closer<span className="sr-only"> at {r.title}</span></summary>
                <p>{r.summary}</p>
                {r.found && <div className="paper-found"><h4>{kind === "innovation" ? "What I learned so far" : "What I found so far"}</h4><p>{r.found}</p></div>}
                {r.updates.length > 0 && <dl>{r.updates.map((u, i) => <div key={i}><dt>{u.when}</dt><dd>{u.text}</dd></div>)}</dl>}
              </details>
              <p className="papers-links">
                {r.pdf && <a href={r.pdf.href} download data-cursor>Download PDF<span className="sr-only"> of {r.title}</span>&nbsp;({r.pdf.size})</a>}
                {r.link && <a href={r.link} rel="noopener" data-cursor>Read more<span className="sr-only"> about {r.title}</span></a>}
                {r.open && <AskLink about={r.title}>Work on this with me<span className="sr-only">: {r.title}</span></AskLink>}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default async function ResearchPage() {
  const [entries, topics, { sparks, gifts, steps }, asked, { email, social }] = await Promise.all([getResearch(), getLab(), getInvite(), getStars(), getProfile()]);
  const papers = entries.filter((e) => e.kind === "research"), innovations = entries.filter((e) => e.kind === "innovation");
  const links = [...(email ? [{ label: email, href: `mailto:${email}` }] : []), ...social.flatMap((s) => (s.href ? [{ label: s.label, href: s.href }] : []))];
  return (
    <main id="main" className="night">
      <Embers>
        <h1>Research and <em>innovation.</em></h1>
        <p>Everything starts loose. Let&rsquo;s give it a shape together.</p>
      </Embers>
      {sparks.length > 0 && <Sparks sparks={sparks} />}
      {gifts.length > 0 && <Halves gifts={gifts} />}
      {steps.length > 0 && <Path steps={steps} />}
      <Sky stars={[...topics.map((t) => ({ question: t.question, name: null })), ...asked]} />

      {papers.length > 0 && (
        <section className="papers" aria-labelledby="papers-title">
          <h2 id="papers-title">What I am <em>finding out.</em></h2>
          <Entries list={papers} />
        </section>
      )}

      {innovations.length > 0 && (
        <section className="papers" aria-labelledby="making-title">
          <h2 id="making-title">What I am <em>making.</em></h2>
          <Entries list={innovations} />
        </section>
      )}

      <section id="contact" className="together" aria-labelledby="together-title">
        <Shaping />
        <h2 id="together-title">Two heads, <em>one question.</em></h2>
        {!filesOnly && <p>Start writing, and watch it take shape.</p>}
        <ContactForm page="/research" topic="Research together" />
        {links.length > 0 && <ul>{links.map((l) => <li key={l.href}><a href={l.href} rel="me noopener">{l.label}</a></li>)}</ul>}
      </section>
      <NextPage href="/must-read" title={["Must", "read."]} text="Before you go" />
    </main>
  );
}
