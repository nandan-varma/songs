"use client";

import {
	ListMusic,
	Pause,
	Play,
	Repeat,
	Repeat1,
	SkipBack,
	SkipForward,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { skipPrevious } from "@/lib/player/engine";
import { usePlayer } from "@/lib/stores/player";
import { cn } from "@/lib/utils";

type ControlSize = "compact" | "default" | "large";

function playIconClass(size: ControlSize) {
	return size === "large" ? "size-8" : "size-5";
}

function transportIconClass(size: ControlSize) {
	return size === "large" ? "size-7" : "size-[18px]";
}

function utilityIconClass(size: ControlSize) {
	return size === "large" ? "size-[22px]" : "size-[18px]";
}

export function PlayPauseButton({
	className,
	size = "default",
	motionRole,
}: {
	className?: string;
	size?: ControlSize;
	motionRole?: "source" | "target";
}) {
	const playing = usePlayer((s) => s.playing);
	const toggle = usePlayer((s) => s.toggle);
	const iconClass = playIconClass(size);
	return (
		<Button
			data-np-source={motionRole === "source" ? "play" : undefined}
			data-np-target={motionRole === "target" ? "play" : undefined}
			size="icon"
			aria-label={playing ? "Pause" : "Play"}
			title={playing ? "Pause (Space)" : "Play (Space)"}
			onClick={toggle}
			className={cn(
				"rounded-full",
				size === "compact" && "size-10",
				size === "default" && "size-12",
				size === "large" && "size-16",
				className,
			)}
		>
			<span
				className="icon-swap grid place-items-center"
				data-playing={playing}
			>
				<Play className={cn(iconClass, "translate-x-px fill-current")} />
				<Pause className={cn(iconClass, "fill-current")} />
			</span>
		</Button>
	);
}

export function NextButton({
	className,
	size = "default",
}: {
	className?: string;
	size?: ControlSize;
}) {
	const next = usePlayer((s) => s.next);
	return (
		<Button
			variant="ghost"
			size="icon"
			aria-label="Next track"
			onClick={next}
			className={cn(
				size === "large"
					? "size-14 text-foreground hover:bg-accent"
					: "text-muted-foreground hover:text-foreground",
				size === "compact" && "size-9",
				className,
			)}
		>
			<SkipForward className={cn(transportIconClass(size), "fill-current")} />
		</Button>
	);
}

export function PlaybackControls({
	size = "default",
	className,
	markPlay,
	queue,
}: {
	size?: ControlSize;
	className?: string;
	markPlay?: "source" | "target";
	queue?: { pressed: boolean; onToggle: () => void };
}) {
	const repeat = usePlayer((s) => s.repeat);
	const cycleRepeat = usePlayer((s) => s.cycleRepeat);
	const RepeatIcon = repeat === "one" ? Repeat1 : Repeat;
	const iconSize =
		size === "compact" ? "size-9" : size === "large" ? "size-14" : "size-11";
	const utilitySize =
		size === "compact" ? "size-9" : size === "large" ? "size-12" : "size-11";
	const repeatClass = cn(
		repeat === "off"
			? "text-muted-foreground hover:text-foreground"
			: "bg-accent text-foreground hover:bg-accent",
		utilitySize,
	);
	const previousClass = cn(
		size === "large"
			? "text-foreground hover:bg-accent"
			: "text-muted-foreground hover:text-foreground",
		iconSize,
	);
	const repeatIcon = cn(utilityIconClass(size));
	const transportIcon = cn(transportIconClass(size));

	if (size === "large" && queue) {
		return (
			<div
				className={cn("grid w-full grid-cols-5 place-items-center", className)}
			>
				<Button
					variant="ghost"
					size="icon"
					aria-label={`Repeat: ${repeat}`}
					aria-pressed={repeat !== "off"}
					onClick={cycleRepeat}
					className={cn("justify-self-center", repeatClass)}
				>
					<RepeatIcon className={repeatIcon} />
				</Button>
				<Button
					variant="ghost"
					size="icon"
					aria-label="Previous track"
					onClick={skipPrevious}
					className={cn("justify-self-center", previousClass)}
				>
					<SkipBack className={cn(transportIcon, "fill-current")} />
				</Button>
				<PlayPauseButton size="large" motionRole={markPlay} />
				<NextButton size="large" className="justify-self-center" />
				<Button
					variant={queue.pressed ? "secondary" : "ghost"}
					size="icon"
					aria-label="Toggle queue"
					aria-pressed={queue.pressed}
					onClick={queue.onToggle}
					className={cn(
						"justify-self-center",
						utilitySize,
						!queue.pressed && "text-muted-foreground hover:text-foreground",
					)}
				>
					<ListMusic className={repeatIcon} />
				</Button>
			</div>
		);
	}

	return (
		<div
			className={cn(
				"grid w-full grid-cols-[1fr_auto_1fr] items-center",
				className,
			)}
		>
			<Button
				variant="ghost"
				size="icon"
				aria-label={`Repeat: ${repeat}`}
				aria-pressed={repeat !== "off"}
				onClick={cycleRepeat}
				className={cn("justify-self-end", repeatClass)}
			>
				<RepeatIcon className={repeatIcon} />
			</Button>
			<div className="flex items-center justify-center gap-1">
				<Button
					variant="ghost"
					size="icon"
					aria-label="Previous track"
					onClick={skipPrevious}
					className={cn("justify-self-center", previousClass)}
				>
					<SkipBack className={cn(transportIcon, "fill-current")} />
				</Button>
				<PlayPauseButton size={size} motionRole={markPlay} />
				<NextButton size={size} />
			</div>
			<span aria-hidden />
		</div>
	);
}
