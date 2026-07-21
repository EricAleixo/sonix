'use client'

import { useState } from 'react'
import {
  ChevronLeft, ChevronRight, Search, Folder, Disc3, Users, ListMusic,
  Heart, Music2, BarChart2, Play, Radio,
} from 'lucide-react'
import { Track } from '@/src/types/Track'
import { usePlayer } from '@/src/components/PlayerContext'

// ─── Types ────────────────────────────────────────────────────────────────────

interface RecentItem {
  type: 'PASTA' | 'ÁLBUM'
  title: string
  subtitle: string
  trackIndex: number
}

interface ArtistItem {
  name: string
  plays: number
}

interface Props {
  tracks: Track[]
  greeting: string
  recentlyPlayed: RecentItem[]
  topArtists: ArtistItem[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function initials(name: string) {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

// ─── Navegação ────────────────────────────────────────────────────────────────

const NAV_TABS = ['Início', 'Pastas', 'Favoritos', 'Playlists'] as const
type NavTab = typeof NAV_TABS[number]

// ─── Itens da biblioteca ──────────────────────────────────────────────────────

const LIBRARY_ITEMS = [
  { icon: Folder, label: 'Pastas' },
  { icon: Disc3, label: 'Álbuns' },
  { icon: Users, label: 'Artistas' },
  { icon: ListMusic, label: 'Playlists' },
  { icon: Heart, label: 'Favoritos' },
  { icon: Music2, label: 'Faixas fav.' },
  { icon: Users, label: 'Artistas fav.' },
  { icon: Radio, label: 'Álbuns fav.' },
  { icon: BarChart2, label: 'Estatísticas' },
]

// ─── Componente ───────────────────────────────────────────────────────────────

export default function HomeClient({ tracks, greeting, recentlyPlayed, topArtists }: Props) {
  const [activeTab, setActiveTab] = useState<NavTab>('Início')
  const [search, setSearch] = useState('')

  // Usa o player compartilhado — nada de estado local de reprodução
  const { play, current, isPlaying } = usePlayer()

  const handlePlay = (trackIndex: number) => {
    play(tracks[trackIndex], tracks)
  }

  return (
    <div className="flex flex-col h-full bg-[#0a0a0a] text-[#e8e8e8] font-sans overflow-hidden">

      {/* ── Conteúdo rolável ── */}
      <main className="flex-1 overflow-y-auto px-8 py-8">
        <h1 className="text-4xl font-black tracking-tight text-white mb-1">Início</h1>
        <p className="text-sm text-[#555] mb-10">{greeting} ericAleixo</p>

        {/* Explorar biblioteca */}
        <section className="mb-10">
          <h2 className="text-base font-bold text-[#e8e8e8] mb-4">Explorar biblioteca</h2>
          <div className="grid grid-cols-7 gap-2">
            {LIBRARY_ITEMS.map(({ icon: Icon, label }) => (
              <button
                key={label}
                className="flex items-center gap-2.5 bg-[#181818] hover:bg-[#1e1e1e] border border-[#2a2a2a] hover:border-[#3a3a3a] rounded-xl px-4 py-4 text-left transition-colors duration-100 group"
              >
                <Icon size={15} className="text-[#555] group-hover:text-[#888] shrink-0 transition-colors" />
                <span className="text-sm text-[#666] group-hover:text-[#e8e8e8] font-medium transition-colors truncate">{label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Tocadas recentemente */}
        <section className="mb-10">
          <h2 className="text-base font-bold text-[#e8e8e8] mb-4">Tocadas recentemente</h2>
          <div className="flex gap-4">
            {recentlyPlayed.map((item, i) => {
              const isActive = current?.id === tracks[item.trackIndex]?.id && isPlaying
              return (
                <div
                  key={i}
                  onClick={() => handlePlay(item.trackIndex)}
                  className="w-36 cursor-pointer group"
                >
                  <div className={`w-36 h-36 rounded-xl bg-[#181818] border flex items-center justify-center mb-3 relative overflow-hidden transition-colors ${isActive ? 'border-[#ff6b00]/40' : 'border-[#2a2a2a] group-hover:border-[#3a3a3a]'
                    }`}>
                    {item.type === 'PASTA'
                      ? <Folder size={42} className="text-[#2a2a2a] group-hover:text-[#333] transition-colors" />
                      : <Music2 size={42} className="text-[#2a2a2a] group-hover:text-[#333] transition-colors" />
                    }
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <div className="w-10 h-10 rounded-full bg-[#ff6b00] flex items-center justify-center shadow-[0_0_20px_rgba(255,107,0,0.4)]">
                        <Play size={15} fill="white" className="ml-0.5" />
                      </div>
                    </div>
                  </div>
                  <p className="text-[10px] font-bold tracking-[2px] text-[#ff6b00] uppercase mb-0.5">{item.type}</p>
                  <p className="text-sm font-semibold text-[#e8e8e8] truncate leading-tight">{item.title}</p>
                  <p className="text-xs text-[#555] mt-0.5">{item.subtitle}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* Top artistas */}
        <section className="mb-4">
          <h2 className="text-base font-bold text-[#e8e8e8] mb-1">Top artistas desta semana</h2>
          <p className="text-sm text-[#555] mb-5">Seus artistas mais ouvidos desde segunda-feira</p>
          <div className="flex gap-6">
            {topArtists.map((artist) => {
              const idx = tracks.findIndex((t) => t.artist === artist.name)
              const isActive = current?.artist === artist.name && isPlaying
              return (
                <div
                  key={artist.name}
                  onClick={() => { if (idx !== -1) handlePlay(idx) }}
                  className="flex flex-col items-center gap-2 cursor-pointer group w-20"
                >
                  <div className={`w-20 h-20 rounded-full bg-[#181818] border flex items-center justify-center relative overflow-hidden transition-colors ${isActive ? 'border-[#ff6b00]/40' : 'border-[#2a2a2a] group-hover:border-[#ff6b00]/40'
                    }`}>
                    <span className="text-base font-black text-[#555] group-hover:text-[#888] transition-colors select-none">
                      {initials(artist.name)}
                    </span>
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-full">
                      <Play size={16} fill="white" className="text-white ml-0.5" />
                    </div>
                  </div>
                  <p className={`text-xs text-center leading-tight transition-colors line-clamp-2 ${isActive ? 'text-[#ff6b00]' : 'text-[#666] group-hover:text-[#e8e8e8]'
                    }`}>
                    {artist.name}
                  </p>
                </div>
              )
            })}
          </div>
        </section>
      </main>
    </div>
  )
}