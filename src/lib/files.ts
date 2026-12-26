import "server-only";
import path from "node:path";
import config from "@payload-config";
import { getPayload } from "payload";

/** Finds an upload that a visible research item or idea uses. Everything else stays private, books above all:
 *  they can only be read page by page, see bookPages.ts. */
export async function openFile(id: number) {
  const payload = await getPayload({ config });
  const shown = { visible: { equals: true } };
  const used = await Promise.all([
    payload.count({ collection: "research", where: { and: [shown, { pdf: { equals: id } }] } }),
    payload.count({ collection: "lessons", where: { and: [shown, { or: [{ pdf: { equals: id } }, { media: { equals: id } }] }] } }),
  ]);
  if (!used.some((u) => u.totalDocs > 0)) return null;
  const file = await payload.findByID({ collection: "files", id, disableErrors: true });
  if (!file?.filename || !file.mimeType) return null;
  const folder = path.resolve(/* turbopackIgnore: true */ process.env.FILES_DIR || "data/files");
  return { path: path.join(folder, path.basename(file.filename)), name: file.filename, type: file.mimeType };
}
