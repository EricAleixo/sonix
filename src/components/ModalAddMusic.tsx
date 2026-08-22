'use client'
import { useState, useCallback, useRef, memo } from 'react'
import { Plus, X, Search, Loader2, Music2, Check, Link2, CheckCircle2, AlertCircle, Download } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQueryClient } from '@tanstack/react-query'
import { usePlayer } from './PlayerContext'
import { Track } from '@/src/types/Track'
import { TRACKS_QUERY_KEY } from '../lib/queryKeys'


type Tab = 'search' | 'url'
type ToastType = 'success' | 'error'
type JobStatus = 'loading' | 'success' | 'error'

interface SearchResult {
  url: string
  title: string
  artist: string
  duration: number
  thumb: string
}

interface Toast {
  id: number
  type: ToastType
  message: string
}

// Card individual de progresso de download — um por faixa/URL enviada.
interface DownloadJob {
  id: number
  url: string
  title: string
  artist?: string
  thumb?: string | null
  status: JobStatus
}
// O que o AddMusicModal precisa saber sobre cada item ANTES de enviar pro
// backend, pra já poder desenhar o card com thumb/título reais (quando vier
// da busca) em vez de só a URL crua (quando vier da aba de link).
interface SubmitItem {
  url: string
  title?: string
  artist?: string
  thumb?: string
}

function fmt(secs: number) {
  if (!secs) return ''
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function shortenUrl(url: string) {
  try {
    const u = new URL(url)
    return u.pathname.length > 1 ? `${u.hostname}${u.pathname}`.slice(0, 40) : u.hostname
  } catch {
    return url.slice(0, 40)
  }
}

// ── Toast ─────────────────────────────────────────────────────────────────────

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: number) => void }) {
  const isSuccess = toast.type === 'success'
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -12, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.95 }}
      transition={{ duration: 0.22, ease: [0.25, 1, 0.35, 1] }}
      className="flex items-center gap-3 px-4 py-3 rounded-xl pointer-events-auto"
      style={{
        background: isSuccess ? 'rgba(255,107,0,0.12)' : 'rgba(248,113,113,0.1)',
        border: `1px solid ${isSuccess ? 'rgba(255,107,0,0.3)' : 'rgba(248,113,113,0.25)'}`,
        backdropFilter: 'blur(12px)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        minWidth: 260,
        maxWidth: 340,
      }}
    >
      {isSuccess
        ? <CheckCircle2 size={15} style={{ color: '#ff6b00', flexShrink: 0 }} />
        : <AlertCircle size={15} style={{ color: '#f87171', flexShrink: 0 }} />
      }
      <p className="flex-1 text-xs font-medium" style={{ color: isSuccess ? '#e8e8e8' : '#fca5a5' }}>
        {toast.message}
      </p>
      <button
        onClick={() => onRemove(toast.id)}
        className="shrink-0 transition-colors"
        style={{ color: '#444' }}
        onMouseEnter={e => (e.currentTarget.style.color = '#888')}
        onMouseLeave={e => (e.currentTarget.style.color = '#444')}
      >
        <X size={12} />
      </button>
    </motion.div>
  )
}

// ── DownloadJobCard ───────────────────────────────────────────────────────────
// Card de progresso por faixa, empilhado no canto superior direito. Fica
// visível independente do modal estar aberto ou fechado.

