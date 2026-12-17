"use client";

import { Heart } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Track } from "@/lib/models";
import { useLibrary } from "@/lib/stores/library";
import { cn } from "@/lib/utils";

export function FavoriteButton({ track }: { track: Track }) {
	const favorite = useLibrary((s) =>
		s.favorites.some((t) => t.id === track.id),
	);
	const toggleFavorite = useLibrary((s) => s.toggleFavorite);
	const [popping, setPopping] = useState(false);

	return (
		<Button
			variant="ghost"
			size="icon"
			aria-label={
				favorite
					? `Remove ${track.title} from favorites`
					: `Save ${track.title} to favorites`
			}
			aria-pressed={favorite}
			className={cn(
				"text-muted-foreground hover:text-foreground",
				favorite && "text-foreground",
			)}
			onClick={() => {
				const next = !favorite;
				toggleFavorite(track);
				if (next) setPopping(true);
			}}
		>
			<Heart
				onAnimationEnd={() => setPopping(false)}
				className={cn(
					"transition-transform duration-150 ease-out active:scale-90",
					favorite && "fill-current",
					popping && "heart-pop",
				)}
			/>
		</Button>
	);
}
