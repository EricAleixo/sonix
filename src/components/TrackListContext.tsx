'use client'

import { createContext, ReactNode, useContext } from 'react'
import { Track } from '../types/Track'

const TrackListContext = createContext<Track[]>([])

/** Envolve a lista renderizada na tela para informar ao TrackRow qual é a
 *  fila de reprodução atual (todas as faixas, resultado de busca, faixas
 *  de uma playlist etc.) sem precisar passar `onPlay` por prop. */
export function TrackListProvider({ tracks, children }: { tracks: Track[]; children: ReactNode }) {
    return <TrackListContext.Provider value={tracks}>{children}</TrackListContext.Provider>
}

export function useTrackList() {
    return useContext(TrackListContext)
}