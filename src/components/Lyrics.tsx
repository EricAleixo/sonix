'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Music2 } from 'lucide-react'
import { Lrc, Runner } from 'lrc-kit'
import { usePlayer } from './PlayerContext'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isSynced(content: string): boolean {
  return /\[\d{2}:\d{2}\.\d{2,3}\]/.test(content)
}

function stripTimestamps(content: string): string {
  return content
    .replace(/\[\d{2}:\d{2}\.\d{2,3}\]/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n')
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function LyricsPanel() {
  const { current, showLyrics, toggleLyrics, progress, duration, seekTo } = usePlayer()

  const [lrcContent, setLrcContent] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [activeIdx, setActiveIdx] = useState<number>(-1)

  const parsedRef = useRef<Lrc | null>(null)
  const runnerRef = useRef<Runner | null>(null)
  const linesRef = useRef<string[]>([])
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const lineRefs = useRef<(HTMLButtonElement | null)[]>([])
  const userScrolling = useRef(false)
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Carrega o .lrc quando a faixa muda ──────────────────────────────────

  useEffect(() => {
    if (!current) { setLrcContent(null); return }
    if (!current.lrcPath) { setLrcContent(''); return }

    setLoading(true)
    setLrcContent(null)
    setActiveIdx(-1)
    parsedRef.current = null
    runnerRef.current = null
    linesRef.current = []
    lineRefs.current = []

    fetch(`/api/lyrics?path=${encodeURIComponent(current.lrcPath)}`)
      .then((r) => (r.ok ? r.text() : null))
      .then((text) => {
        setLrcContent(text ?? '')
        if (text && isSynced(text)) {
          const parsed = Lrc.parse(text)
          parsedRef.current = parsed
          linesRef.current = parsed.lyrics.map((l) => l.content)
          runnerRef.current = new Runner(parsed)
        } else if (text) {
          linesRef.current = stripTimestamps(text).split('\n')
        }
      })
      .catch(() => setLrcContent(''))
      .finally(() => setLoading(false))
  }, [current?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Sincroniza linha ativa ───────────────────────────────────────────────

  useEffect(() => {
    if (!runnerRef.current || !parsedRef.current || duration === 0) return
    const elapsed = (progress / 100) * duration
    runnerRef.current.timeUpdate(elapsed)
    const idx = runnerRef.current.curIndex()
    if (idx !== activeIdx) setActiveIdx(idx)
  }, [progress, duration]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Scroll automático para a linha ativa (só se o user não scrollou) ────

  useEffect(() => {
    if (activeIdx < 0 || userScrolling.current) return
    const el = lineRefs.current[activeIdx]
    if (!el || !scrollRef.current) return

    const container = scrollRef.current
    const elTop = el.offsetTop
    const elHeight = el.offsetHeight
    const target = elTop - container.clientHeight / 2 + elHeight / 2

    container.scrollTo({ top: target, behavior: 'smooth' })
  }, [activeIdx])

  // ── Detecta scroll manual do user ───────────────────────────────────────

  const handleScroll = useCallback(() => {
    userScrolling.current = true
    if (scrollTimer.current) clearTimeout(scrollTimer.current)
    scrollTimer.current = setTimeout(() => {
      userScrolling.current = false
    }, 3000)
  }, [])

  // ── Clique na linha → seek ───────────────────────────────────────────────

  const handleLineClick = useCallback((lineIdx: number) => {
    if (!parsedRef.current) return
    const line = parsedRef.current.lyrics[lineIdx]
    if (line == null) return
    const secs = line.timestamp   // já em segundos
    if (duration > 0) seekTo((secs / duration) * 100)
  }, [duration, seekTo])

  // ── Fecha painel se não há faixa ─────────────────────────────────────────

  useEffect(() => {
    if (!current && showLyrics) toggleLyrics()
  }, [current]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Conteúdo ─────────────────────────────────────────────────────────────

  const renderContent = useCallback(() => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-3">
          <div className="w-5 h-5 rounded-full border-2 border-[#ff6b00] border-t-transparent animate-spin" />
          <p className="text-xs text-[#555]">Carregando letra...</p>
        </div>
      )
    }

    if (lrcContent === '') {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#141414] border border-[#1e1e1e] flex items-center justify-center">
            <Music2 size={20} className="text-[#2a2a2a]" />
          </div>
          <p className="text-xs text-[#444] text-center leading-relaxed">
            Não foi encontrada nenhuma letra<br />para essa música.
          </p>
        </div>
      )
    }

    if (parsedRef.current) {
      return (
        <>
          <div style={{ height: '45vh' }} />
          {parsedRef.current.lyrics.map((line, i) => {
            const isActive = i === activeIdx
            const isPast = i < activeIdx
            const isEmpty = !line.content.trim()

            return (
              <button
                key={i}
                ref={(el) => { lineRefs.current[i] = el }}
                onClick={() => handleLineClick(i)}
                disabled={isEmpty}
                className="w-full text-center px-12 py-2 block disabled:cursor-default"
                style={{
                  fontSize: isActive ? '2rem' : '1.5rem',
                  fontWeight: isActive ? 800 : 600,
                  lineHeight: 1.3,
                  color: isActive
                    ? '#ff6b00'
                    : isPast
                      ? 'rgba(255,255,255,0.2)'
                      : 'rgba(255,255,255,0.38)',
                  transform: isActive ? 'scale(1.02)' : 'scale(1)',
                  transition: 'color 0.35s ease, font-size 0.35s ease, transform 0.35s ease',
                  cursor: isEmpty ? 'default' : 'pointer',
                }}
              >
                {line.content || '\u00A0'}
              </button>
            )
          })}
          <div style={{ height: '45vh' }} />
        </>
      )
    }

    return (
      <>
        <div style={{ height: '15vh' }} />
        {linesRef.current.map((line, i) => (
          <p
            key={i}
            className="w-full text-center px-12 py-2 text-xl font-semibold leading-relaxed select-text"
            style={{ color: 'rgba(255,255,255,0.38)' }}
          >
            {line || '\u00A0'}
          </p>
        ))}
        <div style={{ height: '15vh' }} />
      </>
    )
  }, [loading, lrcContent, activeIdx, handleLineClick])

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <AnimatePresence>
      {showLyrics && (
        <motion.div
          key="lyrics-panel"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ type: 'spring', stiffness: 320, damping: 34, mass: 0.9 }}
          className="absolute inset-0 z-30 flex flex-col"
          style={{ background: '#0a0a0a' }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-8 py-4 shrink-0"
            style={{ borderBottom: '1px solid #141414' }}
          >
            <div className="flex items-center gap-3">
              {current?.thumb && (
                <img
                  src={current.thumb}
                  alt={current.title}
                  className="w-8 h-8 rounded-md object-cover"
                />
              )}
              <div>
                <p className="text-sm font-semibold text-[#e8e8e8]">{current?.title}</p>
                <p className="text-[11px] text-[#444]">{current?.artist}</p>
              </div>
            </div>
            <button
              onClick={toggleLyrics}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#444] hover:text-[#e8e8e8] transition-colors"
              style={{ background: '#181818', border: '1px solid #222' }}
            >
              <X size={14} />
            </button>
          </div>

          {/* Área de scroll com fades */}
          <div className="relative flex-1 overflow-hidden">
            {/* Fade topo */}
            <div
              className="absolute top-0 left-0 right-0 z-10 pointer-events-none"
              style={{ height: 80, background: 'linear-gradient(to bottom, #0a0a0a, transparent)' }}
            />
            {/* Fade base */}
            <div
              className="absolute bottom-0 left-0 right-0 z-10 pointer-events-none"
              style={{ height: 80, background: 'linear-gradient(to top, #0a0a0a, transparent)' }}
            />

            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="h-full overflow-y-auto"
              style={{ scrollbarWidth: 'none' }}
            >
              {renderContent()}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}