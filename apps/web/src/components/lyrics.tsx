"use client";

import { ErrorState } from "@/components/states";
import { Skeleton } from "@/components/ui/skeleton";
import { useLyrics } from "@/lib/api/queries";

export function Lyrics({ lyricsId }: { lyricsId: string }) {
	const { data, isPending, isError, refetch } = useLyrics(lyricsId);
	if (isPending) {
		return (
			<div aria-busy className="max-w-prose space-y-2.5">
				<Skeleton className="h-4 w-2/3" />
				<Skeleton className="h-4 w-1/2" />
				<Skeleton className="h-4 w-3/5" />
				<Skeleton className="h-4 w-2/5" />
			</div>
		);
	}
	if (isError) {
		return (
			<ErrorState
				compact
				message="Lyrics unavailable"
				hint="The lyrics service didn’t respond."
				onRetry={() => refetch()}
			/>
		);
	}
	return (
		<div className="max-w-prose space-y-4">
			<p className="text-[15px] leading-7 whitespace-pre-line text-pretty text-foreground/85">
				{data.text}
			</p>
			{data.copyright && (
				<p className="text-xs text-muted-foreground">{data.copyright}</p>
			)}
		</div>
	);
}
