import { useParams } from "react-router";
import { CollectionHeader } from "@/components/collection-header";
import { DetailLayout } from "@/components/detail-layout";
import { DownloadButton } from "@/components/download-button";
import { FavoriteButton } from "@/components/favorite-button";
import { Lyrics } from "@/components/lyrics";
import { PlayButtons } from "@/components/play-buttons";
import { QueryError } from "@/components/query-error";
import { Section } from "@/components/section";
import { ShareButton } from "@/components/share-button";
import { DetailSkeleton } from "@/components/skeletons";
import { ArtistLinks } from "@/components/song-list";
import { Suggestions } from "@/components/suggestions";
import { useSong } from "@/lib/api/queries";
import { useDocumentTitle } from "@/lib/use-document-title";

export function SongPage() {
	const { id = "" } = useParams();
	const query = useSong(id);
	useDocumentTitle(query.data?.track.title);
	if (query.isPending) return <DetailSkeleton />;
	if (query.isError) {
		return <QueryError error={query.error} onRetry={() => query.refetch()} />;
	}
	const { track, meta, lyricsId } = query.data;
	return (
		<DetailLayout
			header={
				<CollectionHeader
					title={track.title}
					subtitle={
						<ArtistLinks
							artists={track.artists}
							className="text-sm text-muted-foreground"
						/>
					}
					meta={meta}
					image={track.image}
					tracks={[track]}
					actions={
						<>
							<PlayButtons tracks={[track]} />
							<FavoriteButton track={track} />
							<ShareButton title={track.title} path={`/song/${id}`} />
							<DownloadButton track={track} />
						</>
					}
				/>
			}
		>
			{lyricsId && (
				<Section title="Lyrics">
					<Lyrics lyricsId={lyricsId} />
				</Section>
			)}
			<Section title="More like this">
				<Suggestions songId={id} />
			</Section>
		</DetailLayout>
	);
}
