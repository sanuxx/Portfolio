import type { CollectionConfig, GlobalConfig } from "payload";
import { starLimits } from "../content/contact";
import { refresh, signedIn } from "./refresh";

/** Questions from visitors, written by the form on the server (src/lib/stars.ts).
 *  No version history, so deleting one really removes it. */
export const Stars: CollectionConfig = {
  slug: "stars",
  labels: { singular: "Question for the sky", plural: "Questions for the sky" },
  defaultSort: "-createdAt",
  admin: { useAsTitle: "question", group: "Inbox", defaultColumns: ["question", "name", "visible", "createdAt"], description: "Sent by visitors at /research. A question becomes a star only after you tick \"Show in the sky\"." },
  access: { create: signedIn, read: signedIn, update: signedIn, delete: signedIn },
  hooks: { afterChange: [refresh], afterDelete: [refresh] },
  fields: [
    { name: "question", type: "textarea", required: true, maxLength: starLimits.question },
    { name: "name", label: "First name, if they gave one", type: "text", maxLength: starLimits.name },
    { name: "visible", label: "Show in the sky", type: "checkbox", defaultValue: false, index: true, admin: { position: "sidebar", description: "Read it first: everyone can see it." } },
  ],
};

export const Invite: GlobalConfig = {
  slug: "invite",
  label: "Working together",
  admin: { group: "Website", description: "Parts of /research. A part with nothing in it is hidden." },
  access: { read: signedIn, update: signedIn },
  versions: { max: 20 },
  hooks: { afterChange: [refresh] },
  fields: [
    {
      name: "sparks", label: "Need a spark?", type: "array", maxRows: 60, labels: { singular: "Spark", plural: "Sparks" },
      admin: { description: "Two everyday things that meet, and the question they make." },
      fields: [
        { type: "row", fields: [{ name: "one", label: "One thing", type: "text", required: true, maxLength: 18 }, { name: "two", label: "Another thing", type: "text", required: true, maxLength: 18 }] },
        { name: "question", type: "text", required: true, maxLength: 110 },
      ],
    },
    {
      name: "gifts", label: "What you bring, what I bring", type: "array", maxRows: 8, labels: { singular: "Pair", plural: "Pairs" },
      admin: { description: "What a visitor can have, and what you add to it. Promise only what you can really give." },
      fields: [{ type: "row", fields: [{ name: "you", label: "They bring", type: "text", required: true, maxLength: 20 }, { name: "me", label: "I bring", type: "text", required: true, maxLength: 32 }] }],
    },
    {
      name: "steps", label: "How we would work", type: "array", maxRows: 5, labels: { singular: "Step", plural: "Steps" },
      fields: [{ type: "row", fields: [{ name: "title", label: "One word", type: "text", required: true, maxLength: 12 }, { name: "text", label: "A few words", type: "text", required: true, maxLength: 40 }] }],
    },
  ],
};
