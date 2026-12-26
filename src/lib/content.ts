import { filesOnly } from "@/lib/hosting";
import "server-only";
import config from "@payload-config";
import { getPayload } from "payload";
import { cache } from "react";
import { type LessonGroup, lessonGroups } from "@/content/library";
import { scenes } from "@/content/scenes";
import type { Book, Download, Film, Invite, Item, LabTopic, Lesson, Life, Paper, Profile, Project, Star, Story, Technology } from "@/content/types";
import type { File } from "@/payload-types";

/* Reads what you wrote at /admin and hands the site only what it needs. */
const cms = cache(() => getPayload({ config }));

export const getProfile = cache(async (): Promise<Profile> => {
  const p = await (await cms()).findGlobal({ slug: "profile" });
  return {
    name: p.name,
    title: p.title,
    position: p.position,
    headline: [p.headlineFirst, p.headlineSecond],
    intro: p.intro,
    facets: p.facets.map(({ title, text }) => ({ title, text })),
    bio: { title: [p.bioFirst, p.bioSecond], text: p.bio },
    email: p.email || null,
    social: [
      { label: "LinkedIn", href: p.linkedin || null },
      { label: "GitHub", href: p.github || null },
    ],
  };
});

export const getStory = cache(async (): Promise<Story> => {
  const s = await (await cms()).findGlobal({ slug: "story" });
  return { journey: (s.journey ?? []).map(({ when, title, text }) => ({ when, title, text: text || null })), beyond: s.beyond || null };
});

export const getProjects = cache(async (): Promise<Project[]> => {
  const { docs } = await (await cms()).find({ collection: "projects", where: { visible: { equals: true } }, sort: "_order", pagination: false, depth: 0 });
  return docs.map((p) => {
    const { label: _, focus, ...scene } = scenes[p.scene];
    return {
      ...scene,
      slug: p.slug,
      name: p.name,
      status: p.status,
      problem: p.problem,
      summary: p.summary,
      idea: [p.ideaFirst, p.ideaSecond],
      approach: p.approach,
      steps: p.steps.map((s, i) => ({ title: s.title, text: s.text, focus: focus[Math.min(i, focus.length - 1)] })),
      role: p.role || null,
      technologies: p.technologies ?? [],
      links: (p.links ?? []).map(({ label, href }) => ({ label, href })),
    };
  });
});

const items = (list: { name: string; text: string }[]): Item[] => list.map(({ name, text }) => ({ name, text }));

export const getAreas = cache(async () => items((await (await cms()).findGlobal({ slug: "areas" })).items));

export const getFilm = cache(async (): Promise<Film> => {
  const p = await (await cms()).findGlobal({ slug: "principles" });
  return { items: items(p.items), closingLine: p.closingLine };
});

export const getTechnologies = cache(async (): Promise<Technology[]> =>
  (await (await cms()).findGlobal({ slug: "technologies" })).items.map(({ name, group }) => ({ name, group })));

export const getLab = cache(async (): Promise<LabTopic[]> => {
  const { items: topics } = await (await cms()).findGlobal({ slug: "lab", depth: 1 });
  return (topics ?? []).map(({ topic, question, project }) => ({
    topic,
    question,
    project: project && typeof project === "object" && project.visible ? project.slug : null,
  }));
});

export const getLife = cache(async (): Promise<Life> => {
  const l = await (await cms()).findGlobal({ slug: "life" });
  return { hobbies: (l.hobbies ?? []).map(({ name, text, scene }) => ({ name, text, scene })), idle: (l.idle ?? []).map((i) => i.text) };
});

const shown = { where: { visible: { equals: true } }, sort: "_order", pagination: false, depth: 1 } as const;

/** A relation is a bare number when its file is gone. */
const download = (file?: number | File | null): Download | null => {
  if (!file || typeof file !== "object" || filesOnly) return null;
  const size = file.filesize ?? 0;
  return { href: `/files/${file.id}`, size: size < 1e6 ? `${Math.max(1, Math.round(size / 1e3))} KB` : `${(size / 1e6).toFixed(1)} MB` };
};

export const getBooks = cache(async (): Promise<Book[]> => {
  const { docs } = await (await cms()).find({ collection: "books", ...shown });
  return docs.map((b) => ({ slug: b.slug, title: b.title, subtitle: b.subtitle || null, about: b.about, cover: b.cover, withAI: Boolean(b.withAI), readable: !filesOnly && Boolean(b.pdf && typeof b.pdf === "object") }));
});

export const getResearch = cache(async (): Promise<Paper[]> => {
  const { docs } = await (await cms()).find({ collection: "research", ...shown });
  return docs.map((r) => ({ slug: r.slug, kind: r.kind, title: r.title, status: r.status, question: r.question, summary: r.summary, found: r.found || null, updates: (r.updates ?? []).map(({ when, text }) => ({ when, text })), people: r.people || null, pdf: download(r.pdf), link: r.link || null, open: Boolean(r.open) }));
});

export const getInvite = cache(async (): Promise<Invite> => {
  const i = await (await cms()).findGlobal({ slug: "invite" });
  return {
    sparks: (i.sparks ?? []).map(({ one, two, question }) => ({ one, two, question })),
    gifts: (i.gifts ?? []).map(({ you, me }) => ({ you, me })),
    steps: (i.steps ?? []).map(({ title, text }) => ({ title, text })),
  };
});

/** Approved questions from visitors, oldest first, so a star keeps its place in the sky. */
export const getStars = cache(async (): Promise<Star[]> => {
  const { docs } = await (await cms()).find({ collection: "stars", where: { visible: { equals: true } }, sort: "createdAt", limit: 80, depth: 0 });
  return docs.map(({ question, name }) => ({ question, name: name || null }));
});

export const getLessons = cache(async (): Promise<Lesson[]> => {
  const { docs } = await (await cms()).find({ collection: "lessons", ...shown });
  const place = (l: { group: LessonGroup }) => lessonGroups.findIndex((g) => g.value === l.group);
  return docs.sort((a, b) => place(a) - place(b)).map((l) => ({
    slug: l.slug,
    title: l.title,
    group: l.group,
    summary: l.summary,
    visual: l.visual || null,
    media: !filesOnly && l.media && typeof l.media === "object" ? { src: `/files/${l.media.id}`, alt: l.media.alt || "", video: Boolean(l.media.mimeType?.startsWith("video/")) } : null,
    takeaway: l.takeaway || null,
    tryIt: l.tryIt || null,
    pdf: download(l.pdf),
  }));
});
