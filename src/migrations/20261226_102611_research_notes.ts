import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`research_updates\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`when\` text NOT NULL,
  	\`text\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`research\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`research_updates_order_idx\` ON \`research_updates\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`research_updates_parent_id_idx\` ON \`research_updates\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_research_v_version_updates\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`when\` text NOT NULL,
  	\`text\` text NOT NULL,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_research_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_research_v_version_updates_order_idx\` ON \`_research_v_version_updates\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_research_v_version_updates_parent_id_idx\` ON \`_research_v_version_updates\` (\`_parent_id\`);`)
  await db.run(sql`ALTER TABLE \`research\` ADD \`found\` text;`)
  await db.run(sql`ALTER TABLE \`research\` ADD \`people\` text;`)
  await db.run(sql`ALTER TABLE \`_research_v\` ADD \`version_found\` text;`)
  await db.run(sql`ALTER TABLE \`_research_v\` ADD \`version_people\` text;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`research_updates\`;`)
  await db.run(sql`DROP TABLE \`_research_v_version_updates\`;`)
  await db.run(sql`ALTER TABLE \`research\` DROP COLUMN \`found\`;`)
  await db.run(sql`ALTER TABLE \`research\` DROP COLUMN \`people\`;`)
  await db.run(sql`ALTER TABLE \`_research_v\` DROP COLUMN \`version_found\`;`)
  await db.run(sql`ALTER TABLE \`_research_v\` DROP COLUMN \`version_people\`;`)
}
