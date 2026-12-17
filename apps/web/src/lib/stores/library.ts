import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Track } from "@/lib/models";

export interface LocalPlaylist {
	id: string;
	name: string;
	tracks: Track[];
}

const HISTORY_LIMIT = 100;

interface LibraryState {
	favorites: Track[];
	playlists: LocalPlaylist[];
	history: Track[];
	toggleFavorite: (track: Track) => void;
	createPlaylist: (name: string, first?: Track) => string;
	deletePlaylist: (id: string) => void;
	renamePlaylist: (id: string, name: string) => void;
	restorePlaylist: (playlist: LocalPlaylist) => void;
	addToPlaylist: (id: string, track: Track) => void;
	removeFromPlaylist: (id: string, trackId: string) => void;
	recordPlay: (track: Track) => void;
	clearHistory: () => void;
	restoreHistory: (history: Track[]) => void;
}

export const useLibrary = create<LibraryState>()(
	persist(
		(set) => ({
			favorites: [],
			playlists: [],
			history: [],
			toggleFavorite: (track) =>
				set(({ favorites }) => ({
					favorites: favorites.some((t) => t.id === track.id)
						? favorites.filter((t) => t.id !== track.id)
						: [track, ...favorites],
				})),
			createPlaylist: (name, first) => {
				const id = crypto.randomUUID();
				set(({ playlists }) => ({
					playlists: [...playlists, { id, name, tracks: first ? [first] : [] }],
				}));
				return id;
			},
			deletePlaylist: (id) =>
				set(({ playlists }) => ({
					playlists: playlists.filter((p) => p.id !== id),
				})),
			renamePlaylist: (id, name) =>
				set(({ playlists }) => ({
					playlists: playlists.map((p) => (p.id === id ? { ...p, name } : p)),
				})),
			restorePlaylist: (playlist) =>
				set(({ playlists }) => ({
					playlists: playlists.some((p) => p.id === playlist.id)
						? playlists.map((p) => (p.id === playlist.id ? playlist : p))
						: [...playlists, playlist],
				})),
			addToPlaylist: (id, track) =>
				set(({ playlists }) => ({
					playlists: playlists.map((p) =>
						p.id !== id || p.tracks.some((t) => t.id === track.id)
							? p
							: { ...p, tracks: [...p.tracks, track] },
					),
				})),
			removeFromPlaylist: (id, trackId) =>
				set(({ playlists }) => ({
					playlists: playlists.map((p) =>
						p.id === id
							? { ...p, tracks: p.tracks.filter((t) => t.id !== trackId) }
							: p,
					),
				})),
			recordPlay: (track) =>
				set(({ history }) => ({
					history: [track, ...history.filter((t) => t.id !== track.id)].slice(
						0,
						HISTORY_LIMIT,
					),
				})),
			clearHistory: () => set({ history: [] }),
			restoreHistory: (history) => set({ history }),
		}),
		{ name: "songs:library", version: 1, skipHydration: true },
	),
);

const subscribeHydration = (onChange: () => void) =>
	useLibrary.persist.onFinishHydration(onChange);
const getHydrated = () => useLibrary.persist.hasHydrated();

export function useLibraryHydrated(): boolean {
	return useSyncExternalStore(subscribeHydration, getHydrated, () => false);
}
