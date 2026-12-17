"use client";

import { ChevronDown, Disc3, Volume2, VolumeX, X } from "lucide-react";
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { Link } from "react-router";
import { Cover } from "@/components/cover";
import { FavoriteButton } from "@/components/favorite-button";
import { PlaybackControls } from "@/components/player/controls";
import { QueueList } from "@/components/player/queue-list";
import { SeekBar } from "@/components/player/seek-bar";
import { ArtistLinks } from "@/components/song-list";
import { TrackMenu } from "@/components/track-menu";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import type { Track } from "@/lib/models";
import {
	animateNowPlayingIn,
	animateTrackIn,
	type NowPlayingSource,
} from "@/lib/now-playing-motion";
import { usePlayer } from "@/lib/stores/player";
import { useSheetDrag } from "@/lib/use-sheet-drag";
import { useSwipeGesture } from "@/lib/use-swipe";
import { cn, formatArtists } from "@/lib/utils";

const UI_EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const SHEET_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

interface NowPlayingProps {
	track: Track;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	startWithQueue?: boolean;
	source?: NowPlayingSource | null;
}

export function NowPlaying({
	track,
	open,
	onOpenChange,
	startWithQueue = false,
	source = null,
}: NowPlayingProps) {
	const [showQueue, setShowQueue] = useState(startWithQueue);
	const animatedFor = useRef<NowPlayingSource | null>(null);
	const activeAnimations = useRef<Animation[]>([]);
	const rootRef = useRef<HTMLDivElement | null>(null);
	const coverDrag = useRef({ x: 0, opacity: 1 });
	const swipeEnter = useRef<"next" | "prev" | null>(null);
	const lastTrackId = useRef(track.id);
	const closing = useRef(false);
	const hasEntered = useRef(false);
	const volume = usePlayer((s) => s.volume);
	const muted = usePlayer((s) => s.muted);
	const setVolume = usePlayer((s) => s.setVolume);
	const toggleMute = usePlayer((s) => s.toggleMute);

	useEffect(() => {
		if (open) setShowQueue(startWithQueue);
	}, [open, startWithQueue]);

	const mountContent = useCallback(
		(node: HTMLDivElement | null) => {
			rootRef.current = node;
			if (!node) {
				for (const animation of activeAnimations.current) animation.cancel();
				activeAnimations.current = [];
				hasEntered.current = false;
				return;
			}
			if (!open) return;
			if (source) {
				if (animatedFor.current === source) return;
				animatedFor.current = source;
				const view = node.querySelector<HTMLElement>("[data-np-view]");
				if (view) view.style.animation = "none";
				activeAnimations.current = animateNowPlayingIn(node, source);
				return;
			}
			if (hasEntered.current) return;
			hasEntered.current = true;
			const dialog = node.closest<HTMLElement>('[role="dialog"]');
			if (
				!dialog ||
				window.matchMedia("(prefers-reduced-motion: reduce)").matches
			) {
				return;
			}
			const mobile = window.innerWidth < 640;
			dialog.animate(
				mobile
					? [
							{ transform: "translate3d(0, 100%, 0)", opacity: 0.85 },
							{ transform: "translate3d(0, 0, 0)", opacity: 1 },
						]
					: [
							{ opacity: 0, transform: "scale(0.96)" },
							{ opacity: 1, transform: "scale(1)" },
						],
				{
					duration: mobile ? 300 : 220,
					easing: mobile ? SHEET_EASE : UI_EASE,
				},
			);
		},
		[open, source],
	);

	const getCover = useCallback(
		() =>
			rootRef.current?.querySelector<HTMLElement>('[data-np-target="cover"]') ??
			null,
		[],
	);

	useLayoutEffect(() => {
		if (lastTrackId.current === track.id) return;
		lastTrackId.current = track.id;
		const direction = swipeEnter.current;
		if (!direction) return;
		swipeEnter.current = null;
		const root = rootRef.current;
		if (!root) return;
		const animations = animateTrackIn(root, direction);
		return () => {
			for (const animation of animations) animation.cancel();
		};
	}, [track.id]);

	const getDialog = useCallback(
		() => rootRef.current?.closest<HTMLElement>('[role="dialog"]') ?? null,
		[],
	);
	const getOverlay = useCallback(
		() => document.querySelector<HTMLElement>(".dialog-overlay"),
		[],
	);
	const dismiss = useCallback(() => onOpenChange(false), [onOpenChange]);
	const sheet = useSheetDrag({ getDialog, getOverlay, onDismiss: dismiss });

	const requestClose = useCallback(() => {
		if (closing.current) return;
		const dialog = getDialog();
		if (!dialog) {
			onOpenChange(false);
			return;
		}
		closing.current = true;
		for (const animation of activeAnimations.current) animation.cancel();
		activeAnimations.current = [];
		for (const animation of dialog.getAnimations()) animation.cancel();
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			closing.current = false;
			onOpenChange(false);
			return;
		}
		const mobile = window.innerWidth < 640;
		const overlay = getOverlay();
		const fromTransform =
			dialog.style.transform || "translate3d(0, 0, 0) scale(1)";
		dialog.style.transform = "";
		const animation = dialog.animate(
			mobile
				? [
						{ transform: fromTransform, opacity: 1 },
						{
							transform: "translate3d(0, 100%, 0) scale(0.98)",
							opacity: 0.9,
						},
					]
				: [
						{ transform: fromTransform, opacity: 1 },
						{ transform: "scale(0.96)", opacity: 0 },
					],
			{
				duration: mobile ? 260 : 200,
				easing: mobile ? SHEET_EASE : UI_EASE,
				fill: "forwards",
			},
		);
		if (overlay) {
			overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
				duration: mobile ? 220 : 160,
				easing: UI_EASE,
				fill: "forwards",
			});
		}
		animation.onfinish = () => {
			closing.current = false;
			onOpenChange(false);
		};
	}, [getDialog, getOverlay, onOpenChange]);

	const finishCoverSwipe = useCallback(
		(dx: number, vx: number) => {
			const cover = getCover();
			if (!cover) return;
			const state = usePlayer.getState();
			const canNext =
				state.index < state.queue.length - 1 ||
				(state.repeat === "all" && state.queue.length > 1);
			const canPrev = state.index > 0;
			const primary = Math.abs(vx) > 0.11 ? vx : dx;
			const wantNext = primary < 0;
			const allowed = wantNext ? canNext : canPrev;
			const shouldSwap = allowed && (Math.abs(dx) > 56 || Math.abs(vx) > 0.11);
			const fromTransform = `translate3d(${coverDrag.current.x}px, 0, 0)`;
			const fromOpacity = coverDrag.current.opacity;
			const cleanup = () => {
				cover.style.transform = "";
				cover.style.opacity = "";
				cover.style.transition = "";
				coverDrag.current = { x: 0, opacity: 1 };
			};
			if (shouldSwap) {
				const outX = (wantNext ? -1 : 1) * Math.max(window.innerWidth, 420);
				const animation = cover.animate(
					[
						{ transform: fromTransform, opacity: fromOpacity },
						{ transform: `translate3d(${outX}px, 0, 0)`, opacity: 0 },
					],
					{ duration: 170, easing: UI_EASE, fill: "forwards" },
				);
				animation.onfinish = () => {
					animation.cancel();
					cleanup();
					const direction = wantNext ? "next" : "prev";
					swipeEnter.current = direction;
					window.setTimeout(() => {
						if (swipeEnter.current === direction) swipeEnter.current = null;
					}, 500);
					if (wantNext) usePlayer.getState().next();
					else usePlayer.getState().previous();
				};
				return;
			}
			const animation = cover.animate(
				[
					{ transform: fromTransform, opacity: fromOpacity },
					{ transform: "translate3d(0, 0, 0)", opacity: 1 },
				],
				{ duration: 220, easing: UI_EASE },
			);
			animation.onfinish = cleanup;
		},
		[getCover],
	);

	const artSwipe = useSwipeGesture({
		enabled: open && !showQueue,
		ignore: (target) =>
			target instanceof Element &&
			Boolean(target.closest("button, a, input, [role='slider']")),
		onStart: ({ axis }) => {
			if (axis === "x") {
				const cover = getCover();
				if (!cover) return;
				for (const animation of cover.getAnimations()) animation.cancel();
				rootRef.current
					?.querySelectorAll<HTMLElement>(
						'[data-np-target="title"], [data-np-target="meta"]',
					)
					.forEach((el) => {
						for (const animation of el.getAnimations()) animation.cancel();
					});
				cover.style.transition = "none";
				coverDrag.current = { x: 0, opacity: 1 };
				return;
			}
			sheet.begin();
		},
		onMove: ({ axis, dx, dy }) => {
			if (axis === "x") {
				const cover = getCover();
				if (!cover) return;
				const state = usePlayer.getState();
				const canNext =
					state.index < state.queue.length - 1 ||
					(state.repeat === "all" && state.queue.length > 1);
				const canPrev = state.index > 0;
				const allowed = dx < 0 ? canNext : canPrev;
				const offset = allowed ? dx : dx * 0.3;
				const opacity = 1 - Math.min(Math.abs(offset) / 500, 0.18);
				cover.style.transform = `translate3d(${offset}px, 0, 0)`;
				cover.style.opacity = String(opacity);
				coverDrag.current = { x: offset, opacity };
				return;
			}
			sheet.move(dy);
		},
		onEnd: ({ axis, dx, vx, dy, vy, cancelled }) => {
			if (axis === "x") {
				finishCoverSwipe(dx, vx);
				return;
			}
			sheet.end(dy, vy, cancelled);
		},
	});

	const headerSwipe = useSwipeGesture({
		enabled: open,
		ignore: (target) =>
			target instanceof Element && Boolean(target.closest("button, a")),
		onStart: ({ axis }) => {
			if (axis === "y") sheet.begin();
		},
		onMove: ({ axis, dy }) => {
			if (axis === "y") sheet.move(dy);
		},
		onEnd: ({ axis, dy, vy, cancelled }) => {
			if (axis === "y") sheet.end(dy, vy, cancelled);
		},
	});

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (!next) requestClose();
				else onOpenChange(true);
			}}
		>
			<DialogContent
				variant="sheet"
				instant
				className="inset-0 top-0 left-0 flex h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 p-0 shadow-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-[min(44rem,calc(100dvh-3rem))] sm:w-[min(58rem,calc(100vw-3rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:shadow-2xl"
			>
				<DialogTitle className="sr-only">Now playing</DialogTitle>
				<DialogDescription className="sr-only">
					{track.title} by {formatArtists(track.artists, 3)}
				</DialogDescription>
				<div ref={mountContent} className="flex min-h-0 flex-1 flex-col">
					<div
						aria-hidden
						className="mx-auto mt-[max(0.5rem,env(safe-area-inset-top))] h-1 w-9 shrink-0 rounded-full bg-foreground/15 sm:hidden"
					/>
					<div
						data-np-header
						{...headerSwipe}
						className="flex shrink-0 touch-none items-center justify-between px-3 pt-1.5 pb-2.5 select-none sm:px-4 sm:py-2.5"
					>
						<Button
							variant="ghost"
							size="icon"
							aria-label="Close now playing"
							onClick={requestClose}
						>
							<ChevronDown className="sm:hidden" />
							<X className="hidden sm:block" />
						</Button>
						<span className="text-[13px] font-medium text-muted-foreground">
							Now playing
						</span>
						<span aria-hidden className="size-11" />
					</div>
					<div
						data-np-view
						className="np-details-view flex min-h-0 flex-1 animate-in flex-col gap-2 overflow-y-auto overscroll-contain px-4 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))] duration-200 fade-in-0 slide-in-from-bottom-1 sm:grid sm:grid-cols-2 sm:content-center sm:gap-10 sm:px-10 sm:py-6"
					>
						<div
							data-np-art
							{...(showQueue ? {} : artSwipe)}
							className={cn(
								"relative -mx-2 flex min-h-[10rem] flex-auto items-center justify-center overflow-hidden px-2 py-1 select-none sm:mx-0 sm:min-h-0 sm:px-0 sm:py-0",
								!showQueue && "touch-none",
							)}
						>
							<Cover
								src={track.image}
								alt={track.title}
								sizes="(min-width: 640px) 420px, 80vw"
								priority
								motionTarget="cover"
								className={cn(
									"now-playing-cover rounded-2xl shadow-xl transition-[translate,opacity] duration-300 ease-[var(--ease-out)] sm:max-w-none",
									showQueue
										? "-translate-x-8 opacity-0"
										: "translate-x-0 opacity-100",
								)}
							/>
							<div
								aria-hidden={!showQueue}
								inert={!showQueue}
								className={cn(
									"absolute inset-0 mx-2 flex flex-col overflow-hidden rounded-2xl border bg-card/85 p-2 shadow-sm backdrop-blur-xl transition-[translate,opacity] duration-300 ease-[var(--ease-out)] sm:mx-0",
									showQueue
										? "translate-x-0 opacity-100"
										: "pointer-events-none translate-x-6 opacity-0",
								)}
							>
								<QueueList className="h-full" />
							</div>
						</div>
						<div className="np-details-info flex min-w-0 shrink-0 grow basis-auto flex-col justify-between gap-4 sm:grow-0 sm:justify-center sm:gap-5">
							<div className="flex items-start justify-between gap-3">
								<div className="min-w-0 flex-1 space-y-1">
									<h2
										data-np-target="title"
										className="flex min-h-[3.75rem] min-w-0 items-center text-2xl leading-tight font-semibold tracking-tight"
									>
										<Link
											to={`/song/${track.id}`}
											onClick={requestClose}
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
											onNavigate={requestClose}
											className="text-base text-muted-foreground"
										/>
										{track.album && (
											<Link
												to={`/album/${track.album.id}`}
												onClick={requestClose}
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
									<TrackMenu track={track} onNavigate={requestClose} />
								</div>
							</div>
							<div data-np-target="seek">
								<SeekBar remaining />
							</div>
							<div data-np-target="controls">
								<PlaybackControls
									size="large"
									markPlay="target"
									queue={{
										pressed: showQueue,
										onToggle: () => setShowQueue((v) => !v),
									}}
								/>
							</div>
							<div
								data-np-target="volume"
								className="-mx-[9px] flex items-center gap-2"
							>
								<Button
									variant="ghost"
									size="icon"
									aria-label={muted ? "Unmute" : "Mute"}
									aria-pressed={muted}
									onClick={toggleMute}
									className="size-9 shrink-0 text-muted-foreground hover:text-foreground"
								>
									{muted ? <VolumeX /> : <Volume2 />}
								</Button>
								<Slider
									aria-label="Volume"
									value={[volume]}
									max={1}
									step={0.01}
									onValueChange={([v]) => setVolume(v ?? 0)}
									className="flex-1"
								/>
								<span
									aria-hidden
									className="grid size-9 shrink-0 place-items-center text-muted-foreground"
								>
									<Volume2 className="size-4" />
								</span>
							</div>
						</div>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
