"use client";

import { Play, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Track } from "@/lib/models";
import { usePlayer } from "@/lib/stores/player";

function shuffled<T>(items: T[]): T[] {
	const copy = [...items];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
	}
	return copy;
}

export function PlayButtons({ tracks }: { tracks: Track[] }) {
	const play = usePlayer((s) => s.play);
	const disabled = tracks.length === 0;
	return (
		<div className="flex flex-wrap gap-2">
			<Button
				disabled={disabled}
				onClick={() => play(tracks)}
				className="rounded-full px-4"
			>
				<Play className="translate-x-px fill-current" /> Play
			</Button>
			{tracks.length > 1 && (
				<Button
					variant="secondary"
					disabled={disabled}
					onClick={() => play(shuffled(tracks))}
					className="rounded-full px-4"
				>
					<Shuffle /> Shuffle
				</Button>
			)}
		</div>
	);
}
