'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Smartphone, Wifi, RefreshCw } from 'lucide-react'
import QRCode from 'react-qr-code'

interface Props {
  open: boolean
  onClose: () => void
}

type Status = 'loading' | 'ready' | 'error'

export default function SyncModal({ open, onClose }: Props) {
  const [baseUrl, setBaseUrl] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>('loading')

  const fetchUrl = useCallback(async () => {
    setStatus('loading')
    setBaseUrl(null)
    try {
      const res = await fetch('/api/sync')
      if (!res.ok) throw new Error()
      const data = await res.json()
      setBaseUrl(data.baseUrl)
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    if (open) fetchUrl()
  }, [open, fetchUrl])

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 z-40"
            style={{ background: 'rgba(0,0,0,0.6)' }}
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.25, 1, 0.35, 1] }}
            className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none"
          >
            <div
              className="pointer-events-auto w-96 flex flex-col rounded-2xl overflow-hidden"
              style={{
                background:  '#0d0d0d',
                border:      '1px solid #1f1f1f',
                boxShadow:   '0 24px 64px rgba(0,0,0,0.8)',
              }}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 pt-5 pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ background: 'rgba(255,107,0,0.1)', border: '1px solid rgba(255,107,0,0.2)' }}
                  >
                    <Smartphone size={15} className="text-[#ff6b00]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">Sincronizar com mobile</p>
                    <p className="text-[11px] text-[#444]">Escaneie o QR com o app</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[#555] hover:text-white transition-colors"
                  style={{ background: '#181818', border: '1px solid #222' }}
                >
                  <X size={13} />
                </button>
              </div>

              {/* Divider */}
              <div style={{ height: 1, background: '#151515' }} />

              {/* Body */}
              <div className="flex flex-col items-center px-6 py-8 gap-6">

                {/* QR ou estados */}
                {status === 'loading' && (
                  <div
                    className="flex items-center justify-center rounded-2xl"
                    style={{ width: 200, height: 200, background: '#111', border: '1px solid #1e1e1e' }}
                  >
                    <div className="w-6 h-6 rounded-full border-2 border-[#ff6b00] border-t-transparent animate-spin" />
                  </div>
                )}

                {status === 'error' && (
                  <div
                    className="flex flex-col items-center justify-center gap-3 rounded-2xl"
                    style={{ width: 200, height: 200, background: '#111', border: '1px solid #1e1e1e' }}
                  >
                    <Wifi size={28} className="text-[#333]" />
                    <p className="text-xs text-[#444] text-center px-4">
                      Não foi possível detectar o IP da rede
                    </p>
                    <button
                      onClick={fetchUrl}
                      className="flex items-center gap-1.5 text-xs text-[#ff6b00] hover:text-[#e05c00] transition-colors"
                    >
                      <RefreshCw size={11} /> Tentar novamente
                    </button>
                  </div>
                )}

                {status === 'ready' && baseUrl && (
                  <div className="p-3 rounded-2xl" style={{ background: '#fff' }}>
                    <QRCode
                      value={baseUrl}
                      size={180}
                      bgColor="#ffffff"
                      fgColor="#0a0a0a"
                      level="M"
                    />
                  </div>
                )}

                {/* URL + instruções */}
                {status === 'ready' && baseUrl && (
                  <div className="flex flex-col items-center gap-2 w-full">
                    <div
                      className="flex items-center gap-2 px-3 py-2 rounded-lg w-full"
                      style={{ background: '#111', border: '1px solid #1e1e1e' }}
                    >
                      <Wifi size={12} className="text-[#ff6b00] shrink-0" />
                      <span className="text-xs text-[#666] font-mono truncate">{baseUrl}</span>
                    </div>
                    <p className="text-[11px] text-[#333] text-center leading-relaxed">
                      Certifique-se que o celular está na<br />
                      <span className="text-[#555]">mesma rede Wi-Fi</span> que este computador
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}