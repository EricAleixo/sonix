'use client'

import { useState } from 'react'
import {
  Play, Pause, SkipBack, SkipForward,
  Repeat, Shuffle, Volume2, MessageSquare, Heart
} from 'lucide-react'
import { usePlayer } from './PlayerContext'

function fmt(secs: number) {
  if (!secs || isNaN(secs)) return '0:00'
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

function initials(name: string) {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

export default function PlayerBar() {
  const {
    current, isPlaying, isShuffled, isRepeating,
    progress, duration, liked, showLyrics,
    toggleLyrics, togglePlay, prev, next,
    seekStart, seekTo,
    toggleShuffle, toggleRepeat, toggleLike,
  } = usePlayer()

  const [dragValue, setDragValue] = useState<number | null>(null)

  const displayProgress = dragValue ?? progress
  const elapsed = (displayProgress / 100) * duration

  const artistLine = current
    ? [
      (current.artists?.length ? current.artists : [current.artist]).join(', '),
      current.feat ? `feat. ${current.feat}` : null,
    ].filter(Boolean).join(' · ')
    : 'Nenhuma faixa selecionada'

  const avatarArtist = current?.artists?.[0] ?? current?.artist ?? ''

  return (
    <footer className="h-17 bg-[#0a0a0a] border-t border-[#1e1e1e] flex items-center px-6 gap-4 shrink-0">

      {/* Info da faixa */}
      <div className="flex items-center gap-3 w-64 shrink-0 min-w-0">
        <div className="w-10 h-10 rounded-md bg-[#181818] border border-[#2a2a2a] flex items-center justify-center shrink-0 text-[10px] font-bold text-[#ff6b00]">
          {current ? current.thumb && <img src={current.thumb} alt={current.title} /> : initials(avatarArtist)}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#e8e8e8] truncate">
            {current
              ? [current.title, current.remix ? `(${current.remix})` : null].filter(Boolean).join(' ')
              : '—'}
          </p>
          <p className="text-[11px] text-[#555] truncate">{artistLine}</p>
        </div>
      </div>

      {/* Tempo decorrido */}
      <span className="text-[11px] text-[#555] tabular-nums w-9 text-right shrink-0">
        {fmt(elapsed)}
      </span>

      {/* Controles */}
      <div className="flex items-center gap-3 shrink-0">
        <button onClick={prev} disabled={current == null}
          className="text-[#555] hover:text-[#e8e8e8] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          aria-label="Anterior">
          <SkipBack size={18} fill="currentColor" />
        </button>

        <button onClick={togglePlay}
          className="w-9 h-9 rounded-full border border-[#2a2a2a] hover:border-[#e8e8e8] flex items-center justify-center text-[#e8e8e8] transition-colors"
          aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}>
          {isPlaying
            ? <Pause size={15} fill="currentColor" />
            : <Play size={15} fill="currentColor" className="ml-0.5" />}
        </button>

        <button onClick={next} disabled={current == null}
          className="text-[#555] hover:text-[#e8e8e8] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          aria-label="Próxima">
          <SkipForward size={18} fill="currentColor" />
        </button>
      </div>

      {/* Duração total */}
      <span className="text-[11px] text-[#555] tabular-nums w-9 shrink-0">
        {fmt(duration)}
      </span>

      {/* Seekbar */}
      <div className="flex-1 min-w-0">
        <input
          type="range"
          min={0}
          max={100}
          step={0.1}
          value={displayProgress}
          disabled={current == null}
          onMouseDown={() => seekStart()}
          onTouchStart={() => seekStart()}
          onChange={(e) => setDragValue(Number(e.target.value))}
          onMouseUp={(e) => {
            const val = Number((e.target as HTMLInputElement).value)
            seekTo(val)
            setDragValue(null)
          }}
          onTouchEnd={(e) => {
            const val = Number((e.target as HTMLInputElement).value)
            seekTo(val)
            setDragValue(null)
          }}
          style={{
            background: `linear-gradient(to right, #ff6b00 0%, #ff6b00 ${displayProgress}%, #2a2a2a ${displayProgress}%, #2a2a2a 100%)`,
          }}
          className="w-full h-0.75 appearance-none rounded-full cursor-pointer disabled:cursor-not-allowed"
          aria-label="Progresso"
        />
      </div>

      {/* Controles extras */}
      <div className="flex items-center gap-4 shrink-0">

        <button
          onClick={toggleLyrics}
          disabled={current == null}
          className={`transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${showLyrics ? 'text-[#ff6b00]' : 'text-[#555] hover:text-[#e8e8e8]'}`}
          aria-label="Letra"
        >
          <MessageSquare size={15} />
        </button>

        <button className="text-[#555] hover:text-[#e8e8e8] transition-colors" aria-label="Volume">
          <Volume2 size={15} />
        </button>

        <button
          onClick={toggleShuffle}
          className={`transition-colors ${isShuffled ? 'text-[#ff6b00]' : 'text-[#555] hover:text-[#e8e8e8]'}`}
          aria-label="Aleatório"
        >
          <Shuffle size={15} />
        </button>

        <button
          onClick={toggleRepeat}
          className={`transition-colors ${isRepeating ? 'text-[#ff6b00]' : 'text-[#555] hover:text-[#e8e8e8]'}`}
          aria-label="Repetir"
        >
          <Repeat size={15} />
        </button>

        <button
          onClick={toggleLike}
          disabled={current == null}
          className={`transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${liked ? 'text-[#ff6b00]' : 'text-[#555] hover:text-[#e8e8e8]'}`}
          aria-label="Favoritar"
        >
          <Heart size={15} fill={liked ? 'currentColor' : 'none'} />
        </button>

      </div>
    </footer>
  )
}