'use client'

import { useState, useEffect, useRef, useCallback, FormEvent } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ListMusic, X } from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────

interface AddPlaylistModalProps {
    isOpen: boolean
    onClose: () => void
    onCreate: (name: string, description?: string) => void | Promise<void>
    isCreating?: boolean
}

// ─── AddPlaylistModal ─────────────────────────────────────────────────────────

export default function AddPlaylistModal({ isOpen, onClose, onCreate, isCreating = false }: AddPlaylistModalProps) {
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [error, setError] = useState<string | null>(null)
    const inputRef = useRef<HTMLInputElement>(null)

    // Reset ao abrir/fechar
    useEffect(() => {
        if (isOpen) {
            setName('')
            setDescription('')
            setError(null)
            // aguarda a animação de entrada montar o input antes de focar
            const t = setTimeout(() => inputRef.current?.focus(), 50)
            return () => clearTimeout(t)
        }
    }, [isOpen])

    // Fecha com Esc
    useEffect(() => {
        if (!isOpen) return
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [isOpen, onClose])

    const handleSubmit = useCallback(async (e: FormEvent) => {
        e.preventDefault()
        const trimmed = name.trim()
        if (!trimmed) {
            setError('Dê um nome pra playlist')
            return
        }
        setError(null)
        await onCreate(trimmed, description.trim() || undefined)
    }, [name, description, onCreate])

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    key="backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    onClick={onClose}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
                >
                    <motion.div
                        key="modal"
                        initial={{ opacity: 0, y: 12, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.15 } }}
                        transition={{ type: 'spring', duration: 0.35, bounce: 0.2 }}
                        onClick={e => e.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="add-playlist-title"
                        className="w-full max-w-sm bg-[#141414] border border-[#2a2a2a] rounded-2xl shadow-2xl overflow-hidden"
                    >
                        {/* ── Header ── */}
                        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-lg bg-[#181818] border border-[#2a2a2a] flex items-center justify-center shrink-0">
                                    <ListMusic size={18} className="text-[#ff6b00]" />
                                </div>
                                <div className="min-w-0">
                                    <h2 id="add-playlist-title" className="text-base font-bold text-white leading-none">
                                        Nova playlist
                                    </h2>
                                    <p className="text-xs text-[#666] mt-1">Crie uma pasta pra organizar suas faixas</p>
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                aria-label="Fechar"
                                className="text-[#555] hover:text-[#e8e8e8] transition-colors p-1 -mr-1 -mt-1 shrink-0"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* ── Form ── */}
                        <form onSubmit={handleSubmit} className="px-6 pb-6 flex flex-col gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label htmlFor="playlist-name" className="text-xs font-semibold text-[#888]">
                                    Nome
                                </label>
                                <input
                                    id="playlist-name"
                                    ref={inputRef}
                                    type="text"
                                    value={name}
                                    onChange={e => { setName(e.target.value); if (error) setError(null) }}
                                    placeholder="Ex: Foco pra trabalhar"
                                    maxLength={80}
                                    disabled={isCreating}
                                    className={[
                                        'bg-[#181818] border rounded-lg px-3 py-2.5 text-sm text-[#e8e8e8] placeholder-[#444]',
                                        'outline-none transition-colors duration-150 disabled:opacity-50',
                                        error ? 'border-[#ff4d4d]' : 'border-[#2a2a2a] focus:border-[#ff6b00]',
                                    ].join(' ')}
                                />
                                {error && <p className="text-xs text-[#ff6b6b]">{error}</p>}
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label htmlFor="playlist-description" className="text-xs font-semibold text-[#888]">
                                    Descrição <span className="text-[#444] font-normal">(opcional)</span>
                                </label>
                                <textarea
                                    id="playlist-description"
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                    placeholder="Do que se trata essa playlist?"
                                    maxLength={200}
                                    rows={2}
                                    disabled={isCreating}
                                    className="bg-[#181818] border border-[#2a2a2a] rounded-lg px-3 py-2.5 text-sm text-[#e8e8e8] placeholder-[#444] outline-none focus:border-[#ff6b00] transition-colors duration-150 resize-none disabled:opacity-50"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 mt-1">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    disabled={isCreating}
                                    className="px-4 py-2 rounded-full text-sm font-medium text-[#888] hover:text-[#e8e8e8] hover:bg-[#1e1e1e] transition-colors duration-150 disabled:opacity-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isCreating || !name.trim()}
                                    className="px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#ff6b00] hover:bg-[#e05c00] transition-colors duration-150 shadow-[0_0_20px_rgba(255,107,0,0.25)] disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed"
                                >
                                    {isCreating ? 'Criando…' : 'Criar playlist'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}