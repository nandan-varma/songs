import { useParams } from "react-router";
import { CollectionHeader } from "@/components/collection-header";
import { QueryError } from "@/components/query-error";
import { DetailSkeleton } from "@/components/skeletons";
import { SongList } from "@/components/song-list";
import { usePlaylist } from "@/lib/api/queries";

export function PlaylistPage() {
	const { id = "" } = useParams();
	const query = usePlaylist(id);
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
