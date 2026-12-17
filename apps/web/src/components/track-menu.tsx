"use client";

import {
	Check,
	Disc3,
	Download,
	Info,
	ListEnd,
	ListPlus,
	ListStart,
	MoreHorizontal,
	Plus,
	Share2,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { CreatePlaylistDialog } from "@/components/create-playlist-dialog";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAlbumAvailability } from "@/lib/api/queries";
import { downloadHref } from "@/lib/download";
import type { Track } from "@/lib/models";
import { shareLink } from "@/lib/share";
import { useLibrary } from "@/lib/stores/library";
import { usePlayer } from "@/lib/stores/player";

function AlbumMenuItem({
	album,
	onNavigate,
}: {
	album: NonNullable<Track["album"]>;
	onNavigate?: () => void;
}) {
	const query = useAlbumAvailability(album.id);
	if (!query.isSuccess) return null;
	return (
		<DropdownMenuItem asChild>
			<Link to={`/album/${album.id}`} onClick={onNavigate}>
				<Disc3 /> Go to album
			</Link>
		</DropdownMenuItem>
	);
}

export function TrackMenu({
	track,
	onNavigate,
}: {
	track: Track;
	onNavigate?: () => void;
}) {
	const playlists = useLibrary((s) => s.playlists);
	const addToPlaylist = useLibrary((s) => s.addToPlaylist);
	const [creating, setCreating] = useState(false);
	const { playNext, enqueue } = usePlayer.getState();

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						variant="ghost"
						size="icon"
						aria-label={`Options for ${track.title}`}
						className="-mr-[13px] text-muted-foreground hover:text-foreground"
					>
						<MoreHorizontal />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent>
					<DropdownMenuItem
						onSelect={() => {
							playNext(track);
							toast.success("Playing next");
						}}
					>
						<ListStart /> Play next
					</DropdownMenuItem>
					<DropdownMenuItem
						onSelect={() => {
							enqueue(track);
							toast.success("Added to queue");
						}}
					>
						<ListEnd /> Add to queue
					</DropdownMenuItem>
					<DropdownMenuSub>
						<DropdownMenuSubTrigger>
							<ListPlus /> Add to playlist
						</DropdownMenuSubTrigger>
						<DropdownMenuSubContent>
							<DropdownMenuItem onSelect={() => setCreating(true)}>
								<Plus /> New playlist
							</DropdownMenuItem>
							{playlists.map((playlist) => {
								const added = playlist.tracks.some((t) => t.id === track.id);
								return (
									<DropdownMenuItem
										key={playlist.id}
										disabled={added}
										onSelect={() => {
											addToPlaylist(playlist.id, track);
											toast.success(`Added to ${playlist.name}`);
										}}
									>
										{playlist.name}
										{added && <Check className="ml-auto !size-3.5" />}
									</DropdownMenuItem>
								);
							})}
						</DropdownMenuSubContent>
					</DropdownMenuSub>
					<DropdownMenuSeparator />
					{track.album && (
						<AlbumMenuItem album={track.album} onNavigate={onNavigate} />
					)}
					<DropdownMenuItem asChild>
						<a href={downloadHref(track)} download>
							<Download /> Download
						</a>
					</DropdownMenuItem>
					<DropdownMenuItem
						onSelect={() => void shareLink(track.title, `/song/${track.id}`)}
					>
						<Share2 /> Share
					</DropdownMenuItem>
					<DropdownMenuItem asChild>
						<Link to={`/song/${track.id}`} onClick={onNavigate}>
							<Info /> Song details
						</Link>
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			<CreatePlaylistDialog
				open={creating}
				onOpenChange={setCreating}
				firstTrack={track}
			/>
		</>
	);
}
