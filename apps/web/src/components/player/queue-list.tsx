"use client";

import { Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Cover } from "@/components/cover";
import { Equalizer } from "@/components/equalizer";
import { Button } from "@/components/ui/button";
import { usePlayer } from "@/lib/stores/player";
import { cn, formatArtists, formatCount } from "@/lib/utils";

export function QueueList({ className }: { className?: string }) {
	const queue = usePlayer((s) => s.queue);
	const index = usePlayer((s) => s.index);
	const playing = usePlayer((s) => s.playing);
	const { jumpTo, removeAt, clear } = usePlayer.getState();
	const listRef = useRef<HTMLUListElement>(null);
	const [fade, setFade] = useState({ top: false, bottom: false });

	const updateFade = useCallback(() => {
		const el = listRef.current;
		if (!el) return;
		const top = el.scrollTop > 1;
		const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 1;
		setFade((prev) =>
			prev.top === top && prev.bottom === bottom ? prev : { top, bottom },
		);
	}, []);

	useEffect(() => {
		const el = listRef.current;
		if (!el) return;
		if (queue.length === 0) {
			setFade({ top: false, bottom: false });
			return;
		}
		updateFade();
		const observer = new ResizeObserver(updateFade);
		observer.observe(el);
		for (const child of el.children) observer.observe(child);
		const frame = requestAnimationFrame(updateFade);
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
		};
	}, [queue.length, updateFade]);

	const seen = new Map<string, number>();
	const rows = queue.map((track) => {
		const occurrence = seen.get(track.id) ?? 0;
		seen.set(track.id, occurrence + 1);
		return { track, occurrence };
	});

	const mask =
		fade.top && fade.bottom
			? "linear-gradient(to bottom, transparent 0, black 1.25rem, black calc(100% - 1.25rem), transparent 100%)"
			: fade.top
				? "linear-gradient(to bottom, transparent 0, black 1.25rem, black 100%)"
				: fade.bottom
					? "linear-gradient(to bottom, black 0, black calc(100% - 1.25rem), transparent 100%)"
					: undefined;

	return (
		<div className={cn("flex min-h-0 flex-col", className)}>
			<div className="flex items-center justify-between px-2 pb-2">
				<h3 className="text-sm font-semibold tracking-tight">
					Up next
					<span className="ml-1.5 text-xs font-normal tabular-nums text-muted-foreground">
						{formatCount(queue.length, "song")}
					</span>
				</h3>
				<Button
					variant="ghost"
					size="sm"
					disabled={queue.length <= 1}
					onClick={() => {
						const snapshot = usePlayer.getState();
						clear();
						toast("Queue cleared", {
							action: {
								label: "Undo",
								onClick: () =>
									usePlayer.setState({
										queue: snapshot.queue,
										index: snapshot.index,
										playing: snapshot.playing,
									}),
							},
						});
					}}
					className="-mr-2 h-8 px-2 text-muted-foreground hover:text-foreground"
				>
					<Trash2 className="size-3.5" /> Clear
				</Button>
			</div>
			<ul
				ref={listRef}
				onScroll={updateFade}
				style={{ maskImage: mask, WebkitMaskImage: mask }}
				className="min-h-0 flex-1 space-y-0.5 overflow-x-hidden overflow-y-auto overscroll-contain"
			>
				{rows.map(({ track, occurrence }, i) => {
					const active = i === index;
					return (
						<li
							key={`${track.id}:${occurrence}`}
							className={cn(
								"flex items-center gap-1 rounded-xl px-2 transition-colors duration-150",
								active ? "bg-accent" : "hover:bg-accent/50",
							)}
						>
							<button
								type="button"
								onClick={() => jumpTo(i)}
								aria-label={`Play ${track.title}`}
								className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-1.5 text-left transition-transform duration-150 ease-out active:scale-[0.99]"
							>
								<span className="relative shrink-0">
									<Cover
										src={track.image}
										alt=""
										sizes="40px"
										className="size-10 shadow-sm"
									/>
									{active && (
										<span className="absolute inset-0 grid place-items-center rounded-lg bg-black/50 text-white">
											<Equalizer playing={playing} />
										</span>
									)}
								</span>
								<span className="min-w-0 flex-1">
									<span
										className={cn(
											"block truncate text-sm font-medium",
											active && "font-semibold",
										)}
										title={track.title}
									>
										{track.title}
									</span>
									<span className="block truncate text-xs text-muted-foreground">
										{formatArtists(track.artists)}
									</span>
								</span>
							</button>
							<Button
								variant="ghost"
								size="icon"
								aria-label={`Remove ${track.title} from queue`}
								onClick={() => removeAt(i)}
								className="-mr-2 size-9 shrink-0 text-muted-foreground hover:text-foreground"
							>
								<X />
							</Button>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
