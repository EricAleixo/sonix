import { and, desc, eq } from "drizzle-orm";
import { db } from "../db";
import { playlists, playlistTracks, tracks } from "../db/schema";

class PlaylistRepository {

    async findAll() {
        return await db.select().from(playlists);
    }

    async findById(id: number) {
        const [playlist] = await db.select().from(playlists).where(eq(playlists.id, id));
        return playlist ?? null;
    }

    // .returning() sempre devolve array — pegamos o primeiro registro pra
    // manter o contrato "create devolve uma Playlist", não uma lista.
    async create(name: string) {
        const [playlist] = await db.insert(playlists).values({ name }).returning();
        return playlist;
    }

    async rename(id: number, name: string) {
        const [playlist] = await db
            .update(playlists)
            .set({ name })
            .where(eq(playlists.id, id))
            .returning();
        return playlist ?? null;
    }

    async delete(id: number) {
        // As linhas em playlist_tracks para essa playlist devem cair junto —
        // se a FK tiver ON DELETE CASCADE configurada não precisa fazer nada
        // extra aqui. Se NÃO tiver, é preciso apagar playlistTracks antes,
        // senão o delete vai falhar por violação de FK. Confirma o schema.
        await db.delete(playlistTracks).where(eq(playlistTracks.playlistId, id));
        await db.delete(playlists).where(eq(playlists.id, id));
    }

    // ── Faixas da playlist ──────────────────────────────────────────────────

    async findTracksByPlaylistId(playlistId: number) {
        return await db
            .select({
                id: tracks.id,
                title: tracks.title,
                artist: tracks.artist,
                artists: tracks.artists,
                album: tracks.album,
                duration: tracks.duration,
                liked: tracks.liked,
                plays: tracks.plays,
                thumbnail: tracks.thumbnail,
                feat: tracks.feat,
                featArtists: tracks.featArtists,
                year: tracks.year,
                remix: tracks.remix,
                filePath: tracks.filePath,
                lrcPath: tracks.lrcPath,
            })
            .from(playlistTracks)
            .innerJoin(tracks, eq(playlistTracks.trackId, tracks.id))
            .where(eq(playlistTracks.playlistId, playlistId))
            .orderBy(desc(tracks.id));
    }

    async addTrack(playlistId: number, trackId: number) {
        return await db
            .insert(playlistTracks)
            .values({ playlistId, trackId })
            .onConflictDoNothing()
            .returning();
    }

    async removeTrack(playlistId: number, trackId: number) {
        await db
            .delete(playlistTracks)
            .where(and(
                eq(playlistTracks.playlistId, playlistId),
                eq(playlistTracks.trackId, trackId),
            ));
    }

}

export const playlistRepository = new PlaylistRepository();