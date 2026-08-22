import { playlistService } from "@/src/services/PlaylistService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const tracks = await playlistService.findTracksByPlaylist(Number(id));
        return NextResponse.json(tracks);
    } catch (err) {
        console.error(err);
        return NextResponse.json({ error: "Erro ao buscar faixas da playlist" }, { status: 500 });
    }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { trackId } = await req.json();

        if (!trackId) {
            return NextResponse.json({ error: "trackId é obrigatório" }, { status: 400 });
        }

        await playlistService.addTrack(Number(id), Number(trackId));
        const tracks = await playlistService.findTracksByPlaylist(Number(id));
        return NextResponse.json(tracks, { status: 201 });
    } catch (err) {
        console.error(err);
        return NextResponse.json({ error: "Erro ao adicionar faixa à playlist" }, { status: 500 });
    }
}