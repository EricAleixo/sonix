'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { TRACKS_QUERY_KEY } from '../lib/queryKeys'
import { Track } from '../types/Track'

export function useLikeTrack() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, liked }: { id: number; liked: boolean }) => {
            await fetch(`/api/track/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ liked }),
            })
        },
        onMutate: async ({ id, liked }) => {
            await queryClient.cancelQueries({ queryKey: TRACKS_QUERY_KEY })
            const previous = queryClient.getQueryData<Track[]>(TRACKS_QUERY_KEY)
            // só escreve se já existia cache — evita criar um ['tracks'] vazio
            // do zero quando o usuário nunca visitou /musics nessa sessão
            if (previous) {
                queryClient.setQueryData<Track[]>(TRACKS_QUERY_KEY, old =>
                    old?.map(t => t.id === id ? { ...t, liked } : t) ?? []
                )
            }
            return { previous }
        },
        onError: (_err, _vars, ctx) => {
            if (ctx?.previous) queryClient.setQueryData(TRACKS_QUERY_KEY, ctx.previous)
        },
        onSettled: () => {
            // 'liked' também aparece em qualquer cache de faixas de playlist
            // (['playlists', id, 'tracks']) — não vale a pena espelhar o
            // update otimista lá, então só invalida pra refetch quando
            // alguma dessas telas estiver montada.
            queryClient.invalidateQueries({
                predicate: query =>
                    query.queryKey[0] === 'playlists' && query.queryKey.at(-1) === 'tracks',
            })
        },
    })
}

export function useDeleteTrack() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (id: number) => {
            const res = await fetch(`/api/track/${id}`, { method: 'DELETE' })
            if (!res.ok) throw new Error('Falha ao excluir faixa')
        },
        onMutate: async (id: number) => {
            await queryClient.cancelQueries({ queryKey: TRACKS_QUERY_KEY })
            const previous = queryClient.getQueryData<Track[]>(TRACKS_QUERY_KEY)
            if (previous) {
                queryClient.setQueryData<Track[]>(TRACKS_QUERY_KEY, old =>
                    old?.filter(t => t.id !== id) ?? []
                )
            }
            return { previous }
        },
        onError: (_err, _id, ctx) => {
            if (ctx?.previous) queryClient.setQueryData(TRACKS_QUERY_KEY, ctx.previous)
        },
        onSettled: () => {
            // exclusão real do arquivo — também precisa sumir de qualquer
            // playlist que continha essa faixa
            queryClient.invalidateQueries({
                predicate: query =>
                    query.queryKey[0] === 'playlists' && query.queryKey.at(-1) === 'tracks',
            })
        },
    })
}