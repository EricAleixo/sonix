import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs'
import { trackRepository } from '@/src/repositorys/TrackRepository'

const MUSICS_DIR = path.join(process.cwd(), 'src/assets/musics')

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ filename: string }> }
) {

    const paramsResolved = await params;

    const filename = path.basename(decodeURIComponent(paramsResolved.filename))
    const filepath = path.join(MUSICS_DIR, filename)

    if (!filepath.startsWith(MUSICS_DIR) || !fs.existsSync(filepath)) {
        return new NextResponse('Not found', { status: 404 })
    }

    const stat = fs.statSync(filepath)
    const fileSize = stat.size
    const rangeHeader = req.headers.get('range')

    // ── Range request (seek / streaming parcial) ──────────────────────────────
    if (rangeHeader) {
        const [startStr, endStr] = rangeHeader.replace(/bytes=/, '').split('-')
        const start = parseInt(startStr, 10)
        const end = endStr ? parseInt(endStr, 10) : fileSize - 1
        const chunkSize = end - start + 1

        const stream = fs.createReadStream(filepath, { start, end })
        const nodeStream = stream as unknown as ReadableStream

        return new NextResponse(nodeStream, {
            status: 206,
            headers: {
                'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': String(chunkSize),
                'Content-Type': 'audio/mpeg',
            },
        })
    }

    // ── Arquivo completo ───────────────────────────────────────────────────────
    const stream = fs.createReadStream(filepath)
    const nodeStream = stream as unknown as ReadableStream

    return new NextResponse(nodeStream, {
        status: 200,
        headers: {
            'Content-Length': String(fileSize),
            'Content-Type': 'audio/mpeg',
            'Accept-Ranges': 'bytes',
        },
    })
}

export async function PATCH(
    req: NextRequest,
    { params }: { params: { id: string } },
) {
    const id = Number(params.id)
    if (isNaN(id)) {
        return NextResponse.json({ error: 'ID inválido' }, { status: 400 })
    }

    try {
        const updated = await trackRepository.toggleLike(id)
        if (!updated) {
            return NextResponse.json({ error: 'Track não encontrada' }, { status: 404 })
        }
        return NextResponse.json(updated)
    } catch (err) {
        console.error(err)
        return NextResponse.json({ error: 'Erro ao atualizar' }, { status: 500 })
    }
}