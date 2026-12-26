import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`stars\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`question\` text NOT NULL,
  	\`name\` text,
  	\`visible\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`stars_visible_idx\` ON \`stars\` (\`visible\`);`)
  await db.run(sql`CREATE INDEX \`stars_updated_at_idx\` ON \`stars\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`stars_created_at_idx\` ON \`stars\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`invite_sparks\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`one\` text NOT NULL,
  	\`two\` text NOT NULL,
  	\`question\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`invite\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`invite_sparks_order_idx\` ON \`invite_sparks\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`invite_sparks_parent_id_idx\` ON \`invite_sparks\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`invite_gifts\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`you\` text NOT NULL,
  	\`me\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`invite\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`invite_gifts_order_idx\` ON \`invite_gifts\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`invite_gifts_parent_id_idx\` ON \`invite_gifts\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`invite_steps\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`title\` text NOT NULL,
  	\`text\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`invite\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`invite_steps_order_idx\` ON \`invite_steps\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`invite_steps_parent_id_idx\` ON \`invite_steps\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`invite\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`updated_at\` text,
  	\`created_at\` text
  );
  `)
  await db.run(sql`CREATE TABLE \`_invite_v_version_sparks\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`one\` text NOT NULL,
  	\`two\` text NOT NULL,
  	\`question\` text NOT NULL,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_invite_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_invite_v_version_sparks_order_idx\` ON \`_invite_v_version_sparks\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_invite_v_version_sparks_parent_id_idx\` ON \`_invite_v_version_sparks\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_invite_v_version_gifts\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`you\` text NOT NULL,
  	\`me\` text NOT NULL,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_invite_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_invite_v_version_gifts_order_idx\` ON \`_invite_v_version_gifts\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_invite_v_version_gifts_parent_id_idx\` ON \`_invite_v_version_gifts\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_invite_v_version_steps\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`title\` text NOT NULL,
  	\`text\` text NOT NULL,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_invite_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_invite_v_version_steps_order_idx\` ON \`_invite_v_version_steps\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_invite_v_version_steps_parent_id_idx\` ON \`_invite_v_version_steps\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_invite_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`_invite_v_created_at_idx\` ON \`_invite_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_invite_v_updated_at_idx\` ON \`_invite_v\` (\`updated_at\`);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`stars_id\` integer REFERENCES stars(id) ON UPDATE no action ON DELETE cascade;`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_stars_id_idx\` ON \`payload_locked_documents_rels\` (\`stars_id\`);`)
  await db.run(sql`ALTER TABLE \`profile\` ADD \`whatsapp\` text;`)
  await db.run(sql`ALTER TABLE \`_profile_v\` ADD \`version_whatsapp\` text;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`stars\`;`)
  await db.run(sql`DROP TABLE \`invite_sparks\`;`)
  await db.run(sql`DROP TABLE \`invite_gifts\`;`)
  await db.run(sql`DROP TABLE \`invite_steps\`;`)
  await db.run(sql`DROP TABLE \`invite\`;`)
  await db.run(sql`DROP TABLE \`_invite_v_version_sparks\`;`)
  await db.run(sql`DROP TABLE \`_invite_v_version_gifts\`;`)
  await db.run(sql`DROP TABLE \`_invite_v_version_steps\`;`)
  await db.run(sql`DROP TABLE \`_invite_v\`;`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`messages_id\` integer,
  	\`projects_id\` integer,
  	\`books_id\` integer,
  	\`research_id\` integer,
  	\`lessons_id\` integer,
  	\`files_id\` integer,
  	\`admins_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`messages_id\`) REFERENCES \`messages\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`projects_id\`) REFERENCES \`projects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`books_id\`) REFERENCES \`books\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`research_id\`) REFERENCES \`research\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lessons_id\`) REFERENCES \`lessons\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`files_id\`) REFERENCES \`files\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`admins_id\`) REFERENCES \`admins\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_payload_locked_documents_rels\`("id", "order", "parent_id", "path", "messages_id", "projects_id", "books_id", "research_id", "lessons_id", "files_id", "admins_id") SELECT "id", "order", "parent_id", "path", "messages_id", "projects_id", "books_id", "research_id", "lessons_id", "files_id", "admins_id" FROM \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new_payload_locked_documents_rels\` RENAME TO \`payload_locked_documents_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_messages_id_idx\` ON \`payload_locked_documents_rels\` (\`messages_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_projects_id_idx\` ON \`payload_locked_documents_rels\` (\`projects_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_books_id_idx\` ON \`payload_locked_documents_rels\` (\`books_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_research_id_idx\` ON \`payload_locked_documents_rels\` (\`research_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_lessons_id_idx\` ON \`payload_locked_documents_rels\` (\`lessons_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_files_id_idx\` ON \`payload_locked_documents_rels\` (\`files_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_admins_id_idx\` ON \`payload_locked_documents_rels\` (\`admins_id\`);`)
  await db.run(sql`ALTER TABLE \`profile\` DROP COLUMN \`whatsapp\`;`)
  await db.run(sql`ALTER TABLE \`_profile_v\` DROP COLUMN \`version_whatsapp\`;`)
}
