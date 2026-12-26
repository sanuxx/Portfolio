import config from "@payload-config";
import { getPayload } from "payload";
import { defaults } from "../content/defaults";

/** Applies new migrations, then fills an empty database with the starting text.
 *  Never replaces content that is already there. Run by scripts/db.mjs. */
const payload = await getPayload({ config });
await payload.db.migrate();
const context = { seeding: true };
const { totalDocs } = await payload.count({ collection: "projects" });
const profile = await payload.findGlobal({ slug: "profile" });

if (totalDocs > 0 || profile.name) {
  payload.logger.info("The database already has content. Nothing was changed.");
} else {
  const copy = structuredClone(defaults) as never as { [K in keyof typeof defaults]: any };
  const ids = new Map<string, number>();
  for (const data of copy.projects) ids.set(data.slug, (await payload.create({ collection: "projects", data, context })).id);
  for (const slug of ["profile", "story", "life", "areas", "technologies", "principles"] as const) await payload.updateGlobal({ slug, data: copy[slug], context });
  for (const data of copy.lessons) await payload.create({ collection: "lessons", data, context });
  const topics = copy.lab.map((l: { project: string }) => ({ ...l, project: ids.get(l.project) }));
  await payload.updateGlobal({ slug: "lab", data: { items: topics }, context });
  payload.logger.info("Added the starting content.");
}
// This part came later, so databases from before it are filled too.
const invite = await payload.findGlobal({ slug: "invite" });
if (!invite.id) {
  await payload.updateGlobal({ slug: "invite", data: structuredClone(defaults.invite) as never, context });
  payload.logger.info("Added the starting text for working together.");
}
process.exit(0);
