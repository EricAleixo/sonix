'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
  Dispatch,
  SetStateAction,
} from 'react'
import { Howl } from 'howler'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Track } from '@/src/types/Track'
import { TRACKS_QUERY_KEY } from '../app/musics/components/MusicsClient'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toAudioUrl(track: Track): string {
  const filename = track.filePath
    ? track.filePath.split(/[\\/]/).pop()!
    : `${track.title}.mp3`
  return `/api/track/${encodeURIComponent(filename)}`
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface PlayerState {
  queue: Track[]
  currentIdx: number | null
  isPlaying: boolean
  isShuffled: boolean
  isRepeating: boolean
  progress: number
  duration: number
  liked: boolean
  isAddMusicModalOpen: boolean
  showLyrics: boolean
}

interface PlayerActions {
  play: (track: Track, queue?: Track[]) => void
  playIndex: (idx: number) => void
  togglePlay: () => void
  prev: () => void
  next: () => void
  seekStart: () => void
  seekTo: (pct: number) => void
  toggleShuffle: () => void
  toggleRepeat: () => void
  toggleLike: () => void
  toggleLyrics: () => void
  setIsAddMusicModalOpen: Dispatch<SetStateAction<boolean>>
}

type PlayerContextValue = PlayerState & PlayerActions & { current: Track | null }

// ─── Context ──────────────────────────────────────────────────────────────────

const PlayerContext = createContext<PlayerContextValue | null>(null)

// ─── Provider ─────────────────────────────────────────────────────────────────

export function PlayerProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  const [isAddMusicModalOpen, setIsAddMusicModalOpen] = useState(false)
  const [showLyrics, setShowLyrics] = useState(false)

  const howlRef = useRef<Howl | null>(null)
  const rafRef = useRef<number>(0)
  const seekingRef = useRef(false)

  const [queue, setQueue] = useState<Track[]>([])
  const [currentIdx, setCurrentIdx] = useState<number | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isShuffled, setIsShuffled] = useState(false)
  const [isRepeating, setIsRepeating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [liked, setLiked] = useState(false)

  const isRepeatingRef = useRef(isRepeating)
  const nextRef = useRef<() => void>(() => { })
  useEffect(() => { isRepeatingRef.current = isRepeating }, [isRepeating])

  const current = currentIdx !== null ? (queue[currentIdx] ?? null) : null

  // ── Like mutation ─────────────────────────────────────────────────────────
  // Atualiza o banco via PATCH /api/track/[id]/toggleLike
  // e sincroniza o cache do react-query (lista de músicas)

  const likeMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/track/${id}`, { method: 'PATCH' })
      if (!res.ok) throw new Error('Falha ao atualizar like')
      return res.json() as Promise<Track>
    },
    onMutate: async (id) => {
      // Otimista: inverte localmente antes da resposta
      setLiked((l) => !l)

      // Atualiza o cache da lista também
      await queryClient.cancelQueries({ queryKey: TRACKS_QUERY_KEY })
      const previous = queryClient.getQueryData<Track[]>(TRACKS_QUERY_KEY)
      queryClient.setQueryData<Track[]>(TRACKS_QUERY_KEY, (old) =>
        old?.map((t) => t.id === id ? { ...t, liked: !t.liked } : t) ?? []
      )
      return { previous }
    },
    onError: (_err, _id, ctx) => {
      // Reverte tudo em caso de erro
      setLiked((l) => !l)
      if (ctx?.previous) queryClient.setQueryData(TRACKS_QUERY_KEY, ctx.previous)
    },
    onSuccess: (updated) => {
      // Garante consistência com o valor real do banco
      setLiked(updated.liked)
      queryClient.setQueryData<Track[]>(TRACKS_QUERY_KEY, (old) =>
        old?.map((t) => t.id === updated.id ? { ...t, liked: updated.liked } : t) ?? []
      )
    },
  })

  // ── RAF ────────────────────────────────────────────────────────────────────

  const startRaf = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    const tick = () => {
      if (seekingRef.current) { rafRef.current = requestAnimationFrame(tick); return }
      const h = howlRef.current
      if (!h) return
      const pos = h.seek() as number
      const dur = h.duration() ?? 0
      if (dur > 0) setProgress((pos / dur) * 100)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  const stopRaf = useCallback(() => cancelAnimationFrame(rafRef.current), [])

  // ── loadAndPlay ────────────────────────────────────────────────────────────

  const loadAndPlay = useCallback((track: Track) => {
    if (howlRef.current) {
      howlRef.current.stop()
      howlRef.current.unload()
      howlRef.current = null
    }
    stopRaf()
    seekingRef.current = false
    setProgress(0)
    setDuration(0)
    setLiked(track.liked ?? false)

    const howl = new Howl({
      src: [toAudioUrl(track)],
      html5: true,
      format: ['mp3'],
      onload() { setDuration(howl.duration()) },
      onplay() { setIsPlaying(true); startRaf() },
      onpause() { setIsPlaying(false); stopRaf() },
      onstop() { setIsPlaying(false); stopRaf(); setProgress(0) },
      onend() {
        stopRaf()
        if (isRepeatingRef.current) { howl.seek(0); howl.play() }
        else nextRef.current()
      },
      onloaderror(_id, err) {
        console.error('[Howler] Erro ao carregar:', err)
        setIsPlaying(false)
      },
    })

    howlRef.current = howl
    howl.play()
  }, [startRaf, stopRaf])

  // ── play ──────────────────────────────────────────────────────────────────

  const play = useCallback((track: Track, newQueue?: Track[]) => {
    const q = newQueue ?? queue
    if (newQueue) setQueue(newQueue)
    const idx = q.findIndex((t) => t.id === track.id)
    const resolvedIdx = idx !== -1 ? idx : 0
    setCurrentIdx(resolvedIdx)
    loadAndPlay(q[resolvedIdx] ?? track)
  }, [queue, loadAndPlay])

  const playIndex = useCallback((idx: number) => {
    setCurrentIdx(idx)
    if (queue[idx]) loadAndPlay(queue[idx])
  }, [queue, loadAndPlay])

  // ── togglePlay ────────────────────────────────────────────────────────────

  const togglePlay = useCallback(() => {
    const h = howlRef.current
    if (!h) {
      if (queue.length > 0) { setCurrentIdx(0); loadAndPlay(queue[0]) }
      return
    }
    h.playing() ? h.pause() : h.play()
  }, [queue, loadAndPlay])

  // ── prev / next ───────────────────────────────────────────────────────────

  const prev = useCallback(() => {
    const h = howlRef.current
    if (h && (h.seek() as number) > 3) { h.seek(0); if (!h.playing()) h.play(); return }
    setCurrentIdx((i) => {
      const nextI = i === null ? 0 : i > 0 ? i - 1 : queue.length - 1
      loadAndPlay(queue[nextI])
      return nextI
    })
  }, [queue, loadAndPlay])

  const next = useCallback(() => {
    setCurrentIdx((i) => {
      if (i === null) { loadAndPlay(queue[0]); return 0 }
      const nextI = isShuffled
        ? Math.floor(Math.random() * queue.length)
        : (i + 1) % queue.length
      loadAndPlay(queue[nextI])
      return nextI
    })
  }, [queue, isShuffled, loadAndPlay])

  useEffect(() => { nextRef.current = next }, [next])

  // ── seek ──────────────────────────────────────────────────────────────────

  const seekStart = useCallback(() => { seekingRef.current = true }, [])

  const seekTo = useCallback((pct: number) => {
    const h = howlRef.current
    seekingRef.current = false
    if (!h) return
    const dur = h.duration() ?? 0
    if (dur > 0) { h.seek((pct / 100) * dur); setProgress(pct) }
  }, [])

  // ── toggles ───────────────────────────────────────────────────────────────

  const toggleShuffle = useCallback(() => setIsShuffled((s) => !s), [])
  const toggleRepeat = useCallback(() => setIsRepeating((r) => !r), [])
  const toggleLyrics = useCallback(() => setShowLyrics((v) => !v), [])

  // toggleLike agora dispara a mutation em vez de só inverter estado local
  const toggleLike = useCallback(() => {
    if (!current) return
    likeMutation.mutate(current.id)
  }, [current, likeMutation])

  // ── Cleanup ───────────────────────────────────────────────────────────────

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current)
    howlRef.current?.unload()
  }, [])

  return (
    <PlayerContext.Provider value={{
      queue, currentIdx, isPlaying, isShuffled, isRepeating,
      progress, duration, liked, current,
      isAddMusicModalOpen, setIsAddMusicModalOpen,
      showLyrics, toggleLyrics,
      play, playIndex, togglePlay, prev, next,
      seekStart, seekTo,
      toggleShuffle, toggleRepeat, toggleLike,
    }}>
      {children}
    </PlayerContext.Provider>
  )
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function usePlayer() {
  const ctx = useContext(PlayerContext)
  if (!ctx) throw new Error('usePlayer deve ser usado dentro de <PlayerProvider>')
  return ctx
}