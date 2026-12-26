import Image from "next/image";
import { site } from "@/content/site";
import type { Profile } from "@/content/types";
import { Magnetic } from "./Magnetic";

const Star = () => (
  <svg viewBox="0 0 24 24" className="star" aria-hidden="true">
    <path d="M12 0 C12.6 8 16 11.4 24 12 C16 12.6 12.6 16 12 24 C11.4 16 8 12.6 0 12 C8 11.4 11.4 8 12 0Z" />
  </svg>
);

export function Hero({ profile }: { profile: Profile }) {
  const [first, second] = profile.headline;
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-stage">
      <h1 id="hero-title" className="hero-title">
        <span>{first}</span> <em>{second}</em>
      </h1>
      <p className="hero-intro">{profile.intro}</p>
      <div className="actions">
        <Magnetic>
          <a className="button button-solid" href="#about" data-cursor>More about me <span aria-hidden="true">→</span></a>
        </Magnetic>
        <Magnetic>
          <a className="button" href="#contact" data-cursor>Get in touch</a>
        </Magnetic>
      </div>

      {/* Shows at once; the 3D scene takes over in the same place. */}
      <Image className="hero-portrait" {...site.portrait} loading="eager" fetchPriority="high" unoptimized />

      <svg className="threads" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
        <path d="M250 415 C250 530, 350 590, 448 602" />
        <path d="M1196 520 C1196 610, 1090 655, 1006 650" />
      </svg>
      <a className="float float-left" href="#about" data-cursor>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16" /></svg>
        <strong>Turn curiosity into working systems.</strong>
        <span>Research, prototype, build.</span>
      </a>
      <a className="float float-right" href="#contact" data-cursor>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H11l-4 4v-4H4zM8.5 9.5h7M8.5 12.5h4" /></svg>
        <strong>Have a problem worth solving?</strong>
        <span>Let&rsquo;s build something meaningful.</span>
      </a>

      <div className="seal" aria-hidden="true">
        <svg viewBox="0 0 120 120">
          <defs><path id="seal-path" d="M60 60 m-47 0 a47 47 0 1 1 94 0 a47 47 0 1 1 -94 0" /></defs>
          <text><textPath href="#seal-path" textLength="290">{site.motto.join(" · ")} ·</textPath></text>
        </svg>
        <Star />
      </div>
      <p className="note note-left"><strong>{profile.title}</strong>{profile.position}</p>
      <p className="note note-right"><Star />Stay curious.</p>
      </div>
    </section>
  );
}
