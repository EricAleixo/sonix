import fs from 'fs/promises'
import { trackRepository } from '../repositorys/TrackRepository'
import type { Track as DbTrack } from '../repositorys/TrackRepository'
import { Track } from '../types/Track'

// Mapeamento único linha-do-banco → shape usado pelo front.
// Antes era um método privado de TrackService; agora é uma função exportada
// no nível do módulo pra o PlaylistService (e qualquer outro service futuro)
// poder reaproveitar sem duplicar a conversão.
export function mapTrackRow(row: DbTrack): Track {
    return {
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
    } satisfies Track
}

class TrackService {

    async findAll(): Promise<Track[]> {
        const rows = await trackRepository.findAll()
        return rows.map(mapTrackRow)
    }

    async toggleLike(id: number): Promise<Track | null> {
        const row = await trackRepository.toggleLike(id)
        return row ? mapTrackRow(row) : null
    }

    // Define o valor de "liked" explicitamente, em vez de inverter o atual.
    // Útil quando o client já sabe o estado alvo (ex: atualização otimista)
    // e queremos que o servidor apenas confirme, sem depender de round-trip.
    async setLiked(id: number, liked: boolean): Promise<Track | null> {
        const row = await trackRepository.setLiked(id, liked)
        return row ? mapTrackRow(row) : null
    }

    // Apaga o registro e os arquivos associados (mp3 + lrc) do disco.
    // Retorna false se a track não existir — nesse caso nada é tocado no disco.
    async deleteTrack(id: number): Promise<boolean> {
        const row = await trackRepository.findById(id)
        if (!row) return false

        await Promise.all([
            this.safeUnlink(row.filePath),
            this.safeUnlink(row.lrcPath),
        ])

        await trackRepository.delete(id)
        return true
    }

    // Remove um arquivo do disco sem derrubar o fluxo se ele já não existir.
    private async safeUnlink(filePath: string | null): Promise<void> {
        if (!filePath) return
        try {
            await fs.unlink(filePath)
        } catch (err) {
            const code = (err as NodeJS.ErrnoException)?.code
            // ENOENT = arquivo já não estava lá; qualquer outro erro só logamos,
            // sem impedir a exclusão do registro no banco.
            if (code !== 'ENOENT') {
                console.error(`Falha ao remover arquivo ${filePath}:`, err)
            }
        }
    }
}

export const trackService = new TrackService()