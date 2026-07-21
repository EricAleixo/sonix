import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs'
import { trackService } from '@/src/services/TrackService'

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
    { params }: { params: Promise<{ filename: string }> },
) {
    const paramsResolved = await params
    const id = Number(paramsResolved.filename)

    if (isNaN(id)) {
        return NextResponse.json({ error: 'ID inválido' }, { status: 400 })
    }

    // Corpo é opcional — se vier { liked }, respeitamos o valor explícito do client;
    // se não vier nada (ou vier inválido), caímos no toggle "cego" de antes.
    const body = await req.json().catch(() => null)
    const liked = typeof body?.liked === 'boolean' ? body.liked : undefined

    try {
        const updated = liked !== undefined
            ? await trackService.setLiked(id, liked)
            : await trackService.toggleLike(id)

        if (!updated) {
            return NextResponse.json({ error: 'Track não encontrada' }, { status: 404 })
        }

        // trackService já mapeia a linha do banco pro shape de Track do front
        // (thumbnail → thumb, defaults, filePath, etc.), então repassamos direto.
        return NextResponse.json(updated)
    } catch (err) {
        console.error(err)
        return NextResponse.json({ error: 'Erro ao atualizar' }, { status: 500 })
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ filename: string }> },
) {
    const paramsResolved = await params
    const id = Number(paramsResolved.filename)

    if (isNaN(id)) {
        return NextResponse.json({ error: 'ID inválido' }, { status: 400 })
    }

    try {
        // deleteTrack já cuida de apagar o .mp3 (e .lrc, se existir) do disco
        // antes de remover o registro do banco.
        const deleted = await trackService.deleteTrack(id)

        if (!deleted) {
            return NextResponse.json({ error: 'Track não encontrada' }, { status: 404 })
        }

        return NextResponse.json({ success: true })
    } catch (err) {
        console.error(err)
        return NextResponse.json({ error: 'Erro ao excluir' }, { status: 500 })
    }
}