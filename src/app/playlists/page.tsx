export const dynamic = "force-dynamic";

import { playlistService } from "@/src/services/PlaylistService";
import PlaylistsClient from "./components/PlaylistClient";

export default async function page(){

    const initialPlaylists = await playlistService.findAll(); 

    return <PlaylistsClient initialPlaylists={initialPlaylists}/>
}