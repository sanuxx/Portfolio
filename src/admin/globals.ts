import type { GlobalConfig } from "payload";
import { technologyGroups } from "../content/about";
import { link } from "./fields";
import { refresh, signedIn } from "./refresh";

const shared = {
  admin: { group: "Website" },
  access: { read: signedIn, update: signedIn },
  versions: { max: 20 },
  hooks: { afterChange: [refresh] },
} satisfies Partial<GlobalConfig>;

export const Profile: GlobalConfig = {
  ...shared,
  slug: "profile",
  label: "Profile and contact",
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Contact and links",
          description: "Anything left empty here stays hidden on the public site.",
          fields: [
            { name: "email", label: "Public email", type: "email", admin: { description: "Shown to everyone who visits the site." } },
            link({ name: "linkedin", label: "LinkedIn address" }),
            link({ name: "github", label: "GitHub address" }),
          ],
        },
        {
          label: "Opening",
          fields: [
            { name: "name", type: "text", required: true, maxLength: 40 },
            { name: "title", type: "text", required: true, maxLength: 60 },
            { name: "position", label: "Current role", type: "text", required: true, maxLength: 80 },
            {
              type: "row",
              fields: [
                { name: "headlineFirst", label: "Headline, first line", type: "text", required: true, maxLength: 24 },
                { name: "headlineSecond", label: "Headline, second line (italic)", type: "text", required: true, maxLength: 24 },
              ],
            },
            { name: "intro", type: "textarea", required: true, maxLength: 200 },
            {
              name: "facets", label: "Glass panels", type: "array", required: true, minRows: 4, maxRows: 4,
              fields: [
                { type: "row", fields: [{ name: "title", type: "text", required: true, maxLength: 14 }, { name: "text", type: "text", required: true, maxLength: 20 }] },
              ],
            },
          ],
        },
        {
          label: "Biography",
          fields: [
            {
              type: "row",
              fields: [
                { name: "bioFirst", label: "Headline, first line", type: "text", required: true, maxLength: 30 },
                { name: "bioSecond", label: "Headline, second line (italic)", type: "text", required: true, maxLength: 30 },
              ],
            },
            { name: "bio", label: "Biography", type: "textarea", required: true, maxLength: 420, admin: { description: "Lights up one word at a time, so short works best." } },
          ],
        },
      ],
    },
  ],
};

export const Story: GlobalConfig = {
  ...shared,
  slug: "story",
  label: "Journey and interests",
  fields: [
    {
      name: "journey", label: "Journey", type: "array", maxRows: 10, labels: { singular: "Stop", plural: "Stops" },
      admin: { description: "Schools, university and work, oldest first. With no stops, the section is hidden." },
      fields: [
        { name: "when", type: "text", required: true, maxLength: 32 },
        { name: "title", type: "text", required: true, maxLength: 60 },
        { name: "text", type: "textarea", maxLength: 180 },
      ],
    },
    { name: "beyond", label: "Other interests", type: "textarea", maxLength: 320, admin: { description: "What you enjoy outside work. Left empty, the section is hidden." } },
  ],
};

export const Areas: GlobalConfig = {
  ...shared,
  slug: "areas",
  label: "Engineering areas",
  fields: [
    {
      name: "items", label: "Areas", type: "array", required: true, minRows: 4, maxRows: 7,
      admin: { description: "The particles form a network, waves, a cube, floors, a process, a light bulb and gears, in this order." },
      fields: [{ name: "name", type: "text", required: true, maxLength: 32 }, { name: "text", type: "textarea", required: true, maxLength: 180 }],
    },
  ],
};

export const Technologies: GlobalConfig = {
  ...shared,
  slug: "technologies",
  label: "Technologies",
  fields: [
    {
      name: "items", label: "Technologies", type: "array", required: true, minRows: 1, maxRows: 40,
      admin: { description: "Only list what you use and could discuss." },
      fields: [
        { type: "row", fields: [{ name: "name", type: "text", required: true, maxLength: 28 }, { name: "group", type: "select", required: true, options: [...technologyGroups] }] },
      ],
    },
  ],
};

export const Lab: GlobalConfig = {
  ...shared,
  slug: "lab",
  label: "Lab",
  fields: [
    {
      name: "items", label: "Topics", type: "array", maxRows: 8,
      admin: { description: "What you are exploring now. The first three questions are also carved into the wall at /research. With no topics, the whole section is hidden." },
      fields: [
        { name: "topic", type: "text", required: true, maxLength: 36 },
        { name: "question", type: "textarea", required: true, maxLength: 160 },
        { name: "project", label: "Related project", type: "relationship", relationTo: "projects" },
      ],
    },
  ],
};

export const Principles: GlobalConfig = {
  ...shared,
  slug: "principles",
  label: "Principles film",
  fields: [
    {
      name: "items", label: "Scenes", type: "array", required: true, minRows: 3, maxRows: 3,
      fields: [{ name: "name", type: "text", required: true, maxLength: 16 }, { name: "text", type: "textarea", required: true, maxLength: 100 }],
    },
    { name: "closingLine", label: "Last line", type: "text", required: true, maxLength: 50 },
  ],
};
