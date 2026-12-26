import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`story_journey\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`when\` text NOT NULL,
  	\`title\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`story\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`story_journey_order_idx\` ON \`story_journey\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`story_journey_parent_id_idx\` ON \`story_journey\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`story\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`beyond\` text,
  	\`updated_at\` text,
  	\`created_at\` text
  );
  `)
  await db.run(sql`CREATE TABLE \`_story_v_version_journey\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`when\` text NOT NULL,
  	\`title\` text NOT NULL,
  	\`text\` text,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_story_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_story_v_version_journey_order_idx\` ON \`_story_v_version_journey\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_story_v_version_journey_parent_id_idx\` ON \`_story_v_version_journey\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_story_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`version_beyond\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`_story_v_created_at_idx\` ON \`_story_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_story_v_updated_at_idx\` ON \`_story_v\` (\`updated_at\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`story_journey\`;`)
  await db.run(sql`DROP TABLE \`story\`;`)
  await db.run(sql`DROP TABLE \`_story_v_version_journey\`;`)
  await db.run(sql`DROP TABLE \`_story_v\`;`)
}
