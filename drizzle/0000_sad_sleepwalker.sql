CREATE TABLE "tracks" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"artist" text NOT NULL,
	"artists" text[] NOT NULL,
	"album" text NOT NULL,
	"duration" integer NOT NULL,
	"liked" boolean DEFAULT false NOT NULL,
	"plays" integer DEFAULT 0 NOT NULL,
	"feat" text,
	"feat_artists" text[],
	"year" text,
	"remix" text,
	"file_path" text
);
