"use client";

import { ListMusic, Volume2, VolumeX } from "lucide-react";
import { useRef, useState } from "react";
import { Cover } from "@/components/cover";
import { FavoriteButton } from "@/components/favorite-button";
import {
	NextButton,
	PlaybackControls,
	PlayPauseButton,
} from "@/components/player/controls";
import { NowPlaying } from "@/components/player/now-playing";
import { ProgressLine, SeekBar } from "@/components/player/seek-bar";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
	captureNowPlayingSource,
	type NowPlayingSource,
} from "@/lib/now-playing-motion";
import { selectCurrentTrack, usePlayer } from "@/lib/stores/player";
import { useSwipeGesture } from "@/lib/use-swipe";
import { formatArtists } from "@/lib/utils";

export function MiniPlayer() {
	const track = usePlayer(selectCurrentTrack);
	const volume = usePlayer((s) => s.volume);
	const muted = usePlayer((s) => s.muted);
	const setVolume = usePlayer((s) => s.setVolume);
	const toggleMute = usePlayer((s) => s.toggleMute);
	const [open, setOpen] = useState(false);
	const [startWithQueue, setStartWithQueue] = useState(false);
	const [source, setSource] = useState<NowPlayingSource | null>(null);
	const mobileInfoRef = useRef<HTMLButtonElement>(null);
	const suppressTap = useRef(false);
	const miniDrag = useRef(0);

	const openPlayer = (queue: boolean) => {
		setSource(queue ? null : captureNowPlayingSource());
		setStartWithQueue(queue);
		setOpen(true);
	};

	const mobileSwipe = useSwipeGesture({
		enabled: Boolean(track),
		onStart: ({ axis }) => {
			suppressTap.current = true;
			if (axis !== "y") return;
			const el = mobileInfoRef.current;
			if (!el) return;
			el.style.transition = "none";
			for (const animation of el.getAnimations()) animation.cancel();
		},
		onMove: ({ axis, dy }) => {
			if (axis !== "y" || dy >= 0) return;
			const el = mobileInfoRef.current;
			if (!el) return;
			const offset = Math.max(dy * 0.45, -26);
			el.style.transform = `translate3d(0, ${offset}px, 0)`;
			miniDrag.current = offset;
		},
		onEnd: ({ axis, dy, vy, cancelled }) => {
			if (axis !== "y") return;
			const el = mobileInfoRef.current;
			if (!el) return;
			const shouldOpen = !cancelled && (dy < -40 || vy < -0.11);
			if (shouldOpen) {
				el.style.transform = "";
				el.style.transition = "";
				miniDrag.current = 0;
				openPlayer(false);
				return;
			}
			const animation = el.animate(
				[
					{ transform: `translate3d(0, ${miniDrag.current}px, 0)` },
					{ transform: "translate3d(0, 0, 0)" },
				],
				{ duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
			);
			el.style.transform = "";
			miniDrag.current = 0;
			animation.onfinish = () => {
				el.style.transition = "";
			};
		},
	});

	if (!track) return null;

	const artists = formatArtists(track.artists);

	return (
		<>
			<section
				aria-label="Now playing"
				data-now-playing-open={open ? "true" : undefined}
				className="border-t bg-background/90 backdrop-blur-xl"
			>
				<ProgressLine key={track.id} className="lg:hidden" />
				<div className="grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 lg:hidden">
					<button
						ref={mobileInfoRef}
						type="button"
						{...mobileSwipe}
						onPointerDown={(event) => {
							suppressTap.current = false;
							mobileSwipe.onPointerDown(event);
						}}
						onClick={() => {
							if (suppressTap.current) {
								suppressTap.current = false;
								return;
							}
							openPlayer(false);
						}}
						className="flex min-w-0 cursor-pointer touch-none items-center gap-3 rounded-lg text-left"
						aria-label="Open now playing"
					>
						<Cover
							src={track.image}
							alt=""
							sizes="40px"
							motionSource="cover"
							className="size-10 shrink-0 rounded-md"
						/>
						<span className="min-w-0 flex-1">
							<span
								data-np-source="title"
								className="block truncate text-[13px] font-medium"
							>
								{track.title}
							</span>
							<span
								data-np-source="meta"
								className="block truncate text-xs text-muted-foreground"
							>
								{artists}
							</span>
						</span>
					</button>
					<div className="flex items-center gap-1.5">
						<PlayPauseButton
							size="compact"
							className="size-10"
							motionRole="source"
						/>
						<NextButton className="size-10" />
					</div>
				</div>
				<div className="hidden px-4 sm:px-6 lg:block lg:px-8">
					<div className="mx-auto grid h-20 max-w-6xl grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] items-center gap-4 xl:gap-6">
						<div className="flex min-w-0 items-center gap-1">
							<button
								type="button"
								onClick={() => openPlayer(false)}
								className="-m-1 flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg p-1 text-left transition-colors duration-150 hover:bg-accent/60"
								aria-label="Open now playing"
							>
								<Cover
									src={track.image}
									alt=""
									sizes="44px"
									motionSource="cover"
									className="size-11 shrink-0 rounded-md shadow-sm"
								/>
								<span className="min-w-0 flex-1">
									<span
										data-np-source="title"
										className="block truncate text-sm font-medium"
									>
										{track.title}
									</span>
									<span
										data-np-source="meta"
										className="block truncate text-xs text-muted-foreground"
									>
										{artists}
									</span>
								</span>
							</button>
							<FavoriteButton track={track} />
						</div>
						<div className="flex w-full min-w-0 flex-col items-center gap-0.5">
							<PlaybackControls
								size="compact"
								className="max-w-lg"
								markPlay="source"
							/>
							<SeekBar inline />
						</div>
						<div className="flex min-w-0 items-center justify-end gap-1">
							<Button
								variant="ghost"
								size="icon"
								aria-label={muted ? "Unmute" : "Mute"}
								aria-pressed={muted}
								onClick={toggleMute}
								className="size-9 text-muted-foreground hover:text-foreground"
							>
								{muted ? <VolumeX /> : <Volume2 />}
							</Button>
							<Slider
								aria-label="Volume"
								value={[volume]}
								max={1}
								step={0.01}
								onValueChange={([v]) => setVolume(v ?? 0)}
								className="h-8 w-20 xl:w-24"
							/>
							<Button
								variant="ghost"
								size="icon"
								aria-label="Open queue"
								onClick={() => openPlayer(true)}
								className="-mr-[13px] text-muted-foreground hover:text-foreground"
							>
								<ListMusic />
							</Button>
						</div>
					</div>
				</div>
			</section>
			<NowPlaying
				track={track}
				open={open}
				onOpenChange={setOpen}
				startWithQueue={startWithQueue}
				source={source}
			/>
		</>
	);
}
