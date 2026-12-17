import { useParams } from "react-router";
import { CollectionHeader } from "@/components/collection-header";
import { DownloadButton } from "@/components/download-button";
import { Lyrics } from "@/components/lyrics";
import { QueryError } from "@/components/query-error";
import { Section } from "@/components/section";
import { DetailSkeleton } from "@/components/skeletons";
import { Suggestions } from "@/components/suggestions";
import { useSong } from "@/lib/api/queries";

export function SongPage() {
	const { id = "" } = useParams();
	const query = useSong(id);
	if (query.isPending) return <DetailSkeleton />;
	if (query.isError) {
		return <QueryError error={query.error} onRetry={() => query.refetch()} />;
	}
	const { track, meta, lyricsId } = query.data;
	return (
		<div className="space-y-8">
			<CollectionHeader
				title={track.title}
				subtitle={track.artists.map((artist) => artist.name).join(", ")}
				meta={meta}
				image={track.image}
				tracks={[track]}
			>
				<DownloadButton track={track} />
			</CollectionHeader>
			{lyricsId && (
				<Section title="Lyrics">
					<Lyrics lyricsId={lyricsId} />
				</Section>
			)}
			<Section title="You might also like">
				<Suggestions songId={id} />
			</Section>
		</div>
	);
}
