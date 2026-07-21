import { NextResponse } from 'next/server'
import { trackRepository } from '@/src/repositorys/TrackRepository'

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

    // ── 2. Salva cada faixa no banco + busca letra em paralelo ───────────────
    const results = await Promise.all(
      successful.map(async (result) => {
        // 2a. Persiste a faixa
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

        // 2b. Busca a letra no FastAPI (fire-and-forget com await para salvar o path)
        try {
          const lyricsRes = await fetch(`${FASTAPI}/lyrics`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: result.metadata.title,
              artist: result.metadata.artist,
              filename: result.filename,   // ex: "João Gomes - Ame o Amor.mp3"
            }),
          })

          if (lyricsRes.ok) {
            const lyricsData = await lyricsRes.json()
            if (lyricsData.found && lyricsData.lrc_path) {
              await trackRepository.updateLrcPath(saved.id, lyricsData.lrc_path)
              saved.lrcPath = lyricsData.lrc_path   // reflete no retorno
            }
          }
        } catch (lyricsErr) {
          // Letra é opcional — não quebra o fluxo se falhar
          console.warn('[lyrics] Falha ao buscar letra para:', result.metadata.title, lyricsErr)
        }

        return saved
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