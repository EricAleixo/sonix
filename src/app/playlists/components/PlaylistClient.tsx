'use client'

import { useState, useMemo, useCallback, memo } from 'react'
import { useRouter } from 'next/navigation'
import {
    Play, Plus, Search, MoreHorizontal, ListMusic,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Playlist } from '@/src/types/Playlist'
import { Track } from '@/src/types/Track'
import { usePlayer } from '@/src/components/PlayerContext'

// ─── Types ────────────────────────────────────────────────────────────────────

type SortKey = 'recent' | 'name'

// ─── Query key compartilhada (mesmo princípio do TRACKS_QUERY_KEY) ────────────

export const PLAYLISTS_QUERY_KEY = ['playlists'] as const

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDuration(totalSeconds: number) {
    const totalMin = Math.round(totalSeconds / 60)
    if (totalMin < 60) return `${totalMin} min`
    const h = Math.floor(totalMin / 60)
    const m = totalMin % 60
    return m === 0 ? `${h} h` : `${h} h ${m} min`
}

function initials(name: string) {
    return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
}

// ─── PlaylistCover ────────────────────────────────────────────────────────────
// Colagem 2x2 quando há thumbnails de faixas; senão, ícone com iniciais.

const PlaylistCover = memo(({ playlist }: { playlist: Playlist }) => {
    const covers = playlist.covers?.filter(Boolean).slice(0, 4) ?? []

    if (covers.length === 0) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-[#181818]">
                <ListMusic size={28} className="text-[#ff6b00] opacity-70" />
            </div>
        )
    }

    if (covers.length < 4) {
        return (
            <img
                src={covers[0]}
                alt={playlist.name}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
            />
        )
    }

    return (
        <div className="grid grid-cols-2 grid-rows-2 w-full h-full">
            {covers.map((src, i) => (
                <img key={i} src={src} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
            ))}
        </div>
    )
})
PlaylistCover.displayName = 'PlaylistCover'

// ─── PlaylistCard ─────────────────────────────────────────────────────────────

interface PlaylistCardProps {
    playlist: Playlist
    isHovered: boolean
    isMenuOpen: boolean
    onOpen: (playlist: Playlist) => void
    onPlay: (playlist: Playlist) => void
    onHover: (id: number | null) => void
    onMenuToggle: (id: number | null) => void
    onRename: (playlist: Playlist) => void
    onDelete: (playlist: Playlist) => void
}

const MENU_OPTIONS = ['Renomear', 'Excluir'] as const

