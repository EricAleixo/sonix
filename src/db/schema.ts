import { pgTable, serial, text, integer, boolean } from "drizzle-orm/pg-core";

export const tracks = pgTable("tracks", {
  id:          serial("id").primaryKey(),
  title:       text("title").notNull(),
  artist:      text("artist").notNull(),
  artists:     text("artists").array().notNull(),
  album:       text("album").notNull(),
  duration:    integer("duration").notNull(),
  liked:       boolean("liked").default(false).notNull(),
  plays:       integer("plays").default(0).notNull(),
  thumbnail:   text("thumbnail"),
  feat:        text("feat"),
  featArtists: text("feat_artists").array(),
  year:        text("year"),
  remix:       text("remix"),
  filePath:    text("file_path"),
  lrcPath:     text("lrc_path"), 
});