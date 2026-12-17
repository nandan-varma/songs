import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function repeat(count: number) {
	return Array.from({ length: count }, (_, i) => i);
}

const loadingLabel = (label: string) => (
	<span className="sr-only">Loading {label}…</span>
);

export function SongListSkeleton({
	count = 6,
	columns = 1,
}: {
	count?: number;
	columns?: 1 | 2;
}) {
	return (
		<div
			role="status"
			aria-busy
			className={cn(
				"grid gap-x-8 gap-y-0.5",
				columns === 2 && "lg:grid-cols-2",
			)}
		>
			{loadingLabel("songs")}
			{repeat(count).map((i) => (
				<div key={i} className="flex h-14 items-center gap-3 px-2 -mx-2">
					<Skeleton className="size-10 shrink-0" />
					<div className="flex-1 space-y-2">
						<Skeleton className="h-3.5 w-2/5" />
						<Skeleton className="h-3 w-1/4" />
					</div>
				</div>
			))}
		</div>
	);
}

export function CollectionGridSkeleton({ count = 6 }: { count?: number }) {
	return (
		<div
			role="status"
			aria-busy
			className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-3 gap-y-4 sm:gap-x-4"
		>
			{loadingLabel("collections")}
			{repeat(count).map((i) => (
				<div key={i} className="space-y-2.5">
					<Skeleton className="aspect-square rounded-xl" />
					<Skeleton className="h-3.5 w-4/5" />
					<Skeleton className="h-3 w-1/2" />
				</div>
			))}
		</div>
	);
}

export function DetailSkeleton() {
	return (
		<div
			role="status"
			aria-busy
			className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10"
		>
			{loadingLabel("page")}
			<div className="flex items-center gap-4 lg:flex-col lg:items-stretch lg:gap-5">
				<Skeleton className="size-24 shrink-0 rounded-xl sm:size-32 lg:size-auto lg:aspect-square" />
				<div className="flex-1 space-y-2.5 lg:flex-none">
					<Skeleton className="h-6 w-40 lg:h-7 lg:w-4/5" />
					<Skeleton className="h-3.5 w-28" />
					<Skeleton className="h-11 w-44 rounded-full" />
				</div>
			</div>
			<SongListSkeleton count={8} />
		</div>
	);
}
