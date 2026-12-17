"use client";

import type { UseInfiniteQueryResult } from "@tanstack/react-query";
import { ArrowRight, Loader2, Play, SearchX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { CollectionGrid } from "@/components/collection-card";
import { Cover } from "@/components/cover";
import { Highlight } from "@/components/highlight";
import { InfiniteSentinel } from "@/components/infinite-sentinel";
import { SEARCH_INPUT_ID } from "@/components/search-box";
import { Section } from "@/components/section";
import {
	CollectionGridSkeleton,
	SongListSkeleton,
} from "@/components/skeletons";
import { SongList } from "@/components/song-list";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { getSong } from "@/lib/api/data";
import {
	type CardSearchKind,
	useCardSearch,
	useSearchOverview,
	useSongSearch,
	useTrending,
} from "@/lib/api/queries";
import type { TopResult } from "@/lib/models";
import {
	SEARCH_TYPES,
	useSearchQuery,
	useSearchType,
} from "@/lib/search-params";
import { usePlayer } from "@/lib/stores/player";
import { useSearchHistory } from "@/lib/stores/search";
import { cn } from "@/lib/utils";

type SearchType = (typeof SEARCH_TYPES)[number];

const TYPE_LABELS: Record<SearchType, string> = {
	all: "All",
	songs: "Songs",
	albums: "Albums",
	artists: "Artists",
	playlists: "Playlists",
};

const TYPE_OPTIONS = SEARCH_TYPES.map((value) => ({
	value,
	label: TYPE_LABELS[value],
}));

export function SearchResults() {
	const [query, setQuery] = useSearchQuery();
	const [type, setType] = useSearchType();
	const remember = useSearchHistory((s) => s.remember);
	const term = query.trim();

	const arrivedWithQuery = useRef(term !== "");
	useEffect(() => {
		if (!arrivedWithQuery.current) {
			document.getElementById(SEARCH_INPUT_ID)?.focus();
		}
	}, []);

	return (
		<>
			<h1 className="sr-only">Search</h1>
			<div className="space-y-4">
				{!term ? (
					<Idle onPick={(recent) => void setQuery(recent)} />
				) : (
					<>
						<Segmented
							label="Result type"
							value={type}
							options={TYPE_OPTIONS}
							onChange={(next) => void setType(next)}
						/>
						<div
							onClickCapture={() => remember(term)}
							onKeyDownCapture={(event) => {
								if (event.key === "Enter") remember(term);
							}}
						>
							<div key={type} className="animate-in duration-150 fade-in-0">
								<Results
									type={type}
									term={term}
									onSeeAll={(next) => void setType(next)}
								/>
							</div>
						</div>
					</>
				)}
			</div>
		</>
	);
}

function Results({
	type,
	term,
	onSeeAll,
}: {
	type: SearchType;
	term: string;
	onSeeAll: (type: SearchType) => void;
}) {
	if (type === "all") return <Overview term={term} onSeeAll={onSeeAll} />;
	if (type === "songs") return <SongResults term={term} />;
	return <CardResults kind={type} term={term} />;
}

function NoResults({ term }: { term: string }) {
	return (
		<EmptyState
			className="min-h-[calc(100dvh-24rem)] justify-center"
			icon={SearchX}
			title={`No results for “${term}”`}
			hint="Check the spelling, or try an artist or album name."
		/>
	);
}

function Overview({
	term,
	onSeeAll,
}: {
	term: string;
	onSeeAll: (type: SearchType) => void;
}) {
	const search = useSearchOverview(term);

	if (search.isPending) {
		return (
			<div className="space-y-8">
				<SongListSkeleton count={4} columns={2} />
				<CollectionGridSkeleton />
			</div>
		);
	}
	if (search.isError) {
		return (
			<ErrorState message="Search failed" onRetry={() => search.refetch()} />
		);
	}

	const { top, songs, artists, albums, playlists } = search.data;
	if (
		!top &&
		!songs.length &&
		!artists.length &&
		!albums.length &&
		!playlists.length
	) {
		return <NoResults term={term} />;
	}

	const seeAll = (type: SearchType) => (
		<Button
			variant="ghost"
			size="sm"
			className="-mr-2 h-8 px-2 text-muted-foreground hover:text-foreground"
			onClick={() => onSeeAll(type)}
		>
			See all <ArrowRight className="size-4" />
		</Button>
	);

	return (
		<div
			aria-busy={search.isPlaceholderData}
			className={cn(
				"animate-in space-y-6 duration-200 fade-in-0",
				search.isPlaceholderData && "opacity-60",
				"transition-opacity",
			)}
		>
			{top && (
				<Section title="Top result">
					<TopResultCard top={top} term={term} />
				</Section>
			)}
			{songs.length > 0 && (
				<Section title="Songs" action={seeAll("songs")}>
					<SongList tracks={songs} highlight={term} columns={2} />
				</Section>
			)}
			{artists.length > 0 && (
				<Section title="Artists" action={seeAll("artists")}>
					<CollectionGrid cards={artists} highlight={term} />
				</Section>
			)}
			{albums.length > 0 && (
				<Section title="Albums" action={seeAll("albums")}>
					<CollectionGrid cards={albums} highlight={term} />
				</Section>
			)}
			{playlists.length > 0 && (
				<Section title="Playlists" action={seeAll("playlists")}>
					<CollectionGrid cards={playlists} highlight={term} />
				</Section>
			)}
		</div>
	);
}

function TopResultCard({ top, term }: { top: TopResult; term: string }) {
	const [loading, setLoading] = useState(false);

	const playSong = async () => {
		setLoading(true);
		try {
			const { track } = await getSong(top.id);
			usePlayer.getState().play([track]);
		} catch {
			toast.error("Couldn’t play this song");
		} finally {
			setLoading(false);
		}
	};

	const kindLabel =
		top.kind === "song"
			? "Song"
			: top.kind.charAt(0).toUpperCase() + top.kind.slice(1);
	const redundantSubtitle =
		top.subtitle?.toLowerCase() === top.kind.toLowerCase();
	const subtitle = redundantSubtitle ? undefined : top.subtitle;

	return (
		<div className="flex max-w-xl items-center gap-4 rounded-2xl border bg-card p-3.5 sm:gap-5 sm:p-4">
			<Cover
				src={top.image}
				alt=""
				sizes="112px"
				className={cn(
					"size-20 shrink-0 shadow-sm sm:size-28",
					top.kind === "artist" && "rounded-full",
				)}
			/>
			<div className="min-w-0 flex-1 space-y-0.5">
				<p className="text-xs font-medium text-muted-foreground">{kindLabel}</p>
				<h3 className="truncate text-lg font-semibold tracking-tight sm:text-xl">
					<Highlight text={top.title} query={term} />
				</h3>
				{subtitle && (
					<p className="truncate text-[13px] text-muted-foreground">
						{subtitle}
					</p>
				)}
				<div className="pt-2.5">
					{top.kind === "song" ? (
						<Button
							data-result
							disabled={loading}
							aria-busy={loading}
							onClick={playSong}
							className="h-10 rounded-full px-4"
						>
							{loading ? (
								<Loader2 className="animate-spin" />
							) : (
								<Play className="translate-x-px fill-current" />
							)}
							Play
						</Button>
					) : (
						<Button asChild data-result className="h-10 rounded-full px-4">
							<Link to={`/${top.kind}/${top.id}`}>Open</Link>
						</Button>
					)}
				</div>
			</div>
		</div>
	);
}

function SongResults({ term }: { term: string }) {
	const search = useSongSearch(term);
	return (
		<Paged
			search={search}
			term={term}
			skeleton={<SongListSkeleton count={8} columns={2} />}
		>
			{(tracks) => <SongList tracks={tracks} highlight={term} columns={2} />}
		</Paged>
	);
}

function CardResults({ kind, term }: { kind: CardSearchKind; term: string }) {
	const search = useCardSearch(kind, term);
	return (
		<Paged
			search={search}
			term={term}
			skeleton={<CollectionGridSkeleton count={12} />}
		>
			{(cards) => <CollectionGrid cards={cards} highlight={term} />}
		</Paged>
	);
}

function Paged<T>({
	search,
	term,
	skeleton,
	children,
}: {
	search: UseInfiniteQueryResult<T[]>;
	term: string;
	skeleton: React.ReactNode;
	children: (items: T[]) => React.ReactNode;
}) {
	if (search.isPending) return skeleton;
	if (search.isError) {
		return (
			<ErrorState message="Search failed" onRetry={() => search.refetch()} />
		);
	}
	if (search.data.length === 0) return <NoResults term={term} />;

	return (
		<div
			aria-busy={search.isPlaceholderData}
			className={cn(
				"animate-in space-y-4 duration-200 fade-in-0 transition-opacity",
				search.isPlaceholderData && "opacity-60",
			)}
		>
			{children(search.data)}
			{search.isFetchingNextPage && skeleton}
			{search.hasNextPage && !search.isFetchingNextPage && (
				<InfiniteSentinel onVisible={() => search.fetchNextPage()} />
			)}
		</div>
	);
}

function Idle({ onPick }: { onPick: (recent: string) => void }) {
	const recents = useSearchHistory((s) => s.recents);
	const clear = useSearchHistory((s) => s.clear);
	const trending = useTrending();

	return (
		<div className="space-y-6">
			{recents.length > 0 && (
				<Section
					title="Recent"
					action={
						<Button
							variant="ghost"
							size="sm"
							onClick={clear}
							className="h-8 px-2 text-muted-foreground hover:text-foreground"
						>
							<X className="size-3.5" /> Clear
						</Button>
					}
				>
					<div className="flex flex-wrap gap-1.5">
						{recents.map((recent) => (
							<Button
								key={recent}
								variant="chip"
								size="sm"
								className="h-10 px-4"
								onClick={() => onPick(recent)}
							>
								{recent}
							</Button>
						))}
					</div>
				</Section>
			)}
			<Section title="Trending">
				{trending.isPending && <SongListSkeleton count={6} columns={2} />}
				{trending.isError && (
					<ErrorState
						compact
						message="Couldn’t load trending"
						onRetry={() => trending.refetch()}
					/>
				)}
				{trending.data && (
					<SongList tracks={trending.data.songs.slice(0, 6)} columns={2} />
				)}
			</Section>
			{trending.data && trending.data.albums.length > 0 && (
				<Section title="Albums">
					<CollectionGrid cards={trending.data.albums.slice(0, 6)} />
				</Section>
			)}
		</div>
	);
}
