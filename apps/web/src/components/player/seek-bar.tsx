"use client";

import { Slider } from "@/components/ui/slider";
import { seekTo } from "@/lib/player/engine";
import { useClock } from "@/lib/stores/player";
import { formatTime } from "@/lib/utils";

export function SeekBar({
	inline = false,
	remaining = false,
}: {
	inline?: boolean;
	remaining?: boolean;
}) {
	const currentTime = useClock((s) => s.currentTime);
	const duration = useClock((s) => s.duration);

	if (inline) {
		return (
			<div className="flex w-full items-center gap-2">
				<span className="w-9 text-right text-[11px] tabular-nums text-muted-foreground">
					{formatTime(currentTime)}
				</span>
				<Slider
					aria-label="Seek"
					className="h-5 flex-1"
					value={[currentTime]}
					max={duration || 1}
					step={1}
					onValueChange={([time]) => seekTo(time ?? 0)}
				/>
				<span className="w-9 text-[11px] tabular-nums text-muted-foreground">
					{formatTime(duration)}
				</span>
			</div>
		);
	}

	return (
		<div className="space-y-0.5">
			<Slider
				aria-label="Seek"
				value={[currentTime]}
				max={duration || 1}
				step={1}
				onValueChange={([time]) => seekTo(time ?? 0)}
			/>
			<div className="flex justify-between text-[11px] tabular-nums text-muted-foreground">
				<span>{formatTime(currentTime)}</span>
				<span>
					{remaining
						? `-${formatTime(Math.max(duration - currentTime, 0))}`
						: formatTime(duration)}
				</span>
			</div>
		</div>
	);
}

export function ProgressLine({ className }: { className?: string }) {
	const fraction = useClock((s) =>
		s.duration > 0 ? Math.min(s.currentTime / s.duration, 1) : 0,
	);
	return (
		<div aria-hidden className={`h-0.5 bg-secondary ${className ?? ""}`}>
			<div
				className="h-full origin-left bg-primary transition-transform duration-250 ease-linear"
				style={{ transform: `scaleX(${fraction})` }}
			/>
		</div>
	);
}
