/** True for the copy that only serves files, such as GitHub Pages. It has no admin and no forms. See scripts/publish.mjs. */
export const filesOnly = process.env.NEXT_PUBLIC_FILES_ONLY === "1";

/** Where the pages and the cover of a book are: made by the server, or saved as files by scripts/publish.mjs */
export const pageOf = (slug: string, n: number) => asset(`/books/${slug}/pages/${n}${filesOnly ? ".bin" : ""}`);
export const coverOf = (slug: string) => asset(`/books/${slug}/cover${filesOnly ? ".webp" : ""}`);

/** The address of a file in public. The site can live in a folder, such as /Portfolio. */
export const asset = (path: string) => `${process.env.NEXT_PUBLIC_BASE ?? ""}${path}`;
