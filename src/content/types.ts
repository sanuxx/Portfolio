import type { Cover, HobbyScene, LessonGroup, LessonVisual, ResearchKind } from "./library";
import type { Scene } from "./scenes";

export type Item = { name: string; text: string };

/** Null values show as marked placeholders in preview and are left out of the public site. */
export type Profile = {
  name: string;
  title: string;
  position: string;
  headline: [string, string];
  intro: string;
  facets: { title: string; text: string }[];
  bio: { title: [string, string]; text: string };
  email: string | null;
  social: { label: string; href: string | null }[];
};

/** The personal part of the home page. Empty parts stay hidden. */
export type Story = { journey: { when: string; title: string; text: string | null }[]; beyond: string | null };

export type Life = { hobbies: { name: string; text: string; scene: HobbyScene }[]; idle: string[] };

/** An uploaded file, at an address that visitors can use */
export type Download = { href: string; size: string };
export type Book = { slug: string; title: string; subtitle: string | null; about: string; cover: Cover; withAI: boolean; readable: boolean };
export type Paper = { slug: string; kind: ResearchKind; title: string; status: "Exploring" | "In progress" | "Published"; question: string; summary: string; found: string | null; updates: { when: string; text: string }[]; people: string | null; pdf: Download | null; link: string | null; open: boolean };
export type Lesson = {
  slug: string;
  title: string;
  group: LessonGroup;
  summary: string;
  visual: LessonVisual | null;
  /** Shown instead of the built-in animation */
  media: { src: string; alt: string; video: boolean } | null;
  takeaway: string | null;
  /** One small thing to notice or do in everyday life */
  tryIt: string | null;
  pdf: Download | null;
};

export type Project = Omit<Scene, "label" | "focus"> & {
  slug: string;
  name: string;
  status: "Completed" | "Ongoing" | "Prototype" | "Concept";
  problem: string;
  summary: string;
  /** Headline of the project page. The second part is set in italics. */
  idea: [string, string];
  approach: string;
  steps: { title: string; text: string; focus: Scene["focus"][number] }[];
  role: string | null;
  technologies: string[];
  links: { label: string; href: string }[];
};

export type Technology = { name: string; group: string };
export type LabTopic = { topic: string; question: string; project: string | null };
export type Film = { items: Item[]; closingLine: string };

/** Parts of the Research and Innovation page */
export type Invite = { sparks: { one: string; two: string; question: string }[]; gifts: { you: string; me: string }[]; steps: { title: string; text: string }[] };
export type Star = { question: string; name: string | null };
