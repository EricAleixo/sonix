export const dynamic = "force-dynamic";

import { trackService } from "@/src/services/TrackService";
import FavoritesClient from "./components/FavoritesClient";

export default async function Page(){

  const musics = await trackService.findAll();

  return <FavoritesClient initialTracks={musics}/>
}