function DownloadJobCard({ job, onRemove }: { job: DownloadJob; onRemove: (id: number) => void }) {
  const label = job.title || shortenUrl(job.url)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 24, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.96, transition: { duration: 0.18 } }}
      transition={{ duration: 0.22, ease: [0.25, 1, 0.35, 1] }}
      className="flex items-center gap-3 px-3 py-2.5 rounded-xl pointer-events-auto"
      style={{
        background: '#0d0d0d',
        border: `1px solid ${job.status === 'error' ? 'rgba(248,113,113,0.3)' : job.status === 'success' ? 'rgba(255,107,0,0.3)' : '#1e1e1e'}`,
        backdropFilter: 'blur(12px)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        width: 300,
      }}
    >
      <div
        className="relative rounded-lg overflow-hidden shrink-0 flex items-center justify-center"
        style={{ width: 40, height: 40, background: '#1a1a1a' }}
      >
        {job.thumb
          ? <img src={job.thumb} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
          : <Music2 size={14} style={{ color: '#333' }} />}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium truncate" style={{ color: '#e0e0e0' }}>
          {label}
        </p>
        <p className="text-[11px] truncate mt-0.5" style={{ color: job.status === 'error' ? '#f87171' : '#555' }}>
          {job.status === 'loading' && 'Baixando...'}
          {job.status === 'success' && (job.artist || 'Adicionada à biblioteca')}
          {job.status === 'error' && 'Falha ao baixar'}
        </p>
      </div>

      <div className="shrink-0">
        {job.status === 'loading' && <Loader2 size={15} className="animate-spin" style={{ color: '#ff6b00' }} />}
        {job.status === 'success' && <CheckCircle2 size={15} style={{ color: '#ff6b00' }} />}
        {job.status === 'error' && <AlertCircle size={15} style={{ color: '#f87171' }} />}
      </div>
    </motion.div>
  )
}

// ── Modal ─────────────────────────────────────────────────────────────────────

