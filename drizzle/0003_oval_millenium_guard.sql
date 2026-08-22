CREATE TABLE "playlists" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"create_at" date DEFAULT '1784673284116' NOT NULL
);
