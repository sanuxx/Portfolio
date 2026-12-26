import "server-only";
import path from "node:path";
import config from "@payload-config";
import { getPayload } from "payload";
import { cache } from "react";
import type { PageSource } from "./bookPages";

/** A visible book with a PDF, for the reader. The PDF's place on the server is never sent to visitors. */
export const findBook = cache(async (slug: string) => {
  const payload = await getPayload({ config });
  const { docs: [book] } = await payload.find({ collection: "books", where: { slug: { equals: slug }, visible: { equals: true } }, limit: 1, depth: 1 });
  const pdf = book?.pdf;
  if (!pdf || typeof pdf !== "object" || !pdf.filename) return null;
  const { name } = await payload.findGlobal({ slug: "profile" });
  const folder = path.resolve(/* turbopackIgnore: true */ process.env.FILES_DIR || "data/files");
  const source: PageSource = { id: pdf.id, version: String(Date.parse(pdf.updatedAt)), file: path.join(folder, path.basename(pdf.filename)), mark: name };
  return { title: book.title, subtitle: book.subtitle || null, about: book.about, source };
});
