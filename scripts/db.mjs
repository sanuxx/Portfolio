/** Prepares the database: applies new migrations and fills an empty one.
 *  Loading Payload is slow, so it only runs when there is something to do. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

if (existsSync(".env")) process.loadEnvFile(".env");
const file = (process.env.DATABASE_URL || "file:./data/portfolio.db").replace(/^file:/, "");

function ready() {
  if (!existsSync(file)) return false;
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const done = new Set(db.prepare("select name from payload_migrations").all().map((m) => m.name));
    const wanted = readdirSync("src/migrations").filter((f) => /^\d.*\.ts$/.test(f)).map((f) => f.slice(0, -3));
    return wanted.every((name) => done.has(name)) && db.prepare("select count(*) as n from profile").get().n > 0;
  } catch {
    return false; // No tables yet
  } finally {
    db.close();
  }
}

if (ready()) {
  console.log("Database ready.");
} else {
  console.log("Preparing the database. This can take a minute or two.");
  mkdirSync(path.dirname(file), { recursive: true });
  const run = spawnSync(process.execPath, ["node_modules/payload/bin.js", "run", "src/admin/seed.ts"], { stdio: "inherit" });
  process.exitCode = run.status ?? 1;
}
