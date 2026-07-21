import { trackRepository } from '../repositorys/TrackRepository'
import { Track } from '../types/Track'

class TrackService {
    async findAll(): Promise<Track[]> {
        const rows = await trackRepository.findAll()
        return rows.map((row) => ({
            id: row.id,
            title: row.title,
            artist: row.artist,
            artists: row.artists ?? [row.artist],
            album: row.album ?? 'Sem álbum',
            duration: row.duration ?? 0,
            liked: row.liked ?? false,
            plays: row.plays ?? 0,
            thumb: row.thumbnail ?? null,
            feat: row.feat ?? null,
            featArtists: row.featArtists ?? null,
            year: row.year ?? null,
            remix: row.remix ?? null,
            filePath: row.filePath ?? null,
            lrcPath: row.lrcPath ?? null,
        } satisfies Track))
    }
}

export const trackService = new TrackService()