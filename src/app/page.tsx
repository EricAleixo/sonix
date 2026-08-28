export const dynamic = "force-dynamic";

import HomeClient from '../components/HomeClient'
import { trackService } from '@/src/services/TrackService'
import { Track } from '@/src/types/Track'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Bom dia,'
  if (h < 18) return 'Boa tarde,'
  return 'Boa noite,'
}

function getRecentlyPlayed(tracks: Track[]) {
  // Pasta raiz sempre como primeiro card
  const folderCard = {
    type: 'PASTA' as const,
    title: 'Músicas',
    subtitle: `${tracks.length} faixas`,
    trackIndex: 0,
  }

  // Álbum mais tocado como segundo card
  const topAlbum = [...tracks].sort((a, b) => b.plays - a.plays)[0]
  const albumCard = {
    type: 'ÁLBUM' as const,
    title: topAlbum?.album ?? "Nenhum",
    subtitle: topAlbum?.artist,
    // Índice da primeira faixa desse álbum na lista
    trackIndex: tracks.findIndex((t) => t.album === topAlbum.album),
  }

  return [folderCard, albumCard]
}

function getTopArtists(tracks: Track[]) {
  return [...new Set(tracks.map((t) => t.artist))]
    .map((name) => ({
      name,
      plays: tracks
        .filter((t) => t.artist === name)
        .reduce((sum, t) => sum + t.plays, 0),
    }))
    .sort((a, b) => b.plays - a.plays)
    .slice(0, 7)
}

// ─── Page (SSR) ───────────────────────────────────────────────────────────────

export default async function Home() {
  const tracks = await trackService.findAll()

  return (
    <HomeClient
      tracks={tracks}
      greeting={getGreeting()}
      recentlyPlayed={getRecentlyPlayed(tracks)}
      topArtists={getTopArtists(tracks)}
    />
  )
}