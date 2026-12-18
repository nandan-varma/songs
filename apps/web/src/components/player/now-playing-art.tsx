"use client";

import type * as React from "react";
import { Cover } from "@/components/cover";
import { QueueList } from "@/components/player/queue-list";
import { SyncedLyrics } from "@/components/player/synced-lyrics";
import type { Track } from "@/lib/models";
import { cn } from "@/lib/utils";

export type NowPlayingPane = "cover" | "queue" | "lyrics";

export function NowPlayingArt({
	track,
	pane,
	artHandlers,
}: {
	track: Track;
	pane: NowPlayingPane;
	artHandlers: Pick<
		React.HTMLAttributes<HTMLDivElement>,
		"onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel"
	>;
}) {
	const panelOpen = pane !== "cover";
	return (
		<div
			data-np-art
			{...(panelOpen ? {} : artHandlers)}
			className={cn("np-art select-none", !panelOpen && "touch-none")}
		>
			<Cover
				src={track.image}
				alt={track.title}
				sizes="(min-width: 640px) 420px, 80vw"
				priority
				motionTarget="cover"
				className={cn(
					"now-playing-cover rounded-2xl shadow-xl transition-[translate,opacity] duration-300 ease-[var(--ease-out)]",
					panelOpen ? "-translate-x-8 opacity-0" : "translate-x-0 opacity-100",
				)}
			/>
			<div
				aria-hidden={!panelOpen}
				inert={!panelOpen}
				className={cn(
					"absolute inset-y-0 left-2 right-2 flex flex-col overflow-hidden rounded-2xl border bg-card/85 p-2 shadow-sm backdrop-blur-xl transition-[translate,opacity] duration-300 ease-[var(--ease-out)]",
					panelOpen
						? "translate-x-0 opacity-100"
						: "pointer-events-none translate-x-6 opacity-0",
				)}
			>
				{pane === "lyrics" ? (
					<SyncedLyrics track={track} />
				) : (
					<QueueList className="h-full" />
				)}
			</div>
		</div>
	);
}