const PlaylistCard = memo(({
    playlist, isHovered, isMenuOpen,
    onOpen, onPlay, onHover, onMenuToggle, onRename, onDelete,
}: PlaylistCardProps) => {
    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
            onMouseEnter={() => onHover(playlist.id)}
            onMouseLeave={() => { onHover(null); onMenuToggle(null) }}
            onClick={() => onOpen(playlist)}
            className="group relative flex flex-col gap-3 p-3 rounded-xl hover:bg-[#141414] transition-colors duration-150 cursor-pointer"
        >
            <div className="relative aspect-square rounded-lg overflow-hidden bg-[#181818] border border-[#2a2a2a] shadow-lg">
                <PlaylistCover playlist={playlist} />

                <button
                    onClick={e => { e.stopPropagation(); onPlay(playlist) }}
                    aria-label={`Reproduzir ${playlist.name}`}
                    className={[
                        'absolute right-2 bottom-2 flex items-center justify-center w-10 h-10 rounded-full',
                        'bg-[#ff6b00] text-white shadow-[0_4px_16px_rgba(255,107,0,0.4)]',
                        'transition-all duration-150',
                        isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none',
                    ].join(' ')}
                >
                    <Play size={16} fill="currentColor" />
                </button>
            </div>

            <div className="flex items-start justify-between gap-1 min-w-0">
                <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#e8e8e8] truncate">{playlist.name}</p>
                    <p className="text-xs text-[#555] truncate">
                        {playlist.trackCount} {playlist.trackCount === 1 ? 'faixa' : 'faixas'}
                        {playlist.trackCount > 0 && <> &nbsp;·&nbsp; {fmtDuration(playlist.totalDuration)}</>}
                    </p>
                </div>

                <div className="relative shrink-0">
                    <button
                        onClick={e => { e.stopPropagation(); onMenuToggle(isMenuOpen ? null : playlist.id) }}
                        className={[
                            'text-[#555] hover:text-[#e8e8e8] transition-colors p-0.5',
                            isHovered || isMenuOpen ? 'opacity-100' : 'opacity-0',
                        ].join(' ')}
                        aria-label="Mais opções"
                    >
                        <MoreHorizontal size={15} />
                    </button>
                    {isMenuOpen && (
                        <div className="absolute right-0 top-full mt-1 bg-[#1e1e1e] border border-[#2a2a2a] rounded-lg py-1 w-40 shadow-xl z-10 text-sm">
                            {MENU_OPTIONS.map(opt => {
                                const isDelete = opt === 'Excluir'
                                return (
                                    <button
                                        key={opt}
                                        onClick={e => {
                                            e.stopPropagation()
                                            onMenuToggle(null)
                                            if (isDelete) onDelete(playlist)
                                            else onRename(playlist)
                                        }}
                                        className={[
                                            'w-full text-left px-4 py-2 transition-colors',
                                            isDelete
                                                ? 'text-[#ff4d4d] hover:bg-[#2a1414] hover:text-[#ff6b6b]'
                                                : 'text-[#888] hover:text-[#e8e8e8] hover:bg-[#2a2a2a]',
                                        ].join(' ')}
                                    >
                                        {opt}
                                    </button>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    )
})
PlaylistCard.displayName = 'PlaylistCard'

// ─── NewPlaylistTile ──────────────────────────────────────────────────────────

const NewPlaylistTile = memo(({ onClick }: { onClick: () => void }) => (
    <button
        onClick={onClick}
        className="group flex flex-col gap-3 p-3 rounded-xl hover:bg-[#141414] transition-colors duration-150 text-left"
    >
        <div className="aspect-square rounded-lg border border-dashed border-[#333] group-hover:border-[#ff6b00] flex items-center justify-center transition-colors duration-150">
            <Plus size={24} className="text-[#555] group-hover:text-[#ff6b00] transition-colors duration-150" />
        </div>
        <div>
            <p className="text-sm font-semibold text-[#888] group-hover:text-[#e8e8e8] transition-colors duration-150">
                Nova playlist
            </p>
            <p className="text-xs text-[#444]">Criar uma pasta vazia</p>
        </div>
    </button>
))
NewPlaylistTile.displayName = 'NewPlaylistTile'

// ─── PlaylistsClient ────────────────────────────────────────────────────────

export default function PlaylistsClient({ initialPlaylists }: { initialPlaylists: Playlist[] }) {
    const router = useRouter()
    const queryClient = useQueryClient()
    const { play } = usePlayer()

    const { data: playlists = initialPlaylists } = useQuery<Playlist[]>({
        queryKey: PLAYLISTS_QUERY_KEY,
        queryFn: async () => {
            const res = await fetch('/api/playlist')
            if (!res.ok) throw new Error('Falha ao buscar playlists')
            return res.json()
        },
        initialData: () => {
            queryClient.setQueryData(PLAYLISTS_QUERY_KEY, initialPlaylists)
            return initialPlaylists
        },
    })

    const [hovered, setHovered] = useState<number | null>(null)
    const [activeMenu, setActiveMenu] = useState<number | null>(null)
    const [search, setSearch] = useState('')
    const [sortKey, setSortKey] = useState<SortKey>('recent')

    // ── Criar ────────────────────────────────────────────────────────────────

    const createMutation = useMutation({
        mutationFn: async (name: string) => {
            const res = await fetch('/api/playlist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name }),
            })
            if (!res.ok) throw new Error('Falha ao criar playlist')
            return res.json() as Promise<Playlist>
        },
        onMutate: async (name: string) => {
            await queryClient.cancelQueries({ queryKey: PLAYLISTS_QUERY_KEY })
            const previous = queryClient.getQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY)
            const tempId = -Date.now() // id temporário negativo, nunca colide com um id real
            const optimistic: Playlist = {
                id: tempId,
                name,
                description: null,
                covers: null,
                trackCount: 0,
                totalDuration: 0,
                createdAt: new Date().toISOString(),
            }
            queryClient.setQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY, old => [optimistic, ...(old ?? [])])
            return { previous, tempId }
        },
        onError: (_err, _name, ctx) => {
            if (ctx?.previous) queryClient.setQueryData(PLAYLISTS_QUERY_KEY, ctx.previous)
        },
        onSuccess: (created, _name, ctx) => {
            queryClient.setQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY, old =>
                old?.map(p => p.id === ctx?.tempId ? created : p) ?? [created]
            )
        },
    })

    const handleCreate = useCallback(() => {
        const name = window.prompt('Nome da nova playlist:')
        if (!name || !name.trim()) return
        createMutation.mutate(name.trim())
    }, [createMutation])

    // ── Renomear ─────────────────────────────────────────────────────────────

    const renameMutation = useMutation({
        mutationFn: async ({ id, name }: { id: number; name: string }) => {
            const res = await fetch(`/api/playlist/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name }),
            })
            if (!res.ok) throw new Error('Falha ao renomear playlist')
            return res.json() as Promise<Playlist>
        },
        onMutate: async ({ id, name }) => {
            await queryClient.cancelQueries({ queryKey: PLAYLISTS_QUERY_KEY })
            const previous = queryClient.getQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY)
            queryClient.setQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY, old =>
                old?.map(p => p.id === id ? { ...p, name } : p) ?? []
            )
            return { previous }
        },
        onError: (_err, _vars, ctx) => {
            if (ctx?.previous) queryClient.setQueryData(PLAYLISTS_QUERY_KEY, ctx.previous)
        },
    })

    const handleRename = useCallback((playlist: Playlist) => {
        const name = window.prompt('Novo nome da playlist:', playlist.name)
        if (!name || !name.trim() || name.trim() === playlist.name) return
        renameMutation.mutate({ id: playlist.id, name: name.trim() })
    }, [renameMutation])

    // ── Excluir ──────────────────────────────────────────────────────────────

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            const res = await fetch(`/api/playlist/${id}`, { method: 'DELETE' })
            if (!res.ok) throw new Error('Falha ao excluir playlist')
        },
        onMutate: async (id: number) => {
            await queryClient.cancelQueries({ queryKey: PLAYLISTS_QUERY_KEY })
            const previous = queryClient.getQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY)
            queryClient.setQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY, old => old?.filter(p => p.id !== id) ?? [])
            return { previous }
        },
        onError: (_err, _id, ctx) => {
            if (ctx?.previous) queryClient.setQueryData(PLAYLISTS_QUERY_KEY, ctx.previous)
        },
    })

    const handleDelete = useCallback((playlist: Playlist) => {
        const confirmed = window.confirm(`Excluir a playlist "${playlist.name}"? As faixas não são apagadas, só a pasta.`)
        if (!confirmed) return
        deleteMutation.mutate(playlist.id)
    }, [deleteMutation])

    // ── Abrir / Tocar ────────────────────────────────────────────────────────

    const handleOpen = useCallback((playlist: Playlist) => {
        router.push(`/playlists/${playlist.id}`)
    }, [router])

    const handlePlay = useCallback(async (playlist: Playlist) => {
        if (playlist.trackCount === 0) return
        try {
            const res = await fetch(`/api/playlist/${playlist.id}/tracks`)
            if (!res.ok) throw new Error('Falha ao buscar faixas da playlist')
            const tracks: Track[] = await res.json()
            if (tracks.length > 0) play(tracks[0], tracks)
        } catch (err) {
            console.error(err)
        }
    }, [play])

    // ── Filtro / Ordenação ───────────────────────────────────────────────────

    const visible = useMemo(() => {
        const lower = search.toLowerCase()
        return [...playlists]
            .filter(p => lower === '' || p.name.toLowerCase().includes(lower))
            .sort((a, b) => {
                if (sortKey === 'name') return a.name.localeCompare(b.name)
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            })
    }, [playlists, search, sortKey])

    const totalTracks = useMemo(
        () => playlists.reduce((acc, p) => acc + p.trackCount, 0),
        [playlists]
    )

    return (
        <div className="flex flex-col h-full bg-[#0a0a0a] text-[#e8e8e8] font-sans overflow-hidden">

            {/* ── Hero ── */}
            <div className="px-8 pt-10 pb-6 border-b border-[#1e1e1e] shrink-0">
                <div className="flex items-end gap-6">
                    <div className="w-28 h-28 rounded-xl bg-[#181818] border border-[#2a2a2a] flex items-center justify-center shrink-0 relative overflow-hidden">
                        <ListMusic size={36} className="text-[#ff6b00] opacity-70" />
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-linear-to-r from-[#cc4f00] to-[#ff6b00]" />
                    </div>

                    <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-bold tracking-[2px] text-[#ff6b00] uppercase mb-1">Biblioteca</p>
                        <h1 className="text-4xl font-black tracking-tight text-white mb-2 leading-none">Playlists</h1>
                        <p className="text-sm text-[#666]">
                            {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'} &nbsp;·&nbsp; {totalTracks} faixas ao todo
                        </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pb-1">
                        <button
                            onClick={handleCreate}
                            className="flex items-center gap-2 bg-[#ff6b00] hover:bg-[#e05c00] text-white font-semibold text-sm px-5 py-2.5 rounded-full transition-colors duration-150 shadow-[0_0_20px_rgba(255,107,0,0.25)]"
                        >
                            <Plus size={15} />
                            Nova playlist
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
                        placeholder="Buscar playlists..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="bg-transparent outline-none text-sm text-[#e8e8e8] placeholder-[#444] w-full"
                    />
                </div>

                <div className="flex items-center gap-1 bg-[#141414] border border-[#2a2a2a] rounded-lg p-0.5 text-xs">
                    {(['recent', 'name'] as SortKey[]).map(key => (
                        <button
                            key={key}
                            onClick={() => setSortKey(key)}
                            className={[
                                'px-3 py-1.5 rounded-md font-medium transition-colors duration-150',
                                sortKey === key ? 'bg-[#ff6b00] text-white' : 'text-[#666] hover:text-[#aaa]',
                            ].join(' ')}
                        >
                            {key === 'recent' ? 'Recentes' : 'A-Z'}
                        </button>
                    ))}
                </div>
            </div>

            {/* ── Grade ── */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
                {visible.length === 0 && search ? (
                    <div className="text-center py-16 text-[#444] text-sm">
                        Nenhuma playlist encontrada para "{search}"
                    </div>
                ) : (
                    <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-1">
                        <NewPlaylistTile onClick={handleCreate} />
                        <AnimatePresence initial={false}>
                            {visible.map(playlist => (
                                <PlaylistCard
                                    key={playlist.id}
                                    playlist={playlist}
                                    isHovered={hovered === playlist.id}
                                    isMenuOpen={activeMenu === playlist.id}
                                    onOpen={handleOpen}
                                    onPlay={handlePlay}
                                    onHover={setHovered}
                                    onMenuToggle={setActiveMenu}
                                    onRename={handleRename}
                                    onDelete={handleDelete}
                                />
                            ))}
                        </AnimatePresence>
                    </motion.div>
                )}
            </div>
        </div>
    )
}