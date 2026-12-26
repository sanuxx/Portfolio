import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`research\` ADD \`kind\` text DEFAULT 'research' NOT NULL;`)
  await db.run(sql`ALTER TABLE \`_research_v\` ADD \`version_kind\` text DEFAULT 'research' NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`research\` DROP COLUMN \`kind\`;`)
  await db.run(sql`ALTER TABLE \`_research_v\` DROP COLUMN \`version_kind\`;`)
}
