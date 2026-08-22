'use client'

import { useState, useMemo, useCallback } from 'react'
import { Play, Clock, ChevronUp, ChevronDown, Search, Shuffle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Track } from '@/src/types/Track'
import { usePlayer } from '@/src/components/PlayerContext'
import { TrackRow } from '@/src/components/TrackRow'
import { TrackListProvider } from '@/src/components/TrackListContext'
import { TRACKS_QUERY_KEY } from '@/src/lib/queryKeys'

type SortKey = 'title' | 'artist' | 'album' | 'duration'
type SortDir = 'asc' | 'desc'

const SORT_LABELS: Record<SortKey, string> = {
    title: 'Título', artist: 'Artista', album: 'Álbum', duration: 'Duração',
}

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
    if (!active) return <ChevronUp size={12} className="text-[#444] group-hover:text-[#888]" />
    return dir === 'asc'
        ? <ChevronUp size={12} className="text-[#ff6b00]" />
        : <ChevronDown size={12} className="text-[#ff6b00]" />
}

export default function MusicsClient({ initialTracks }: { initialTracks: Track[] }) {
    const queryClient = useQueryClient()

    const { data: tracks = initialTracks } = useQuery<Track[]>({
        queryKey: TRACKS_QUERY_KEY,
        queryFn: async () => {
            const res = await fetch('/api/track')
            if (!res.ok) throw new Error('Falha ao buscar faixas')
            return res.json()
        },
        initialData: () => {
            queryClient.setQueryData(TRACKS_QUERY_KEY, initialTracks)
            return initialTracks
        },
    })

    const [sortKey, setSortKey] = useState<SortKey>('title')
    const [sortDir, setSortDir] = useState<SortDir>('asc')
    const [search, setSearch] = useState('')

    const { play } = usePlayer()

    const handleSort = useCallback((key: SortKey) => {
        setSortKey(prev => {
            if (prev === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
            else setSortDir('asc')
            return key
        })
    }, [])

    const visible = useMemo(() => {
        const lower = search.toLowerCase()
        return [...tracks]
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
    }, [tracks, search, sortKey, sortDir])

    const { likedCount, totalMin } = useMemo(() => ({
        likedCount: tracks.filter(t => t.liked).length,
        totalMin: Math.round(tracks.reduce((acc, t) => acc + t.duration, 0) / 60),
    }), [tracks])

    const handleRandomPlay = useCallback(() => {
        if (visible.length === 0) return
        play(visible[Math.floor(Math.random() * visible.length)], visible)
    }, [play, visible])

    return (
        <div className="flex flex-col h-full bg-[#0a0a0a] text-[#e8e8e8] font-sans overflow-hidden">

            <div className="px-8 pt-10 pb-6 border-b border-[#1e1e1e] shrink-0">
                <div className="flex items-end gap-6">
                    <div className="w-28 h-28 rounded-xl bg-[#181818] border border-[#2a2a2a] flex items-center justify-center shrink-0 relative overflow-hidden">
                        <span className="text-4xl font-black text-[#ff6b00] opacity-70 select-none">✕</span>
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-linear-to-r from-[#cc4f00] to-[#ff6b00]" />
                    </div>

                    <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-bold tracking-[2px] text-[#ff6b00] uppercase mb-1">Pasta</p>
                        <h1 className="text-4xl font-black tracking-tight text-white mb-2 leading-none">Músicas</h1>
                        <p className="text-sm text-[#666]">
                            {tracks.length} faixas &nbsp;·&nbsp; {totalMin} min &nbsp;·&nbsp; {likedCount} favoritas
                        </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pb-1">
                        <button
                            onClick={() => visible[0] && play(visible[0], visible)}
                            className="flex items-center gap-2 bg-[#ff6b00] hover:bg-[#e05c00] text-white font-semibold text-sm px-5 py-2.5 rounded-full transition-colors duration-150 shadow-[0_0_20px_rgba(255,107,0,0.25)]"
                        >
                            <Play size={15} fill="white" />
                            Reproduzir
                        </button>
                        <button
                            onClick={handleRandomPlay}
                            className="flex items-center gap-2 border border-[#2a2a2a] hover:border-[#ff6b00] text-[#888] hover:text-[#ff6b00] text-sm px-4 py-2.5 rounded-full transition-colors duration-150"
                        >
                            <Shuffle size={14} />
                            Aleatório
                        </button>
                    </div>
                </div>
            </div>

            <div className="px-8 py-4 flex items-center justify-between gap-4 border-b border-[#1a1a1a] shrink-0">
                <div className="flex items-center gap-2 bg-[#181818] border border-[#2a2a2a] rounded-lg px-3 py-2 w-64 focus-within:border-[#ff6b00] transition-colors duration-150">
                    <Search size={14} className="text-[#555] shrink-0" />
                    <input
                        type="text"
                        placeholder="Buscar na pasta..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="bg-transparent outline-none text-sm text-[#e8e8e8] placeholder-[#444] w-full"
                    />
                </div>
                <p className="text-xs text-[#444]">{visible.length} de {tracks.length} faixas</p>
            </div>

            <div className="flex-1 px-8 py-4">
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

                {visible.length === 0 ? (
                    <div className="text-center py-16 text-[#444] text-sm">
                        Nenhuma faixa encontrada para "{search}"
                    </div>
                ) : (
                    <TrackListProvider tracks={visible}>
                        <motion.ul layout>
                            <AnimatePresence initial={false}>
                                {visible.map((track, idx) => (
                                    <TrackRow key={track.id} track={track} index={idx} />
                                ))}
                            </AnimatePresence>
                        </motion.ul>
                    </TrackListProvider>
                )}
            </div>
        </div>
    )
}