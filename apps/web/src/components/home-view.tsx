import { Link } from "react-router";
import { CollectionGrid } from "@/components/collection-card";
import { Section } from "@/components/section";
import {
	CollectionGridSkeleton,
	SongListSkeleton,
} from "@/components/skeletons";
import { SongList } from "@/components/song-list";
import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useHome } from "@/lib/api/queries";
import { DEFAULT_LANGUAGE, LANGUAGES, type Language } from "@/lib/languages";

export function HomeView({ language }: { language: Language }) {
	const home = useHome(language);

	if (home.isPending) {
		return (
			<div className="space-y-8">
				<SongListSkeleton count={6} />
				<CollectionGridSkeleton />
				<CollectionGridSkeleton />
			</div>
		);
	}
	if (home.isError) {
		return (
			<ErrorState
				message="Home is unavailable."
				onRetry={() => home.refetch()}
			/>
		);
	}

	return (
		<div className="space-y-8">
			<nav aria-label="Language" className="flex gap-2 overflow-x-auto">
				{LANGUAGES.map((name) => (
					<Button
						key={name}
						asChild
						variant="chip"
						size="sm"
						className="capitalize"
					>
						<Link
							to={name === DEFAULT_LANGUAGE ? "/" : `/${name}`}
							data-active={name === language}
							aria-current={name === language ? "true" : undefined}
						>
							{name}
						</Link>
					</Button>
				))}
			</nav>
			<Section title="Trending songs">
				<SongList tracks={home.data.songs} />
			</Section>
			<Section title="Trending albums">
				<CollectionGrid cards={home.data.albums} />
			</Section>
			<Section title="Featured playlists">
				<CollectionGrid cards={home.data.playlists} />
			</Section>
			<Section title="Charts">
				<CollectionGrid cards={home.data.charts} />
			</Section>
		</div>
	);
}
