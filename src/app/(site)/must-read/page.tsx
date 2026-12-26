import { filesOnly } from "@/lib/hosting";
import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";
import { MustRead } from "@/components/MustRead";
import { photoCredits } from "@/content/mustRead";
import { getProfile } from "@/lib/content";

export const generateMetadata = async (): Promise<Metadata> => ({
  title: `Must read, ${(await getProfile()).name}`,
  description: "The part of me that a website cannot show: people, nature, and who we are beyond our careers.",
});

export default function MustReadPage() {
  return (
    <main id="main" className="night">
      <MustRead />
      <section id="contact" className="must-talk" aria-labelledby="must-talk-title">
        <h2 id="must-talk-title">Let us meet, <em>and have a chat.</em></h2>
        {!filesOnly && <p>This goes straight to me, not to a machine. I will read it, and I will write back.</p>}
        <ContactForm page="/must-read" topic="Just saying hello" ask="Tell me something true" />
      </section>
      {/* A quiet door: this page is not in the menu */}
      <Link href="/only-a-spark" className="must-door" data-cursor><i aria-hidden="true" /><span>There is one more thing. <em>It is quiet in there.</em></span></Link>
      <p className="must-credits">
        Photographs from Wikimedia Commons, cropped and darkened, under <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener">CC BY-SA 4.0</a>:{" "}
        {photoCredits.map((p, i) => <span key={p.href}>{i > 0 && ", "}<a href={p.href} rel="noopener">{p.title}</a> by {p.by}</span>)}.
      </p>
    </main>
  );
}
