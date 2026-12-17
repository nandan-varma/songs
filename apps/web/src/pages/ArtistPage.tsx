import { useState } from "react";
import { useParams } from "react-router";
import { CollectionGrid } from "@/components/collection-card";
import { CollectionHeader } from "@/components/collection-header";
import { DetailLayout } from "@/components/detail-layout";
import { QueryError } from "@/components/query-error";
import { Section } from "@/components/section";
import { ShowMore } from "@/components/show-more";
import { DetailSkeleton } from "@/components/skeletons";
import { SongList } from "@/components/song-list";
import { useArtist } from "@/lib/api/queries";
import { useDocumentTitle } from "@/lib/use-document-title";

export function ArtistPage() {
	const { id = "" } = useParams();
	const query = useArtist(id);
	useDocumentTitle(query.data?.title);
	const [albumsExpanded, setAlbumsExpanded] = useState(false);
	const [similarExpanded, setSimilarExpanded] = useState(false);
	if (query.isPending) return <DetailSkeleton />;
	if (query.isError) {
		return <QueryError error={query.error} onRetry={() => query.refetch()} />;
	}
	const artist = query.data;
	return (
		<DetailLayout
			header={
				<CollectionHeader
					title={artist.title}
					meta={artist.meta}
					image={artist.image}
					tracks={artist.songs}
					round
					share={{ title: artist.title, path: `/artist/${id}` }}
				/>
			}
		>
			{artist.songs.length > 0 && (
				<Section title="Top tracks">
					<SongList tracks={artist.songs} />
				</Section>
			)}
			{artist.albums.length > 0 && (
				<Section title="Albums">
					<CollectionGrid
						cards={albumsExpanded ? artist.albums : artist.albums.slice(0, 6)}
					/>
					{artist.albums.length > 6 && (
						<ShowMore
							expanded={albumsExpanded}
							total={artist.albums.length}
							onToggle={() => setAlbumsExpanded((v) => !v)}
						/>
					)}
				</Section>
			)}
			{artist.similar.length > 0 && (
				<Section title="Similar artists">
					<CollectionGrid
						cards={
							similarExpanded ? artist.similar : artist.similar.slice(0, 6)
						}
					/>
					{artist.similar.length > 6 && (
						<ShowMore
							expanded={similarExpanded}
							total={artist.similar.length}
							onToggle={() => setSimilarExpanded((v) => !v)}
						/>
					)}
				</Section>
			)}
		</DetailLayout>
	);
}
