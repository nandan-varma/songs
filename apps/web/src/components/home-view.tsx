import { useState } from "react";
import { Link } from "react-router";
import { CollectionGrid } from "@/components/collection-card";
import { Section } from "@/components/section";
import { ShowMore } from "@/components/show-more";
import {
	CollectionGridSkeleton,
	SongListSkeleton,
} from "@/components/skeletons";
import { SongList } from "@/components/song-list";
import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useHome } from "@/lib/api/queries";
import { DEFAULT_LANGUAGE, LANGUAGES, type Language } from "@/lib/languages";
import { useDocumentTitle } from "@/lib/use-document-title";

const PREVIEW_SONGS = 8;
const PREVIEW_COLLECTIONS = 6;

type Shelf = "songs" | "albums" | "playlists" | "charts";

function LanguageNav({ language }: { language: Language }) {
	return (
		<nav
			aria-label="Language"
			className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0"
		>
			{LANGUAGES.map((name) => (
				<Button
					key={name}
					asChild
					variant="chip"
					size="sm"
					className="h-10 shrink-0 px-4 text-[13px]"
				>
					<Link
						to={name === DEFAULT_LANGUAGE ? "/" : `/${name}`}
						data-active={name === language}
						aria-current={name === language ? "page" : undefined}
					>
						{name.charAt(0).toUpperCase() + name.slice(1)}
					</Link>
				</Button>
			))}
		</nav>
	);
}

export function HomeView({ language }: { language: Language }) {
	const home = useHome(language);
	const [expanded, setExpanded] = useState<Record<Shelf, boolean>>({
		songs: false,
		albums: false,
		playlists: false,
		charts: false,
	});
	useDocumentTitle("Home");

	const toggle = (shelf: Shelf) =>
		setExpanded((current) => ({ ...current, [shelf]: !current[shelf] }));

	return (
		<>
			<h1 className="sr-only">Home</h1>
			<div className="space-y-5">
				<LanguageNav language={language} />
				{home.isPending && (
					<>
						<SongListSkeleton count={8} columns={2} />
						<CollectionGridSkeleton />
						<CollectionGridSkeleton />
					</>
				)}
				{home.isError && (
					<ErrorState
						message="Couldn’t load home"
						onRetry={() => home.refetch()}
					/>
				)}
				{home.data && (
					<div className="animate-in space-y-6 duration-200 fade-in-0">
						<Section title="Trending">
							<SongList
								tracks={
									expanded.songs
										? home.data.songs
										: home.data.songs.slice(0, PREVIEW_SONGS)
								}
								columns={2}
							/>
							{home.data.songs.length > PREVIEW_SONGS && (
								<ShowMore
									expanded={expanded.songs}
									total={home.data.songs.length}
									onToggle={() => toggle("songs")}
								/>
							)}
						</Section>
						{home.data.albums.length > 0 && (
							<Section title="Albums">
								<CollectionGrid
									cards={
										expanded.albums
											? home.data.albums
											: home.data.albums.slice(0, PREVIEW_COLLECTIONS)
									}
								/>
								{home.data.albums.length > PREVIEW_COLLECTIONS && (
									<ShowMore
										expanded={expanded.albums}
										total={home.data.albums.length}
										onToggle={() => toggle("albums")}
									/>
								)}
							</Section>
						)}
						{home.data.playlists.length > 0 && (
							<Section title="Playlists">
								<CollectionGrid
									cards={
										expanded.playlists
											? home.data.playlists
											: home.data.playlists.slice(0, PREVIEW_COLLECTIONS)
									}
								/>
								{home.data.playlists.length > PREVIEW_COLLECTIONS && (
									<ShowMore
										expanded={expanded.playlists}
										total={home.data.playlists.length}
										onToggle={() => toggle("playlists")}
									/>
								)}
							</Section>
						)}
						{home.data.charts.length > 0 && (
							<Section title="Charts">
								<CollectionGrid
									cards={
										expanded.charts
											? home.data.charts
											: home.data.charts.slice(0, PREVIEW_COLLECTIONS)
									}
								/>
								{home.data.charts.length > PREVIEW_COLLECTIONS && (
									<ShowMore
										expanded={expanded.charts}
										total={home.data.charts.length}
										onToggle={() => toggle("charts")}
									/>
								)}
							</Section>
						)}
					</div>
				)}
			</div>
		</>
	);
}
