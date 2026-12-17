"use client";

import { useCallback, useRef } from "react";

const UI_EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const SHEET_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

export function useSheetDrag({
	getDialog,
	getOverlay,
	onDismiss,
}: {
	getDialog: () => HTMLElement | null;
	getOverlay?: () => HTMLElement | null;
	onDismiss: () => void;
}) {
	const dialogRef = useRef<HTMLElement | null>(null);
	const animationRef = useRef<Animation | null>(null);

	const begin = useCallback(() => {
		if (window.innerWidth >= 640) return;
		const dialog = getDialog();
		if (!dialog) return;
		animationRef.current?.cancel();
		animationRef.current = null;
		dialogRef.current = dialog;
		dialog.style.transition = "none";
		dialog.style.transform = "";
	}, [getDialog]);

	const move = useCallback((dy: number) => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		if (dy <= 0) {
			dialog.style.transform = "";
			return;
		}
		const scale = 1 - Math.min(dy / (window.innerHeight * 2), 0.03);
		dialog.style.transform = `translate3d(0, ${dy}px, 0) scale(${scale})`;
	}, []);

	const end = useCallback(
		(dy: number, vy: number, cancelled: boolean) => {
			const dialog = dialogRef.current;
			dialogRef.current = null;
			if (!dialog) return;
			const from = dialog.style.transform;
			if (!from) {
				dialog.style.transition = "";
				return;
			}
			const shouldClose = !cancelled && (dy > 96 || vy > 0.11);
			if (shouldClose) {
				const overlay = getOverlay?.();
				if (overlay) {
					overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
						duration: 240,
						easing: UI_EASE,
						fill: "forwards",
					});
				}
				const animation = dialog.animate(
					[
						{ transform: from },
						{
							transform: `translate3d(0, ${window.innerHeight}px, 0) scale(0.97)`,
						},
					],
					{ duration: 240, easing: SHEET_EASE, fill: "forwards" },
				);
				animationRef.current = animation;
				animation.onfinish = onDismiss;
				return;
			}
			dialog.style.transform = "";
			const animation = dialog.animate(
				[{ transform: from }, { transform: "translate3d(0, 0, 0) scale(1)" }],
				{ duration: 240, easing: UI_EASE },
			);
			animationRef.current = animation;
			animation.onfinish = () => {
				dialog.style.transition = "";
				dialog.style.transform = "";
				if (animationRef.current === animation) {
					animationRef.current = null;
				}
			};
		},
		[getOverlay, onDismiss],
	);

	return { begin, move, end };
}
