import { playlistService } from "@/src/services/PlaylistService";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string; trackId: string }> }
) {
    try {
        const { id, trackId } = await params;
        await playlistService.removeTrack(Number(id), Number(trackId));
        return NextResponse.json({ success: true });
    } catch (err) {
        console.error(err);
        return NextResponse.json({ error: "Erro ao remover faixa da playlist" }, { status: 500 });
    }
}