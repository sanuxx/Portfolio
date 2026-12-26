import type { CollectionConfig } from "payload";
import { sceneOptions } from "../content/scenes";
import { link, pageAddress } from "./fields";
import { refresh, signedIn } from "./refresh";

export const Projects: CollectionConfig = {
  slug: "projects",
  orderable: true,
  defaultSort: "_order",
  admin: {
    useAsTitle: "name",
    group: "Website",
    defaultColumns: ["name", "status", "visible"],
    description: "Drag the rows to change the order on the site. For eArrow work, use general descriptions only: no client names, metrics, screenshots or architecture without approval.",
  },
  access: { create: signedIn, read: signedIn, update: signedIn, delete: signedIn },
  versions: { maxPerDoc: 20 },
  hooks: { afterChange: [refresh], afterDelete: [refresh] },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Overview",
          fields: [
            { name: "name", type: "text", required: true, maxLength: 60 },
            {
              name: "status", type: "select", required: true, defaultValue: "Concept",
              options: ["Completed", "Ongoing", "Prototype", "Concept"],
              admin: { description: "Choose what is true today. A concept is never shown as a finished product." },
            },
            { name: "problem", label: "Question it answers", type: "textarea", required: true, maxLength: 140 },
            { name: "summary", label: "Short description", type: "textarea", required: true, maxLength: 220 },
          ],
        },
        {
          label: "Project page",
          fields: [
            {
              type: "row",
              fields: [
                { name: "ideaFirst", label: "Headline, first line", type: "text", required: true, maxLength: 40 },
                { name: "ideaSecond", label: "Headline, second line (italic)", type: "text", required: true, maxLength: 40 },
              ],
            },
            { name: "approach", type: "textarea", required: true, maxLength: 600 },
            {
              name: "steps", type: "array", required: true, minRows: 3, maxRows: 4, labels: { singular: "Step", plural: "Steps" },
              admin: { description: "The camera moves to a new part of the picture for each step. Describe the general idea, not the real system design." },
              fields: [
                { name: "title", type: "text", required: true, maxLength: 40 },
                { name: "text", type: "textarea", required: true, maxLength: 160 },
              ],
            },
          ],
        },
        {
          label: "Role, technologies, links",
          description: "Anything left empty here stays hidden on the public site.",
          fields: [
            { name: "role", label: "My role", type: "textarea", maxLength: 300 },
            { name: "technologies", type: "text", hasMany: true, admin: { description: "Type a name and press Enter. Only list what you have approval to mention." } },
            {
              name: "links", type: "array", labels: { singular: "Link", plural: "Links" },
              fields: [{ name: "label", type: "text", required: true, maxLength: 40 }, link({ name: "href", label: "Address", required: true })],
            },
          ],
        },
      ],
    },
    { name: "visible", label: "Show on the site", type: "checkbox", defaultValue: true, admin: { position: "sidebar" } },
    { name: "scene", label: "3D scene", type: "select", required: true, options: sceneOptions, admin: { position: "sidebar" } },
    pageAddress("/work/"),
  ],
};
