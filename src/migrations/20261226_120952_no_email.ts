import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`messages\` DROP COLUMN \`email\`;`)
  await db.run(sql`ALTER TABLE \`profile\` DROP COLUMN \`whatsapp\`;`)
  await db.run(sql`ALTER TABLE \`_profile_v\` DROP COLUMN \`version_whatsapp\`;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`messages\` ADD \`email\` text NOT NULL;`)
  await db.run(sql`ALTER TABLE \`profile\` ADD \`whatsapp\` text;`)
  await db.run(sql`ALTER TABLE \`_profile_v\` ADD \`version_whatsapp\` text;`)
}
