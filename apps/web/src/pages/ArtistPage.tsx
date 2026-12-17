import { useParams } from "react-router";
import { CollectionGrid } from "@/components/collection-card";
import { CollectionHeader } from "@/components/collection-header";
import { QueryError } from "@/components/query-error";
import { Section } from "@/components/section";
import { DetailSkeleton } from "@/components/skeletons";
import { SongList } from "@/components/song-list";
import { useArtist } from "@/lib/api/queries";

export function ArtistPage() {
	const { id = "" } = useParams();
	const query = useArtist(id);
	if (query.isPending) return <DetailSkeleton />;
	if (query.isError) {
		return <QueryError error={query.error} onRetry={() => query.refetch()} />;
	}
	const artist = query.data;
	return (
		<div className="space-y-8">
			<CollectionHeader
				title={artist.title}
				meta={artist.meta}
				image={artist.image}
				tracks={artist.songs}
				round
			/>
			{artist.songs.length > 0 && (
				<Section title="Top songs">
					<SongList tracks={artist.songs} />
				</Section>
			)}
			{artist.albums.length > 0 && (
				<Section title="Albums">
					<CollectionGrid cards={artist.albums} />
				</Section>
			)}
			{artist.similar.length > 0 && (
				<Section title="Similar artists">
					<CollectionGrid cards={artist.similar} />
				</Section>
			)}
		</div>
	);
}
