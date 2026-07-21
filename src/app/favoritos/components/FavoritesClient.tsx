'use client'

import { useState, useMemo, useCallback, memo, useRef } from 'react'
import {
  Play, Pause, Heart, Clock,
  ChevronUp, ChevronDown, MoreHorizontal, Search, Shuffle,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Track } from '@/src/types/Track'
import { usePlayer } from '@/src/components/PlayerContext'

// ─── Types ────────────────────────────────────────────────────────────────────

type SortKey = 'title' | 'artist' | 'album' | 'duration'
type SortDir = 'asc' | 'desc'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(secs: number) {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function initials(name: string) {
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
}

function trackSubtitle(track: Track): string {
  const parts: string[] = []
  if (track.feat) parts.push(`feat. ${track.feat}`)
  if (track.remix) parts.push(track.remix)
  if (track.year) parts.push(track.year)
  return parts.join(' · ')
}

// ─── SortIcon ─────────────────────────────────────────────────────────────────

const SortIcon = memo(({ active, dir }: { active: boolean; dir: SortDir }) => {
  if (!active) return <ChevronUp size={12} className="text-[#444] group-hover:text-[#888]" />
  return dir === 'asc'
    ? <ChevronUp size={12} className="text-[#ff6b00]" />
    : <ChevronDown size={12} className="text-[#ff6b00]" />
})
SortIcon.displayName = 'SortIcon'

// ─── TrackRow ─────────────────────────────────────────────────────────────────

interface TrackRowProps {
  track: Track
  index: number
  isPlaying: boolean
  isHovered: boolean
  activeMenu: number | null
  isLeaving: boolean
  onPlay: (track: Track) => void
  onTogglePlay: () => void
  onHover: (id: number | null) => void
  onLike: (id: number) => void
  onMenuToggle: (id: number | null) => void
}

const MENU_OPTIONS = ['Adicionar à fila', 'Ir para álbum', 'Ir para artista', 'Compartilhar'] as const

const TrackRow = memo(({
  track, index, isPlaying, isHovered, activeMenu, isLeaving,
  onPlay, onTogglePlay, onHover, onLike, onMenuToggle,
}: TrackRowProps) => {
  const subtitle = trackSubtitle(track)

  return (
    <motion.li
      layout
      initial={false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.98, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
      onMouseEnter={() => onHover(track.id)}
      onMouseLeave={() => { onHover(null); onMenuToggle(null) }}
      onDoubleClick={() => onPlay(track)}
      className={[
        'grid grid-cols-[2rem_1fr_1fr_1fr_2rem_3rem] gap-x-4 items-center px-3 py-2 rounded-lg cursor-pointer group transition-colors duration-100',
        isPlaying ? 'bg-[#ff6b00]/10' : isHovered ? 'bg-[#181818]' : '',
        isLeaving ? 'pointer-events-none' : '',
      ].join(' ')}
    >
      {/* Índice / Play */}
      <div className="flex items-center justify-center w-8 h-8">
        {isPlaying && !isHovered ? (
          <span className="flex gap-0.5 items-end h-4">
            {[1, 2, 3].map(i => (
              <span
                key={i}
                className="w-0.75 bg-[#ff6b00] rounded-sm animate-pulse"
                style={{ height: `${[60, 100, 70][i - 1]}%`, animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </span>
        ) : isHovered ? (
          <button
            onClick={() => isPlaying ? onTogglePlay() : onPlay(track)}
            className="text-white hover:text-[#ff6b00] transition-colors"
            aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
          >
            {isPlaying
              ? <Pause size={16} fill="currentColor" />
              : <Play size={16} fill="currentColor" />}
          </button>
        ) : (
          <span className={`text-sm tabular-nums ${isPlaying ? 'text-[#ff6b00] font-bold' : 'text-[#555]'}`}>
            {index + 1}
          </span>
        )}
      </div>

      {/* Título */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-md bg-[#1e1e1e] border border-[#2a2a2a] flex items-center justify-center shrink-0 overflow-hidden">
          {track.thumb ? (
            <img
              src={track.thumb}
              alt={track.title}
              className="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <span className="text-[10px] font-bold text-[#ff6b00]">
              {initials(track.artists[0] ?? track.artist)}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className={`text-sm font-medium truncate ${isPlaying ? 'text-[#ff6b00]' : 'text-[#e8e8e8]'}`}>
            {track.title}
            {track.remix && (
              <span className="ml-1.5 text-[10px] font-normal text-[#555]">({track.remix})</span>
            )}
          </p>
          {subtitle && (
            <p className="text-[11px] text-[#444] truncate">{subtitle}</p>
          )}
        </div>
      </div>

      {/* Artista */}
      <div className="min-w-0">
        <p className="text-sm text-[#666] truncate group-hover:text-[#888] transition-colors">
          {track.artists.join(', ')}
        </p>
        {track.feat && (
          <p className="text-[11px] text-[#444] truncate">feat. {track.feat}</p>
        )}
      </div>

      {/* Álbum */}
      <div className="min-w-0">
        <p className="text-sm text-[#555] truncate group-hover:text-[#666] transition-colors">
          {track.album}
        </p>
        {track.year && (
          <p className="text-[11px] text-[#444]">{track.year}</p>
        )}
      </div>

      {/* Like — sempre visível aqui, já que é a lista de favoritas */}
      <button
        onClick={e => { e.stopPropagation(); onLike(track.id) }}
        aria-label="Remover dos favoritos"
        className="text-[#ff6b00] opacity-100 hover:text-[#e05c00] hover:scale-110 transition-all duration-150"
      >
        <Heart size={15} fill="currentColor" />
      </button>

      {/* Duração + menu */}
      <div className="flex items-center justify-end gap-2">
        <span className="text-sm text-[#555] tabular-nums group-hover:text-[#666]">
          {fmt(track.duration)}
        </span>
        {isHovered && (
          <div className="relative">
            <button
              onClick={e => { e.stopPropagation(); onMenuToggle(activeMenu === track.id ? null : track.id) }}
              className="text-[#555] hover:text-[#e8e8e8] transition-colors"
              aria-label="Mais opções"
            >
              <MoreHorizontal size={15} />
            </button>
            {activeMenu === track.id && (
              <div className="absolute right-0 bottom-full mb-1 bg-[#1e1e1e] border border-[#2a2a2a] rounded-lg py-1 w-44 shadow-xl z-10 text-sm">
                {MENU_OPTIONS.map(opt => (
                  <button
                    key={opt}
                    onClick={() => onMenuToggle(null)}
                    className="w-full text-left px-4 py-2 text-[#888] hover:text-[#e8e8e8] hover:bg-[#2a2a2a] transition-colors"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </motion.li>
  )
})
TrackRow.displayName = 'TrackRow'

// ─── FavoritesClient ────────────────────────────────────────────────────────

const SORT_LABELS: Record<SortKey, string> = {
  title: 'Título', artist: 'Artista', album: 'Álbum', duration: 'Duração',
}

export default function FavoritesClient({ initialTracks }: { initialTracks: Track[] }) {
  const queryClient = useQueryClient()

  // IDs em processo de remoção — usados só para desabilitar a linha durante a saída
  const leavingIds = useRef<Set<number>>(new Set())

  const { data: tracks = initialTracks } = useQuery<Track[]>({
    queryKey: ['tracks'],
    queryFn: async () => {
      const res = await fetch('/api/track')
      if (!res.ok) throw new Error('Falha ao buscar faixas')
      return res.json()
    },
    initialData: () => {
      queryClient.setQueryData(['tracks'], initialTracks)
      return initialTracks
    },
  })

  // Mutação de like/unlike com atualização otimista
  const likeMutation = useMutation({
    mutationFn: async ({ id, liked }: { id: number; liked: boolean }) => {
      await fetch(`/api/track/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ liked }),
      })
    },
    onMutate: async ({ id, liked }) => {
      await queryClient.cancelQueries({ queryKey: ['tracks'] })
      const previous = queryClient.getQueryData<Track[]>(['tracks'])
      queryClient.setQueryData<Track[]>(['tracks'], old =>
        old?.map(t => t.id === id ? { ...t, liked } : t) ?? []
      )
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(['tracks'], ctx.previous)
    },
  })

  const [hovered, setHovered] = useState<number | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('title')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [search, setSearch] = useState('')
  const [activeMenu, setActiveMenu] = useState<number | null>(null)

  const { play, current, isPlaying, togglePlay } = usePlayer()

  const handleSort = useCallback((key: SortKey) => {
    setSortKey(prev => {
      if (prev === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
      else setSortDir('asc')
      return key
    })
  }, [])

  const toggleLike = useCallback((id: number) => {
    const track = tracks.find(t => t.id === id)
    if (!track) return
    leavingIds.current.add(id)
    likeMutation.mutate({ id, liked: !track.liked })
  }, [tracks, likeMutation])

  const handlePlay = useCallback((track: Track) => play(track, favorites), [play])
  const handleMenuToggle = useCallback((id: number | null) => setActiveMenu(id), [])

  // Só as faixas curtidas entram na pasta de Favoritas
  const favorites = useMemo(() => tracks.filter(t => t.liked), [tracks])

  const visible = useMemo(() => {
    const lower = search.toLowerCase()
    return [...favorites]
      .filter(t =>
        lower === '' ||
        t.title.toLowerCase().includes(lower) ||
        t.artist.toLowerCase().includes(lower) ||
        (t.feat ?? '').toLowerCase().includes(lower) ||
        t.album.toLowerCase().includes(lower)
      )
      .sort((a, b) => {
        const mul = sortDir === 'asc' ? 1 : -1
        if (sortKey === 'duration') return mul * (a.duration - b.duration)
        return mul * a[sortKey].localeCompare(b[sortKey])
      })
  }, [favorites, search, sortKey, sortDir])

  const totalMin = useMemo(
    () => Math.round(favorites.reduce((acc, t) => acc + t.duration, 0) / 60),
    [favorites]
  )

  const handleRandomPlay = useCallback(() => {
    if (visible.length === 0) return
    play(visible[Math.floor(Math.random() * visible.length)], favorites)
  }, [play, visible, favorites])

  const hasNoFavoritesAtAll = favorites.length === 0

  return (
    <div className="flex flex-col h-full bg-[#0a0a0a] text-[#e8e8e8] font-sans overflow-hidden">

      {/* ── Hero ── */}
      <div className="px-8 pt-10 pb-6 border-b border-[#1e1e1e] shrink-0">
        <div className="flex items-end gap-6">
          <div className="w-28 h-28 rounded-xl bg-linear-to-br from-[#2a1200] to-[#181818] border border-[#2a2a2a] flex items-center justify-center shrink-0 relative overflow-hidden">
            <Heart size={40} className="text-[#ff6b00]" fill="currentColor" fillOpacity={0.85} />
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-linear-to-r from-[#cc4f00] to-[#ff6b00]" />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold tracking-[2px] text-[#ff6b00] uppercase mb-1">Pasta</p>
            <h1 className="text-4xl font-black tracking-tight text-white mb-2 leading-none">Favoritas</h1>
            <p className="text-sm text-[#666]">
              {favorites.length} {favorites.length === 1 ? 'faixa curtida' : 'faixas curtidas'} &nbsp;·&nbsp; {totalMin} min
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 pb-1">
            <button
              onClick={() => visible[0] && handlePlay(visible[0])}
              disabled={hasNoFavoritesAtAll}
              className="flex items-center gap-2 bg-[#ff6b00] hover:bg-[#e05c00] disabled:bg-[#2a2a2a] disabled:text-[#555] disabled:shadow-none text-white font-semibold text-sm px-5 py-2.5 rounded-full transition-colors duration-150 shadow-[0_0_20px_rgba(255,107,0,0.25)]"
            >
              <Play size={15} fill="currentColor" />
              Reproduzir
            </button>
            <button
              onClick={handleRandomPlay}
              disabled={hasNoFavoritesAtAll}
              className="flex items-center gap-2 border border-[#2a2a2a] hover:border-[#ff6b00] disabled:hover:border-[#2a2a2a] disabled:text-[#333] text-[#888] hover:text-[#ff6b00] text-sm px-4 py-2.5 rounded-full transition-colors duration-150"
            >
              <Shuffle size={14} />
              Aleatório
            </button>
          </div>
        </div>
      </div>

      {/* ── Toolbar ── */}
      {!hasNoFavoritesAtAll && (
        <div className="px-8 py-4 flex items-center justify-between gap-4 border-b border-[#1a1a1a] shrink-0">
          <div className="flex items-center gap-2 bg-[#181818] border border-[#2a2a2a] rounded-lg px-3 py-2 w-64 focus-within:border-[#ff6b00] transition-colors duration-150">
            <Search size={14} className="text-[#555] shrink-0" />
            <input
              type="text"
              placeholder="Buscar nos favoritos..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="bg-transparent outline-none text-sm text-[#e8e8e8] placeholder-[#444] w-full"
            />
          </div>
          <p className="text-xs text-[#444]">{visible.length} de {favorites.length} faixas</p>
        </div>
      )}

      {/* ── Tabela / Estado vazio ── */}
      <div className="flex-1 overflow-y-auto px-8 py-4">

        {hasNoFavoritesAtAll ? (
          <div className="flex flex-col items-center justify-center text-center py-24 gap-3">
            <Heart size={32} className="text-[#2a2a2a]" />
            <p className="text-sm text-[#666]">Você ainda não curtiu nenhuma faixa</p>
            <p className="text-xs text-[#444] max-w-xs">
              Clique no coração ao lado de uma música para adicioná-la aqui
            </p>
          </div>
        ) : (
          <>
            {/* Cabeçalho */}
            <div className="grid grid-cols-[2rem_1fr_1fr_1fr_2rem_3rem] gap-x-4 items-center px-3 pb-3 border-b border-[#1e1e1e] mb-1">
              <span className="text-xs text-[#444] text-center">#</span>
              {(['title', 'artist', 'album'] as SortKey[]).map(key => (
                <button
                  key={key}
                  onClick={() => handleSort(key)}
                  className="group flex items-center gap-1 text-left text-xs font-semibold tracking-wider text-[#555] hover:text-[#888] uppercase transition-colors duration-100"
                >
                  {SORT_LABELS[key]}
                  <SortIcon active={sortKey === key} dir={sortDir} />
                </button>
              ))}
              <span />
              <button
                onClick={() => handleSort('duration')}
                className="group flex items-center justify-end gap-1 text-xs font-semibold tracking-wider text-[#555] hover:text-[#888] uppercase transition-colors duration-100"
              >
                <Clock size={12} />
                <SortIcon active={sortKey === 'duration'} dir={sortDir} />
              </button>
            </div>

            {/* Linhas */}
            {visible.length === 0 ? (
              <div className="text-center py-16 text-[#444] text-sm">
                Nenhum favorito encontrado para "{search}"
              </div>
            ) : (
              <motion.ul layout>
                <AnimatePresence initial={false}>
                  {visible.map((track, idx) => (
                    <TrackRow
                      key={track.id}
                      track={track}
                      index={idx}
                      isPlaying={current?.id === track.id && isPlaying}
                      isHovered={hovered === track.id}
                      activeMenu={activeMenu}
                      isLeaving={leavingIds.current.has(track.id)}
                      onPlay={handlePlay}
                      onTogglePlay={togglePlay}
                      onHover={setHovered}
                      onLike={toggleLike}
                      onMenuToggle={handleMenuToggle}
                    />
                  ))}
                </AnimatePresence>
              </motion.ul>
            )}
          </>
        )}
      </div>
    </div>
  )
}

// ─── Export do queryKey compartilhado ──────────────────────────────────────
export const TRACKS_QUERY_KEY = ['tracks'] as const