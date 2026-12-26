import type { CollectionConfig } from "payload";
import { limits } from "../content/contact";
import { topics } from "../content/library";
import { signedIn } from "./refresh";

/** Written only by the contact form, on the server (src/lib/contact.ts).
 *  No version history, so deleting a message really removes it. */
export const Messages: CollectionConfig = {
  slug: "messages",
  defaultSort: "-createdAt",
  admin: {
    useAsTitle: "name",
    group: "Inbox",
    defaultColumns: ["name", "phone", "topic", "status", "createdAt"],
    description: "Sent from the contact forms. Open one to reply on WhatsApp. Be careful with links and requests from people you don't know.",
  },
  access: { create: () => false, read: signedIn, update: signedIn, delete: signedIn },
  fields: [
    { name: "name", type: "text", required: true, maxLength: limits.name, admin: { readOnly: true } },
    { name: "phone", label: "WhatsApp number", type: "text", required: true, maxLength: limits.phone, admin: { readOnly: true, components: { Cell: "/admin/components/WhatsApp#WhatsAppCell" } } },
    { name: "reply", type: "ui", admin: { components: { Field: "/admin/components/WhatsApp#WhatsAppButton" } } },
    { name: "topic", label: "About", type: "select", options: [...topics], admin: { readOnly: true } },
    { name: "message", type: "textarea", required: true, maxLength: limits.message, admin: { readOnly: true, rows: 12 } },
    { name: "status", type: "select", required: true, defaultValue: "New", index: true, options: ["New", "Read", "Replied"], admin: { position: "sidebar" } },
  ],
};
