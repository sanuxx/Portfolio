import path from "node:path";
import type { CollectionConfig, GlobalConfig, UploadField } from "payload";
import { covers, hobbyScenes, lessonGroups, lessonVisuals, researchSteps } from "../content/library";
import { link, pageAddress } from "./fields";
import { refresh, signedIn } from "./refresh";

const access = { create: signedIn, read: signedIn, update: signedIn, delete: signedIn };
const shared = {
  orderable: true,
  defaultSort: "_order",
  access,
  versions: { maxPerDoc: 20 },
  hooks: { afterChange: [refresh], afterDelete: [refresh] },
} satisfies Partial<CollectionConfig>;
const visible = { name: "visible", label: "Show on the site", type: "checkbox", defaultValue: true, admin: { position: "sidebar" } } as const;
const pdf = (description: string): UploadField => ({
  name: "pdf", label: "PDF", type: "upload", relationTo: "files",
  filterOptions: { mimeType: { equals: "application/pdf" } },
  admin: { description },
});

/** Uploads stay private in data/files. Visitors only get a file through /files, once something visible uses it. */
export const Files: CollectionConfig = {
  slug: "files",
  labels: { singular: "File", plural: "Files" },
  admin: { group: "Library", useAsTitle: "filename", description: "PDFs, pictures and videos. A file is public only while a visible idea or research item uses it. Books are never given out as files." },
  access,
  upload: {
    staticDir: path.resolve(/* turbopackIgnore: true */ process.env.FILES_DIR || "data/files"),
    mimeTypes: ["application/pdf", "image/png", "image/jpeg", "image/webp", "video/mp4", "video/webm"],
    crop: false,
    focalPoint: false,
  },
  hooks: { afterChange: [refresh], afterDelete: [refresh] },
  fields: [{ name: "alt", label: "Description", type: "text", maxLength: 160, admin: { description: "For pictures and videos: what they show, for people who cannot see them." } }],
};

export const Books: CollectionConfig = {
  ...shared,
  slug: "books",
  admin: { useAsTitle: "title", group: "Library", defaultColumns: ["title", "pdf", "visible"], description: "Upload the PDF and it can be read at /books, but not downloaded. Without a PDF, the book is shown as coming soon." },
  fields: [
    { name: "title", type: "text", required: true, maxLength: 70 },
    { name: "subtitle", type: "text", maxLength: 110 },
    { name: "about", label: "What it is about", type: "textarea", required: true, maxLength: 500 },
    pdf("Visitors read it page by page on the site. They never get this file."),
    { name: "withAI", label: "Written with my AI agents", type: "checkbox", defaultValue: true, admin: { description: "Says so on the page, so readers know." } },
    { name: "cover", label: "Cover colour, until there is a PDF", type: "select", required: true, defaultValue: "lavender", options: [...covers], admin: { position: "sidebar" } },
    visible,
    pageAddress("/books/#"),
  ],
};

export const Research: CollectionConfig = {
  ...shared,
  slug: "research",
  labels: { singular: "Research or innovation", plural: "Research and Innovation" },
  admin: { useAsTitle: "title", group: "Library", defaultColumns: ["title", "kind", "status", "visible"] },
  fields: [
    { name: "kind", label: "What it is", type: "select", required: true, defaultValue: "research", options: [{ value: "research", label: "Research: finding something out" }, { value: "innovation", label: "Innovation: making something new" }] },
    { name: "title", type: "text", required: true, maxLength: 110 },
    { name: "status", type: "select", required: true, defaultValue: "Exploring", options: researchSteps.map((s) => ({ value: s.value, label: `${s.research} (innovation: ${s.innovation})` })), admin: { description: "Choose what is true today." } },
    { name: "question", label: "The question or problem", type: "textarea", required: true, maxLength: 200 },
    { name: "summary", type: "textarea", required: true, maxLength: 900 },
    { name: "found", label: "What I found so far", type: "textarea", maxLength: 900, admin: { description: "Optional. The answer in plain words, also when it is not the one you expected." } },
    {
      name: "updates", label: "Notes along the way", type: "array", maxRows: 30, labels: { singular: "Note", plural: "Notes" },
      admin: { description: "Optional. Short dated notes, newest first, so people can follow the work." },
      fields: [
        { name: "when", type: "text", required: true, maxLength: 24, admin: { description: "For example: January 2027" } },
        { name: "text", type: "textarea", required: true, maxLength: 300 },
      ],
    },
    { name: "people", label: "Who worked on it with me", type: "text", maxLength: 160, admin: { description: "Optional. Ask people before you name them." } },
    pdf("The paper or notes, for people to download."),
    link({ name: "link", label: "Link to the paper or code" }),
    { name: "open", label: "Looking for people to work with", type: "checkbox", defaultValue: false },
    visible,
    pageAddress("/research/#"),
  ],
};

export const Lessons: CollectionConfig = {
  ...shared,
  slug: "lessons",
  labels: { singular: "One-minute idea", plural: "One-minute ideas" },
  admin: { useAsTitle: "title", group: "Library", defaultColumns: ["title", "group", "visible"], description: "One idea, one minute: a title, two short sentences, a picture and one line to remember." },
  fields: [
    { name: "title", type: "text", required: true, maxLength: 70 },
    { name: "group", label: "What it is about", type: "select", required: true, defaultValue: "work", options: lessonGroups.map(({ value, label }) => ({ value, label })), admin: { position: "sidebar" } },
    { name: "summary", label: "The idea, in two short sentences", type: "textarea", required: true, maxLength: 160 },
    { name: "visual", label: "Built-in animation", type: "select", options: [...lessonVisuals], admin: { description: "One that visitors can play with. Leave empty to use your own picture or video." } },
    { name: "media", label: "Your own picture or video", type: "upload", relationTo: "files", filterOptions: { mimeType: { not_equals: "application/pdf" } }, admin: { description: "Optional. Shown instead of the built-in animation." } },
    { name: "takeaway", label: "One line to remember", type: "textarea", maxLength: 120 },
    { name: "tryIt", label: "Try this today", type: "textarea", maxLength: 300, admin: { description: "One small thing to notice or do in everyday life." } },
    pdf("Optional notes to download."),
    visible,
    pageAddress("/learn/"),
  ],
};

export const Life: GlobalConfig = {
  slug: "life",
  label: "Hobbies and idle time",
  admin: { group: "Website" },
  access: { read: signedIn, update: signedIn },
  versions: { max: 20 },
  hooks: { afterChange: [refresh] },
  fields: [
    {
      name: "hobbies", type: "array", maxRows: 8, labels: { singular: "Hobby", plural: "Hobbies" },
      fields: [
        { name: "name", type: "text", required: true, maxLength: 24 },
        { name: "text", type: "textarea", required: true, maxLength: 240 },
        { name: "scene", label: "Moving background", type: "select", required: true, defaultValue: "waves", options: [...hobbyScenes] },
      ],
    },
    {
      name: "idle", label: "When I am doing nothing", type: "array", maxRows: 10, labels: { singular: "Line", plural: "Lines" },
      admin: { description: "Short lines that drift across the page." },
      fields: [{ name: "text", type: "text", required: true, maxLength: 70 }],
    },
  ],
};
