'use client'

import { useState, useMemo, useCallback } from 'react'
import Link from 'next/link'
import { Play, Clock, ArrowLeft, ChevronUp, ChevronDown, Search, Shuffle, ListMusic } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Track } from '@/src/types/Track'
import { Playlist } from '@/src/types/Playlist'
import { usePlayer } from '@/src/components/PlayerContext'
import { TrackRow } from '@/src/components/TrackRow'
import { TrackListProvider } from '@/src/components/TrackListContext'
import { usePlaylistTracks } from '@/src/hooks/usePlaylist'

type SortKey = 'title' | 'artist' | 'album' | 'duration'
type SortDir = 'asc' | 'desc'

function fmtTotalDuration(totalSeconds: number) {
    const totalMin = Math.round(totalSeconds / 60)
    if (totalMin < 60) return `${totalMin} min`
    const h = Math.floor(totalMin / 60)
    const m = totalMin % 60
    return m === 0 ? `${h} h` : `${h} h ${m} min`
}

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
    if (!active) return <ChevronUp size={12} className="text-[#444] group-hover:text-[#888]" />
    return dir === 'asc'
        ? <ChevronUp size={12} className="text-[#ff6b00]" />
        : <ChevronDown size={12} className="text-[#ff6b00]" />
}

const PlaylistHeroCover = ({ tracks, name }: { tracks: Track[]; name: string }) => {
    const covers = tracks.map(t => t.thumb).filter((t): t is string => Boolean(t)).slice(0, 4)

    if (covers.length === 0) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-[#181818]">
                <ListMusic size={36} className="text-[#ff6b00] opacity-70" />
            </div>
        )
    }
    if (covers.length < 4) {
        return <img src={covers[0]} alt={name} className="w-full h-full object-cover" loading="lazy" decoding="async" />
    }
    return (
        <div className="grid grid-cols-2 grid-rows-2 w-full h-full">
            {covers.map((src, i) => (
                <img key={i} src={src} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
            ))}
        </div>
    )
}

const SORT_LABELS: Record<SortKey, string> = {
    title: 'Título', artist: 'Artista', album: 'Álbum', duration: 'Duração',
}

export default function PlaylistDetailClient({
    playlist, initialTracks,
}: { playlist: Playlist; initialTracks: Track[] }) {
    const { data: tracks = initialTracks } = usePlaylistTracks(playlist.id)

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

    const totalSeconds = useMemo(() => tracks.reduce((acc, t) => acc + t.duration, 0), [tracks])

    const handleRandomPlay = useCallback(() => {
        if (visible.length === 0) return
        play(visible[Math.floor(Math.random() * visible.length)], tracks)
    }, [play, visible, tracks])

    return (
        <div className="flex flex-col h-full bg-[#0a0a0a] text-[#e8e8e8] font-sans overflow-hidden">

            {/* ── Hero ── */}
            <div className="px-8 pt-10 pb-6 border-b border-[#1e1e1e] shrink-0">
                <Link
                    href="/playlists"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#666] hover:text-[#e8e8e8] transition-colors duration-150 mb-6"
                >
                    <ArrowLeft size={13} />
                    Playlists
                </Link>

                <div className="flex items-end gap-6">
                    <div className="w-28 h-28 rounded-xl bg-[#181818] border border-[#2a2a2a] flex items-center justify-center shrink-0 relative overflow-hidden">
                        <PlaylistHeroCover tracks={tracks} name={playlist.name} />
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-linear-to-r from-[#cc4f00] to-[#ff6b00]" />
                    </div>

                    <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-bold tracking-[2px] text-[#ff6b00] uppercase mb-1">Playlist</p>
                        <h1 className="text-4xl font-black tracking-tight text-white mb-2 leading-none truncate">
                            {playlist.name}
                        </h1>
                        {playlist.description && (
                            <p className="text-sm text-[#888] mb-2 line-clamp-2">{playlist.description}</p>
                        )}
                        <p className="text-sm text-[#666]">
                            {tracks.length} {tracks.length === 1 ? 'faixa' : 'faixas'} &nbsp;·&nbsp; {fmtTotalDuration(totalSeconds)}
                        </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pb-1">
                        <button
                            onClick={() => visible[0] && play(visible[0], tracks)}
                            disabled={visible.length === 0}
                            className="flex items-center gap-2 bg-[#ff6b00] hover:bg-[#e05c00] text-white font-semibold text-sm px-5 py-2.5 rounded-full transition-colors duration-150 shadow-[0_0_20px_rgba(255,107,0,0.25)] disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
                        >
                            <Play size={15} fill="white" />
                            Reproduzir
                        </button>
                        <button
                            onClick={handleRandomPlay}
                            disabled={visible.length === 0}
                            className="flex items-center gap-2 border border-[#2a2a2a] hover:border-[#ff6b00] text-[#888] hover:text-[#ff6b00] text-sm px-4 py-2.5 rounded-full transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            <Shuffle size={14} />
                            Aleatório
                        </button>
                    </div>
                </div>
            </div>

            {/* ── Toolbar ── */}
            <div className="px-8 py-4 flex items-center justify-between gap-4 border-b border-[#1a1a1a] shrink-0">
                <div className="flex items-center gap-2 bg-[#181818] border border-[#2a2a2a] rounded-lg px-3 py-2 w-64 focus-within:border-[#ff6b00] transition-colors duration-150">
                    <Search size={14} className="text-[#555] shrink-0" />
                    <input
                        type="text"
                        placeholder="Buscar na playlist..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="bg-transparent outline-none text-sm text-[#e8e8e8] placeholder-[#444] w-full"
                    />
                </div>
                <p className="text-xs text-[#444]">{visible.length} de {tracks.length} faixas</p>
            </div>

            {/* ── Tabela ── */}
            <div className="flex-1 overflow-y-auto px-8 py-4">
                {tracks.length === 0 ? (
                    <div className="text-center py-16 text-[#444] text-sm">
                        Essa playlist ainda não tem faixas.
                    </div>
                ) : visible.length === 0 ? (
                    <div className="text-center py-16 text-[#444] text-sm">
                        Nenhuma faixa encontrada para "{search}"
                    </div>
                ) : (
                    <>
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

                        <TrackListProvider tracks={visible}>
                            <motion.ul layout>
                                <AnimatePresence initial={false}>
                                    {visible.map((track, idx) => (
                                        <TrackRow
                                            key={track.id}
                                            track={track}
                                            index={idx}
                                            playlistId={playlist.id}
                                        />
                                    ))}
                                </AnimatePresence>
                            </motion.ul>
                        </TrackListProvider>
                    </>
                )}
            </div>
        </div>
    )
}