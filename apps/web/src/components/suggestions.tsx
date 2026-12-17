"use client";

import { Sparkles } from "lucide-react";
import { SongListSkeleton } from "@/components/skeletons";
import { SongList } from "@/components/song-list";
import { EmptyState, ErrorState } from "@/components/states";
import { useSuggestions } from "@/lib/api/queries";

export function Suggestions({ songId }: { songId: string }) {
	const { data, isPending, isError, refetch } = useSuggestions(songId);
	if (isPending) return <SongListSkeleton count={4} />;
	if (isError) {
		return (
			<ErrorState
				compact
				message="Suggestions unavailable"
				onRetry={() => refetch()}
			/>
		);
	}
	if (data.length === 0) {
		return (
			<EmptyState
				icon={Sparkles}
				title="No similar songs yet"
				hint="Try another track from this artist."
				className="py-8"
			/>
		);
	}
	return <SongList tracks={data} />;
}
