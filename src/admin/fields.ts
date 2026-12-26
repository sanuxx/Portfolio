import type { TextField } from "payload";

/** The last part of a page's address. */
export const pageAddress = (prefix: string): TextField => ({
  name: "slug", label: "Page address", type: "text", required: true, unique: true, index: true,
  validate: (value: unknown) => (typeof value === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)) || "Use small letters, numbers and hyphens only.",
  admin: { position: "sidebar", description: `The part after ${prefix}. Changing it breaks links people have saved.` },
});

/** A web address. Only https links are accepted, so nothing unsafe can be put behind a link. */
export const link = ({ name, label, required = false }: { name: string; label: string; required?: boolean }): TextField => ({
  name, label, required, type: "text",
  validate: (value: unknown) => {
    if (!value) return !required || "Add an address.";
    try {
      return new URL(String(value)).protocol === "https:" || "Start the address with https://";
    } catch {
      return "Enter a full address, starting with https://";
    }
  },
});
