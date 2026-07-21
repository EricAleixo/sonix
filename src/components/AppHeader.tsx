'use client'

import { useRouter, usePathname } from 'next/navigation'
import { ChevronLeft, ChevronRight, Search, Music2, Users, Plus, Smartphone } from 'lucide-react'
import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePlayer } from '@/src/components/PlayerContext'
import SyncModal from './SyncModal'

// ─── Rotas ────────────────────────────────────────────────────────────────────

const TABS = [
  { label: 'Início',    href: '/' },
  { label: 'Músicas',   href: '/musics' },
  { label: 'Favoritos', href: '/favoritos' },
  { label: 'Playlists', href: '/playlists' },
] as const

// ─── Helpers ──────────────────────────────────────────────────────────────────

function initials(name: string) {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

// ─── NowPlaying pill ──────────────────────────────────────────────────────────

function NowPlayingPill() {
  const { current, isPlaying } = usePlayer()

  return (
    <div className="flex items-center justify-end shrink-0">
      <motion.div
        layout
        animate={isPlaying && current ? 'expanded' : 'collapsed'}
        variants={{
          collapsed: { width: 36, borderRadius: '50%' },
          expanded:  { width: 220, borderRadius: '12px' },
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="h-12 bg-[#181818] border border-[#2a2a2a] overflow-hidden flex items-center"
        style={{ originX: 1 }}
      >
        <motion.div layout className="w-9 h-9 shrink-0 flex items-center justify-center">
          {current ? (
            <div className="relative w-9 h-9 flex items-center justify-center">
              <span className="text-[10px] font-black text-[#ff6b00] select-none">
                {initials(current.artists?.[0] ?? current.artist)}
              </span>
              <AnimatePresence>
                {isPlaying && (
                  <motion.span
                    key="bars"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex items-end justify-center gap-0.5 pb-1.5"
                  >
                    {[0.6, 1, 0.7].map((h, i) => (
                      <motion.span
                        key={i}
                        className="w-0.75 bg-[#ff6b00] rounded-sm"
                        animate={{ scaleY: [h, 0.3, h] }}
                        transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
                        style={{ height: 10, transformOrigin: 'bottom' }}
                      />
                    ))}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Music2 size={15} className="text-[#ff6b00]" />
          )}
        </motion.div>

        <AnimatePresence>
          {isPlaying && current && (
            <motion.div
              key="info"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.2, delay: 0.1 }}
              className="flex flex-col min-w-0 pr-3"
            >
              <span className="text-[9px] font-bold tracking-[1.5px] text-[#ff6b00] uppercase leading-none mb-0.5">
                Tocando agora
              </span>
              <span className="text-xs font-semibold text-[#e8e8e8] truncate leading-tight">
                {current.title}
              </span>
              <span className="text-[10px] text-[#555] truncate leading-tight">
                {(current.artists?.length ? current.artists : [current.artist]).join(', ')}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}

// ─── AppHeader ────────────────────────────────────────────────────────────────

export default function AppHeader() {
  const { setIsAddMusicModalOpen } = usePlayer()
  const router   = useRouter()
  const pathname = usePathname()
  const [, startTransition] = useTransition()
  const [search,     setSearch]     = useState('')
  const [syncOpen,   setSyncOpen]   = useState(false)   // ← novo

  const navigate = (href: string) => startTransition(() => router.push(href))

  return (
    <>
      <header className="flex items-center px-6 h-17 border-b border-[#1e1e1e] shrink-0 gap-4 bg-[#0a0a0a]">

        {/* Voltar / Avançar */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => router.back()}
            className="w-8 h-8 rounded-full border border-[#2a2a2a] flex items-center justify-center text-[#555] hover:text-[#e8e8e8] hover:border-[#3a3a3a] transition-colors"
            aria-label="Voltar"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            onClick={() => router.forward()}
            className="w-8 h-8 rounded-full border border-[#2a2a2a] flex items-center justify-center text-[#555] hover:text-[#e8e8e8] hover:border-[#3a3a3a] transition-colors"
            aria-label="Avançar"
          >
            <ChevronRight size={15} />
          </button>
        </div>

        {/* Abas */}
        <nav className="flex items-center gap-1 flex-1">
          {TABS.map(({ label, href }) => {
            const isActive = pathname === href
            return (
              <button
                key={href}
                onClick={() => navigate(href)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-colors duration-100 ${
                  isActive ? 'bg-white text-black' : 'text-[#666] hover:text-[#e8e8e8]'
                }`}
              >
                {label}
              </button>
            )
          })}
        </nav>

        {/* Adicionar música */}
        <button
          onClick={() => setIsAddMusicModalOpen(true)}
          className="w-9 h-9 rounded-full bg-[#181818] border border-[#2a2a2a] flex items-center justify-center text-[#555] hover:text-[#e8e8e8] hover:border-[#3a3a3a] transition-colors"
          aria-label="Adicionar música"
        >
          <Plus size={15} />
        </button>

        {/* Sincronizar com mobile ← novo */}
        <button
          onClick={() => setSyncOpen(true)}
          className="w-9 h-9 rounded-full bg-[#181818] border border-[#2a2a2a] flex items-center justify-center text-[#555] hover:text-[#e8e8e8] hover:border-[#3a3a3a] transition-colors"
          aria-label="Sincronizar com mobile"
          title="Sincronizar com mobile"
        >
          <Smartphone size={15} />
        </button>

        {/* Now Playing */}
        <NowPlayingPill />

        {/* Busca + avatar */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 bg-[#181818] border border-[#2a2a2a] rounded-lg px-3 py-1.5 w-52 focus-within:border-[#ff6b00] transition-colors duration-150">
            <Search size={13} className="text-[#555] shrink-0" />
            <input
              type="text"
              placeholder="Buscar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent outline-none text-sm text-[#e8e8e8] placeholder-[#444] w-full"
            />
          </div>
          <button className="w-9 h-9 rounded-full bg-[#181818] border border-[#2a2a2a] flex items-center justify-center text-[#555] hover:text-[#e8e8e8] hover:border-[#3a3a3a] transition-colors">
            <Users size={15} />
          </button>
        </div>
      </header>

      {/* Modal de sync — fora do header para não herdar overflow */}
      <SyncModal open={syncOpen} onClose={() => setSyncOpen(false)} />
    </>
  )
}