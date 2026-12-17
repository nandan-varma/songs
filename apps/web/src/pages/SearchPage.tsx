import { Suspense } from "react";
import { SearchResults } from "@/components/search-results";
import { SongListSkeleton } from "@/components/skeletons";
import { useDocumentTitle } from "@/lib/use-document-title";

export function SearchPage() {
	useDocumentTitle("Search");

	return (
		<Suspense fallback={<SongListSkeleton />}>
			<SearchResults />
		</Suspense>
	);
}
