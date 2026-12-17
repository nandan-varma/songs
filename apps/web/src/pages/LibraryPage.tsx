"use client";

import {
	Heart,
	History as HistoryIcon,
	ListMusic,
	Plus,
	Search,
	Trash2,
} from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { CreatePlaylistDialog } from "@/components/create-playlist-dialog";
import { SongList } from "@/components/song-list";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { useLibrary } from "@/lib/stores/library";
import { useDocumentTitle } from "@/lib/use-document-title";
import { formatCount } from "@/lib/utils";

const TABS = ["favorites", "playlists", "history"] as const;
type Tab = (typeof TABS)[number];

const TAB_OPTIONS = [
	{ value: "favorites", label: "Favorites" },
	{ value: "playlists", label: "Playlists" },
	{ value: "history", label: "History" },
] as const;

function isTab(value: string | null): value is Tab {
	return TABS.some((tab) => tab === value);
}

export function LibraryPage() {
	useDocumentTitle("Library");
	const [params, setParams] = useSearchParams();
	const raw = params.get("tab");
	const tab: Tab = isTab(raw) ? raw : "favorites";

	const setTab = (next: Tab) => {
		setParams(
			(current) => {
				const updated = new URLSearchParams(current);
				if (next === "favorites") updated.delete("tab");
				else updated.set("tab", next);
				return updated;
			},
			{ replace: true },
		);
	};

	return (
		<>
			<h1 className="sr-only">Library</h1>
			<div className="space-y-4">
				<Segmented
					label="Library section"
					value={tab}
					options={TAB_OPTIONS}
					onChange={setTab}
				/>
				<div key={tab} className="animate-in duration-150 fade-in-0">
					{tab === "favorites" && <Favorites />}
					{tab === "playlists" && <Playlists />}
					{tab === "history" && <History />}
				</div>
			</div>
		</>
	);
}

function Favorites() {
	const favorites = useLibrary((s) => s.favorites);
	if (favorites.length === 0) {
		return (
			<EmptyState
				className="min-h-[calc(100dvh-22rem)] justify-center"
				icon={Heart}
				title="Nothing saved yet"
				hint="Tap the heart on a song to save it here."
				action={
					<Button asChild variant="secondary">
						<Link to="/search">
							<Search /> Find songs
						</Link>
					</Button>
				}
			/>
		);
	}
	return <SongList tracks={favorites} columns={2} />;
}

function History() {
	const history = useLibrary((s) => s.history);
	const clearHistory = useLibrary((s) => s.clearHistory);
	const restoreHistory = useLibrary((s) => s.restoreHistory);
	if (history.length === 0) {
		return (
			<EmptyState
				className="min-h-[calc(100dvh-22rem)] justify-center"
				icon={HistoryIcon}
				title="No listening history"
				hint="Songs you play will show up here."
				action={
					<Button asChild variant="secondary">
						<Link to="/">
							<Search /> Browse music
						</Link>
					</Button>
				}
			/>
		);
	}
	return (
		<div className="space-y-2">
			<div className="flex justify-end">
				<Button
					variant="ghost"
					size="sm"
					onClick={() => {
						const snapshot = history;
						clearHistory();
						toast("History cleared", {
							action: {
								label: "Undo",
								onClick: () => restoreHistory(snapshot),
							},
						});
					}}
					className="-mr-2 h-8 px-2 text-muted-foreground hover:text-foreground"
				>
					<Trash2 className="size-3.5" /> Clear history
				</Button>
			</div>
			<SongList tracks={history} columns={2} />
		</div>
	);
}

function Playlists() {
	const playlists = useLibrary((s) => s.playlists);
	const [creating, setCreating] = useState(false);

	return (
		<div className="space-y-4">
			{playlists.length === 0 ? (
				<EmptyState
					icon={ListMusic}
					title="No playlists yet"
					hint="Create one to collect songs you love."
					action={
						<Button variant="secondary" onClick={() => setCreating(true)}>
							<Plus /> New playlist
						</Button>
					}
				/>
			) : (
				<div className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-3 gap-y-4 sm:gap-x-4">
					<button
						type="button"
						onClick={() => setCreating(true)}
						className="group block cursor-pointer text-left transition-transform duration-150 ease-out active:scale-[0.98]"
					>
						<span className="grid aspect-square place-items-center rounded-xl border border-dashed border-border text-muted-foreground transition-colors duration-150 group-hover:border-foreground/25 group-hover:bg-accent group-hover:text-foreground">
							<Plus className="icon-pop size-7" strokeWidth={1.75} />
						</span>
						<span className="mt-2 block truncate text-[13px] font-medium sm:text-sm">
							New playlist
						</span>
					</button>
					{playlists.map((playlist) => (
						<Link
							key={playlist.id}
							to={`/library/${playlist.id}`}
							className="group block min-w-0 rounded-xl transition-transform duration-150 ease-out active:scale-[0.99]"
						>
							<span className="grid aspect-square place-items-center rounded-xl bg-secondary text-muted-foreground ring-1 ring-black/5 ring-inset transition-colors duration-150 group-hover:bg-accent group-hover:text-foreground dark:ring-white/10">
								<ListMusic className="icon-pop size-7" strokeWidth={1.5} />
							</span>
							<span
								title={playlist.name}
								className="mt-2 block truncate text-[13px] font-medium sm:text-sm"
							>
								{playlist.name}
							</span>
							<span className="mt-0.5 block text-xs text-muted-foreground">
								{formatCount(playlist.tracks.length, "song")}
							</span>
						</Link>
					))}
				</div>
			)}
			<CreatePlaylistDialog open={creating} onOpenChange={setCreating} />
		</div>
	);
}
