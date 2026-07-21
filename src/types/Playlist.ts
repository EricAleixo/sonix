export interface Playlist {
  id: number
  name: string
  description?: string | null
  // Até 4 thumbnails de faixas pra montar o colagem de capa quando não há
  // capa customizada — mesmo princípio do "✕" usado na pasta Músicas.
  covers?: string[] | null
  trackCount: number
  totalDuration: number // em segundos
  createdAt: string
}