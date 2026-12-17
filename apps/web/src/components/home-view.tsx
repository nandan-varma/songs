import { ChevronDown } from "lucide-react";
import { useState } from "react";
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
import { useDocumentTitle } from "@/lib/use-document-title";
import { cn } from "@/lib/utils";

const PREVIEW_COUNT = 8;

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
	const [expanded, setExpanded] = useState(false);
	useDocumentTitle("Home");

	return (
		<div className="space-y-5">
			<h1 className="sr-only">Home</h1>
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
								expanded
									? home.data.songs
									: home.data.songs.slice(0, PREVIEW_COUNT)
							}
							columns={2}
						/>
						{home.data.songs.length > PREVIEW_COUNT && (
							<div className="pt-1">
								<Button
									variant="ghost"
									size="sm"
									onClick={() => setExpanded((v) => !v)}
									className="-ml-3 text-muted-foreground hover:text-foreground"
								>
									{expanded
										? "Show less"
										: `Show all ${home.data.songs.length}`}
									<ChevronDown
										className={cn(
											"transition-transform duration-200 ease-out",
											expanded && "rotate-180",
										)}
									/>
								</Button>
							</div>
						)}
					</Section>
					{home.data.albums.length > 0 && (
						<Section title="Albums">
							<CollectionGrid cards={home.data.albums} />
						</Section>
					)}
					{home.data.playlists.length > 0 && (
						<Section title="Playlists">
							<CollectionGrid cards={home.data.playlists} />
						</Section>
					)}
					{home.data.charts.length > 0 && (
						<Section title="Charts">
							<CollectionGrid cards={home.data.charts} />
						</Section>
					)}
				</div>
			)}
		</div>
	);
}
