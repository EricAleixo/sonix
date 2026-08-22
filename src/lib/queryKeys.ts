export const TRACKS_QUERY_KEY = ['tracks'] as const
export const PLAYLISTS_QUERY_KEY = ['playlists'] as const
export const playlistTracksQueryKey = (playlistId: number) => ['playlists', playlistId, 'tracks'] as const