"use client";

import { ChevronDown, X } from "lucide-react";
import { useEffect, useState } from "react";
import { NowPlayingArt } from "@/components/player/now-playing-art";
import { NowPlayingInfo } from "@/components/player/now-playing-info";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import type { Track } from "@/lib/models";
import type { NowPlayingSource } from "@/lib/now-playing-motion";
import { useNowPlayingMotion } from "@/lib/use-now-playing-motion";
import { formatArtists } from "@/lib/utils";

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

	useEffect(() => {
		if (open) setShowQueue(startWithQueue);
	}, [open, startWithQueue]);

	const { mountContent, requestClose, artSwipe, headerSwipe } =
		useNowPlayingMotion({
			open,
			source,
			trackId: track.id,
			showQueue,
			onOpenChange,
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
						<NowPlayingArt
							track={track}
							showQueue={showQueue}
							artHandlers={artSwipe}
						/>
						<NowPlayingInfo
							track={track}
							showQueue={showQueue}
							onClose={requestClose}
							onToggleQueue={() => setShowQueue((v) => !v)}
						/>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
