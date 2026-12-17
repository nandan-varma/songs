import { Suspense, useEffect } from "react";
import { SearchResults } from "@/components/search-results";
import { SongListSkeleton } from "@/components/skeletons";

export function SearchPage() {
	useEffect(() => {
		document.title = "Search | Songs";
		return () => {
			document.title = "Songs";
		};
	}, []);

	return (
		<Suspense fallback={<SongListSkeleton />}>
			<SearchResults />
		</Suspense>
	);
}
