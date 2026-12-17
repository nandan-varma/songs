"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import {
	animateNowPlayingIn,
	animateTrackIn,
	type NowPlayingSource,
} from "@/lib/now-playing-motion";
import { usePlayer } from "@/lib/stores/player";
import { useSheetDrag } from "@/lib/use-sheet-drag";
import { useSwipeGesture } from "@/lib/use-swipe";

const UI_EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const SHEET_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

export function useNowPlayingMotion({
	open,
	source,
	trackId,
	showQueue,
	onOpenChange,
}: {
	open: boolean;
	source: NowPlayingSource | null;
	trackId: string;
	showQueue: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const rootRef = useRef<HTMLDivElement | null>(null);
	const animatedFor = useRef<NowPlayingSource | null>(null);
	const activeAnimations = useRef<Animation[]>([]);
	const coverDrag = useRef({ x: 0, opacity: 1 });
	const swipeEnter = useRef<"next" | "prev" | null>(null);
	const lastTrackId = useRef(trackId);
	const closing = useRef(false);
	const hasEntered = useRef(false);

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

	useLayoutEffect(() => {
		if (!open) return;
		const scrollY = window.scrollY;
		const root = document.getElementById("root");
		document.documentElement.classList.add("np-scroll-lock");
		if (root) root.style.top = `-${scrollY}px`;
		return () => {
			document.documentElement.classList.remove("np-scroll-lock");
			if (root) root.style.top = "";
			window.scrollTo(0, scrollY);
		};
	}, [open]);

	useEffect(() => {
		if (open) {
			for (const animation of activeAnimations.current) animation.cancel();
			activeAnimations.current = [];
		}
	}, [open]);

	const getCover = useCallback(
		() =>
			rootRef.current?.querySelector<HTMLElement>('[data-np-target="cover"]') ??
			null,
		[],
	);

	useLayoutEffect(() => {
		if (lastTrackId.current === trackId) return;
		lastTrackId.current = trackId;
		const direction = swipeEnter.current;
		if (!direction) return;
		swipeEnter.current = null;
		const root = rootRef.current;
		if (!root) return;
		const animations = animateTrackIn(root, direction);
		return () => {
			for (const animation of animations) animation.cancel();
		};
	}, [trackId]);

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
							transform: `translate3d(0, ${window.innerHeight}px, 0) scale(0.98)`,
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

	return { rootRef, mountContent, requestClose, artSwipe, headerSwipe };
}
