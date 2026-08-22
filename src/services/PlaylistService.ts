import { playlistRepository } from "../repositorys/PlaylistRepository";
import { mapTrackRow } from "./TrackService";

class PlaylistService {

    findAll() {
        return playlistRepository.findAll();
    }

    findById(id: number) {
        return playlistRepository.findById(id);
    }

    create(name: string) {
        return playlistRepository.create(name);
    }

    // ── Faixas da playlist ──────────────────────────────────────────────────

    async findTracksByPlaylist(id: number) {
        const rows = await playlistRepository.findTracksByPlaylistId(id);
        return rows.map(mapTrackRow);
    }

    addTrack(playlistId: number, trackId: number) {
        return playlistRepository.addTrack(playlistId, trackId);
    }

    removeTrack(playlistId: number, trackId: number) {
        return playlistRepository.removeTrack(playlistId, trackId);
    }
    
    // PlaylistService — adicionar:
    rename(id: number, name: string) {
        return playlistRepository.rename(id, name)
    }

    delete(id: number) {
        return playlistRepository.delete(id)
    }

}

export const playlistService = new PlaylistService();