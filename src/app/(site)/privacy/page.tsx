import { filesOnly } from "@/lib/hosting";
import type { Metadata } from "next";
import Link from "next/link";
import { Fill } from "@/components/Fill";
import { getProfile } from "@/lib/content";
import { preview } from "@/lib/preview";

export const generateMetadata = async (): Promise<Metadata> => ({ title: `Privacy, ${(await getProfile()).name}`, description: "What this website does, and does not do, with your information." });

export default async function Privacy() {
  const { email } = await getProfile();
  return (
    <main id="main" className="plain">
      <h1>Nothing <em>to hide.</em></h1>
      <p className="plain-lead">This site is here to show my work, not to collect information about you.</p>
      <h2>What this site does not do</h2>
      <p>It sets no cookies, runs no analytics and shows no adverts. Fonts and images come from this site itself, so visiting it does not contact other companies.</p>
      <p>Your own browser remembers which ideas on the Learn page you have finished, and where you stopped in a book. That is never sent to me, and clearing your browser data removes it.</p>
      {filesOnly ? (
        <>
          <h2>Hosting</h2>
          <p>This early version is hosted on GitHub Pages. GitHub records the network address of visitors for security, under <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener">its own privacy statement</a>. The forms are not open yet, so nothing you write here is collected.</p>
        </>
      ) : (
        <>
          <h2>If you write to me</h2>
          <p>The contact form saves your name, WhatsApp number, message and what it is about on this site&rsquo;s own server, where only I can read them. I use them to reply to you, and for nothing else. I answer on WhatsApp, so from then on WhatsApp&rsquo;s own privacy policy applies to our chat. Ask me to delete what you sent and I will.</p>
          <p>To limit spam, the server remembers the network address of recent senders for about an hour. It is held in memory and never saved with your message.</p>
          <h2>If you add a question to the sky</h2>
          <p>On the Research and Innovation page, your question and the first name you give, if any, are saved on this site&rsquo;s own server. Everyone can see them once I have approved them. Ask me to remove yours and I will.</p>
          <h2>If you read a book</h2>
          <p>To stop books from being collected in bulk, the server counts how many pages each network address asks for, for about ten minutes. That is also held in memory only, and never saved.</p>
        </>
      )}
      {preview && (
        <>
          <h2>Hosting</h2>
          <p><Fill value={null} label="Where the site is hosted, and how long server logs are kept" /></p>
        </>
      )}
      {(email || preview) && (
        <>
          <h2>Questions</h2>
          <p>{email ? <a href={`mailto:${email}`}>{email}</a> : <Fill value={null} label="Your email" />}</p>
        </>
      )}
      <p className="plain-date">Last updated 26 December 2026</p>
      <Link className="button" href="/" data-cursor><span aria-hidden="true">←</span> Back to the start</Link>
    </main>
  );
}