export default function AddMusicModal() {
  const queryClient = useQueryClient()
  const { isAddMusicModalOpen, setIsAddMusicModalOpen } = usePlayer()

  const [tab, setTab] = useState<Tab>('search')
  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [searching, setSearching] = useState(false)
  const [urls, setUrls] = useState([''])
  const [toasts, setToasts] = useState<Toast[]>([])
  const [downloadJobs, setDownloadJobs] = useState<DownloadJob[]>([])

  const jobIdCounter = useRef(0)

  // ── Toast helpers ─────────────────────────────────────────────────────────

  const removeToast = useCallback((id: number) =>
    setToasts(prev => prev.filter(t => t.id !== id)), [])

  const addToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, type, message }])
    setTimeout(() => removeToast(id), 3500)
  }, [removeToast])

  // ── Download job helpers ─────────────────────────────────────────────────

  const removeJob = useCallback((id: number) =>
    setDownloadJobs(prev => prev.filter(j => j.id !== id)), [])

  // Some 3.5s depois de chegar num estado final (sucesso/erro) — enquanto
  // 'loading' o card fica até a resposta do backend chegar.
  const scheduleJobRemoval = useCallback((id: number) => {
    setTimeout(() => removeJob(id), 3500)
  }, [removeJob])

  // ── Search ────────────────────────────────────────────────────────────────

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return
    try {
      setSearching(true)
      setSearchResults([])
      const res = await fetch(`http://localhost:8000/search?query=${encodeURIComponent(query)}&limit=8`)
      const data = await res.json()
      setSearchResults(data.results)
    } catch (err) {
      console.error(err)
      addToast('Erro ao pesquisar. Tente novamente.', 'error')
    } finally {
      setSearching(false)
    }
  }, [query, addToast])

  const toggleSelect = useCallback((url: string) =>
    setSelected(prev => {
      const next = new Set(prev)
      next.has(url) ? next.delete(url) : next.add(url)
      return next
    }), [])

  const clearSelected = useCallback(() => setSelected(new Set()), [])

  // ── Submit ────────────────────────────────────────────────────────────────
  // Fecha o modal na hora, cria um card "loading" por item, dispara o
  // download em background e depois resolve cada card pro estado final.
  //
  // LIMITAÇÃO CONHECIDA: o endpoint /api/track/download só devolve a
  // contagem de falhas (failed: number), não QUAL url falhou. Num lote misto
  // (ex: 3 links, 1 falha), atribuímos sucesso às N primeiras (N = tracks
  // devolvidas) e erro às demais, na ordem de envio — pode não bater com o
  // item real que falhou. Pra precisão total, o backend precisaria devolver
  // status por item (ex: results: { url, status, track? }[]).

  const handleSubmit = useCallback(async (items: SubmitItem[]) => {
    const valid = items.filter(i => i.url.trim())
    if (!valid.length) return

    // Cria os cards de loading imediatamente e fecha o modal
    const jobs: DownloadJob[] = valid.map(item => ({
      id: ++jobIdCounter.current,
      url: item.url,
      title: item.title ?? '',
      artist: item.artist,
      thumb: item.thumb,
      status: 'loading',
    }))
    setDownloadJobs(prev => [...jobs, ...prev])
    setIsAddMusicModalOpen(false)

    // Limpa o formulário pra próxima vez que o modal abrir
    setQuery('')
    setSearchResults([])
    setSelected(new Set())
    setUrls([''])

    try {
      const res = await fetch('/api/track/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls: valid.map(i => i.url) }),
      })
      const data = await res.json()

      const savedTracks: Track[] = data.results ?? []
      const failedCount: number = data.failed ?? 0

      if (savedTracks.length > 0) {
        queryClient.setQueryData<Track[]>(TRACKS_QUERY_KEY, prev =>
          prev ? [...savedTracks, ...prev] : savedTracks,
        )
      }

      // Best-effort: primeiras N jobs = sucesso (com dados reais da track
      // salva), o restante = erro. Ver limitação no comentário acima.
      setDownloadJobs(prev => {
        let successLeft = savedTracks.length
        return prev.map(job => {
          if (!jobs.find(j => j.id === job.id)) return job // não é dessa leva
          if (successLeft > 0) {
            const track = savedTracks[savedTracks.length - successLeft]
            successLeft--
            return { ...job, status: 'success' as const, title: track.title, artist: track.artist, thumb: track.thumb ?? undefined }
          }
          return { ...job, status: 'error' as const }
        })
      })
      jobs.forEach(j => scheduleJobRemoval(j.id))

      if (savedTracks.length > 0) {
        addToast(
          `${savedTracks.length} música${savedTracks.length > 1 ? 's adicionadas' : ' adicionada'} com sucesso!`,
          'success',
        )
      }
      if (failedCount > 0) {
        addToast(
          `${failedCount} música${failedCount > 1 ? 's falharam' : ' falhou'} ao baixar.`,
          'error',
        )
      }
    } catch (err) {
      console.error(err)
      setDownloadJobs(prev => prev.map(job =>
        jobs.find(j => j.id === job.id) ? { ...job, status: 'error' as const } : job
      ))
      jobs.forEach(j => scheduleJobRemoval(j.id))
      addToast('Erro ao adicionar músicas. Tente novamente.', 'error')
    }
  }, [addToast, queryClient, setIsAddMusicModalOpen, scheduleJobRemoval])

  const handleSearchSubmit = useCallback(() => {
    const items: SubmitItem[] = searchResults
      .filter(r => selected.has(r.url))
      .map(r => ({ url: r.url, title: r.title, artist: r.artist, thumb: r.thumb }))
    handleSubmit(items)
  }, [handleSubmit, searchResults, selected])

  // ── URL helpers ───────────────────────────────────────────────────────────

  const addUrl = useCallback(() => setUrls(prev => [...prev, '']), [])
  const removeUrl = useCallback((i: number) =>
    setUrls(prev => prev.filter((_, idx) => idx !== i)), [])
  const updateUrl = useCallback((i: number, v: string) =>
    setUrls(prev => { const next = [...prev]; next[i] = v; return next }), [])
  const handleUrlSubmit = useCallback(() => {
    handleSubmit(urls.map(url => ({ url })))
  }, [handleSubmit, urls])
  const closeModal = useCallback(() => setIsAddMusicModalOpen(false), [setIsAddMusicModalOpen])

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      {/* ── Toasts (resumo, topo-centro) ── */}
      <div
        className="absolute top-4 left-1/2 -translate-x-1/2 z-60 flex flex-col gap-2 pointer-events-none"
        style={{ width: 340 }}
      >
        <AnimatePresence mode="popLayout">
          {toasts.map(t => (
            <ToastItem key={t.id} toast={t} onRemove={removeToast} />
          ))}
        </AnimatePresence>
      </div>

      {/* ── Cards de progresso de download (por faixa, topo-direita) ── */}
      {/* Fica fora do bloco isAddMusicModalOpen de propósito — precisa
          continuar visível mesmo com o modal fechado. */}
      <div
        className="absolute top-4 right-4 z-60 flex flex-col gap-2 pointer-events-none"
      >
        <AnimatePresence mode="popLayout">
          {downloadJobs.map(job => (
            <DownloadJobCard key={job.id} job={job} onRemove={removeJob} />
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {isAddMusicModalOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={closeModal}
              className="absolute inset-0 z-40"
              style={{ background: 'rgba(0,0,0,0.55)' }}
            />

            {/* Modal */}
            <motion.div
              key="modal"
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.2, ease: [0.25, 1, 0.35, 1] }}
              className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none"
            >
              <div
                className="pointer-events-auto w-150 flex flex-col rounded-2xl overflow-hidden"
                style={{
                  background: '#0d0d0d',
                  border: '1px solid #1f1f1f',
                  boxShadow: '0 24px 64px rgba(0,0,0,0.8)',
                  maxHeight: 'calc(100vh - 120px)',
                }}
              >
                {/* Header */}
                <div className="flex items-center justify-between px-6 pt-5 pb-4 shrink-0">
                  <div>
                    <h2 className="text-sm font-semibold text-white">Adicionar música</h2>
                    <p className="text-[11px] mt-0.5" style={{ color: '#444' }}>
                      Pesquise no YouTube ou cole um link
                    </p>
                  </div>
                  <button
                    onClick={closeModal}
                    className="w-7 h-7 rounded-full flex items-center justify-center transition-colors"
                    style={{ color: '#555' }}
                    onMouseEnter={e => (e.currentTarget.style.color = '#fff')}
                    onMouseLeave={e => (e.currentTarget.style.color = '#555')}
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* Switch */}
                <div className="px-6 pb-4 shrink-0">
                  <div
                    className="relative flex p-1 rounded-xl"
                    style={{ background: '#111', border: '1px solid #1e1e1e' }}
                  >
                    <motion.div
                      className="absolute top-1 bottom-1 rounded-lg"
                      style={{ background: '#1e1e1e', border: '1px solid #2a2a2a' }}
                      animate={{
                        left: tab === 'search' ? 4 : '50%',
                        right: tab === 'search' ? '50%' : 4,
                      }}
                      transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.8 }}
                    />
                    {(['search', 'url'] as Tab[]).map(t => (
                      <button
                        key={t}
                        onClick={() => setTab(t)}
                        className="relative z-10 flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors duration-150"
                        style={{ color: tab === t ? '#e8e8e8' : '#444' }}
                      >
                        {t === 'search'
                          ? <><Search size={11} /> Pesquisar</>
                          : <><Link2 size={11} /> Colar URL</>
                        }
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conteúdo das abas */}
                <div className="flex flex-col flex-1 overflow-hidden min-h-0">
                  <AnimatePresence mode="wait" initial={false}>

                    {/* ── SEARCH ── */}
                    {tab === 'search' && (
                      <motion.div
                        key="search"
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -8 }}
                        transition={{ duration: 0.14 }}
                        className="flex flex-col flex-1 overflow-hidden min-h-0"
                      >
                        <div className="px-6 pb-3 shrink-0">
                          <div
                            className="flex items-center gap-2 rounded-xl px-3"
                            style={{ background: '#111', border: '1px solid #1e1e1e' }}
                          >
                            <Search size={13} style={{ color: '#444', flexShrink: 0 }} />
                            <input
                              type="text"
                              value={query}
                              onChange={e => setQuery(e.target.value)}
                              onKeyDown={e => e.key === 'Enter' && handleSearch()}
                              placeholder="Nome da música ou artista..."
                              autoFocus
                              className="flex-1 h-10 bg-transparent outline-none text-sm text-white"
                              style={{ caretColor: '#ff6b00' }}
                            />
                            <button
                              onClick={handleSearch}
                              disabled={searching || !query.trim()}
                              className="shrink-0 h-7 px-3 rounded-lg text-xs font-semibold text-white disabled:opacity-30 transition-opacity"
                              style={{ background: '#ff6b00' }}
                            >
                              {searching
                                ? <Loader2 size={11} className="animate-spin" />
                                : 'Buscar'
                              }
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 overflow-y-auto px-6 min-h-0">
                          {searching && (
                            <div className="flex flex-col items-center justify-center py-14 gap-3">
                              <Loader2 size={20} className="animate-spin" style={{ color: '#ff6b00' }} />
                              <p className="text-xs" style={{ color: '#444' }}>Buscando...</p>
                            </div>
                          )}

                          {!searching && searchResults.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-14 gap-3">
                              <div
                                className="w-11 h-11 rounded-2xl flex items-center justify-center"
                                style={{ background: '#141414', border: '1px solid #1e1e1e' }}
                              >
                                <Music2 size={18} style={{ color: '#2a2a2a' }} />
                              </div>
                              <p className="text-xs" style={{ color: '#2a2a2a' }}>Nenhum resultado ainda</p>
                            </div>
                          )}

                          <div className="space-y-1 pb-2">
                            {searchResults.map((r, i) => (
                              <SearchResultRow
                                key={r.url}
                                result={r}
                                index={i}
                                isSelected={selected.has(r.url)}
                                onToggle={toggleSelect}
                              />
                            ))}
                          </div>
                        </div>

                        <div
                          className="flex items-center justify-between px-6 py-4 shrink-0 mt-auto"
                          style={{ borderTop: '1px solid #181818' }}
                        >
                          <AnimatePresence mode="wait">
                            {selected.size > 0 ? (
                              <motion.div
                                key="c"
                                initial={{ opacity: 0, y: 3 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 3 }}
                                transition={{ duration: 0.1 }}
                                className="flex items-center gap-3"
                              >
                                <span className="text-xs font-medium" style={{ color: '#ff6b00' }}>
                                  {selected.size} selecionada{selected.size > 1 ? 's' : ''}
                                </span>
                                <button
                                  onClick={clearSelected}
                                  className="text-xs transition-colors"
                                  style={{ color: '#333' }}
                                  onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
                                  onMouseLeave={e => (e.currentTarget.style.color = '#333')}
                                >
                                  Limpar
                                </button>
                              </motion.div>
                            ) : (
                              <motion.span
                                key="e"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.1 }}
                                className="text-xs"
                                style={{ color: '#333' }}
                              >
                                Selecione as músicas
                              </motion.span>
                            )}
                          </AnimatePresence>

                          <motion.button
                            onClick={handleSearchSubmit}
                            disabled={selected.size === 0}
                            whileTap={{ scale: 0.96 }}
                            className="h-8 px-5 rounded-lg text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-30 transition-opacity"
                            style={{ background: '#ff6b00' }}
                          >
                            <Download size={12} /> Adicionar
                          </motion.button>
                        </div>
                      </motion.div>
                    )}

                    {/* ── URL ── */}
                    {tab === 'url' && (
                      <motion.div
                        key="url"
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 8 }}
                        transition={{ duration: 0.14 }}
                        className="flex flex-col flex-1 overflow-hidden min-h-0"
                      >
                        <div className="flex-1 overflow-y-auto px-6 pt-1 min-h-0">
                          <p className="text-[11px] mb-3" style={{ color: '#444' }}>
                            Cole um ou mais links do YouTube abaixo.
                          </p>
                          <div className="space-y-2">
                            <AnimatePresence initial={false}>
                              {urls.map((url, index) => (
                                <motion.div
                                  key={index}
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 44 }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.16 }}
                                  className="flex gap-2 overflow-hidden"
                                >
                                  <div
                                    className="flex-1 flex items-center gap-2 rounded-xl px-3"
                                    style={{ background: '#111', border: '1px solid #1e1e1e', height: 44 }}
                                  >
                                    <Link2 size={12} style={{ color: '#333', flexShrink: 0 }} />
                                    <input
                                      type="text"
                                      value={url}
                                      onChange={e => updateUrl(index, e.target.value)}
                                      placeholder="https://youtube.com/watch?v=..."
                                      className="flex-1 bg-transparent outline-none text-sm text-white"
                                      style={{ caretColor: '#ff6b00' }}
                                    />
                                  </div>
                                  {urls.length > 1 && (
                                    <button
                                      onClick={() => removeUrl(index)}
                                      className="w-11 rounded-xl flex items-center justify-center transition-colors shrink-0"
                                      style={{ background: '#111', border: '1px solid #1e1e1e', color: '#333', height: 44 }}
                                      onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
                                      onMouseLeave={e => (e.currentTarget.style.color = '#333')}
                                    >
                                      <X size={14} />
                                    </button>
                                  )}
                                </motion.div>
                              ))}
                            </AnimatePresence>
                          </div>
                          <button
                            onClick={addUrl}
                            className="flex items-center gap-1.5 text-xs mt-3 transition-colors"
                            style={{ color: '#333' }}
                            onMouseEnter={e => (e.currentTarget.style.color = '#888')}
                            onMouseLeave={e => (e.currentTarget.style.color = '#333')}
                          >
                            <Plus size={12} /> Adicionar outro link
                          </button>
                        </div>

                        <div
                          className="flex justify-end px-6 py-4 shrink-0 mt-auto"
                          style={{ borderTop: '1px solid #181818' }}
                        >
                          <motion.button
                            onClick={handleUrlSubmit}
                            disabled={!urls.some(u => u.trim())}
                            whileTap={{ scale: 0.96 }}
                            className="h-8 px-5 rounded-lg text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-30 transition-opacity"
                            style={{ background: '#ff6b00' }}
                          >
                            <Download size={12} /> Adicionar músicas
                          </motion.button>
                        </div>
                      </motion.div>
                    )}

                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

