import Link from "next/link";
import type { Profile } from "@/content/types";
import { preview } from "@/lib/preview";
import { ContactForm } from "./ContactForm";
import { Fill } from "./Fill";

export function Footer({ profile, starring }: { profile: Profile; starring: string[] }) {
  return (
    <footer id="contact" className="footer">
      <h2>Let&rsquo;s build <em>something meaningful.</em></h2>
      <p>Have an idea, a problem or a collaboration in mind? I&rsquo;d like to hear about it.</p>
      <ContactForm />
      <ul>
        {(profile.email || preview) && (
          <li>
            {profile.email ? <a href={`mailto:${profile.email}`}>{profile.email}</a> : <Fill value={null} label="Your email" />}
          </li>
        )}
        {profile.social.map((s) =>
          s.href ? (
            <li key={s.label}><a href={s.href} rel="me noopener">{s.label}</a></li>
          ) : preview ? (
            <li key={s.label}><Fill value={null} label={`${s.label} link`} /></li>
          ) : null,
        )}
      </ul>
      {/* The page is one long shot, so it closes with credits. */}
      <dl className="credits">
        <div><dt>Starring</dt><dd>{starring.join(", ")}</dd></div>
        <div><dt>Directed by</dt><dd>Your scrolling</dd></div>
        <div><dt>Next feature</dt><dd>Your idea</dd></div>
        <div><dt>The end?</dt><dd><a href="#main">Watch it again</a> or read about <Link href="/privacy">privacy</Link></dd></div>
      </dl>
    </footer>
  );
}
