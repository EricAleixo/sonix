'use client'

import { memo, useState } from "react"
import { motion } from "framer-motion"
import { Check, ChevronRight, Heart, MoreHorizontal, Pause, Play, Plus } from "lucide-react"
import { Track } from "../types/Track"
import { usePlayer } from "./PlayerContext"
import { useTrackList } from "./TrackListContext"
import { useRemoveTrackFromPlaylist, useAddTrackToPlaylist, usePlaylists } from "../hooks/usePlaylist"
import { useLikeTrack, useDeleteTrack } from "../hooks/useTrackMutation"
interface TrackRowProps {
    track: Track
    index: number
    /** Só é passado quando a linha é renderizada dentro da tela de uma
     *  playlist específica — habilita "Remover da playlist". */
    playlistId?: number
}

function trackSubtitle(track: Track): string {
    const parts: string[] = []
    if (track.feat) parts.push(`feat. ${track.feat}`)
    if (track.remix) parts.push(track.remix)
    if (track.year) parts.push(track.year)
    return parts.join(' · ')
}

function fmt(secs: number) {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${String(s).padStart(2, '0')}`
}

function initials(name: string) {
    return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
}

export const TrackRow = memo(({ track, index, playlistId }: TrackRowProps) => {
    const [isHovered, setIsHovered] = useState(false)
    const [menuOpen, setMenuOpen] = useState(false)
    const [playlistSubmenuOpen, setPlaylistSubmenuOpen] = useState(false)
    const [addedTo, setAddedTo] = useState<number | null>(null)

    const queue = useTrackList()
    const { play, current, isPlaying: playerIsPlaying, togglePlay } = usePlayer()
    const isPlaying = current?.id === track.id && playerIsPlaying

    const likeMutation = useLikeTrack()
    const deleteMutation = useDeleteTrack()
    const removeFromPlaylist = useRemoveTrackFromPlaylist()
    const addToPlaylist = useAddTrackToPlaylist()
    const { data: playlists = [], isLoading: loadingPlaylists } = usePlaylists({ enabled: playlistSubmenuOpen })

    const closeMenus = () => { setMenuOpen(false); setPlaylistSubmenuOpen(false) }

    const handlePlay = () => play(track, queue)
    const handleTogglePlay = () => isPlaying ? togglePlay() : play(track, queue)

    const handleLike = (e: React.MouseEvent) => {
        e.stopPropagation()
        likeMutation.mutate({ id: track.id, liked: !track.liked })
    }

    const handleDelete = () => {
        const confirmed = window.confirm(
            `Excluir "${track.title}"? O arquivo da música será apagado do disco e essa ação não pode ser desfeita.`
        )
        if (!confirmed) return
        if (isPlaying) togglePlay()
        deleteMutation.mutate(track.id)
    }

    const handleRemoveFromPlaylist = () => {
        if (!playlistId) return
        removeFromPlaylist.mutate({ playlistId, trackId: track.id })
    }

    const handleAddToPlaylist = (targetPlaylistId: number) => {
        addToPlaylist.mutate(
            { playlistId: targetPlaylistId, trackId: track.id },
            {
                onSuccess: () => {
                    setAddedTo(targetPlaylistId)
                    setTimeout(() => setAddedTo(null), 1200)
                },
            }
        )
    }

    const subtitle = trackSubtitle(track)

    return (
        <motion.li
            layout
            initial={false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.98, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => { setIsHovered(false); closeMenus() }}
            onDoubleClick={handlePlay}
            className={[
                'grid grid-cols-[2rem_1fr_1fr_1fr_2rem_3rem] gap-x-4 items-center px-3 py-2 rounded-lg cursor-pointer group transition-colors duration-100',
                isPlaying ? 'bg-[#ff6b00]/10' : isHovered ? 'bg-[#181818]' : '',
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
                        onClick={handleTogglePlay}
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
                        <img src={track.thumb} alt={track.title} className="w-full h-full object-cover" loading="lazy" decoding="async" />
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
                    {subtitle && <p className="text-[11px] text-[#444] truncate">{subtitle}</p>}
                </div>
            </div>

            {/* Artista */}
            <div className="min-w-0">
                <p className="text-sm text-[#666] truncate group-hover:text-[#888] transition-colors">
                    {track.artists.join(', ')}
                </p>
                {track.feat && <p className="text-[11px] text-[#444] truncate">feat. {track.feat}</p>}
            </div>

            {/* Álbum */}
            <div className="min-w-0">
                <p className="text-sm text-[#555] truncate group-hover:text-[#666] transition-colors">
                    {track.album}
                </p>
                {track.year && <p className="text-[11px] text-[#444]">{track.year}</p>}
            </div>

            {/* Like */}
            <button
                onClick={handleLike}
                aria-label={track.liked ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                className={[
                    'transition-all duration-150',
                    track.liked
                        ? 'text-[#ff6b00] opacity-100'
                        : 'text-[#444] opacity-0 group-hover:opacity-100 hover:text-[#ff6b00]',
                ].join(' ')}
            >
                <Heart size={15} fill={track.liked ? 'currentColor' : 'none'} />
            </button>

            {/* Duração + menu */}
            <div className="flex items-center justify-end gap-2">
                <span className="text-sm text-[#555] tabular-nums group-hover:text-[#666]">
                    {fmt(track.duration)}
                </span>
                {isHovered && (
                    <div className="relative">
                        <button
                            onClick={e => { e.stopPropagation(); setMenuOpen(o => !o); setPlaylistSubmenuOpen(false) }}
                            className="text-[#555] hover:text-[#e8e8e8] transition-colors"
                            aria-label="Mais opções"
                        >
                            <MoreHorizontal size={15} />
                        </button>

                        {menuOpen && (
                            <div className="absolute right-0 bottom-full mb-1 bg-[#1e1e1e] border border-[#2a2a2a] rounded-lg py-1 w-52 shadow-xl z-20 text-sm">

                                {/* Adicionar à playlist — flyout com a lista */}
                                <div
                                    className="relative"
                                    onMouseEnter={() => setPlaylistSubmenuOpen(true)}
                                    onMouseLeave={() => setPlaylistSubmenuOpen(false)}
                                >
                                    <button
                                        onClick={e => e.stopPropagation()}
                                        className="w-full flex items-center justify-between px-4 py-2 text-[#888] hover:text-[#e8e8e8] hover:bg-[#2a2a2a] transition-colors"
                                    >
                                        Adicionar à playlist
                                        <ChevronRight size={13} />
                                    </button>

                                    {playlistSubmenuOpen && (
                                        <div className="absolute right-full top-0 mr-1 bg-[#1e1e1e] border border-[#2a2a2a] rounded-lg py-1 w-52 max-h-64 overflow-y-auto shadow-xl">
                                            {loadingPlaylists ? (
                                                <p className="px-4 py-2 text-[#555] text-xs">Carregando...</p>
                                            ) : playlists.length === 0 ? (
                                                <p className="px-4 py-2 text-[#555] text-xs">Nenhuma playlist criada</p>
                                            ) : (
                                                playlists.map(p => (
                                                    <button
                                                        key={p.id}
                                                        onClick={e => { e.stopPropagation(); handleAddToPlaylist(p.id) }}
                                                        className="w-full flex items-center justify-between gap-2 text-left px-4 py-2 text-[#888] hover:text-[#e8e8e8] hover:bg-[#2a2a2a] transition-colors"
                                                    >
                                                        <span className="truncate">{p.name}</span>
                                                        {addedTo === p.id
                                                            ? <Check size={13} className="text-[#ff6b00] shrink-0" />
                                                            : <Plus size={13} className="text-[#555] shrink-0" />}
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={e => { e.stopPropagation(); closeMenus() /* TODO: navegar até /artista/[id] */ }}
                                    className="w-full text-left px-4 py-2 text-[#888] hover:text-[#e8e8e8] hover:bg-[#2a2a2a] transition-colors"
                                >
                                    Ir para artista
                                </button>

                                {playlistId && (
                                    <button
                                        onClick={e => { e.stopPropagation(); closeMenus(); handleRemoveFromPlaylist() }}
                                        className="w-full text-left px-4 py-2 text-[#ff4d4d] hover:bg-[#2a1414] hover:text-[#ff6b6b] transition-colors"
                                    >
                                        Remover da playlist
                                    </button>
                                )}

                                <button
                                    onClick={e => { e.stopPropagation(); closeMenus(); handleDelete() }}
                                    className="w-full text-left px-4 py-2 text-[#ff4d4d] hover:bg-[#2a1414] hover:text-[#ff6b6b] transition-colors"
                                >
                                    Deletar música
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </motion.li>
    )
})
TrackRow.displayName = 'TrackRow'