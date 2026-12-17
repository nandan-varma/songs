import { useParams } from "react-router";
import { CollectionHeader } from "@/components/collection-header";
import { QueryError } from "@/components/query-error";
import { DetailSkeleton } from "@/components/skeletons";
import { SongList } from "@/components/song-list";
import { useAlbum } from "@/lib/api/queries";

export function AlbumPage() {
	const { id = "" } = useParams();
	const query = useAlbum(id);
	if (query.isPending) return <DetailSkeleton />;
	if (query.isError) {
		return <QueryError error={query.error} onRetry={() => query.refetch()} />;
	}
	return (
		<div className="space-y-8">
			<CollectionHeader {...query.data} />
			<SongList tracks={query.data.tracks} />
		</div>
	);
}
