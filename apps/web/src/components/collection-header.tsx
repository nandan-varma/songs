import { Cover } from "@/components/cover";
import { PlayButtons } from "@/components/play-buttons";
import { ShareButton } from "@/components/share-button";
import type { ImageLink, Track } from "@/lib/models";
import { cn } from "@/lib/utils";

interface CollectionHeaderProps {
	title: string;
	subtitle?: React.ReactNode;
	meta?: string;
	image: ImageLink[];
	tracks: Track[];
	round?: boolean;
	actions?: React.ReactNode;
	share?: { title: string; path: string };
}

export function CollectionHeader({
	title,
	subtitle,
	meta,
	image,
	tracks,
	round,
	actions,
	share,
}: CollectionHeaderProps) {
	return (
		<header className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-5 lg:flex lg:flex-col lg:items-stretch lg:gap-4">
			<Cover
				src={image}
				alt=""
				sizes="(min-width: 1024px) 272px, 144px"
				priority
				className={cn(
					"size-24 shrink-0 shadow-lg sm:size-36 lg:size-full",
					round && "rounded-full",
				)}
			/>
			<div className="min-w-0 space-y-1.5">
				<h1 className="text-xl leading-tight font-semibold tracking-tight text-balance break-words sm:text-2xl lg:text-[26px]">
					{title}
				</h1>
				{subtitle && (
					<div className="line-clamp-2 text-sm leading-relaxed text-pretty text-muted-foreground">
						{subtitle}
					</div>
				)}
				{meta && (
					<p className="text-[13px] tabular-nums text-muted-foreground">
						{meta}
					</p>
				)}
			</div>
			<div className="col-span-2 flex flex-wrap items-center gap-2 lg:col-span-1">
				{actions ?? <PlayButtons tracks={tracks} />}
				{share && <ShareButton title={share.title} path={share.path} />}
			</div>
		</header>
	);
}
