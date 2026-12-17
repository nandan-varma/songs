"use client";

import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { usePlayer } from "@/lib/stores/player";
import { cn } from "@/lib/utils";

export function VolumeControl({
	showMax = false,
	className,
}: {
	showMax?: boolean;
	className?: string;
}) {
	const volume = usePlayer((s) => s.volume);
	const muted = usePlayer((s) => s.muted);
	const setVolume = usePlayer((s) => s.setVolume);
	const toggleMute = usePlayer((s) => s.toggleMute);
	return (
		<div className={cn("flex items-center gap-2", className)}>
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
				className={showMax ? "flex-1" : "h-8 w-20 xl:w-24"}
			/>
			{showMax && (
				<span
					aria-hidden
					className="grid size-9 shrink-0 place-items-center text-muted-foreground"
				>
					<Volume2 className="size-4" />
				</span>
			)}
		</div>
	);
}
