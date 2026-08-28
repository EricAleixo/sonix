CREATE TABLE "playlists_tracks" (
	"playlist_id" integer NOT NULL,
	"track_id" integer NOT NULL,
	CONSTRAINT "playlists_tracks_playlist_id_track_id_pk" PRIMARY KEY("playlist_id","track_id")
);
--> statement-breakpoint
ALTER TABLE "playlists_tracks" ADD CONSTRAINT "playlists_tracks_playlist_id_playlists_id_fk" FOREIGN KEY ("playlist_id") REFERENCES "public"."playlists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlists_tracks" ADD CONSTRAINT "playlists_tracks_track_id_tracks_id_fk" FOREIGN KEY ("track_id") REFERENCES "public"."tracks"("id") ON DELETE cascade ON UPDATE no action;