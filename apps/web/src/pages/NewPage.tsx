import { Link, useSearchParams } from "react-router";
import { Section } from "@/components/section";
import { ShelfRow } from "@/components/shelf";
import {
	CollectionGridSkeleton,
	SongListSkeleton,
} from "@/components/skeletons";
import { SongList } from "@/components/song-list";
import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useHome, useLaunch } from "@/lib/api/queries";
import { DEFAULT_LANGUAGE, isLanguage, LANGUAGES } from "@/lib/languages";
import { useDocumentTitle } from "@/lib/use-document-title";

export function NewPage() {
	const [params] = useSearchParams();
	const lang = params.get("lang") ?? undefined;
	const language = isLanguage(lang) ? lang : DEFAULT_LANGUAGE;
	const home = useHome(language);
	const launch = useLaunch(language);
	useDocumentTitle("New");

	const releases = launch.data?.shelves.find(
		(shelf) => shelf.key === "new_albums",
	);
	const charts = launch.data?.shelves.find((shelf) => shelf.key === "charts");
	const editors = launch.data?.shelves.find(
		(shelf) => shelf.key === "top_playlists",
	);
	const failed = home.isError || launch.isError;

	return (
		<div className="space-y-8">
			<div className="space-y-1">
				<h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
					New
				</h1>
				<nav
					aria-label="Language"
					className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0 sm:py-2"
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
								to={name === DEFAULT_LANGUAGE ? "/new" : `/new?lang=${name}`}
								data-active={name === language}
								aria-current={name === language ? "page" : undefined}
							>
								{name.charAt(0).toUpperCase() + name.slice(1)}
							</Link>
						</Button>
					))}
				</nav>
			</div>
			{failed && (
				<ErrorState
					message="Couldn’t load new music"
					onRetry={() => {
						home.refetch();
						launch.refetch();
					}}
				/>
			)}
			{home.isPending && launch.isPending && (
				<>
					<SongListSkeleton count={8} columns={2} />
					<CollectionGridSkeleton />
				</>
			)}
			{editors?.items[0] && (
				<Link
					to={editors.items[0].href}
					className="group relative block aspect-[16/8] overflow-hidden rounded-2xl bg-muted"
				>
					<img
						src={editors.items[0].image.at(-1)?.url}
						alt=""
						className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105"
					/>
					<div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
					<div className="absolute inset-x-0 bottom-0 p-5 text-white">
						<p className="text-xs font-semibold tracking-wider uppercase opacity-80">
							From the editors
						</p>
						<p className="text-2xl font-bold">{editors.items[0].title}</p>
						{editors.items[0].subtitle && (
							<p className="text-sm opacity-85">{editors.items[0].subtitle}</p>
						)}
					</div>
				</Link>
			)}
			{home.data && (
				<Section title="Best new songs">
					<SongList tracks={home.data.songs.slice(0, 12)} />
				</Section>
			)}
			{releases && (
				<Section title={releases.title}>
					<ShelfRow items={releases.items} />
				</Section>
			)}
			{charts && (
				<Section title={charts.title}>
					<ShelfRow items={charts.items} />
				</Section>
			)}
		</div>
	);
}
