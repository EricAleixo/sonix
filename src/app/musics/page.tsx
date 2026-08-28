export const dynamic = "force-dynamic";

import { trackService } from "@/src/services/TrackService";
import MusicsClient from "./components/MusicsClient";

export default async function Page(){

  const musics = await trackService.findAll();

  return <MusicsClient initialTracks={musics}/>
}