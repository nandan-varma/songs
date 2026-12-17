import { useParams } from "react-router";
import { CollectionHeader } from "@/components/collection-header";
import { DetailLayout } from "@/components/detail-layout";
import { QueryError } from "@/components/query-error";
import { DetailSkeleton } from "@/components/skeletons";
import { SongList } from "@/components/song-list";
import { usePlaylist } from "@/lib/api/queries";
import { useDocumentTitle } from "@/lib/use-document-title";

export function PlaylistPage() {
	const { id = "" } = useParams();
	const query = usePlaylist(id);
	useDocumentTitle(query.data?.title);
	if (query.isPending) return <DetailSkeleton />;
	if (query.isError) {
		return <QueryError error={query.error} onRetry={() => query.refetch()} />;
	}
	return (
		<DetailLayout
			header={
				<CollectionHeader
					{...query.data}
					share={{ title: query.data.title, path: `/playlist/${id}` }}
				/>
			}
		>
			<SongList tracks={query.data.tracks} />
		</DetailLayout>
	);
}
