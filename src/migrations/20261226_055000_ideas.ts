import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`lessons_steps\`;`)
  await db.run(sql`DROP TABLE \`_lessons_v_version_steps\`;`)
  await db.run(sql`ALTER TABLE \`lessons\` ADD \`media_id\` integer REFERENCES files(id) ON DELETE set null;`)
  await db.run(sql`CREATE INDEX \`lessons_media_idx\` ON \`lessons\` (\`media_id\`);`)
  await db.run(sql`ALTER TABLE \`_lessons_v\` ADD \`version_media_id\` integer REFERENCES files(id) ON DELETE set null;`)
  await db.run(sql`CREATE INDEX \`_lessons_v_version_version_media_idx\` ON \`_lessons_v\` (\`version_media_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`lessons_steps\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`title\` text NOT NULL,
  	\`text\` text NOT NULL,
  	\`media_id\` integer,
  	FOREIGN KEY (\`media_id\`) REFERENCES \`files\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`lessons\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`lessons_steps_order_idx\` ON \`lessons_steps\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`lessons_steps_parent_id_idx\` ON \`lessons_steps\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`lessons_steps_media_idx\` ON \`lessons_steps\` (\`media_id\`);`)
  await db.run(sql`CREATE TABLE \`_lessons_v_version_steps\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`title\` text NOT NULL,
  	\`text\` text NOT NULL,
  	\`media_id\` integer,
  	\`_uuid\` text,
  	FOREIGN KEY (\`media_id\`) REFERENCES \`files\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_lessons_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_lessons_v_version_steps_order_idx\` ON \`_lessons_v_version_steps\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_lessons_v_version_steps_parent_id_idx\` ON \`_lessons_v_version_steps\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_lessons_v_version_steps_media_idx\` ON \`_lessons_v_version_steps\` (\`media_id\`);`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_lessons\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_order\` text,
  	\`title\` text NOT NULL,
  	\`group\` text DEFAULT 'work' NOT NULL,
  	\`topic\` text NOT NULL,
  	\`summary\` text NOT NULL,
  	\`visual\` text,
  	\`takeaway\` text,
  	\`try_it\` text,
  	\`pdf_id\` integer,
  	\`visible\` integer DEFAULT true,
  	\`slug\` text NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`pdf_id\`) REFERENCES \`files\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_lessons\`("id", "_order", "title", "group", "topic", "summary", "visual", "takeaway", "try_it", "pdf_id", "visible", "slug", "updated_at", "created_at") SELECT "id", "_order", "title", "group", "topic", "summary", "visual", "takeaway", "try_it", "pdf_id", "visible", "slug", "updated_at", "created_at" FROM \`lessons\`;`)
  await db.run(sql`DROP TABLE \`lessons\`;`)
  await db.run(sql`ALTER TABLE \`__new_lessons\` RENAME TO \`lessons\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`lessons__order_idx\` ON \`lessons\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`lessons_pdf_idx\` ON \`lessons\` (\`pdf_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`lessons_slug_idx\` ON \`lessons\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`lessons_updated_at_idx\` ON \`lessons\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`lessons_created_at_idx\` ON \`lessons\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`__new__lessons_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version__order\` text,
  	\`version_title\` text NOT NULL,
  	\`version_group\` text DEFAULT 'work' NOT NULL,
  	\`version_topic\` text NOT NULL,
  	\`version_summary\` text NOT NULL,
  	\`version_visual\` text,
  	\`version_takeaway\` text,
  	\`version_try_it\` text,
  	\`version_pdf_id\` integer,
  	\`version_visible\` integer DEFAULT true,
  	\`version_slug\` text NOT NULL,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`lessons\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_pdf_id\`) REFERENCES \`files\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new__lessons_v\`("id", "parent_id", "version__order", "version_title", "version_group", "version_topic", "version_summary", "version_visual", "version_takeaway", "version_try_it", "version_pdf_id", "version_visible", "version_slug", "version_updated_at", "version_created_at", "created_at", "updated_at") SELECT "id", "parent_id", "version__order", "version_title", "version_group", "version_topic", "version_summary", "version_visual", "version_takeaway", "version_try_it", "version_pdf_id", "version_visible", "version_slug", "version_updated_at", "version_created_at", "created_at", "updated_at" FROM \`_lessons_v\`;`)
  await db.run(sql`DROP TABLE \`_lessons_v\`;`)
  await db.run(sql`ALTER TABLE \`__new__lessons_v\` RENAME TO \`_lessons_v\`;`)
  await db.run(sql`CREATE INDEX \`_lessons_v_parent_idx\` ON \`_lessons_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_lessons_v_version_version__order_idx\` ON \`_lessons_v\` (\`version__order\`);`)
  await db.run(sql`CREATE INDEX \`_lessons_v_version_version_pdf_idx\` ON \`_lessons_v\` (\`version_pdf_id\`);`)
  await db.run(sql`CREATE INDEX \`_lessons_v_version_version_slug_idx\` ON \`_lessons_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_lessons_v_version_version_updated_at_idx\` ON \`_lessons_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_lessons_v_version_version_created_at_idx\` ON \`_lessons_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_lessons_v_created_at_idx\` ON \`_lessons_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_lessons_v_updated_at_idx\` ON \`_lessons_v\` (\`updated_at\`);`)
}
