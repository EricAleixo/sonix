import { notFound } from "next/navigation";
import { playlistService } from "@/src/services/PlaylistService";
import PlaylistDetailClient from "./components/PlaylistDetailsClient";

// Obs: params sempre chega como string na URL (mesmo pra rotas numéricas),
// então tipamos como string e convertemos com Number() antes de usar.
export default async function PlaylistPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const playlistId = Number(id);

    const playlist = await playlistService.findById(playlistId);
    if (!playlist) notFound();

    const tracks = await playlistService.findTracksByPlaylist(playlistId);

    return <PlaylistDetailClient playlist={playlist} initialTracks={tracks} />;
}