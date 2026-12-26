import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { Fill } from "@/components/Fill";
import { NextProject } from "@/components/NextProject";
import { Walkthrough } from "@/components/Walkthrough";
import { getProfile, getProjects } from "@/lib/content";
import { preview } from "@/lib/preview";

type Props = { params: Promise<{ slug: string }> };

// Projects added at /admin later get their page on the first visit.
export const generateStaticParams = async () => (await getProjects()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [projects, { name }] = await Promise.all([getProjects(), getProfile()]);
  const project = projects.find((p) => p.slug === slug);
  return project ? { title: `${project.name}, ${name}`, description: project.summary } : {};
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const projects = await getProjects();
  const index = projects.findIndex((p) => p.slug === slug);
  const project = projects[index];
  if (!project) notFound();

  const facts = [
    { label: "My role", value: project.role, blank: "Your role, in one or two sentences" },
    { label: "Technologies", value: project.technologies.join(", ") || null, blank: "Approved list of technologies" },
  ].filter((f) => f.value || preview);

  return (
    <ViewTransition enter="scene" exit="scene" default="none">
      <main id="main" className="project" data-tone={project.tone}>
        <Walkthrough project={project} />
        <section className="brief" aria-labelledby="brief-title">
          <h2 id="brief-title">{project.idea[0]} <em>{project.idea[1]}</em></h2>
          <div className="brief-body">
            <p className="brief-lead">{project.summary}</p>
            <p>{project.approach}</p>
            <dl>
              <div><dt>Status</dt><dd>{project.status}</dd></div>
              {facts.map((f) => (
                <div key={f.label}><dt>{f.label}</dt><dd><Fill value={f.value} label={f.blank} /></dd></div>
              ))}
              {project.links.length > 0 && (
                <div><dt>Links</dt><dd>{project.links.map((l) => <a key={l.href} href={l.href} rel="noopener">{l.label}</a>)}</dd></div>
              )}
            </dl>
            <p className="brief-note">
              The pictures are illustrations, not product screenshots, and the steps describe the general idea, not the actual system design.
            </p>
            <Link className="button" href={`/work#${project.slug}`} data-cursor><span aria-hidden="true">←</span> Back to all work</Link>
          </div>
        </section>
        {projects.length > 1 && <NextProject project={projects[(index + 1) % projects.length]} />}
      </main>
    </ViewTransition>
  );
}
