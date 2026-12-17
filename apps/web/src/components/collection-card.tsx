import { Link } from "react-router";
import { Cover } from "@/components/cover";
import { Highlight } from "@/components/highlight";
import type { Card } from "@/lib/models";
import { cn } from "@/lib/utils";

function CollectionCard({
	card,
	highlight,
}: {
	card: Card;
	highlight?: string;
}) {
	const round = card.kind === "artist";
	return (
		<Link
			to={`/${card.kind}/${card.id}`}
			data-result
			className="collection-card group block min-w-0 rounded-xl transition-transform duration-150 ease-out active:scale-[0.99]"
		>
			<Cover
				src={card.image}
				alt=""
				sizes="(min-width: 1280px) 180px, (min-width: 640px) 22vw, 44vw"
				className={cn("w-full shadow-sm", round && "rounded-full")}
			/>
			<p
				title={card.title}
				className={cn(
					"mt-2 truncate text-[13px] font-medium sm:text-sm",
					round && "text-center",
				)}
			>
				<Highlight text={card.title} query={highlight} />
			</p>
			{card.subtitle && (
				<p
					className={cn(
						"mt-0.5 truncate text-xs text-muted-foreground",
						round && "text-center",
					)}
				>
					{card.subtitle}
				</p>
			)}
		</Link>
	);
}

export function CollectionGrid({
	cards,
	highlight,
}: {
	cards: Card[];
	highlight?: string;
}) {
	return (
		<div className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-3 gap-y-4 sm:gap-x-4">
			{cards.map((card) => (
				<CollectionCard
					key={`${card.kind}:${card.id}`}
					card={card}
					highlight={highlight}
				/>
			))}
		</div>
	);
}
