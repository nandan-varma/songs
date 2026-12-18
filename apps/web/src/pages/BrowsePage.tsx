import { useSearchParams } from "react-router";
import { Section } from "@/components/section";
import { GenreTiles, ShelfRow } from "@/components/shelf";
import { ErrorState } from "@/components/states";
import { useLaunch } from "@/lib/api/queries";
import { DEFAULT_LANGUAGE, isLanguage } from "@/lib/languages";
import { useDocumentTitle } from "@/lib/use-document-title";

export function BrowsePage() {
	const [params] = useSearchParams();
	const lang = params.get("lang") ?? undefined;
	const language = isLanguage(lang) ? lang : DEFAULT_LANGUAGE;
	const launch = useLaunch(language);
	useDocumentTitle("Browse");

	const stations = launch.data?.shelves.find((shelf) => shelf.key === "radio");
	const artists = launch.data?.shelves.find(
		(shelf) => shelf.key === "artist_recos",
	);

	return (
		<div className="space-y-8">
			<h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
				Browse
			</h1>
			{launch.isError && (
				<ErrorState
					message="Couldn’t load browse"
					onRetry={() => launch.refetch()}
				/>
			)}
			{launch.data && (
				<>
					{launch.data.genres.length > 0 && (
						<Section title="Genres & moods">
							<GenreTiles items={launch.data.genres} />
						</Section>
					)}
					{stations && (
						<Section title="Stations">
							<ShelfRow items={stations.items} />
						</Section>
					)}
					{artists && (
						<Section title="Artist stations">
							<ShelfRow items={artists.items} />
						</Section>
					)}
				</>
			)}
		</div>
	);
}
