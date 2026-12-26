import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`lessons\` DROP COLUMN \`topic\`;`)
  await db.run(sql`ALTER TABLE \`_lessons_v\` DROP COLUMN \`version_topic\`;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`lessons\` ADD \`topic\` text NOT NULL;`)
  await db.run(sql`ALTER TABLE \`_lessons_v\` ADD \`version_topic\` text NOT NULL;`)
}
