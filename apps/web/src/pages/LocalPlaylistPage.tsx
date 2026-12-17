"use client";

import {
	ArrowLeft,
	ListMusic,
	MoreHorizontal,
	Pencil,
	Search,
	Trash2,
	X,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { CollectionHeader } from "@/components/collection-header";
import { CreatePlaylistDialog } from "@/components/create-playlist-dialog";
import { DetailLayout } from "@/components/detail-layout";
import { PlayButtons } from "@/components/play-buttons";
import { DetailSkeleton } from "@/components/skeletons";
import { SongList } from "@/components/song-list";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLibrary, useLibraryHydrated } from "@/lib/stores/library";
import { useDocumentTitle } from "@/lib/use-document-title";
import { formatCount } from "@/lib/utils";

export function LocalPlaylistPage() {
	const { playlistId = "" } = useParams();
	const navigate = useNavigate();
	const hydrated = useLibraryHydrated();
	const playlist = useLibrary((s) =>
		s.playlists.find((p) => p.id === playlistId),
	);
	const deletePlaylist = useLibrary((s) => s.deletePlaylist);
	const removeFromPlaylist = useLibrary((s) => s.removeFromPlaylist);
	const restorePlaylist = useLibrary((s) => s.restorePlaylist);
	const [renaming, setRenaming] = useState(false);
	useDocumentTitle(playlist?.name);

	if (!hydrated) return <DetailSkeleton />;
	if (!playlist) {
		return (
			<EmptyState
				as="h1"
				icon={ListMusic}
				title="Playlist not found"
				hint="It may have been deleted."
				action={
					<Button asChild variant="secondary">
						<Link to="/library?tab=playlists">
							<ArrowLeft /> Back to library
						</Link>
					</Button>
				}
			/>
		);
	}

	return (
		<>
			<DetailLayout
				header={
					<CollectionHeader
						title={playlist.name}
						meta={formatCount(playlist.tracks.length, "song")}
						image={[]}
						tracks={playlist.tracks}
						actions={
							<>
								<PlayButtons tracks={playlist.tracks} />
								<DropdownMenu>
									<DropdownMenuTrigger asChild>
										<Button
											variant="ghost"
											size="icon"
											aria-label={`Options for ${playlist.name}`}
											className="text-muted-foreground hover:text-foreground"
										>
											<MoreHorizontal />
										</Button>
									</DropdownMenuTrigger>
									<DropdownMenuContent align="start">
										<DropdownMenuItem onSelect={() => setRenaming(true)}>
											<Pencil /> Rename
										</DropdownMenuItem>
										<DropdownMenuSeparator />
										<DropdownMenuItem
											onSelect={() => {
												const snapshot = playlist;
												deletePlaylist(playlist.id);
												navigate("/library?tab=playlists", { replace: true });
												toast(`Deleted “${playlist.name}”`, {
													action: {
														label: "Undo",
														onClick: () => restorePlaylist(snapshot),
													},
												});
											}}
											className="text-destructive data-[highlighted]:text-destructive [&_svg]:text-destructive"
										>
											<Trash2 /> Delete
										</DropdownMenuItem>
									</DropdownMenuContent>
								</DropdownMenu>
							</>
						}
					/>
				}
			>
				{playlist.tracks.length === 0 ? (
					<EmptyState
						icon={ListMusic}
						title="This playlist is empty"
						hint="Find a song and add it from its menu."
						action={
							<Button asChild variant="secondary">
								<Link to="/search">
									<Search /> Find songs
								</Link>
							</Button>
						}
					/>
				) : (
					<SongList
						tracks={playlist.tracks}
						trailing={(track) => (
							<Button
								variant="ghost"
								size="icon"
								aria-label={`Remove ${track.title} from ${playlist.name}`}
								className="-mr-[13px] text-muted-foreground hover:text-foreground"
								onClick={() => {
									const snapshot = useLibrary
										.getState()
										.playlists.find((p) => p.id === playlist.id);
									if (!snapshot) return;
									removeFromPlaylist(playlist.id, track.id);
									toast(`Removed from ${playlist.name}`, {
										action: {
											label: "Undo",
											onClick: () => restorePlaylist(snapshot),
										},
									});
								}}
							>
								<X />
							</Button>
						)}
					/>
				)}
			</DetailLayout>
			<CreatePlaylistDialog
				open={renaming}
				onOpenChange={setRenaming}
				playlist={playlist}
			/>
		</>
	);
}
