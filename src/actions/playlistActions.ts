'use server'

import { playlistService } from '../services/PlaylistService'

export async function getPlaylistsAction() {
    return playlistService.findAll()
}

export async function getPlaylistTracksAction(id: number) {
    return playlistService.findTracksByPlaylist(id)
}

export async function createPlaylistAction(name: string) {
    return playlistService.create(name)
}

export async function renamePlaylistAction(id: number, name: string) {
    return playlistService.rename(id, name)
}

export async function deletePlaylistAction(id: number) {
    await playlistService.delete(id)
}

export async function addTrackToPlaylistAction(playlistId: number, trackId: number) {
    await playlistService.addTrack(playlistId, trackId)
}

export async function removeTrackFromPlaylistAction(playlistId: number, trackId: number) {
    await playlistService.removeTrack(playlistId, trackId)
}