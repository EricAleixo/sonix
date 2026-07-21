import type { Metadata } from 'next'
import './globals.css'
import { PlayerProvider } from '../components/PlayerContext'
import PlayerBar from '../components/PlayerBar'
import AppHeader from '../components/AppHeader'
import ModalAddMusic from '../components/ModalAddMusic'
import QueryProvider from '../components/QueryProvider'
import LyricsPanel from '../components/Lyrics'

export const metadata: Metadata = {
  title: 'Sonix player',
  description: 'Seu player de música local'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-[#0a0a0a] text-[#e8e8e8] font-sans">
        <QueryProvider>
          <PlayerProvider>
            <div className="flex flex-col h-screen">

              <AppHeader />

              <main className="flex-1 overflow-hidden">
                {children}
              </main>

              <LyricsPanel />
              <ModalAddMusic></ModalAddMusic>

              <PlayerBar />

            </div>
          </PlayerProvider>
        </QueryProvider>
      </body>
    </html>
  )
}