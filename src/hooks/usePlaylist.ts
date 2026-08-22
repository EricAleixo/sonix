'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PLAYLISTS_QUERY_KEY, playlistTracksQueryKey } from '../lib/queryKeys'
import { Playlist } from '../types/Playlist'
import {
    getPlaylistsAction,
    getPlaylistTracksAction,
    createPlaylistAction,
    renamePlaylistAction,
    deletePlaylistAction,
    addTrackToPlaylistAction,
    removeTrackFromPlaylistAction,
} from '../actions/playlistActions'
import { Track } from '../types/Track'

export function usePlaylists(options?: { enabled?: boolean; initialData?: Playlist[] }) {
    return useQuery<Playlist[]>({
        queryKey: PLAYLISTS_QUERY_KEY,
        queryFn: getPlaylistsAction,
        staleTime: 60_000,
        enabled: options?.enabled ?? true,
        initialData: options?.initialData,
    })
}

export function usePlaylistTracks(playlistId: number) {
    return useQuery<Track[]>({
        queryKey: playlistTracksQueryKey(playlistId),
        queryFn: () => getPlaylistTracksAction(playlistId),
    })
}

export function useCreatePlaylist() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (name: string) => createPlaylistAction(name),
        onMutate: async (name: string) => {
            await queryClient.cancelQueries({ queryKey: PLAYLISTS_QUERY_KEY })
            const previous = queryClient.getQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY)
            const tempId = -Date.now() // id temporário negativo, nunca colide com um id real
            const optimistic: Playlist = {
                id: tempId,
                name,
                description: null,
                createdAt: new Date(),
            }
            queryClient.setQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY, old => [optimistic, ...(old ?? [])])
            return { previous, tempId }
        },
        onError: (_err, _name, ctx) => {
            if (ctx?.previous) queryClient.setQueryData(PLAYLISTS_QUERY_KEY, ctx.previous)
        },
        onSuccess: (created, _name, ctx) => {
            queryClient.setQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY, old =>
                old?.map(p => p.id === ctx?.tempId ? created : p) ?? [created]
            )
        },
    })
}

export function useRenamePlaylist() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, name }: { id: number; name: string }) => renamePlaylistAction(id, name),
        onMutate: async ({ id, name }) => {
            await queryClient.cancelQueries({ queryKey: PLAYLISTS_QUERY_KEY })
            const previous = queryClient.getQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY)
            queryClient.setQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY, old =>
                old?.map(p => p.id === id ? { ...p, name } : p) ?? []
            )
            return { previous }
        },
        onError: (_err, _vars, ctx) => {
            if (ctx?.previous) queryClient.setQueryData(PLAYLISTS_QUERY_KEY, ctx.previous)
        },
    })
}

export function useDeletePlaylist() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: number) => deletePlaylistAction(id),
        onMutate: async (id: number) => {
            await queryClient.cancelQueries({ queryKey: PLAYLISTS_QUERY_KEY })
            const previous = queryClient.getQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY)
            queryClient.setQueryData<Playlist[]>(PLAYLISTS_QUERY_KEY, old => old?.filter(p => p.id !== id) ?? [])
            return { previous }
        },
        onError: (_err, _id, ctx) => {
            if (ctx?.previous) queryClient.setQueryData(PLAYLISTS_QUERY_KEY, ctx.previous)
        },
    })
}

export function useAddTrackToPlaylist() {
    return useMutation({
        mutationFn: ({ playlistId, trackId }: { playlistId: number; trackId: number }) =>
            addTrackToPlaylistAction(playlistId, trackId),
    })
}

export function useRemoveTrackFromPlaylist() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: ({ playlistId, trackId }: { playlistId: number; trackId: number }) =>
            removeTrackFromPlaylistAction(playlistId, trackId),
        onSuccess: (_data, { playlistId }) => {
            queryClient.invalidateQueries({ queryKey: playlistTracksQueryKey(playlistId) })
        },
    })
}