// ── SearchResultRow ───────────────────────────────────────────────────────────

interface SearchResultRowProps {
  result: SearchResult
  index: number
  isSelected: boolean
  onToggle: (url: string) => void
}

const SearchResultRow = memo(({ result: r, index: i, isSelected, onToggle }: SearchResultRowProps) => (
  <motion.div
    initial={{ opacity: 0, y: 5 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: i * 0.03, duration: 0.15 }}
    onClick={() => onToggle(r.url)}
    className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors"
    style={{
      background: isSelected ? 'rgba(255,107,0,0.07)' : 'transparent',
      border: `1px solid ${isSelected ? 'rgba(255,107,0,0.18)' : 'transparent'}`,
    }}
    onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'rgba(255,255,255,0.03)' }}
    onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}
  >
    <div
      className="relative rounded-lg overflow-hidden shrink-0"
      style={{ width: 64, height: 40, background: '#1a1a1a' }}
    >
      {r.thumb
        ? <img src={r.thumb} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
        : <Music2 size={14} className="absolute inset-0 m-auto" style={{ color: '#333' }} />
      }
      {r.duration > 0 && (
        <span
          className="absolute bottom-0.5 right-0.5 px-1 py-px rounded text-[9px] font-medium tabular-nums"
          style={{ background: 'rgba(0,0,0,0.8)', color: '#ccc' }}
        >
          {fmt(r.duration)}
        </span>
      )}
    </div>

    <div className="flex-1 min-w-0">
      <p
        className="text-[13px] font-medium truncate leading-tight"
        style={{ color: isSelected ? '#ff6b00' : '#e0e0e0' }}
      >
        {r.title}
      </p>
      <p className="text-[11px] truncate mt-0.5" style={{ color: '#555' }}>
        {r.artist}
      </p>
    </div>

    <motion.div
      animate={{
        scale: isSelected ? 1 : 0.9,
        backgroundColor: isSelected ? '#ff6b00' : 'transparent',
        borderColor: isSelected ? '#ff6b00' : '#2a2a2a',
      }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0"
    >
      <AnimatePresence>
        {isSelected && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.1 }}
          >
            <Check size={10} strokeWidth={3} className="text-white" />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  </motion.div>
))
SearchResultRow.displayName = 'SearchResultRow'