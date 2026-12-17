"use client";

import { Disc3 } from "lucide-react";
import { Link } from "react-router";
import { FavoriteButton } from "@/components/favorite-button";
import { PlaybackControls } from "@/components/player/controls";
import { SeekBar } from "@/components/player/seek-bar";
import { VolumeControl } from "@/components/player/volume-control";
import { ArtistLinks } from "@/components/song-list";
import { TrackMenu } from "@/components/track-menu";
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
	return (
		<div className="np-details-info flex min-w-0 shrink-0 grow basis-auto flex-col justify-between gap-4 sm:grow-0 sm:justify-center sm:gap-5">
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 flex-1 space-y-1">
					<h2
						data-np-target="title"
						className="flex min-h-[3.75rem] min-w-0 items-center text-2xl leading-tight font-semibold tracking-tight"
					>
						<Link
							to={`/song/${track.id}`}
							onClick={onClose}
							className="line-clamp-2 max-w-full min-w-0 break-words underline-offset-4 transition-opacity duration-150 hover:underline active:opacity-70"
						>
							{track.title}
						</Link>
					</h2>
					<div
						data-np-target="meta"
						className="min-h-[3.25rem] min-w-0 space-y-1"
					>
						<ArtistLinks
							artists={track.artists}
							onNavigate={onClose}
							className="text-base text-muted-foreground"
						/>
						{track.album && (
							<Link
								to={`/album/${track.album.id}`}
								onClick={onClose}
								className="inline-flex max-w-full items-center gap-1.5 text-[13px] text-muted-foreground transition-[color,opacity] duration-150 hover:text-foreground active:opacity-70"
							>
								<Disc3 className="size-3.5 shrink-0" />
								<span className="truncate">{track.album.name}</span>
							</Link>
						)}
					</div>
				</div>
				<div
					data-np-target="actions"
					className="-mt-1.5 flex shrink-0 items-center"
				>
					<FavoriteButton track={track} />
					<TrackMenu track={track} onNavigate={onClose} />
				</div>
			</div>
			<div data-np-target="seek">
				<SeekBar remaining />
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
