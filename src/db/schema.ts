import { pgTable, serial, text, integer, boolean, timestamp, primaryKey } from "drizzle-orm/pg-core";

export const tracks = pgTable("tracks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  artist: text("artist").notNull(),
  artists: text("artists").array().notNull(),
  album: text("album").notNull(),
  duration: integer("duration").notNull(),
  liked: boolean("liked").default(false).notNull(),
  plays: integer("plays").default(0).notNull(),
  thumbnail: text("thumbnail"),
  feat: text("feat"),
  featArtists: text("feat_artists").array(),
  year: text("year"),
  remix: text("remix"),
  filePath: text("file_path"),
  lrcPath: text("lrc_path"),
});


export const playlists = pgTable("playlists", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});

export const playlistTracks = pgTable("playlists_tracks", {
  playlistId: integer("playlist_id").notNull().references(() => playlists.id, { onDelete: "cascade" }),

  trackId: integer("track_id").notNull().references(() => tracks.id, { onDelete: "cascade" })
}, (table) => [
  primaryKey({
    columns: [table.playlistId, table.trackId]
  })
])