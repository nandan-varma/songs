export interface NowPlayingSource {
	cover: DOMRect;
	coverRadius: number;
	title: DOMRect;
	meta: DOMRect;
	play: DOMRect | null;
}

const MORPH_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const UI_EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

export function captureNowPlayingSource(): NowPlayingSource | null {
	if (
		typeof Element === "undefined" ||
		typeof Element.prototype.animate !== "function"
	) {
		return null;
	}
	const pick = (name: string) =>
		[
			...document.querySelectorAll<HTMLElement>(`[data-np-source="${name}"]`),
		].find((el) => {
			const rect = el.getBoundingClientRect();
			return rect.width > 0 && rect.height > 0;
		});
	const cover = pick("cover");
	const title = pick("title");
	const meta = pick("meta");
	if (!cover || !title || !meta) return null;
	const play = pick("play");
	return {
		cover: cover.getBoundingClientRect(),
		coverRadius:
			Number.parseFloat(getComputedStyle(cover).borderTopLeftRadius) || 10,
		title: title.getBoundingClientRect(),
		meta: meta.getBoundingClientRect(),
		play: play ? play.getBoundingClientRect() : null,
	};
}

export function animateNowPlayingIn(
	root: HTMLElement,
	source: NowPlayingSource,
): Animation[] {
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return [];
	const animations: Animation[] = [];
	const query = (name: string) =>
		root.querySelector<HTMLElement>(`[data-np-target="${name}"]`);
	const rectOf = (el: HTMLElement | null) => {
		if (!el) return null;
		const rect = el.getBoundingClientRect();
		return rect.width > 0 && rect.height > 0 ? rect : null;
	};
	const slideUp = (
		elements: Iterable<HTMLElement>,
		baseDelay: number,
		step = 30,
	) => {
		for (const [index, el] of [...elements].entries()) {
			animations.push(
				el.animate(
					[
						{ opacity: 0, transform: "translateY(12px)" },
						{ opacity: 1, transform: "translateY(0)" },
					],
					{
						duration: 280,
						delay: baseDelay + index * step,
						easing: UI_EASE,
						fill: "backwards",
					},
				),
			);
		}
	};

	const cover = query("cover");
	const coverRect = rectOf(cover);
	if (cover && coverRect) {
		const sx = source.cover.width / coverRect.width;
		const sy = source.cover.height / coverRect.height;
		const dx = source.cover.left - coverRect.left;
		const dy = source.cover.top - coverRect.top;
		const toRadius = getComputedStyle(cover).borderTopLeftRadius;
		animations.push(
			cover.animate(
				[
					{
						transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
						borderRadius: `${source.coverRadius / sx}px`,
					},
					{
						transform: "translate(0, 0) scale(1, 1)",
						borderRadius: toRadius,
					},
				],
				{ duration: 420, easing: MORPH_EASE },
			),
		);
	}

	const title = query("title");
	const titleRect = rectOf(title);
	if (title && titleRect) {
		const scale = Math.min(
			1,
			Math.max(0.55, source.title.height / titleRect.height),
		);
		const dx = source.title.left - titleRect.left;
		const dy = source.title.top - titleRect.top;
		animations.push(
			title.animate(
				[
					{
						transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
						transformOrigin: "top left",
					},
					{
						transform: "translate(0, 0) scale(1)",
						transformOrigin: "top left",
					},
				],
				{ duration: 420, easing: MORPH_EASE },
			),
		);
	}

	const meta = query("meta");
	const metaRect = rectOf(meta);
	if (meta && metaRect) {
		const dx = source.meta.left - metaRect.left;
		const dy = source.meta.top - metaRect.top;
		animations.push(
			meta.animate(
				[
					{
						opacity: 0.45,
						transform: `translate(${dx}px, ${dy}px) scale(0.8)`,
						transformOrigin: "top left",
					},
					{
						opacity: 1,
						transform: "translate(0, 0) scale(1)",
						transformOrigin: "top left",
					},
				],
				{ duration: 380, easing: MORPH_EASE },
			),
		);
	}

	const actions = query("actions");
	if (actions) slideUp([actions], 80);
	const seek = query("seek");
	if (seek) slideUp([seek], 110);
	const volume = query("volume");
	if (volume) slideUp([volume], 170);

	const play = query("play");
	const playRect = rectOf(play);
	if (play && playRect && source.play) {
		const sx = source.play.width / playRect.width;
		const sy = source.play.height / playRect.height;
		const dx = source.play.left - playRect.left;
		const dy = source.play.top - playRect.top;
		animations.push(
			play.animate(
				[
					{
						transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
						transformOrigin: "top left",
					},
					{
						transform: "translate(0, 0) scale(1, 1)",
						transformOrigin: "top left",
					},
				],
				{ duration: 420, easing: MORPH_EASE },
			),
		);
	}

	const controls = query("controls");
	if (controls) {
		const exclude = source.play ? play : null;
		const buttons = [
			...controls.querySelectorAll<HTMLElement>("button"),
		].filter((el) => el !== exclude);
		slideUp(buttons, 90, 20);
	}

	return animations;
}

export function animateTrackIn(
	root: HTMLElement,
	direction: "next" | "prev",
): Animation[] {
	const sign = direction === "next" ? 1 : -1;
	const animations: Animation[] = [];
	const animate = (selector: string, offset: number, duration: number) => {
		const el = root.querySelector<HTMLElement>(selector);
		if (!el) return;
		animations.push(
			el.animate(
				[
					{ transform: `translate3d(${sign * offset}px, 0, 0)`, opacity: 0 },
					{ transform: "translate3d(0, 0, 0)", opacity: 1 },
				],
				{ duration, easing: UI_EASE },
			),
		);
	};
	animate('[data-np-target="cover"]', 56, 280);
	animate('[data-np-target="title"]', 16, 240);
	animate('[data-np-target="meta"]', 12, 240);
	return animations;
}
