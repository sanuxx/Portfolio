/** Saves a complete copy of the content database, safe to run while the site is in use.
 *  Keeps the newest 14. BACKUP_DIR chooses the folder. The copies hold messages and the admin
 *  account, so keep them private. */
import { cpSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const KEEP = 14;
const NAME = /^portfolio-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d\.db$/;

if (existsSync(".env")) process.loadEnvFile(".env");
const file = (process.env.DATABASE_URL || "file:./data/portfolio.db").replace(/^file:/, "");
const folder = process.env.BACKUP_DIR || "data/backups";
if (!existsSync(file)) throw new Error(`There is no database at ${file}`);
mkdirSync(folder, { recursive: true });

const target = path.join(folder, `portfolio-${new Date().toISOString().slice(0, 19).replaceAll(":", "-")}.db`);
const partial = `${target}.partial`;
try {
  const db = new DatabaseSync(file, { readOnly: true });
  db.exec("pragma busy_timeout = 5000");
  db.prepare("vacuum into ?").run(partial);
  db.close();
  const copy = new DatabaseSync(partial, { readOnly: true });
  const { integrity_check: health } = copy.prepare("pragma integrity_check").get();
  copy.close();
  if (health !== "ok") throw new Error(`The copy is damaged: ${health}`);
  renameSync(partial, target);
} catch (error) {
  rmSync(partial, { force: true });
  throw error;
}
// Uploaded books, papers and lesson media. Files deleted on the site stay in the backup.
const files = process.env.FILES_DIR || "data/files";
if (existsSync(files)) cpSync(files, path.join(folder, "files"), { recursive: true });
// Older copies go only after the new one is known to be good.
const old = readdirSync(folder).filter((f) => NAME.test(f)).sort().slice(0, -KEEP);
old.forEach((f) => rmSync(path.join(folder, f)));
console.log(`Saved ${target}${old.length ? `, removed ${old.length} older` : ""}.`);
