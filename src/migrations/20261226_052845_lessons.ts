import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`lessons\` ADD \`group\` text DEFAULT 'work' NOT NULL;`)
  await db.run(sql`ALTER TABLE \`lessons\` ADD \`try_it\` text;`)
  await db.run(sql`ALTER TABLE \`_lessons_v\` ADD \`version_group\` text DEFAULT 'work' NOT NULL;`)
  await db.run(sql`ALTER TABLE \`_lessons_v\` ADD \`version_try_it\` text;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`lessons\` DROP COLUMN \`group\`;`)
  await db.run(sql`ALTER TABLE \`lessons\` DROP COLUMN \`try_it\`;`)
  await db.run(sql`ALTER TABLE \`_lessons_v\` DROP COLUMN \`version_group\`;`)
  await db.run(sql`ALTER TABLE \`_lessons_v\` DROP COLUMN \`version_try_it\`;`)
}
