import { trackService } from '@/src/services/TrackService'
import { trackRepository } from '@/src/repositorys/TrackRepository'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/track — lista todas as faixas
export async function GET() {
    try {
        const tracks = await trackService.findAll()
        return NextResponse.json(tracks)
    } catch (err) {
        console.error(err)
        return NextResponse.json({ error: 'Erro ao buscar tracks' }, { status: 500 })
    }
}

// POST /api/track — cria uma faixa
export async function POST(req: NextRequest) {
    try {
        const body = await req.json()
        const track = await trackRepository.create({
            title: body.title,
            artist: body.artist,
            artists: body.artists,
            album: body.album,
            duration: body.duration,
            thumbnail: body.thumb,
            filePath: body.filePath,
            liked: false,
            plays: 0,
        })
        return NextResponse.json(track, { status: 201 })
    } catch (err) {
        console.error(err)
        return NextResponse.json({ error: 'Erro ao salvar track' }, { status: 500 })
    }
}