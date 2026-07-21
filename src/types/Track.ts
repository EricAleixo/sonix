export interface Track {
  id: number
  title: string
  artist: string
  artists: string[]
  album: string
  duration: number
  liked: boolean
  plays: number
  thumb?: string | null
  feat?: string | null
  featArtists?: string[] | null
  year?: string | null
  remix?: string | null
  filePath?: string | null
  lrcPath?: string | null
}