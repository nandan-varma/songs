"use client";

import { ChevronDown, Quote, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { NowPlayingPane } from "@/components/player/now-playing-art";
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
	const [pane, setPane] = useState<NowPlayingPane>(
		startWithQueue ? "queue" : "cover",
	);

	useEffect(() => {
		if (open) setPane(startWithQueue ? "queue" : "cover");
	}, [open, startWithQueue]);

	const toggle = (next: Exclude<NowPlayingPane, "cover">) =>
		setPane((current) => (current === next ? "cover" : next));

	const { mountContent, requestClose, artSwipe, headerSwipe } =
		useNowPlayingMotion({
			open,
			source,
			trackId: track.id,
			showPanel: pane !== "cover",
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
				className="np-sheet inset-0 top-0 left-0 flex w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 p-0 shadow-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-[min(58rem,calc(100vw-3rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:shadow-2xl"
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
						<Button
							variant={pane === "lyrics" ? "secondary" : "ghost"}
							size="icon"
							aria-label="Toggle lyrics"
							aria-pressed={pane === "lyrics"}
							onClick={() => toggle("lyrics")}
						>
							<Quote />
						</Button>
					</div>
					<div
						data-np-view
						className="np-details-view animate-in duration-200 fade-in-0 slide-in-from-bottom-1"
					>
						<NowPlayingArt track={track} pane={pane} artHandlers={artSwipe} />
						<NowPlayingInfo
							track={track}
							showQueue={pane === "queue"}
							onClose={requestClose}
							onToggleQueue={() => toggle("queue")}
						/>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
