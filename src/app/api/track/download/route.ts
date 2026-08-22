import { NextResponse } from 'next/server'
import { trackRepository } from '@/src/repositorys/TrackRepository'
import { mapTrackRow } from '@/src/services/TrackService'

const FASTAPI = 'http://localhost:8000'

// Tipagem da resposta do FastAPI /download
interface DownloadResult {
  success: boolean
  url: string
  filename: string
  filepath: string
  error?: string
  metadata: {
    title: string
    artist: string
    album: string | null
    duration: number
    thumbnail: string | null
    channel: string
    upload_date: string
    view_count: number
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()

    // ── 1. Baixa os áudios no FastAPI ────────────────────────────────────────
    const dlRes = await fetch(`${FASTAPI}/download`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const dlData = await dlRes.json()

    const successful: DownloadResult[] = (dlData.results as DownloadResult[]).filter(
      (r) => r.success,
    )


    const results = await Promise.all(
      successful.map(async (result) => {
        const saved = await trackRepository.create({
          title: result.metadata.title,
          artist: result.metadata.artist,
          artists: [result.metadata.artist],
          album: result.metadata.album ?? 'Sem álbum',
          duration: result.metadata.duration,
          thumbnail: result.metadata.thumbnail,
          filePath: result.filepath,
          liked: false,
          plays: 0,
        })

        try {
          const lyricsRes = await fetch(`${FASTAPI}/lyrics`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: result.metadata.title,
              artist: result.metadata.artist,
              filename: result.filename,
            }),
          })

          if (lyricsRes.ok) {
            const lyricsData = await lyricsRes.json()
            if (lyricsData.found && lyricsData.lrc_path) {
              await trackRepository.updateLrcPath(saved.id, lyricsData.lrc_path)
              saved.lrcPath = lyricsData.lrc_path
            }
          }
        } catch (lyricsErr) {
          console.warn('[lyrics] Falha ao buscar letra para:', result.metadata.title, lyricsErr)
        }

        // saved é a linha crua do banco (ex: thumbnail em vez de thumb) —
        // precisa passar pelo mesmo mapper que /api/track usa, senão o
        // front recebe um shape diferente do resto do app.
        return mapTrackRow(saved)
      }),
    )

    return NextResponse.json({
      total: dlData.total,
      success: results.length,
      failed: dlData.failed,
      results,
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao baixar músicas' }, { status: 500 })
  }
}