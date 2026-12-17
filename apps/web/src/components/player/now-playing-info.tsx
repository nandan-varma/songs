"use client";

import { Disc3 } from "lucide-react";
import { Link } from "react-router";
import { FavoriteButton } from "@/components/favorite-button";
import { PlaybackControls } from "@/components/player/controls";
import { SeekBar } from "@/components/player/seek-bar";
import { VolumeControl } from "@/components/player/volume-control";
import { ArtistLinks } from "@/components/song-list";
import { TrackMenu } from "@/components/track-menu";
import { useAlbumAvailability } from "@/lib/api/queries";
import type { Track } from "@/lib/models";

export function NowPlayingInfo({
	track,
	showQueue,
	onClose,
	onToggleQueue,
}: {
	track: Track;
	showQueue: boolean;
	onClose: () => void;
	onToggleQueue: () => void;
}) {
	const album = track.album;
	const albumQuery = useAlbumAvailability(album?.id);
	const hasAlbumLink = Boolean(album && albumQuery.isSuccess);
	const albumClass =
		"inline-flex max-w-full items-center gap-1.5 text-[13px] text-muted-foreground";

	return (
		<div className="np-details-info flex min-w-0 shrink-0 grow basis-auto flex-col justify-between gap-4 sm:flex-none sm:justify-center sm:gap-5">
			<div className="space-y-3 sm:space-y-5">
				<div className="flex items-start justify-between gap-3">
					<div className="min-w-0 flex-1">
						<h2
							data-np-target="title"
							title={track.title}
							className="line-clamp-1 text-2xl leading-tight font-semibold tracking-tight break-words sm:line-clamp-2"
						>
							<Link
								to={`/song/${track.id}`}
								onClick={onClose}
								className="underline-offset-4 transition-opacity duration-150 hover:underline active:opacity-70"
							>
								{track.title}
							</Link>
						</h2>
						<div data-np-target="meta" className="mt-1 min-w-0 space-y-0.5">
							<ArtistLinks
								artists={track.artists}
								onNavigate={onClose}
								className="text-[15px] text-muted-foreground"
							/>
							{album &&
								(hasAlbumLink ? (
									<Link
										to={`/album/${album.id}`}
										onClick={onClose}
										className={`${albumClass} transition-[color,opacity] duration-150 hover:text-foreground active:opacity-70`}
									>
										<Disc3 className="size-3.5 shrink-0" />
										<span className="truncate">{album.name}</span>
									</Link>
								) : (
									<span className={albumClass}>
										<Disc3 className="size-3.5 shrink-0" />
										<span className="truncate">{album.name}</span>
									</span>
								))}
						</div>
					</div>
					<div
						data-np-target="actions"
						className="-mt-[7px] flex shrink-0 items-center"
					>
						<FavoriteButton track={track} />
						<TrackMenu track={track} onNavigate={onClose} />
					</div>
				</div>
				<div data-np-target="seek">
					<SeekBar remaining />
				</div>
			</div>
			<div data-np-target="controls">
				<PlaybackControls
					size="large"
					markPlay="target"
					queue={{ pressed: showQueue, onToggle: onToggleQueue }}
				/>
			</div>
			<div data-np-target="volume" className="-mx-[9px]">
				<VolumeControl showMax />
			</div>
		</div>
	);
}
