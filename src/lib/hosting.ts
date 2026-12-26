/** True for the copy that only serves files, such as GitHub Pages. It has no admin, no forms and no book reader. See scripts/publish.mjs. */
export const filesOnly = process.env.NEXT_PUBLIC_FILES_ONLY === "1";

/** The address of a file in public. The site can live in a folder, such as /Portfolio. */
export const asset = (path: string) => `${process.env.NEXT_PUBLIC_BASE ?? ""}${path}`;
