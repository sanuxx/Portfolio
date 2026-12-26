import path from "node:path";
import { fileURLToPath } from "node:url";
import { sqliteAdapter } from "@payloadcms/db-sqlite";
import { buildConfig } from "payload";
import sharp from "sharp";
import { Admins } from "./admin/admins";
import { Areas, Lab, Principles, Profile, Story, Technologies } from "./admin/globals";
import { Invite, Stars } from "./admin/invite";
import { Books, Files, Lessons, Life, Research } from "./admin/library";
import { Messages } from "./admin/messages";
import { Projects } from "./admin/projects";

const dirname = path.dirname(fileURLToPath(import.meta.url));

const secret = process.env.PAYLOAD_SECRET;
if (!secret || secret.length < 32) throw new Error("Set PAYLOAD_SECRET in .env to a random text of at least 32 characters. See README.md.");

export default buildConfig({
  secret,
  sharp,
  telemetry: false,
  graphQL: { disable: true },
  admin: {
    user: Admins.slug,
    importMap: { baseDir: dirname },
    meta: { titleSuffix: " | Portfolio", robots: "noindex, nofollow" },
  },
  collections: [Messages, Stars, Projects, Books, Research, Lessons, Files, Admins],
  globals: [Profile, Story, Life, Areas, Technologies, Lab, Principles, Invite],
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
  db: sqliteAdapter({
    client: { url: process.env.DATABASE_URL || "file:./data/portfolio.db" },
    migrationDir: path.resolve(dirname, "migrations"),
    // One way of changing the database everywhere: migrations. See README.md.
    push: false,
    busyTimeout: 5000,
    wal: true,
  }),
});
