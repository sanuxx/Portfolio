import path from "node:path";
import config from "@payload-config";
import { getPayload } from "payload";
import { bookCover, bookInfo, bookPage } from "../lib/bookPages";

/** Makes the pictures of every book ahead of time, so that the first reader does not have to wait. Run with npm run pages. */
const payload = await getPayload({ config });
const { name } = await payload.findGlobal({ slug: "profile" });
const { docs } = await payload.find({ collection: "books", pagination: false, depth: 1 });
for (const book of docs) {
  const pdf = book.pdf;
  if (!pdf || typeof pdf !== "object" || !pdf.filename) continue;
  const source = { id: pdf.id, version: String(Date.parse(pdf.updatedAt)), file: path.resolve(process.env.FILES_DIR || "data/files", pdf.filename), mark: name };
  const { pages } = await bookInfo(source);
  await bookCover(source);
  for (let n = 1; n <= pages; n++) {
    await bookPage(source, n);
    if (n % 50 === 0 || n === pages) console.log(`${book.title}: ${n} of ${pages}`);
  }
}
process.exit(0);
