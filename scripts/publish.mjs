/** Makes a copy of the site that only needs a file server, for GitHub Pages, and sends it to the gh-pages branch.
 *  GitHub Pages cannot run a server, so the copy has no admin and no forms.
 *  Books can be read there, but nothing limits how fast their pages are collected. The PDFs are never published.
 *  "npm run publish:pages" builds and sends. Add "-- --local" to build only. */
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { mask } from "../src/lib/pageMask.ts";

const root = path.resolve(import.meta.dirname, ".."), work = path.join(root, ".static"), out = path.join(work, "out");
process.chdir(root);
if (existsSync(".env")) process.loadEnvFile(".env");

const repository = "https://github.com/sanuxx/Portfolio.git", base = "/Portfolio", address = "https://sanuxx.github.io/Portfolio";
const database = path.resolve((process.env.DATABASE_URL || "file:./data/portfolio.db").replace(/^file:/, ""));

const files = path.resolve(process.env.FILES_DIR || "data/files");

// Every page of every visible book must have been drawn before.
const db = new DatabaseSync(database, { readOnly: true });
const books = db.prepare("select b.slug, b.title, f.id, f.updated_at as at from books b join files f on f.id = b.pdf_id where b.visible = 1").all().map((b) => {
  const folder = path.join(path.dirname(files), "book-pages", `${b.id}-${Date.parse(b.at)}`), info = path.join(folder, "info.json");
  const pages = existsSync(info) ? JSON.parse(readFileSync(info, "utf8")).pages : 0;
  const missing = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => !existsSync(path.join(folder, `${n}.webp`)));
  if (!pages || missing.length || !existsSync(path.join(folder, "cover.webp"))) throw new Error(`"${b.title}" is not ready. Open it on your own site and turn to these pages first: ${missing.join(", ") || "all"}.`);
  return { slug: b.slug, folder, pages };
});
db.close();

rmSync(work, { recursive: true, force: true });
for (const name of ["src", "public", "package.json", "tsconfig.json", "postcss.config.mjs"]) cpSync(name, path.join(work, name), { recursive: true });

// Everything that needs a server
const site = path.join(work, "src/app/(site)");
for (const gone of [path.join(work, "src/app/(payload)"), path.join(work, "src/instrumentation.ts"), path.join(site, "books/[slug]/cover"), path.join(site, "books/[slug]/pages"), path.join(site, "files"), path.join(site, "[...missing]")]) rmSync(gone, { recursive: true });
// One layout is left, so it moves to the top. The "not found" page needs that.
cpSync(site, path.join(work, "src/app"), { recursive: true });
rmSync(site, { recursive: true });
writeFileSync(path.join(work, "src/lib/contact.ts"), `export type ContactState = { sent?: { name: string; phone: string }; error?: string; fields?: Partial<Record<"name" | "phone" | "message", string>>; values?: Record<"name" | "phone" | "message", string>; topic?: string };\nexport const sendMessage = async (state: ContactState) => state;\n`);
writeFileSync(path.join(work, "src/lib/stars.ts"), `export type StarState = { sent?: boolean; error?: string; values?: { question: string; name: string } };\nexport const sendStar = async (state: StarState) => state;\n`);
const fixed = (file) => {
  const full = path.join(work, file);
  writeFileSync(full, `export const dynamic = "force-static";\n${readFileSync(full, "utf8")}`);
};
fixed("src/app/robots.ts");
fixed("src/app/sitemap.ts");
writeFileSync(path.join(work, "next.config.ts"), `export default {
  output: "export", basePath: ${JSON.stringify(base)}, trailingSlash: true, images: { unoptimized: true },
  typescript: { ignoreBuildErrors: true }, // Checked on the real site
  serverExternalPackages: ["payload", "@payloadcms/db-sqlite", "pdfjs-dist", "@napi-rs/canvas"],
  turbopack: { root: ${JSON.stringify(root)} },
};\n`);

const env = { ...process.env, NODE_ENV: "production", FILES_DIR: files, DATABASE_URL: `file:${database.replaceAll("\\", "/")}`, SITE_URL: address, NEXT_PUBLIC_BASE: base, NEXT_PUBLIC_FILES_ONLY: "1", NEXT_PUBLIC_PREVIEW: "" };
const build = spawnSync(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "build"], { cwd: work, env, stdio: "inherit" });
if (build.status) process.exit(build.status);

// On Windows, Next.js puts the parts of a page in folders, where the browser asks for one name with dots.
for (const folder of readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isDirectory() && f.name.startsWith("__next."))) {
  const full = path.join(folder.parentPath, folder.name);
  for (const part of readdirSync(full, { recursive: true, withFileTypes: true })) {
    if (part.isFile()) renameSync(path.join(part.parentPath, part.name), `${full}.${path.relative(full, path.join(part.parentPath, part.name)).split(path.sep).join(".")}`);
  }
  rmSync(full, { recursive: true });
}

for (const { slug, folder, pages } of books) {
  const to = path.join(out, "books", slug);
  mkdirSync(path.join(to, "pages"), { recursive: true });
  cpSync(path.join(folder, "cover.webp"), path.join(to, "cover.webp"));
  for (let n = 1; n <= pages; n++) writeFileSync(path.join(to, "pages", `${n}.bin`), mask(new Uint8Array(readFileSync(path.join(folder, `${n}.webp`))), n));
}

// Nothing private may leave this computer.
const secret = process.env.PAYLOAD_SECRET;
for (const file of readdirSync(out, { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue;
  const full = path.join(file.parentPath, file.name);
  if (/\.(db|pdf|env)$/.test(file.name) || (secret && readFileSync(full).includes(secret))) throw new Error(`Not published: ${full} holds something private.`);
}
writeFileSync(path.join(out, ".nojekyll"), ""); // GitHub would otherwise hide folders that begin with _
console.log(`The copy is ready in ${out}.`);

if (!process.argv.includes("--local")) {
  const git = (...args) => execFileSync("git", args, { cwd: out, stdio: "inherit" });
  const who = (key) => execFileSync("git", ["config", key], { cwd: root, encoding: "utf8" }).trim();
  git("init", "-q", "-b", "gh-pages");
  git("config", "user.name", who("user.name"));
  git("config", "user.email", who("user.email"));
  git("config", "core.autocrlf", "false");
  git("add", "-A");
  git("commit", "-q", "-m", "Publish the site");
  // This branch only ever holds the newest copy, so it is replaced each time.
  git("config", "http.postBuffer", "209715200"); // Books are large
  // Learn what is online already, so that only new files are sent. Without it, everything is sent.
  git("config", "pack.window", "0"); // Never compares with old files, which are not on this computer
  try { git("fetch", "-q", "--depth", "1", "--filter=blob:none", repository, "gh-pages"); } catch { console.log("Could not compare with the live copy, so all files are sent."); }
  git("push", "--force", repository, "gh-pages");
  console.log(`Sent. It appears at ${address} after a minute or two.`);
}
