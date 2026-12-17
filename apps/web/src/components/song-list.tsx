"use client";

import { Pause, Play } from "lucide-react";
import { memo, useCallback } from "react";
import { Link } from "react-router";
import { Cover } from "@/components/cover";
import { Equalizer } from "@/components/equalizer";
import { FavoriteButton } from "@/components/favorite-button";
import { Highlight } from "@/components/highlight";
import { TrackMenu } from "@/components/track-menu";
import type { Track } from "@/lib/models";
import { selectCurrentTrack, usePlayer } from "@/lib/stores/player";
import { cn, formatTime } from "@/lib/utils";

export function ArtistLinks({
	artists,
	className,
	onNavigate,
}: {
	artists: Track["artists"];
	className?: string;
	onNavigate?: () => void;
}) {
	const shown = artists.slice(0, 2);
	const rest = artists.length - shown.length;
	return (
		<span
			title={artists.map((artist) => artist.name).join(", ")}
			className={cn("block truncate", className)}
		>
			{shown.map((artist, i) => (
				<span key={artist.id}>
					{i > 0 && ", "}
					{artist.id ? (
						<Link
							to={`/artist/${artist.id}`}
							onClick={onNavigate}
							className="pointer-events-auto relative z-20 rounded-sm transition-[color,opacity] duration-150 hover:text-foreground hover:underline hover:underline-offset-2 active:opacity-70"
						>
							{artist.name}
						</Link>
					) : (
						artist.name
					)}
				</span>
			))}
			{rest > 0 && <span> +{rest}</span>}
		</span>
	);
}

interface SongListProps {
	tracks: Track[];
	highlight?: string;
	trailing?: (track: Track) => React.ReactNode;
	columns?: 1 | 2;
}

interface SongRowProps {
	track: Track;
	index: number;
	active: boolean;
	playing: boolean;
	highlight?: string;
	trailing?: (track: Track) => React.ReactNode;
	onSelect: (index: number, active: boolean) => void;
}

const SongRow = memo(function SongRow({
	track,
	index,
	active,
	playing,
	highlight,
	trailing,
	onSelect,
}: SongRowProps) {
	return (
		<li className="group/row relative -mx-2 flex h-14 min-w-0 items-center gap-1 rounded-xl px-2 transition-colors duration-150 has-[[data-active=true]]:bg-accent hover:bg-accent/60">
			<button
				type="button"
				data-result
				onClick={() => onSelect(index, active)}
				aria-label={`${active && playing ? "Pause" : "Play"} ${track.title}`}
				className="absolute inset-0 z-10 cursor-pointer rounded-xl transition-transform duration-150 ease-out active:scale-[0.995]"
			/>
			<span className="pointer-events-none relative size-10 shrink-0 rounded-lg">
				<Cover
					src={track.image}
					alt=""
					sizes="40px"
					className="size-10 shadow-sm"
				/>
				<span
					className={cn(
						"absolute inset-0 grid place-items-center rounded-lg bg-black/50 text-white transition-opacity duration-150 group-hover/row:opacity-100 group-focus-within/row:opacity-100",
						active ? "opacity-100" : "opacity-0",
					)}
				>
					{active && playing ? (
						<>
							<Equalizer
								playing
								className="transition-opacity duration-150 group-hover/row:opacity-0"
							/>
							<Pause className="absolute size-4 fill-current opacity-0 transition-opacity duration-150 group-hover/row:opacity-100" />
						</>
					) : (
						<Play className="size-4 translate-x-px fill-current" />
					)}
				</span>
			</span>
			<div className="pointer-events-none mx-2.5 min-w-0 flex-1">
				<p
					className={cn(
						"truncate text-sm font-medium",
						active && "font-semibold",
					)}
					title={track.title}
				>
					<Highlight text={track.title} query={highlight} />
				</p>
				<ArtistLinks
					artists={track.artists}
					className="mt-0.5 text-xs text-muted-foreground"
				/>
			</div>
			<span className="pointer-events-none hidden w-9 text-right text-xs tabular-nums text-muted-foreground sm:block">
				{formatTime(track.duration)}
			</span>
			<div className="relative z-20 flex shrink-0 items-center gap-1">
				{trailing ? trailing(track) : <FavoriteButton track={track} />}
				<TrackMenu track={track} />
			</div>
		</li>
	);
});

export function SongList({
	tracks,
	highlight,
	trailing,
	columns = 1,
}: SongListProps) {
	const currentId = usePlayer((s) => selectCurrentTrack(s)?.id);
	const playing = usePlayer((s) => s.playing);
	const onSelect = useCallback(
		(index: number, active: boolean) => {
			const state = usePlayer.getState();
			if (active) state.toggle();
			else state.play(tracks, index);
		},
		[tracks],
	);

	return (
		<ul
			className={cn(
				"grid min-w-0 grid-cols-1 gap-x-8",
				columns === 2 && "lg:grid-cols-2",
			)}
		>
			{tracks.map((track, index) => {
				const active = track.id === currentId;
				return (
					<SongRow
						key={track.id}
						track={track}
						index={index}
						active={active}
						playing={active ? playing : false}
						highlight={highlight}
						trailing={trailing}
						onSelect={onSelect}
					/>
				);
			})}
		</ul>
	);
}
